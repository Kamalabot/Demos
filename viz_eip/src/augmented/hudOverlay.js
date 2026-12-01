/**
 * @fileoverview Augmented HUD & Telemetry Overlay (`z=50` + Library C HTML Inspector).
 *
 * Combines:
 * 1. In-canvas `z=50` PixiJS Spotlight Leader-Line Callout overlays.
 * 2. Live Library C KPI cards, per-node Sparklines, OpenTelemetry Trace Waterfall,
 *    and Micro-zoom JSON Payload Diff Inspector synced from `TelemetryBus`.
 */

import { Container, Graphics, Text } from 'pixi.js';
import { getCrispTextResolution } from '../core/tokens.js';

export class HudOverlayManager {
  /**
   * @param {Container} hudLayer - `z=50` world plane container.
   * @param {import('../core/tokens.js').THEMES['dark-hud']} theme
   * @param {HTMLElement | null} domInspectorEl - Side-panel inspector container.
   */
  constructor(hudLayer, theme, domInspectorEl) {
    this.hudLayer = hudLayer;
    this.theme = theme;
    this.domInspectorEl = domInspectorEl;
    this.calloutContainer = null;
    this.calloutGfx = null;
    this.calloutText = null;
    this.initCalloutNodes();
  }

  initCalloutNodes() {
    this.calloutContainer = new Container({ label: 'hud:spotlight' });
    this.calloutGfx = new Graphics();
    this.calloutText = new Text({
      text: '',
      resolution: getCrispTextResolution(),
      roundPixels: true,
      style: {
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: 12,
        fill: 0xf8fafc,
        wordWrap: true,
        wordWrapWidth: 250,
      },
    });
    this.calloutContainer.addChild(this.calloutGfx, this.calloutText);
    this.calloutContainer.visible = false;
    this.hudLayer.addChild(this.calloutContainer);
  }

  /**
   * Re-creates spotlight callout nodes safely if destroyed by `clearSceneLayers()`.
   * @param {import('../core/tokens.js').THEMES['dark-hud']} theme
   */
  reattach(theme) {
    this.theme = theme;
    if (!this.calloutContainer || this.calloutContainer.destroyed) {
      this.initCalloutNodes();
      return;
    }
    if (!this.hudLayer.children.includes(this.calloutContainer)) {
      this.hudLayer.addChild(this.calloutContainer);
    }
    this.calloutContainer.visible = false;
  }

  /**
   * Evaluates active timed story callouts from `UnifiedSceneSpec.augmented.callouts`
   * and returns the spotlighted node ID (if any) so FilterEffects can dim peers.
   * @param {any} sceneSpec
   * @param {Map<string, any>} nodeViews
   * @param {number} simTimeMs
   * @returns {string | null}
   */
  updateCallouts(sceneSpec, nodeViews, simTimeMs) {
    const callouts = sceneSpec?.augmented?.callouts ?? [];
    const active = callouts.find((c) => simTimeMs >= c.atMs && simTimeMs <= c.atMs + (c.durationMs ?? 3200));

    if (!active) {
      this.calloutContainer.visible = false;
      return null;
    }

    const view = nodeViews.get(active.targetId);
    if (!view) {
      this.calloutContainer.visible = false;
      return null;
    }

    const nx = view.spec.position.x + view.width / 2;
    const ny = view.spec.position.y;
    const boxX = nx + 36;
    const boxY = Math.max(24, ny - 92);

    const g = this.calloutGfx;
    g.clear();
    // Leader line elbow
    g.moveTo(nx, ny)
      .lineTo(nx + 20, boxY + 26)
      .lineTo(boxX, boxY + 26)
      .stroke({ width: 2, color: this.theme.pipeActive });

    g.roundRect(boxX, boxY, 272, 74, 8)
      .fill(0x0f172a)
      .stroke({ width: 2, color: this.theme.pipeActive });

    this.calloutText.text = active.text;
    this.calloutText.position.set(boxX + 12, boxY + 10);
    this.calloutContainer.visible = true;

    return active.targetId;
  }

  /**
   * Renders live Library C KPIs, Sparklines, and OpenTelemetry Spans into the HUD drawer.
   * @param {import('../engine/simEngine.js').SimEngine} simEngine
   * @param {string} lodTier
   */
  renderDomTelemetry(simEngine, lodTier) {
    if (!this.domInspectorEl) return;

    const stats = simEngine.stats;
    const bindings = simEngine.spec?.augmented?.hudMetrics ?? [];
    const spans = simEngine.telemetry.spans.slice(-6).reverse();

    const metricRowsHtml = bindings
      .map((b) => {
        const { current, history } = simEngine.telemetry.getMetric(b.targetId, b.metric);
        const spark = buildSvgSparkline(history, b.metric === 'lag' || b.metric === 'cpu' ? '#f59e0b' : '#38bdf8');
        return `
          <div class="kpi-row">
            <div>
              <div class="kpi-label">${escapeHtml(b.targetId)} · ${escapeHtml(b.metric.toUpperCase())}</div>
              <div class="kpi-val">${current}</div>
            </div>
            ${spark}
          </div>`;
      })
      .join('');

    const spanHtml = spans
      .map(
        (sp) => `
        <div class="span-row span-${sp.status.toLowerCase()}">
          <span class="span-id">${escapeHtml(sp.traceId)}</span>
          <span class="span-node">${escapeHtml(sp.label)}</span>
          <span class="span-dur">${sp.durationMs}ms</span>
        </div>`
      )
      .join('');

    const microDiffHtml =
      lodTier === 'micro'
        ? `<div class="micro-diff">
             <div class="section-title">MICRO ZOOM · LIVE PAYLOAD DIFF</div>
             <pre>{
  "before": { "empId": "W-904", "xml": "&lt;Dept&gt;FIN&lt;/Dept&gt;" },
  "after":  { "empId": "W-904", "costCenter": "CC-410", "schema": "CANON_V2" }
}</pre>
           </div>`
        : '';

    this.domInspectorEl.innerHTML = `
      <div class="hud-stats-grid">
        <div class="stat-pill"><span>Produced</span><strong>${stats.producedTotal}</strong></div>
        <div class="stat-pill"><span>Completed</span><strong>${stats.completedTotal}</strong></div>
        <div class="stat-pill warn"><span>Retried</span><strong>${stats.retriedTotal}</strong></div>
        <div class="stat-pill err"><span>DLQ</span><strong>${stats.dlqTotal}</strong></div>
      </div>
      <div class="section-title">LIBRARY C · LIVE TELEMETRY BINDINGS</div>
      <div class="kpi-list">${metricRowsHtml || '<div class="muted">No bindings configured</div>'}</div>
      <div class="section-title">OPENTELEMETRY · RECENT SPANS</div>
      <div class="span-list">${spanHtml || '<div class="muted">Awaiting packets...</div>'}</div>
      ${microDiffHtml}
    `;
  }
}

function buildSvgSparkline(values, strokeColor) {
  if (!values || values.length < 2) {
    return '<svg width="88" height="24"></svg>';
  }
  const max = Math.max(1, ...values);
  const min = Math.min(0, ...values);
  const span = Math.max(1, max - min);
  const pts = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * 84 + 2;
      const y = 22 - ((v - min) / span) * 18;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return `<svg width="88" height="24" viewBox="0 0 88 24"><polyline fill="none" stroke="${strokeColor}" stroke-width="1.8" points="${pts}" /></svg>`;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
