/**
 * @fileoverview Normalized Telemetry & OpenTelemetry Trace Event Bus (L1 -> z=50 HUD).
 *
 * Bridges the pure L1 Simulation Engine with Library C KPI counters, live sparklines,
 * and OpenTelemetry distributed trace waterfall overlays without coupling L1 to DOM/Pixi.
 */

export class TelemetryBus {
  /**
   * @param {number} [historyLimit=60] - Number of samples retained per node metric sparkline.
   */
  constructor(historyLimit = 60) {
    this.historyLimit = historyLimit;
    /** @type {Map<string, Record<string, number[]>>} */
    this.metricSeries = new Map();
    /** @type {Array<{
     *   traceId: string,
     *   spanId: string,
     *   nodeId: string,
     *   label: string,
     *   startMs: number,
     *   durationMs: number,
     *   status: 'OK' | 'WARN' | 'ERROR'
     * }>} */
    this.spans = [];
    /** @type {Set<(snapshot: object) => void>} */
    this.subscribers = new Set();
  }

  /**
   * Clears all buffered telemetry series and spans (invoked on seek/reset).
   */
  reset() {
    this.metricSeries.clear();
    this.spans.length = 0;
  }

  /**
   * Records a numeric metric sample for a primitive/EIP node.
   * @param {string} nodeId
   * @param {string} metricName - e.g. 'cpu', 'heap', 'lag', 'rps', 'p99', 'dlq_count'
   * @param {number} value
   */
  recordMetric(nodeId, metricName, value) {
    let nodeMap = this.metricSeries.get(nodeId);
    if (!nodeMap) {
      nodeMap = {};
      this.metricSeries.set(nodeId, nodeMap);
    }
    if (!nodeMap[metricName]) {
      nodeMap[metricName] = [];
    }
    const series = nodeMap[metricName];
    series.push(Math.round(value * 100) / 100);
    if (series.length > this.historyLimit) {
      series.shift();
    }
  }

  /**
   * Returns the latest value and sparkline history for a node metric.
   * @param {string} nodeId
   * @param {string} metricName
   * @returns {{ current: number, history: number[] }}
   */
  getMetric(nodeId, metricName) {
    const history = this.metricSeries.get(nodeId)?.[metricName] ?? [];
    const current = history.length > 0 ? history[history.length - 1] : 0;
    return { current, history };
  }

  /**
   * Records an OpenTelemetry span hop emitted via Wire Tap / Message History.
   * @param {{
   *   traceId: string,
   *   spanId: string,
   *   nodeId: string,
   *   label: string,
   *   startMs: number,
   *   durationMs: number,
   *   status: 'OK' | 'WARN' | 'ERROR'
   * }} span
   */
  recordSpan(span) {
    this.spans.push(span);
    if (this.spans.length > 48) {
      this.spans.shift();
    }
  }

  /**
   * Subscribes UI/HUD listeners to frame telemetry snapshots.
   * @param {(bus: TelemetryBus) => void} listener
   * @returns {() => void}
   */
  subscribe(listener) {
    this.subscribers.add(listener);
    return () => this.subscribers.delete(listener);
  }

  /**
   * Notifies HUD subscribers after a tick batch completes.
   */
  flush() {
    for (const listener of this.subscribers) {
      try {
        listener(this);
      } catch (err) {
        console.error('[TelemetryBus] Subscriber error:', err);
      }
    }
  }
}
