/**
 * @fileoverview Standalone EIP Node Renderer (`@viz-eip`) with Crisp High-DPI Typography
 * & Complete Hohpe & Woolf GregorGram Glyph Coverage.
 */

import { Container, Graphics, Text } from 'pixi.js';
import { GEOMETRY_SPECS, getCrispTextResolution } from '../core/tokens.js';
import { EIP_CATALOG } from '../core/eipCatalog.js';

export { EIP_CATALOG };

const CATEGORY_ACCENT = {
  'Integration Styles': 0x64748b,
  'Root Concepts': 0x38bdf8,
  Channels: 0xf59e0b,
  Construction: 0x3b82f6,
  Routing: 0x06b6d4,
  Transformation: 0x10b981,
  Endpoints: 0x8b5cf6,
  Management: 0xa855f7,
};

export class EipNodeView {
  /**
   * @param {any} specNode
   * @param {import('./contextPool.js').ContextPool} pool
   * @param {import('../core/tokens.js').THEMES['dark-hud']} theme
   */
  constructor(specNode, pool, theme) {
    this.spec = specNode;
    this.pool = pool;
    this.theme = theme;
    this.catalogMeta = EIP_CATALOG[specNode.pattern] ?? EIP_CATALOG.message_router;

    const dims = this.catalogMeta.size === 'chamber' ? GEOMETRY_SPECS.EIP_CHAMBER : GEOMETRY_SPECS.EIP_SQUARE;
    this.width = dims.width;
    this.height = dims.height;

    this.container = new Container({ label: `eip:${specNode.id}` });
    this.container.position.set(specNode.position.x, specNode.position.y);

    this.chassis = new Graphics({ label: 'chassis' });
    this.glyph = new Graphics({ label: 'gregorgram-glyph' });
    this.dynamicOverlay = new Graphics({ label: 'dynamic-telemetry' });
    this.mesoContainer = new Container({ label: 'lod-meso' });
    this.microContainer = new Container({ label: 'lod-micro', visible: false });

    this.container.addChild(this.chassis, this.glyph, this.dynamicOverlay, this.mesoContainer, this.microContainer);

    this.countText = new Text({
      label: 'counter-badge',
      text: '0',
      resolution: getCrispTextResolution(),
      roundPixels: true,
      style: { fontFamily: 'monospace', fontSize: 9.5, fontWeight: '700', fill: 0xffffff },
    });
    this.countText.anchor.set(0.5);

    this.drawChassis();
    this.drawGregorGramGlyph();
    this.buildLabels();
    this.buildPorts();
  }

  getPortWorldPosition(portName = 'IN') {
    const x0 = this.spec.position.x;
    const y0 = this.spec.position.y;
    const norm = String(portName).toUpperCase();

    if (norm === 'IN' || norm.startsWith('IN')) {
      return { x: x0, y: y0 + this.height * 0.5 };
    }
    if (norm === 'ERR' || norm === 'DLQ') {
      return { x: x0 + this.width * 0.78, y: y0 + this.height };
    }
    if (norm === 'SIDE_IO') {
      return { x: x0 + this.width * 0.42, y: y0 + this.height };
    }
    if (norm === 'CTRL') {
      return { x: x0 + this.width * 0.5, y: y0 };
    }
    const match = norm.match(/^OUT_(\d+)$/);
    if (match) {
      const idx = Number(match[1]);
      return { x: x0 + this.width, y: y0 + 44 + idx * GEOMETRY_SPECS.PORT_VERTICAL_SPACING };
    }
    return { x: x0 + this.width, y: y0 + this.height * 0.5 };
  }

  drawChassis() {
    const g = this.chassis;
    const accent = CATEGORY_ACCENT[this.catalogMeta.category] ?? this.theme.pipeActive;
    g.clear();

    // Soft grounded drop shadow
    g.roundRect(3, 5, this.width, this.height, 13).fill({ color: 0x000000, alpha: 0.35 });

    // Main body + crisp outer border
    g.roundRect(0, 0, this.width, this.height, 12)
      .fill(this.theme.nodeFill)
      .stroke({ width: 2, color: this.theme.nodeStroke });

    // Top EIP Header Band + 3px Category Accent Bar
    g.roundRect(1, 1, this.width - 2, 26, 10).fill(this.theme.nodeHeader);
    g.roundRect(12, 1, this.width - 24, 3, 2).fill(accent);
  }

