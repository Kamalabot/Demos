import * as PIXI from 'pixi.js';

/**
 * Shared color, supersampling, and symbolic rendering helpers
 * for the reusable PixiJS v8 Silicon Asset Library.
 */
export const SILICON_THEME = {
  bgDeep: 0x070b12,
  bgModule: 0x0d1626,
  bgCell: 0x132036,
  borderDim: 0x243d61,
  borderActive: 0x38bdf8,
  cyan: 0x22d3ee,     // Instruction path / L1i / Ring 3
  emerald: 0x34d399,  // Data path / L1d / High voltage (1.0V)
  amber: 0xfbbf24,    // Kernel Ring 0 / L2 / Clock / Interrupts
  violet: 0xa78bfa,   // MMU / Virtual Address / Page Tables
  rose: 0xfb7185,     // Faults / Cache Miss / Pipeline Stall
  slate: 0x64748b,    // Ground / 0.0V / Idle
  textMain: 0xe2e8f0,
  textMuted: 0x94a3b8,
};

export const HI_RES = Math.max(
  typeof window !== 'undefined' ? (window.devicePixelRatio || 1) * 2 : 4,
  4,
);

/** Create crisp supersampled text in PixiJS v8. */
export function createLabel(text, x, y, {
  size = 10.5,
  color = SILICON_THEME.textMain,
  anchor = 0,
  weight = '600',
  mono = true,
  resolution = HI_RES,
} = {}) {
  const t = new PIXI.Text({
    text: String(text),
    style: {
      fontFamily: mono ? 'JetBrains Mono, Cascadia Code, Consolas, monospace' : 'Inter, Segoe UI, sans-serif',
      fontSize: size,
      fontWeight: weight,
      fill: color,
    },
    resolution,
  });
  t.roundPixels = true;
  t.anchor.set(anchor);
  t.position.set(x, y);
  return t;
}

/** Draw IC-style metallic pins along edges of a module box. */
export function drawPins(gfx, { w, h, top = 0, bottom = 0, left = 0, right = 0, color = SILICON_THEME.borderDim }) {
  const pinLen = 5;
  const drawEdge = (count, isHorizontal, fixedCoord, dir) => {
    if (count <= 0) return;
    const span = isHorizontal ? w : h;
    const step = span / (count + 1);
    for (let i = 1; i <= count; i++) {
      const p = step * i;
      if (isHorizontal) {
        gfx.rect(p - 2, fixedCoord + (dir < 0 ? -pinLen : 0), 4, pinLen).fill({ color });
      } else {
        gfx.rect(fixedCoord + (dir < 0 ? -pinLen : 0), p - 2, pinLen, 4).fill({ color });
      }
    }
  };
  drawEdge(top, true, 0, -1);
  drawEdge(bottom, true, h, 1);
  drawEdge(left, false, 0, -1);
  drawEdge(right, false, w, 1);
}

/** Draw segmented level / occupancy meter bar. */
export function drawLevelBar(gfx, x, y, w, h, ratio, color, segments = 8) {
  const clamped = Math.max(0, Math.min(1, ratio));
  const gap = 2;
  const segW = (w - gap * (segments - 1)) / segments;
  const lit = Math.round(clamped * segments);
  for (let i = 0; i < segments; i++) {
    const sx = x + i * (segW + gap);
    gfx.roundRect(sx, y, segW, h, 1.5).fill({
      color: i < lit ? color : SILICON_THEME.bgCell,
      alpha: i < lit ? 0.95 : 0.7,
    });
  }
}

/** Draw glowing binary LED bit strip (e.g., [1, 0, 1, 0]). */
export function drawBitStrip(gfx, x, y, bits, {
  activeColor = SILICON_THEME.emerald,
  offColor = 0x1a2942,
  w = 10,
  h = 12,
  gap = 3,
} = {}) {
  bits.forEach((b, idx) => {
    const bx = x + idx * (w + gap);
    const on = Boolean(b);
    gfx.roundRect(bx, y, w, h, 2)
      .fill({ color: on ? activeColor : offColor, alpha: on ? 0.95 : 0.85 })
      .stroke({ color: on ? 0xffffff : SILICON_THEME.borderDim, width: on ? 0.9 : 0.8, alpha: on ? 0.5 : 0.6 });
  });
}

