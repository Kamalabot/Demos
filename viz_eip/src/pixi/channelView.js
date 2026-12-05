/**
 * @fileoverview Channel Conduit Renderer (`z=20 / 21 / 22`) with Crisp High-DPI Labels.
 */

import { Container, Graphics, Text } from 'pixi.js';
import { getCrispTextResolution } from '../core/tokens.js';
import { samplePolyline } from '../motion/pathEvaluator.js';

export class ChannelView {
  /**
   * @param {object} channelSpec
   * @param {{ x: number, y: number }} fromPt
   * @param {{ x: number, y: number }} toPt
   * @param {import('../core/tokens.js').THEMES['dark-hud']} theme
   */
  constructor(channelSpec, fromPt, toPt, theme) {
    this.spec = channelSpec;
    this.theme = theme;
    this.container = new Container({ label: `ch:${channelSpec.id}` });

    this.points = this.computeOrthogonalPoints(fromPt, toPt, channelSpec.channelType);
    this.pipeGraphic = new Graphics({ label: 'channel-pipe' });
    this.chevronGraphic = new Graphics({ label: 'flow-chevrons' });
    this.notchesGraphic = new Graphics({ label: 'guaranteed-notches' });

    this.container.addChild(this.pipeGraphic, this.notchesGraphic, this.chevronGraphic);

    if (channelSpec.datatype) {
      const mid = samplePolyline(this.points, 0.5);
      const badgeBg = new Graphics()
        .roundRect(mid.x - 24, mid.y - 10, 48, 20, 5)
        .fill(theme.nodeHeader)
        .stroke({ width: 1.2, color: theme.pipeActive });
      const badgeTxt = new Text({
        text: channelSpec.datatype,
        resolution: getCrispTextResolution(),
        roundPixels: true,
        style: { fontFamily: 'monospace', fontSize: 10, fill: theme.textPrimary, fontWeight: '700' },
      });
      badgeTxt.anchor.set(0.5);
      badgeTxt.position.set(mid.x, mid.y);
      this.container.addChild(badgeBg, badgeTxt);
    }

    this.drawBasePipe();
  }

  computeOrthogonalPoints(a, b, channelType) {
    if (channelType === 'return_reply') {
      const dropY = Math.max(a.y, b.y) + 42;
      return [
        { x: a.x, y: a.y },
        { x: a.x, y: dropY },
        { x: b.x, y: dropY },
        { x: b.x, y: b.y },
      ];
    }

    if (channelType === 'control_bus') {
      const railY = Math.min(a.y, b.y) - 34;
      return [
        { x: a.x, y: a.y },
        { x: a.x, y: railY },
        { x: b.x, y: railY },
        { x: b.x, y: b.y },
      ];
    }

    if (Math.abs(a.y - b.y) < 4) {
      return [
        { x: a.x, y: a.y },
        { x: b.x, y: b.y },
      ];
    }

    const midX = a.x + (b.x - a.x) * 0.5;
    return [
      { x: a.x, y: a.y },
      { x: midX, y: a.y },
      { x: midX, y: b.y },
      { x: b.x, y: b.y },
    ];
  }

  drawBasePipe() {
    const g = this.pipeGraphic;
    g.clear();

    const type = this.spec.channelType;
    const strokeColor =
      type === 'dlq'
        ? this.theme.pipeError
        : type === 'control_bus'
          ? this.theme.pipeControl
          : type === 'return_reply'
            ? this.theme.pipeReturn
            : this.theme.pipeBase;

    const width = type === 'pub_sub' ? 5 : type === 'control_bus' ? 2 : 3.5;

    if (type === 'dlq' || type === 'control_bus' || type === 'return_reply') {
      this.drawDashedPolyline(g, this.points, 8, 6, { width, color: strokeColor, alpha: 0.9 });
    } else {
      // Subtle outer glow rail + solid core pipe
      g.moveTo(this.points[0].x, this.points[0].y);
      for (let i = 1; i < this.points.length; i += 1) {
        g.lineTo(this.points[i].x, this.points[i].y);
      }
      g.stroke({ width: width + 4, color: strokeColor, alpha: 0.14, cap: 'round', join: 'round' });

      g.moveTo(this.points[0].x, this.points[0].y);
      for (let i = 1; i < this.points.length; i += 1) {
        g.lineTo(this.points[i].x, this.points[i].y);
      }
      g.stroke({ width, color: strokeColor, alpha: 0.9, cap: 'round', join: 'round' });
    }

    this.notchesGraphic.clear();
    if (type === 'guaranteed') {
      for (let t = 0.2; t <= 0.8; t += 0.2) {
        const p = samplePolyline(this.points, t);
        this.notchesGraphic
          .roundRect(p.x - 4, p.y - 7, 8, 14, 2)
          .fill(this.theme.nodeFill)
          .stroke({ width: 1.5, color: this.theme.healthy });
      }
    }
  }

  drawDashedPolyline(g, pts, dashLen, gapLen, strokeStyle) {
    for (let i = 0; i < pts.length - 1; i += 1) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const dx = p1.x - p0.x;
      const dy = p1.y - p0.y;
      const segLen = Math.hypot(dx, dy);
      if (segLen < 1) continue;

      const ux = dx / segLen;
      const uy = dy / segLen;
      let cursor = 0;
      while (cursor < segLen) {
        const end = Math.min(segLen, cursor + dashLen);
        g.moveTo(p0.x + ux * cursor, p0.y + uy * cursor)
          .lineTo(p0.x + ux * end, p0.y + uy * end)
          .stroke(strokeStyle);
        cursor += dashLen + gapLen;
      }
    }
  }

  update(simTimeMs, channelState) {
    const cg = this.chevronGraphic;
    cg.clear();

    const isBackpressure = Boolean(channelState?.backpressureActive);
    const chevronColor = isBackpressure
      ? this.theme.critical
      : this.spec.channelType === 'dlq'
        ? this.theme.pipeError
        : this.theme.pipeActive;

    const speed = isBackpressure ? -0.00055 : 0.00045;
    const phase = ((simTimeMs * speed) % 1 + 1) % 1;

    for (let k = 0; k < 3; k += 1) {
      const t = (phase + k / 3) % 1;
      const sample = samplePolyline(this.points, t);
      const dir = isBackpressure ? sample.angle + Math.PI : sample.angle;
      const cos = Math.cos(dir);
      const sin = Math.sin(dir);
      const size = 5;

      const tipX = sample.x + cos * size;
      const tipY = sample.y + sin * size;
      const leftX = sample.x - cos * size - sin * size;
      const leftY = sample.y - sin * size + cos * size;
      const rightX = sample.x - cos * size + sin * size;
      const rightY = sample.y - sin * size - cos * size;

      cg.moveTo(leftX, leftY)
        .lineTo(tipX, tipY)
        .lineTo(rightX, rightY)
        .stroke({ width: 2, color: chevronColor, alpha: 0.95 });
    }
  }
}