  /**
   * Renders crisp Hohpe & Woolf GregorGram vector symbols for every glyph family.
   */
  drawGregorGramGlyph() {
    const g = this.glyph;
    g.clear();
    const cx = this.width / 2;
    const cy = this.height / 2 + 6;
    const accent = CATEGORY_ACCENT[this.catalogMeta.category] ?? this.theme.pipeActive;
    const stroke = { width: 2.2, color: accent, cap: 'round', join: 'round' };

    switch (this.catalogMeta.glyph) {
      case 'split':
        g.moveTo(cx - 28, cy).lineTo(cx - 6, cy).stroke(stroke);
        g.moveTo(cx - 6, cy).lineTo(cx + 26, cy - 18).stroke(stroke);
        g.moveTo(cx - 6, cy).lineTo(cx + 26, cy).stroke(stroke);
        g.moveTo(cx - 6, cy).lineTo(cx + 26, cy + 18).stroke(stroke);
        g.circle(cx - 6, cy, 4).fill(accent);
        break;
      case 'grid':
        for (let row = 0; row < 2; row += 1) {
          for (let col = 0; col < 3; col += 1) {
            g.roundRect(cx - 36 + col * 26, cy - 18 + row * 22, 20, 16, 3)
              .fill(this.theme.nodeHeader)
              .stroke({ width: 1.5, color: accent });
          }
        }
        break;
      case 'router':
        g.poly([cx, cy - 22, cx + 26, cy, cx, cy + 22, cx - 26, cy])
          .fill(this.theme.nodeHeader)
          .stroke(stroke);
        g.circle(cx, cy, 5).fill(this.theme.warning);
        break;
      case 'filter':
        g.poly([cx - 22, cy - 18, cx + 22, cy - 18, cx + 6, cy + 4, cx + 6, cy + 20, cx - 6, cy + 20, cx - 6, cy + 4])
          .fill(this.theme.nodeHeader)
          .stroke(stroke);
        break;
      case 'prism':
        g.poly([cx, cy - 22, cx + 24, cy + 18, cx - 24, cy + 18]).fill(this.theme.nodeHeader).stroke(stroke);
        g.moveTo(cx - 28, cy + 2).lineTo(cx - 8, cy + 2).stroke({ width: 2, color: this.theme.command });
        g.moveTo(cx + 8, cy + 2).lineTo(cx + 28, cy + 2).stroke({ width: 2, color: this.theme.document });
        break;
      case 'eye':
        g.ellipse(cx, cy, 26, 13).fill(this.theme.nodeHeader).stroke(stroke);
        g.circle(cx, cy, 6).fill(accent);
        break;
      case 'dlq':
        g.roundRect(cx - 24, cy - 18, 48, 36, 6).fill(0x450a0a).stroke({ width: 2, color: this.theme.critical });
        g.moveTo(cx - 12, cy - 8).lineTo(cx + 12, cy + 8).stroke({ width: 2.5, color: this.theme.critical });
        g.moveTo(cx + 12, cy - 8).lineTo(cx - 12, cy + 8).stroke({ width: 2.5, color: this.theme.critical });
        break;
      case 'enrich':
      case 'ticket':
        g.roundRect(cx - 22, cy - 14, 44, 24, 5).fill(this.theme.nodeHeader).stroke(stroke);
        g.moveTo(cx, cy + 10).lineTo(cx, cy + 24).stroke({ width: 2, color: this.theme.warning });
        g.circle(cx, cy - 2, 4).fill(this.theme.warning);
        break;
      case 'fanout':
      case 'bus':
        g.moveTo(cx - 32, cy).lineTo(cx + 32, cy).stroke(stroke);
        for (const ox of [-18, 0, 18]) {
          g.moveTo(cx + ox, cy).lineTo(cx + ox, cy + 16).stroke(stroke);
          g.circle(cx + ox, cy + 18, 3).fill(accent);
        }
        break;
      case 'track':
        for (let i = 0; i < 4; i += 1) {
          g.roundRect(cx - 36 + i * 19, cy - 12, 15, 24, 3).fill(this.theme.nodeHeader).stroke(stroke);
        }
        break;
      case 'shield':
      case 'lock':
        g.poly([cx, cy - 20, cx + 18, cy - 12, cx + 14, cy + 10, cx, cy + 22, cx - 14, cy + 10, cx - 18, cy - 12])
          .fill(this.theme.nodeHeader)
          .stroke(stroke);
        break;
      case 'clock':
        g.circle(cx, cy, 19).fill(this.theme.nodeHeader).stroke(stroke);
        g.moveTo(cx, cy).lineTo(cx, cy - 10).stroke(stroke);
        g.moveTo(cx, cy).lineTo(cx + 8, cy + 4).stroke(stroke);
        break;
      case 'spark':
        g.poly([cx + 4, cy - 20, cx - 10, cy + 2, cx, cy + 2, cx - 4, cy + 20, cx + 12, cy - 2, cx + 2, cy - 2])
          .fill(accent);
        break;
      case 'store':
        g.ellipse(cx, cy - 12, 22, 7).fill(this.theme.nodeHeader).stroke(stroke);
        g.rect(cx - 22, cy - 12, 44, 24).fill(this.theme.nodeHeader);
        g.moveTo(cx - 22, cy - 12).lineTo(cx - 22, cy + 12).stroke(stroke);
        g.moveTo(cx + 22, cy - 12).lineTo(cx + 22, cy + 12).stroke(stroke);
        g.ellipse(cx, cy + 12, 22, 7).fill(this.theme.nodeHeader).stroke(stroke);
        break;
      default:
        g.roundRect(cx - 22, cy - 15, 44, 30, 6).fill(this.theme.nodeHeader).stroke(stroke);
        g.moveTo(cx - 12, cy).lineTo(cx + 12, cy).stroke(stroke);
        break;
    }
  }