/** Draw directional I/O socket nodes on module borders. */
export function drawPortNodes(gfx, { w, h, inPorts = [], outPorts = [] }) {
  for (const p of inPorts) {
    const py = p.y ?? h * 0.5;
    const px = p.x ?? 0;
    gfx.circle(px, py, 3.5).fill({ color: SILICON_THEME.bgDeep }).stroke({ color: p.color ?? SILICON_THEME.cyan, width: 1.5 });
  }
  for (const p of outPorts) {
    const py = p.y ?? h * 0.5;
    const px = p.x ?? w;
    gfx.circle(px, py, 3.5).fill({ color: p.color ?? SILICON_THEME.emerald }).stroke({ color: SILICON_THEME.bgDeep, width: 1 });
  }
}

/**
 * Shared symbolic module shell with dedicated `symbolLayer`, live status LED,
 * and standardized `setActive`, `setStatus`, and `tick(dt, elapsed)` hooks.
 */
export function createSiliconModule({
  title,
  subtitle = '',
  w = 168,
  h = 78,
  accent = SILICON_THEME.cyan,
  fill = SILICON_THEME.bgModule,
  pins = { top: 0, bottom: 0, left: 0, right: 0 },
  radius = 6,
} = {}) {
  const root = new PIXI.Container();
  root.eventMode = 'static';
  root.cursor = 'pointer';

  const bg = new PIXI.Graphics();
  bg.label = 'module-body';
  const pinsGfx = new PIXI.Graphics();
  pinsGfx.label = 'ic-pins';
  const headerBar = new PIXI.Graphics();
  headerBar.label = 'header-bar';
  const ledGfx = new PIXI.Graphics();
  ledGfx.label = 'status-led';
  const symbolLayer = new PIXI.Container();
  symbolLayer.label = 'symbol-schematic';
  const titleText = createLabel(title, 18, 6, { size: 10, color: accent, weight: '700' });
  titleText.label = 'title-label';
  const subText = createLabel(subtitle, 10, h - 16, { size: 9.5, color: SILICON_THEME.textMuted, weight: '500' });
  subText.label = 'subtitle-label';
  const statusText = createLabel('', w - 8, 6, { size: 9, color: SILICON_THEME.textMain, weight: '700' });
  statusText.label = 'status-badge';
  statusText.anchor.set(1, 0);

  let isActive = false;
  let activeColor = accent;

  const renderShell = (strokeColor, strokeWidth = 1.5) => {
    bg.clear();
    bg.roundRect(0, 0, w, h, radius)
      .fill({ color: fill })
      .stroke({ color: strokeColor, width: strokeWidth });

    headerBar.clear();
    headerBar.roundRect(1, 1, w - 2, 20, radius - 1).fill({ color: 0x09101c, alpha: 0.92 });
    headerBar.moveTo(4, 21).lineTo(w - 4, 21).stroke({ color: strokeColor, width: 1, alpha: 0.4 });

    ledGfx.clear();
    ledGfx.circle(10, 11, 3.2).fill({ color: isActive ? strokeColor : SILICON_THEME.slate });

    pinsGfx.clear();
    drawPins(pinsGfx, { w, h, ...pins, color: strokeColor });
  };

  renderShell(SILICON_THEME.borderDim, 1.5);
  root.addChild(pinsGfx, bg, headerBar, ledGfx, titleText, statusText, symbolLayer, subText);

  root._meta = { w, h, accent, fill, radius };
  root._symbolLayer = symbolLayer;
  root._labels = { titleText, subText, statusText };

  root.setActive = (active, overrideColor) => {
    isActive = Boolean(active);
    activeColor = overrideColor ?? accent;
    renderShell(isActive ? activeColor : SILICON_THEME.borderDim, isActive ? 2.1 : 1.4);
    titleText.style.fill = isActive ? activeColor : accent;
  };

  root.setStatus = (val, color = SILICON_THEME.textMain) => {
    statusText.text = String(val);
    statusText.style.fill = color;
  };

  root.setValue = root.setStatus;

  root.setSubtitle = (sub, color = SILICON_THEME.textMuted) => {
    subText.text = String(sub);
    subText.style.fill = color;
  };

  root.tick = () => {};

  return root;
}
