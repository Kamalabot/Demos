/**
 * @fileoverview Shared PixiJS v8 `GraphicsContext` Geometry Pool.
 *
 * PixiJS v8 Seasoned Pattern (Section 8.1):
 * Instead of allocating and tessellating fresh vector paths for every moving packet
 * or port socket, we pre-build immutable `GraphicsContext` instances per theme.
 * Hundreds of `new Graphics(sharedContext)` instances share the exact same GPU
 * vertex/index buffers, keeping draw overhead minimal at 60 FPS.
 */

import { Graphics, GraphicsContext } from 'pixi.js';
import { GEOMETRY_SPECS, PORT_COLORS } from '../core/tokens.js';

export class ContextPool {
  /**
   * @param {import('../core/tokens.js').THEMES['dark-hud']} theme
   */
  constructor(theme) {
    this.theme = theme;
    /** @type {Record<string, GraphicsContext>} */
    this.packets = {};
    /** @type {Record<string, GraphicsContext>} */
    this.ports = {};
    /** @type {Graphics[]} */
    this.freePacketContainers = [];

    this.buildContexts(theme);
  }

  /**
   * Rebuilds shared GraphicsContexts whenever the user toggles Dark-HUD <-> Light-Print.
   * @param {import('../core/tokens.js').THEMES['dark-hud']} theme
   */
  buildContexts(theme) {
    this.theme = theme;
    const { width: w, height: h } = GEOMETRY_SPECS.PACKET;

    // 1. Packet Type Silhouettes (Section 3.2)
    this.packets.COMMAND = new GraphicsContext()
      .poly([0, 0, w - 8, 0, w, h / 2, w - 8, h, 0, h])
      .fill(theme.command)
      .stroke({ width: 2, color: 0x93c5fd });

    this.packets.DOCUMENT = new GraphicsContext()
      .roundRect(0, 0, w, h, 4)
      .fill(theme.document)
      .stroke({ width: 2, color: 0x6ee7b7 })
      .poly([w - 10, 0, w, 10, w - 10, 10])
      .fill(0x064e3b);

    this.packets.EVENT = new GraphicsContext()
      .poly([8, 0, w - 8, 0, w, h / 2, w - 8, h, 8, h, 0, h / 2])
      .fill(theme.event)
      .stroke({ width: 2, color: 0xfde68a });

    this.packets.CLAIM_TICKET = new GraphicsContext()
      .roundRect(6, 4, w - 12, h - 8, 6)
      .fill(0x6366f1)
      .stroke({ width: 2, color: 0xc7d2fe });

    this.packets.POISON = new GraphicsContext()
      .poly([0, 4, 10, 0, 24, 4, 38, 0, w, 6, w - 4, h / 2, w, h - 4, 34, h, 18, h - 4, 4, h, 0, h / 2])
      .fill(0x991b1b)
      .stroke({ width: 2.5, color: 0xfef08a });

    // 2. Standardized Port Sockets (Section 3.1)
    const r = GEOMETRY_SPECS.PORT_RADIUS;
    for (const [role, color] of Object.entries(PORT_COLORS)) {
      this.ports[role] = new GraphicsContext()
        .circle(0, 0, r)
        .fill(theme.nodeFill)
        .stroke({ width: 2.5, color });
    }
  }

  /**
   * Creates a pooled `Graphics` wrapper referencing a shared Packet `GraphicsContext`.
   * @param {'COMMAND' | 'DOCUMENT' | 'EVENT' | 'CLAIM_TICKET' | 'POISON'} kind
   * @returns {Graphics}
   */
  acquirePacketGraphic(kind) {
    const ctx = this.packets[kind] ?? this.packets.EVENT;
    const g = new Graphics({ context: ctx, label: `packet-${String(kind).toLowerCase()}` });
    g.pivot.set(GEOMETRY_SPECS.PACKET.pivotX, GEOMETRY_SPECS.PACKET.pivotY);
    return g;
  }

  /**
   * Creates a port socket `Graphics` backed by a shared port `GraphicsContext`.
   * @param {'IN' | 'OUT' | 'ERR' | 'SIDE_IO' | 'CTRL'} role
   * @returns {Graphics}
   */
  createPortGraphic(role) {
    const ctx = this.ports[role] ?? this.ports.OUT;
    return new Graphics({ context: ctx, label: `port-${String(role).toLowerCase()}` });
  }
}