  buildLabels() {
    const res = getCrispTextResolution();
    const title = new Text({
      label: 'title-label',
      text: this.spec.label ?? this.catalogMeta.label,
      resolution: res,
      roundPixels: true,
      style: { fontFamily: 'Inter, system-ui, sans-serif', fontSize: 11.5, fontWeight: '700', fill: this.theme.textPrimary },
    });
    title.anchor.set(0.5, 0.5);
    title.position.set(this.width / 2, 15);

    const catTag = new Text({
      label: 'category-label',
      text: `EIP · ${this.catalogMeta.category}`,
      resolution: res,
      roundPixels: true,
      style: { fontFamily: 'monospace', fontSize: 9.5, fill: this.theme.textSecondary },
    });
    catTag.anchor.set(0.5, 0.5);
    catTag.position.set(this.width / 2, this.height - 12);

    this.countText.position.set(this.width - 20, 40);
    this.mesoContainer.addChild(title, catTag, this.countText);

    if (this.spec.rule) {
      const ruleTxt = new Text({
        label: 'rule-label',
        text: this.spec.rule,
        resolution: res,
        roundPixels: true,
        style: { fontFamily: 'monospace', fontSize: 9.5, fill: this.theme.warning },
      });
      ruleTxt.anchor.set(0.5, 0.5);
      ruleTxt.position.set(this.width / 2, this.height - 26);
      this.microContainer.addChild(ruleTxt);
    }
  }

  buildPorts() {
    const ports = this.spec.ports ?? { in: ['IN'], out: ['OUT'] };
    const placePort = (name, role) => {
      const world = this.getPortWorldPosition(name);
      const socket = this.pool.createPortGraphic(role);
      socket.position.set(world.x - this.spec.position.x, world.y - this.spec.position.y);
      this.container.addChild(socket);
    };

    for (const p of ports.in ?? []) placePort(p, 'IN');
    for (const p of ports.out ?? []) placePort(p, 'OUT');
    if (ports.err) placePort(ports.err, 'ERR');
    if (ports.sideIo) placePort(ports.sideIo, 'SIDE_IO');
    if (ports.ctrl) placePort(ports.ctrl, 'CTRL');
  }

