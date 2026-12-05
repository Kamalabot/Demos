/**
 * @fileoverview PixiJS v8 -> Layered SVG Vector Serializer & JS Export Builder for @viz-eip / @viz-arch.
 * Converts live ArchPrimitiveView, EipNodeView, PacketActor, or full topology Container trees
 * into clean, layered SVG documents with per-group and per-shape copy snippets.
 */

const XML_ESCAPE = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&apos;',
};

function escapeXml(str) {
  return String(str).replace(/[&<>"']/g, (ch) => XML_ESCAPE[ch]);
}

function fmt(num) {
  if (!Number.isFinite(num)) return '0';
  const rounded = Math.round(num * 1000) / 1000;
  return Object.is(rounded, -0) ? '0' : String(rounded);
}

export function pixiColorToHex(color, fallback = '#ffffff') {
  if (color == null) return fallback;
  if (typeof color === 'number') {
    return `#${(color & 0xffffff).toString(16).padStart(6, '0')}`;
  }
  const s = String(color).trim();
  if (s.startsWith('0x') || s.startsWith('0X')) {
    return `#${parseInt(s, 16).toString(16).padStart(6, '0')}`;
  }
  if (s.startsWith('#')) return s;
  return s || fallback;
}

function createEmptyBounds() {
  return { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
}

function expandBounds(b, x, y) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  if (x < b.minX) b.minX = x;
  if (y < b.minY) b.minY = y;
  if (x > b.maxX) b.maxX = x;
  if (y > b.maxY) b.maxY = y;
}

function mergeBounds(target, src, pad = 0) {
  if (!src || src.minX === Infinity) return;
  expandBounds(target, src.minX - pad, src.minY - pad);
  expandBounds(target, src.maxX + pad, src.maxY + pad);
}

function finalizeBounds(b) {
  if (b.minX === Infinity) {
    return { minX: 0, minY: 0, maxX: 120, maxY: 80, width: 120, height: 80 };
  }
  return {
    minX: b.minX,
    minY: b.minY,
    maxX: b.maxX,
    maxY: b.maxY,
    width: Math.max(1, b.maxX - b.minX),
    height: Math.max(1, b.maxY - b.minY),
  };
}

function applyMatrixPoint(x, y, mat) {
  if (!mat) return [x, y];
  const { a = 1, b = 0, c = 0, d = 1, tx = 0, ty = 0 } = mat;
  if (a === 1 && b === 0 && c === 0 && d === 1 && tx === 0 && ty === 0) {
    return [x, y];
  }
  return [a * x + c * y + tx, b * x + d * y + ty];
}

function normalizePolyPoints(rawPoints, mat) {
  const pts = [];
  if (!Array.isArray(rawPoints)) return pts;
  if (typeof rawPoints[0] === 'number') {
    for (let i = 0; i < rawPoints.length; i += 2) {
      pts.push(applyMatrixPoint(rawPoints[i], rawPoints[i + 1], mat));
    }
  } else {
    for (const p of rawPoints) {
      if (p && typeof p.x === 'number' && typeof p.y === 'number') {
        pts.push(applyMatrixPoint(p.x, p.y, mat));
      }
    }
  }
  return pts;
}

function arcToSvgSegments(cx, cy, r, startAngle, endAngle, anticlockwise, lastPt, mat) {
  const ccw = Boolean(anticlockwise);
  const twoPi = Math.PI * 2;
  const [sx, sy] = applyMatrixPoint(cx + r * Math.cos(startAngle), cy + r * Math.sin(startAngle), mat);
  const atStartAlready = lastPt && Math.hypot(lastPt[0] - sx, lastPt[1] - sy) < 1e-2;
  const prefix = lastPt ? (atStartAlready ? '' : `L ${fmt(sx)} ${fmt(sy)} `) : `M ${fmt(sx)} ${fmt(sy)} `;

  if (Math.abs(endAngle - startAngle) >= twoPi - 1e-5) {
    const mid = startAngle + (ccw ? -Math.PI : Math.PI);
    const [mx, my] = applyMatrixPoint(cx + r * Math.cos(mid), cy + r * Math.sin(mid), mat);
    const [ex, ey] = applyMatrixPoint(cx + r * Math.cos(endAngle), cy + r * Math.sin(endAngle), mat);
    const sf = ccw ? 0 : 1;
    return {
      d: `${prefix}A ${fmt(r)} ${fmt(r)} 0 1 ${sf} ${fmt(mx)} ${fmt(my)} A ${fmt(r)} ${fmt(r)} 0 1 ${sf} ${fmt(ex)} ${fmt(ey)}`,
      points: [[cx - r, cy - r], [cx + r, cy + r]],
      endPt: [ex, ey],
    };
  }

  let sweep = ccw ? startAngle - endAngle : endAngle - startAngle;
  sweep = ((sweep % twoPi) + twoPi) % twoPi;
  const largeArc = sweep > Math.PI ? 1 : 0;
  const sweepFlag = ccw ? 0 : 1;
  const [ex, ey] = applyMatrixPoint(cx + r * Math.cos(endAngle), cy + r * Math.sin(endAngle), mat);
  return {
    d: `${prefix}A ${fmt(r)} ${fmt(r)} 0 ${largeArc} ${sweepFlag} ${fmt(ex)} ${fmt(ey)}`,
    points: [[sx, sy], [ex, ey], [cx, cy]],
    endPt: [ex, ey],
  };
}

function stripLeadingDummyMove(instrs) {
  if (
    instrs.length === 2
    && instrs[0].action === 'moveTo'
    && ['rect', 'roundRect', 'circle', 'ellipse', 'poly'].includes(instrs[1].action)
  ) {
    return instrs.slice(1);
  }
  return instrs;
}

function pathToSvgGeometry(graphicsPath) {
  const raw = graphicsPath?.instructions || [];
  const instrs = stripLeadingDummyMove(raw);
  const b = createEmptyBounds();

  if (instrs.length === 1) {
    const { action, data } = instrs[0];
    if (action === 'rect') {
      const [rx, ry, rw, rh, mat] = data;
      const [x, y] = applyMatrixPoint(rx, ry, mat);
      expandBounds(b, x, y);
      expandBounds(b, x + rw, y + rh);
      return {
        tagName: 'rect',
        attrs: { x: fmt(x), y: fmt(y), width: fmt(rw), height: fmt(rh) },
        bounds: b,
        summary: `rect ${fmt(rw)}×${fmt(rh)}`,
      };
    }
    if (action === 'roundRect') {
      const [rx, ry, rw, rh, rad = 0, mat] = data;
      const [x, y] = applyMatrixPoint(rx, ry, mat);
      const r = Math.max(0, Math.min(rad, rw / 2, rh / 2));
      expandBounds(b, x, y);
      expandBounds(b, x + rw, y + rh);
      const attrs = { x: fmt(x), y: fmt(y), width: fmt(rw), height: fmt(rh) };
      if (r > 0) attrs.rx = fmt(r);
      return {
        tagName: 'rect',
        attrs,
        bounds: b,
        summary: `roundRect ${fmt(rw)}×${fmt(rh)}${r > 0 ? ` r=${fmt(r)}` : ''}`,
      };
    }
    if (action === 'circle') {
      const [cx0, cy0, r, mat] = data;
      const [cx, cy] = applyMatrixPoint(cx0, cy0, mat);
      expandBounds(b, cx - r, cy - r);
      expandBounds(b, cx + r, cy + r);
      return {
        tagName: 'circle',
        attrs: { cx: fmt(cx), cy: fmt(cy), r: fmt(r) },
        bounds: b,
        summary: `circle r=${fmt(r)}`,
      };
    }
    if (action === 'ellipse') {
      const [cx0, cy0, rx, ry, mat] = data;
      const [cx, cy] = applyMatrixPoint(cx0, cy0, mat);
      expandBounds(b, cx - rx, cy - ry);
      expandBounds(b, cx + rx, cy + ry);
      return {
        tagName: 'ellipse',
        attrs: { cx: fmt(cx), cy: fmt(cy), rx: fmt(rx), ry: fmt(ry) },
        bounds: b,
        summary: `ellipse ${fmt(rx)}×${fmt(ry)}`,
      };
    }
    if (action === 'poly') {
      const [rawPts, close, mat] = data;
      const pts = normalizePolyPoints(rawPts, mat);
      pts.forEach(([px, py]) => expandBounds(b, px, py));
      const isClosed = close !== false;
      return {
        tagName: isClosed ? 'polygon' : 'polyline',
        attrs: { points: pts.map(([px, py]) => `${fmt(px)},${fmt(py)}`).join(' ') },
        bounds: b,
        summary: `${isClosed ? 'polygon' : 'polyline'} (${pts.length} pts)`,
      };
    }
  }

  const parts = [];
  let lastPt = null;
  for (const { action, data } of instrs) {
    if (action === 'moveTo') {
      const [x, y] = data;
      parts.push(`M ${fmt(x)} ${fmt(y)}`);
      expandBounds(b, x, y);
      lastPt = [x, y];
    } else if (action === 'lineTo') {
      const [x, y] = data;
      parts.push(`${lastPt ? 'L' : 'M'} ${fmt(x)} ${fmt(y)}`);
      expandBounds(b, x, y);
      lastPt = [x, y];
    } else if (action === 'quadraticCurveTo') {
      const [cpx, cpy, x, y] = data;
      parts.push(`Q ${fmt(cpx)} ${fmt(cpy)} ${fmt(x)} ${fmt(y)}`);
      expandBounds(b, cpx, cpy);
      expandBounds(b, x, y);
      lastPt = [x, y];
    } else if (action === 'bezierCurveTo') {
      const [cp1x, cp1y, cp2x, cp2y, x, y] = data;
      parts.push(`C ${fmt(cp1x)} ${fmt(cp1y)} ${fmt(cp2x)} ${fmt(cp2y)} ${fmt(x)} ${fmt(y)}`);
      expandBounds(b, cp1x, cp1y);
      expandBounds(b, cp2x, cp2y);
      expandBounds(b, x, y);
      lastPt = [x, y];
    } else if (action === 'arc') {
      const [cx, cy, r, startAngle, endAngle, anticlockwise] = data;
      const seg = arcToSvgSegments(cx, cy, r, startAngle, endAngle, anticlockwise, lastPt, null);
      parts.push(seg.d);
      seg.points.forEach(([px, py]) => expandBounds(b, px, py));
      lastPt = seg.endPt;
    } else if (action === 'closePath') {
      parts.push('Z');
    } else if (action === 'rect') {
      const [rx, ry, rw, rh, mat] = data;
      const [x, y] = applyMatrixPoint(rx, ry, mat);
      parts.push(`M ${fmt(x)} ${fmt(y)} H ${fmt(x + rw)} V ${fmt(y + rh)} H ${fmt(x)} Z`);
      expandBounds(b, x, y);
      expandBounds(b, x + rw, y + rh);
      lastPt = [x, y];
    } else if (action === 'roundRect') {
      const [rx, ry, rw, rh, rad = 0, mat] = data;
      const [x, y] = applyMatrixPoint(rx, ry, mat);
      const r = Math.max(0, Math.min(rad, rw / 2, rh / 2));
      if (r <= 0) {
        parts.push(`M ${fmt(x)} ${fmt(y)} H ${fmt(x + rw)} V ${fmt(y + rh)} H ${fmt(x)} Z`);
      } else {
        parts.push(
          `M ${fmt(x + r)} ${fmt(y)} H ${fmt(x + rw - r)} `
          + `A ${fmt(r)} ${fmt(r)} 0 0 1 ${fmt(x + rw)} ${fmt(y + r)} `
          + `V ${fmt(y + rh - r)} `
          + `A ${fmt(r)} ${fmt(r)} 0 0 1 ${fmt(x + rw - r)} ${fmt(y + rh)} `
          + `H ${fmt(x + r)} `
          + `A ${fmt(r)} ${fmt(r)} 0 0 1 ${fmt(x)} ${fmt(y + rh - r)} `
          + `V ${fmt(y + r)} `
          + `A ${fmt(r)} ${fmt(r)} 0 0 1 ${fmt(x + r)} ${fmt(y)} Z`,
        );
      }
      expandBounds(b, x, y);
      expandBounds(b, x + rw, y + rh);
      lastPt = [x, y];
    } else if (action === 'circle') {
      const [cx0, cy0, r, mat] = data;
      const [cx, cy] = applyMatrixPoint(cx0, cy0, mat);
      parts.push(`M ${fmt(cx - r)} ${fmt(cy)} A ${fmt(r)} ${fmt(r)} 0 1 0 ${fmt(cx + r)} ${fmt(cy)} A ${fmt(r)} ${fmt(r)} 0 1 0 ${fmt(cx - r)} ${fmt(cy)} Z`);
      expandBounds(b, cx - r, cy - r);
      expandBounds(b, cx + r, cy + r);
      lastPt = [cx - r, cy];
    } else if (action === 'ellipse') {
      const [cx0, cy0, rx, ry, mat] = data;
      const [cx, cy] = applyMatrixPoint(cx0, cy0, mat);
      parts.push(`M ${fmt(cx - rx)} ${fmt(cy)} A ${fmt(rx)} ${fmt(ry)} 0 1 0 ${fmt(cx + rx)} ${fmt(cy)} A ${fmt(rx)} ${fmt(ry)} 0 1 0 ${fmt(cx - rx)} ${fmt(cy)} Z`);
      expandBounds(b, cx - rx, cy - ry);
      expandBounds(b, cx + rx, cy + ry);
      lastPt = [cx - rx, cy];
    } else if (action === 'poly') {
      const [rawPts, close, mat] = data;
      const pts = normalizePolyPoints(rawPts, mat);
      if (pts.length > 0) {
        parts.push(`M ${pts.map(([px, py]) => `${fmt(px)} ${fmt(py)}`).join(' L ')}${close !== false ? ' Z' : ''}`);
        pts.forEach(([px, py]) => expandBounds(b, px, py));
        lastPt = pts[pts.length - 1];
      }
    }
  }

  return {
    tagName: 'path',
    attrs: { d: parts.join(' ') },
    bounds: b,
    summary: `path (${instrs.length} cmds)`,
  };
}

function styleAttrs(fillStyle, strokeStyle, nodeAlpha = 1) {
  const attrs = {};
  if (fillStyle) {
    const hex = pixiColorToHex(fillStyle.color, '#ffffff');
    const a = (fillStyle.alpha ?? 1) * nodeAlpha;
    attrs.fill = hex;
    if (a < 0.999) attrs['fill-opacity'] = fmt(a);
  } else {
    attrs.fill = 'none';
  }

  if (strokeStyle) {
    const hex = pixiColorToHex(strokeStyle.color, '#ffffff');
    const a = (strokeStyle.alpha ?? 1) * nodeAlpha;
    attrs.stroke = hex;
    attrs['stroke-width'] = fmt(strokeStyle.width ?? 1);
    if (a < 0.999) attrs['stroke-opacity'] = fmt(a);
    if (strokeStyle.cap && strokeStyle.cap !== 'butt') attrs['stroke-linecap'] = strokeStyle.cap;
    if (strokeStyle.join && strokeStyle.join !== 'miter') attrs['stroke-linejoin'] = strokeStyle.join;
  }
  return attrs;
}

function formatAttrs(attrs) {
  return Object.entries(attrs)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${k}="${escapeXml(v)}"`)
    .join(' ');
}

function wrapStandaloneSvg(innerMarkup, viewBoxStr, { width, height, background = null } = {}) {
  const [vx, vy] = viewBoxStr.split(' ');
  const bgRect = background
    ? `  <rect x="${fmt(Number(vx))}" y="${fmt(Number(vy))}" width="${fmt(width)}" height="${fmt(height)}" fill="${escapeXml(background)}" />\n`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${fmt(width)}" height="${fmt(height)}" viewBox="${viewBoxStr}" fill="none">\n${bgRect}${innerMarkup}\n</svg>`;
}

function nodeTransformAttr(node) {
  const ops = [];
  const x = node.x || 0;
  const y = node.y || 0;
  const px = node.pivot?.x || 0;
  const py = node.pivot?.y || 0;
  const sx = node.scale?.x ?? 1;
  const sy = node.scale?.y ?? 1;
  const rotDeg = ((node.rotation || 0) * 180) / Math.PI;
  if (x !== 0 || y !== 0) ops.push(`translate(${fmt(x)}, ${fmt(y)})`);
  if (Math.abs(rotDeg) > 1e-4) ops.push(`rotate(${fmt(rotDeg)})`);
  if (Math.abs(sx - 1) > 1e-4 || Math.abs(sy - 1) > 1e-4) ops.push(`scale(${fmt(sx)}, ${fmt(sy)})`);
  if (px !== 0 || py !== 0) ops.push(`translate(${fmt(-px)}, ${fmt(-py)})`);
  return ops.length ? ops.join(' ') : null;
}

function sanitizeId(raw, fallback = 'layer') {
  const clean = String(raw || fallback)
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return clean || fallback;
}

/**
 * Serialize any live PixiJS v8 Container/Graphics/Text tree into an SVG document + layered model.
 */
export function exportVizAssetToSvg(rootNode, {
  assetId = 'VizAsset',
  padding = 8,
  background = null,
} = {}) {
  let uidCounter = 0;
  const flatShapes = [];
  const totalBounds = createEmptyBounds();

  function transformBounds(localBounds, state) {
    const corners = [
      [localBounds.minX, localBounds.minY],
      [localBounds.maxX, localBounds.minY],
      [localBounds.maxX, localBounds.maxY],
      [localBounds.minX, localBounds.maxY],
    ];
    const out = createEmptyBounds();
    const cos = Math.cos(state.rot);
    const sin = Math.sin(state.rot);
    for (const [lx, ly] of corners) {
      const px = (lx - state.px) * state.sx;
      const py = (ly - state.py) * state.sy;
      const rx = px * cos - py * sin + state.tx;
      const ry = px * sin + py * cos + state.ty;
      expandBounds(out, rx, ry);
    }
    return finalizeBounds(out);
  }

  function buildNode(node, parentState = { tx: 0, ty: 0, sx: 1, sy: 1, rot: 0, px: 0, py: 0, transforms: [] }, parentAlpha = 1, isRoot = false) {
    if (!node || node.visible === false) return null;
    const nodeAlpha = (node.alpha ?? 1) * parentAlpha;
    if (nodeAlpha <= 0) return null;

    const localTransform = isRoot ? null : nodeTransformAttr(node);
    const curTransforms = localTransform ? [...parentState.transforms, localTransform] : parentState.transforms;

    // Accumulate world transform for accurate bounding boxes
    const nx = isRoot ? 0 : (node.x || 0);
    const ny = isRoot ? 0 : (node.y || 0);
    const px = isRoot ? 0 : (node.pivot?.x || 0);
    const py = isRoot ? 0 : (node.pivot?.y || 0);
    const sx = isRoot ? 1 : (node.scale?.x ?? 1);
    const sy = isRoot ? 1 : (node.scale?.y ?? 1);
    const rot = isRoot ? 0 : (node.rotation || 0);

    const cosP = Math.cos(parentState.rot);
    const sinP = Math.sin(parentState.rot);
    const relX = (nx - parentState.px) * parentState.sx;
    const relY = (ny - parentState.py) * parentState.sy;
    const curState = {
      tx: parentState.tx + relX * cosP - relY * sinP,
      ty: parentState.ty + relX * sinP + relY * cosP,
      sx: parentState.sx * sx,
      sy: parentState.sy * sy,
      rot: parentState.rot + rot,
      px,
      py,
      transforms: curTransforms,
    };

    // 1. PIXI.Graphics -> Group of vector shapes
    if (node.context && Array.isArray(node.context.instructions)) {
      const instrs = node.context.instructions;
      const layerLabel = node.label && node.label !== 'Graphics' ? node.label : `graphics-${++uidCounter}`;
      const groupId = sanitizeId(`${assetId}-${layerLabel}-${uidCounter}`);
      const shapeChildren = [];
      const groupBounds = createEmptyBounds();

      for (let i = 0; i < instrs.length; i += 1) {
        const cur = instrs[i];
        let fillStyle = null;
        let strokeStyle = null;
        let pathObj = null;

        if (cur.action === 'fill') {
          fillStyle = cur.data?.style;
          pathObj = cur.data?.path;
          const next = instrs[i + 1];
          if (next?.action === 'stroke' && next.data?.path === pathObj) {
            strokeStyle = next.data?.style;
            i += 1;
          }
        } else if (cur.action === 'stroke') {
          strokeStyle = cur.data?.style;
          pathObj = cur.data?.path;
          const next = instrs[i + 1];
          if (next?.action === 'fill' && next.data?.path === pathObj) {
            fillStyle = next.data?.style;
            i += 1;
          }
        } else {
          continue;
        }

        if (!pathObj) continue;
        const geom = pathToSvgGeometry(pathObj);
        const sAttrs = styleAttrs(fillStyle, strokeStyle, nodeAlpha);
        const shapeId = sanitizeId(`${layerLabel}-${geom.tagName}-${++uidCounter}`);
        const allAttrs = { id: shapeId, ...geom.attrs, ...sAttrs };
        const markup = `<${geom.tagName} ${formatAttrs(allAttrs)} />`;

        const strokePad = strokeStyle ? (strokeStyle.width ?? 1) * 0.5 : 0;
        const paddedLocal = {
          minX: geom.bounds.minX - strokePad,
          minY: geom.bounds.minY - strokePad,
          maxX: geom.bounds.maxX + strokePad,
          maxY: geom.bounds.maxY + strokePad,
        };
        const shapeWorldBounds = transformBounds(paddedLocal, curState);
        mergeBounds(groupBounds, shapeWorldBounds, 0);

        const shapeEntry = {
          id: shapeId,
          name: geom.summary,
          kind: 'shape',
          tagName: geom.tagName,
          fill: sAttrs.fill !== 'none' ? sAttrs.fill : null,
          stroke: sAttrs.stroke || null,
          summary: geom.summary,
          bounds: shapeWorldBounds,
          markup,
          ancestorTransforms: curTransforms,
          children: [],
        };
        shapeChildren.push(shapeEntry);
        flatShapes.push(shapeEntry);
      }

      if (shapeChildren.length === 0) return null;
      const finalGroupBounds = finalizeBounds(groupBounds);
      mergeBounds(totalBounds, finalGroupBounds, 0);
      const groupAttrs = { id: groupId };
      if (localTransform) groupAttrs.transform = localTransform;
      const inner = shapeChildren.map((s) => `    ${s.markup}`).join('\n');
      const groupMarkup = `<g ${formatAttrs(groupAttrs)}>\n${inner}\n  </g>`;

      return {
        id: groupId,
        name: layerLabel,
        kind: 'group',
        tagName: 'g',
        fill: null,
        stroke: null,
        summary: `${shapeChildren.length} shape${shapeChildren.length === 1 ? '' : 's'}`,
        bounds: finalGroupBounds,
        markup: groupMarkup,
        ancestorTransforms: parentState.transforms,
        children: shapeChildren,
      };
    }

    // 2. PIXI.Text -> <text> leaf layer
    if (typeof node.text === 'string' && node.style) {
      const rawText = String(node.text);
      if (!rawText) return null;
      const fontSize = Number(node.style.fontSize) || 10;
      const fontFamily = node.style.fontFamily || 'Inter, system-ui, monospace';
      const fontWeight = node.style.fontWeight || '600';
      const fillHex = pixiColorToHex(node.style.fill, '#f1f5f9');
      const ax = node.anchor?.x ?? 0;
      const ay = node.anchor?.y ?? 0;
      const textAnchor = ax >= 0.85 ? 'end' : ax >= 0.35 ? 'middle' : 'start';
      const x = isRoot ? 0 : (node.x || 0);
      const yBase = (isRoot ? 0 : (node.y || 0)) + (0.85 - ay) * fontSize;

      const labelName = node.label || `text-${++uidCounter}`;
      const textId = sanitizeId(`${assetId}-${labelName}-${++uidCounter}`);
      const attrs = {
        id: textId,
        x: fmt(x),
        y: fmt(yBase),
        fill: fillHex,
        'font-family': fontFamily,
        'font-size': fmt(fontSize),
        'font-weight': String(fontWeight),
        'text-anchor': textAnchor,
      };
      if (nodeAlpha < 0.999) attrs['fill-opacity'] = fmt(nodeAlpha);

      const lines = rawText.split('\n');
      let content = escapeXml(rawText);
      if (lines.length > 1) {
        content = lines
          .map((line, idx) => `<tspan x="${fmt(x)}" dy="${idx === 0 ? 0 : fmt(fontSize * 1.2)}">${escapeXml(line)}</tspan>`)
          .join('');
      }
      const markup = `<text ${formatAttrs(attrs)}>${content}</text>`;

      const estW = Math.max(fontSize * 0.6, rawText.length * fontSize * 0.6);
      const estH = fontSize * 1.2 * lines.length;
      const lx = -ax * estW;
      const ly = -ay * estH;
      const textBounds = transformBounds(
        { minX: lx, minY: ly, maxX: lx + estW, maxY: ly + estH },
        curState,
      );
      mergeBounds(totalBounds, textBounds, 0);

      const textEntry = {
        id: textId,
        name: `${labelName}: "${rawText.slice(0, 22)}${rawText.length > 22 ? '…' : ''}"`,
        kind: 'text',
        tagName: 'text',
        fill: fillHex,
        stroke: null,
        summary: `text (${fmt(fontSize)}px)`,
        bounds: textBounds,
        markup,
        ancestorTransforms: parentState.transforms,
        children: [],
      };
      flatShapes.push(textEntry);
      return textEntry;
    }

    // 3. PIXI.Container -> Group containing children
    const childLayers = [];
    for (const child of node.children || []) {
      const built = buildNode(child, curState, nodeAlpha, false);
      if (built) childLayers.push(built);
    }
    if (childLayers.length === 0) return null;

    const groupLabel = node.label || (isRoot ? 'root' : `group-${++uidCounter}`);
    const groupId = isRoot ? sanitizeId(assetId) : sanitizeId(`${assetId}-${groupLabel}`);
    const groupBounds = createEmptyBounds();
    childLayers.forEach((c) => mergeBounds(groupBounds, c.bounds, 0));
    const finalizedGroup = finalizeBounds(groupBounds);

    const groupAttrs = { id: groupId };
    if (localTransform) groupAttrs.transform = localTransform;
    const inner = childLayers.map((c) => `  ${c.markup}`).join('\n');
    const markup = `<g ${formatAttrs(groupAttrs)}>\n${inner}\n</g>`;

    return {
      id: groupId,
      name: groupLabel,
      kind: 'group',
      tagName: 'g',
      fill: null,
      stroke: null,
      summary: `${childLayers.length} layer${childLayers.length === 1 ? '' : 's'}`,
      bounds: finalizedGroup,
      markup,
      ancestorTransforms: parentState.transforms,
      children: childLayers,
    };
  }

  const rootLayer = buildNode(rootNode, undefined, 1, true);
  const rawBounds = finalizeBounds(totalBounds);
  const minX = rawBounds.minX - padding;
  const minY = rawBounds.minY - padding;
  const width = rawBounds.width + padding * 2;
  const height = rawBounds.height + padding * 2;
  const fullViewBox = `${fmt(minX)} ${fmt(minY)} ${fmt(width)} ${fmt(height)}`;

  function wrapWithAncestorTransforms(markup, transforms) {
    if (!transforms || transforms.length === 0) return `  ${markup}`;
    return `  <g transform="${escapeXml(transforms.join(' '))}">\n    ${markup}\n  </g>`;
  }

  function attachStandaloneSvgs(layer) {
    if (!layer) return;
    const tightPad = 4;
    const tb = layer.bounds;
    const tMinX = tb.minX - tightPad;
    const tMinY = tb.minY - tightPad;
    const tW = tb.width + tightPad * 2;
    const tH = tb.height + tightPad * 2;
    const tightViewBox = `${fmt(tMinX)} ${fmt(tMinY)} ${fmt(tW)} ${fmt(tH)}`;

    const wrapped = wrapWithAncestorTransforms(layer.markup, layer.ancestorTransforms);
    layer.standaloneSvg = wrapStandaloneSvg(wrapped, fullViewBox, {
      width,
      height,
      background,
    });
    layer.tightSvg = wrapStandaloneSvg(wrapped, tightViewBox, {
      width: tW,
      height: tH,
      background,
    });
    (layer.children || []).forEach(attachStandaloneSvgs);
  }
  attachStandaloneSvgs(rootLayer);

  const innerSvg = rootLayer ? `  ${rootLayer.markup}` : '';
  const svg = wrapStandaloneSvg(innerSvg, fullViewBox, {
    width,
    height,
    background,
  });

  const layers = rootLayer?.children?.length ? rootLayer.children : (rootLayer ? [rootLayer] : []);

  return {
    assetId,
    width: Number(fmt(width)),
    height: Number(fmt(height)),
    viewBox: fullViewBox,
    bounds: {
      minX: Number(fmt(minX)),
      minY: Number(fmt(minY)),
      width: Number(fmt(width)),
      height: Number(fmt(height)),
    },
    svg,
    rootLayer,
    layers,
    flatShapes,
    stats: {
      layerCount: layers.length,
      shapeCount: flatShapes.filter((s) => s.kind === 'shape').length,
      textCount: flatShapes.filter((s) => s.kind === 'text').length,
    },
  };
}

/**
 * Generates ready-to-copy JS usage & programmatic SVG export snippets for Arch, EIP, or Packet assets.
 */
export function buildVizJsExportBundle({ tab, id, label, specNode, packetMeta, themeName = 'dark-hud' }) {
  const safeSpec = specNode ?? {};
  const specJson = JSON.stringify(safeSpec, null, 2);

  let usageSnippet = '';
  if (tab === 'arch') {
    usageSnippet =
`import { Application } from 'pixi.js';
import { resolveTheme } from './core/tokens.js';
import { ContextPool } from './pixi/contextPool.js';
import { ArchPrimitiveView } from './pixi/archPrimitiveView.js';

const theme = resolveTheme('${themeName}');
const pool = new ContextPool(theme);
const view = new ArchPrimitiveView(${JSON.stringify(safeSpec, null, 2)}, pool, theme);

app.stage.addChild(view.container);`;
  } else if (tab === 'eip') {
    usageSnippet =
`import { Application } from 'pixi.js';
import { resolveTheme } from './core/tokens.js';
import { ContextPool } from './pixi/contextPool.js';
import { EipNodeView } from './pixi/eipNodeView.js';

const theme = resolveTheme('${themeName}');
const pool = new ContextPool(theme);
const view = new EipNodeView(${JSON.stringify(safeSpec, null, 2)}, pool, theme);

app.stage.addChild(view.container);`;
  } else {
    usageSnippet =
`import { resolveTheme } from './core/tokens.js';
import { ContextPool } from './pixi/contextPool.js';

const theme = resolveTheme('${themeName}');
const pool = new ContextPool(theme);
const packetGraphic = pool.acquirePacketGraphic('${id}');
packetGraphic.position.set(160, 100);
app.stage.addChild(packetGraphic);`;
  }

  const svgApiSnippet =
`import { exportVizAssetToSvg } from './augmented/svgExporter.js';

// Pass any mounted view.container (ArchPrimitiveView, EipNodeView, Packet, or scene layer)
const result = exportVizAssetToSvg(view.container, {
  assetId: '${id}',
  padding: 8,
  background: '${themeName === 'dark-hud' ? '#0b1020' : '#f8fafc'}',
});

console.log(result.svg);        // Full standalone <svg> element
console.log(result.flatShapes); // Per-shape SVG snippets & bounding boxes`;

  return {
    usageSnippet,
    svgApiSnippet,
    specJson: packetMeta ? JSON.stringify(packetMeta, null, 2) : specJson,
  };
}
