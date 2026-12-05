/**
 * @fileoverview Pooled Moving Packet Actor Renderer (`z=40 / 41`) with Distinct Signatures
 * for All 5 Packet Types, Envelope Wrapper, Content Filter Shrink, and Message History.
 */

import { Container, Graphics, Text } from 'pixi.js';
import { getCrispTextResolution } from '../core/tokens.js';
import { samplePolyline } from '../motion/pathEvaluator.js';

export class PacketActorManager {
  /**
   * @param {Container} actorLayer
   * @param {import('./contextPool.js').ContextPool} pool
   * @param {import('../core/tokens.js').THEMES['dark-hud']} theme
   */
  constructor(actorLayer, pool, theme) {
    this.actorLayer = actorLayer;
    this.pool = pool;
    this.theme = theme;
    this.views = new Map();
    this.lodTier = 'meso';
  }

  setLod(tier) {
    this.lodTier = tier;
  }

  clear() {
    for (const view of this.views.values()) {
      view.root.destroy({ children: true });
    }
    this.views.clear();
  }

  sync(packets, channelViews, simTimeMs = 0) {
    const aliveIds = new Set();

    for (const pkt of packets) {
      aliveIds.add(pkt.id);
      const chView = channelViews.get(pkt.channelId);
      if (!chView) continue;

      let view = this.views.get(pkt.id);
      if (!view) {
        view = this.createPacketView(pkt);
        this.views.set(pkt.id, view);
        this.actorLayer.addChild(view.root);
      }

      const pt = samplePolyline(chView.points, Math.min(1, Math.max(0, pkt.progress)));
      view.root.position.set(pt.x, pt.y);

      const baseScale = this.lodTier === 'macro' ? 0.62 : this.lodTier === 'micro' ? 1.18 : 0.94;
      const sx = pkt.isTrimmed ? baseScale * 0.72 : pkt.isBatchMerged ? baseScale * 1.18 : baseScale;
      const sy = pkt.isTrimmed ? baseScale * 0.84 : baseScale;
      view.root.scale.set(sx, sy);
      view.root.alpha = pkt.isGhostWireTap ? 0.48 : pkt.isRejected ? 0.45 : 1.0;

      view.badge.text = this.computeBadgeLabel(pkt);
      this.drawOverlays(view, pkt, simTimeMs);
    }

    for (const [id, view] of this.views.entries()) {
      if (!aliveIds.has(id)) {
        view.root.destroy({ children: true });
        this.views.delete(id);
      }
    }
  }

  computeBadgeLabel(pkt) {
    if (pkt.isPoison) return 'POISON!';
    if (pkt.isClaimTicket) return 'TICKET';
    if (pkt.isBatchMerged) return 'BATCHx3';
    if (pkt.sequence) return pkt.sequence;
    if (pkt.enriched) return `${pkt.correlationId}+`;
    if (pkt.format === 'CANON' || pkt.format === 'SLIM' || pkt.format === 'ACK' || pkt.format === 'DROP' || pkt.format === '4MB_BLOB' || pkt.format === 'LOOKUP') {
      return pkt.format;
    }
    if (pkt.routeKey) return `${pkt.routeKey}:${pkt.correlationId}`;
    return pkt.format ? `${pkt.format}` : pkt.correlationId;
  }

  createPacketView(pkt) {
    const root = new Container({ label: pkt.id });
    const shapeKind = pkt.isPoison ? 'POISON' : pkt.isClaimTicket ? 'CLAIM_TICKET' : pkt.msgType;
    const body = this.pool.acquirePacketGraphic(shapeKind);
    const overlay = new Graphics({ label: 'packet-overlay' });

    const badge = new Text({
      label: 'packet-badge',
      text: this.computeBadgeLabel(pkt),
      resolution: getCrispTextResolution(),
      roundPixels: true,
      style: {
        fontFamily: 'monospace',
        fontSize: 8.5,
        fontWeight: '700',
        fill: 0xffffff,
      },
    });
    badge.anchor.set(0.5);
    badge.position.set(0, 0);

    root.addChild(body, overlay, badge);
    return { root, body, overlay, badge };
  }

  drawOverlays(view, pkt, simTimeMs) {
    const g = view.overlay;
    g.clear();

    // 1. EVENT signature: Expanding concentric amber ripple ring
    if (pkt.msgType === 'EVENT' && !pkt.isPoison && !pkt.isClaimTicket) {
      const phase = ((simTimeMs + pkt.progress * 1000) % 900) / 900;
      const r = 18 + phase * 16;
      g.circle(0, 0, r).stroke({ width: 1.6, color: this.theme.event, alpha: (1 - phase) * 0.75 });
    }

    // 2. DOCUMENT signature: Crisp miniature data lines inside bottom edge
    if (pkt.msgType === 'DOCUMENT' && !pkt.isPoison && !pkt.isClaimTicket) {
      g.moveTo(-16, 10).lineTo(14, 10).stroke({ width: 1.4, color: 0xa7f3d0, alpha: 0.7 });
    }

    // 3. ENVELOPE WRAPPER signature: Outer purple framing brackets [ ]
    if (pkt.isWrapped) {
      g.roundRect(-30, -20, 60, 40, 6).stroke({ width: 2.2, color: this.theme.pipeControl, alpha: 0.95 });
    }

    // 4. TTL Radial Countdown Arc (clean moveTo before arc)
    const ttlFrac = Math.max(0, Math.min(1, pkt.ttlMs / pkt.maxTtlMs));
    if (ttlFrac < 0.97 && ttlFrac > 0.02) {
      const startA = -Math.PI / 2;
      const endA = startA + Math.PI * 2 * ttlFrac;
      const r = 24;
      g.moveTo(Math.cos(startA) * r, Math.sin(startA) * r)
        .arc(0, 0, r, startA, endA)
        .stroke({
          width: 2,
          color: ttlFrac < 0.28 ? this.theme.critical : this.theme.pipeActive,
          alpha: 0.85,
        });
    }

    // 5. Routing Slip stacked itinerary chips
    for (let i = 0; i < Math.min(3, pkt.slip.length); i += 1) {
      g.roundRect(-14, -24 - i * 5, 28, 4, 2).fill(this.theme.pipeControl);
    }

    // 6. Message History hop dots along bottom
    for (let h = 0; h < Math.min(4, pkt.historyCount); h += 1) {
      g.circle(-12 + h * 8, 19, 2.5).fill(this.theme.pipeActive);
    }

    // 7. Poison Pill retry pips
    if (pkt.retries > 0) {
      for (let r = 0; r < pkt.retries; r += 1) {
        g.circle(-10 + r * 10, -21, 3.5).fill(this.theme.critical);
      }
    }

    view.badge.visible = this.lodTier !== 'macro';
  }
}