  setLod(tier) {
    this.mesoContainer.visible = tier !== 'macro';
    this.microContainer.visible = tier === 'micro';
  }

  update(nodeState) {
    const dg = this.dynamicOverlay;
    dg.clear();
    if (!nodeState) return;

    const pattern = this.spec.pattern;
    const countVal =
      pattern === 'dlq'
        ? nodeState.dlqCount
        : pattern === 'idempotent_receiver'
          ? nodeState.duplicateDrops
          : pattern === 'message_filter' || pattern === 'selective_consumer'
            ? nodeState.rejectedCount
            : nodeState.processedCount;

    this.countText.text = String(countVal ?? 0);

    // Count pill backdrop (red for DLQ/Drops, amber for Duplicate drops, slate otherwise)
    const pillColor =
      (pattern === 'dlq' && nodeState.dlqCount > 0) ||
      ((pattern === 'message_filter' || pattern === 'selective_consumer') && nodeState.rejectedCount > 0)
        ? this.theme.critical
        : pattern === 'idempotent_receiver' && nodeState.duplicateDrops > 0
          ? this.theme.warning
          : this.theme.nodeHeader;
    dg.roundRect(this.width - 34, 32, 28, 16, 4).fill(pillColor);

    // 1. Aggregator / Resequencer live buffer slot illumination
    if ((pattern === 'aggregator' || pattern === 'resequencer') && nodeState.aggregatorBuffer) {
      const activeSlots = Math.min(6, nodeState.aggregatorBuffer.size);
      const cx = this.width / 2;
      const cy = this.height / 2 + 6;
      for (let idx = 0; idx < activeSlots; idx += 1) {
        const row = Math.floor(idx / 3);
        const col = idx % 3;
        dg.roundRect(cx - 34 + col * 26, cy - 16 + row * 22, 16, 12, 2).fill(this.theme.warning);
      }
    }

    // 2. Transactional Client / Guaranteed Delivery 3-slot atomic TX holding bar
    if ((pattern === 'transactional_client' || pattern === 'guaranteed_delivery') && nodeState.txBuffer) {
      for (let t = 0; t < 3; t += 1) {
        const filled = t < nodeState.txBuffer.length;
        dg.roundRect(14 + t * 34, this.height - 34, 28, 10, 3)
          .fill(filled ? this.theme.warning : this.theme.nodeHeader)
          .stroke({ width: 1, color: this.theme.pipeBase });
      }
    }

    // 3. Durable Subscriber offline bookmark buffer + status indicator
    if (pattern === 'durable_subscriber') {
      const dots = Math.min(5, nodeState.durableBuffer?.length ?? 0);
      for (let d = 0; d < dots; d += 1) {
        dg.circle(18 + d * 14, this.height - 28, 4.5).fill(this.theme.warning);
      }
      if (nodeState.isOffline) {
        dg.roundRect(8, 32, 54, 15, 4).fill(this.theme.critical);
      }
    }

    // 4. Polling Consumer animated radar sweep arm
    if (pattern === 'polling_consumer') {
      const cx = this.width / 2;
      const cy = this.height / 2 + 6;
      const ang = nodeState.pollPhase ?? 0;
      dg.moveTo(cx, cy)
        .lineTo(cx + Math.cos(ang) * 18, cy + Math.sin(ang) * 18)
        .stroke({ width: 2.5, color: this.theme.warning, cap: 'round' });
    }

    // 5. Idempotent Receiver seen-IDs indicator chips
    if (pattern === 'idempotent_receiver' && nodeState.seenIds) {
      const n = Math.min(4, nodeState.seenIds.length);
      for (let i = 0; i < n; i += 1) {
        dg.roundRect(12 + i * 24, this.height - 34, 18, 8, 2).fill(this.theme.healthy);
      }
    }

    // 6. Dynamic Router / Control Bus / Detour active branch LED
    if (pattern === 'dynamic_router' || pattern === 'control_bus' || pattern === 'detour') {
      const isTop = (nodeState.activeBranchIdx ?? 0) === 0;
      dg.circle(this.width - 14, isTop ? 44 : 70, 5).fill(this.theme.pipeControl);
    }
  }
}
