/**
 * @fileoverview Deterministic structured logger for Viz EIP & Architectural Studio.
 *
 * Why a dedicated logger instead of raw console.log?
 * 1. Simulation layers (L1) must NEVER depend on wall-clock timestamps (`Date.now()`).
 *    Instead, log entries record the deterministic simulation clock (`simTimeMs`).
 * 2. Every waiting state, conditional branch, loop milestone, and error boundary
 *    routes through this logger so operators can inspect runtime traces in the UI
 *    or during headless Node test runs.
 */

/** @typedef {'DEBUG' | 'INFO' | 'WARN' | 'ERROR'} LogLevel */

const LEVEL_PRIORITY = {
  DEBUG: 10,
  INFO: 20,
  WARN: 30,
  ERROR: 40,
};

/**
 * Ring-buffered structured logger supporting virtual simulation timestamps.
 */
export class SimLogger {
  /**
   * @param {object} [options]
   * @param {LogLevel} [options.minLevel='INFO'] - Minimum severity emitted.
   * @param {number} [options.maxEntries=400] - Maximum retained entries in ring buffer.
   * @param {boolean} [options.mirrorToConsole=true] - Whether to echo to browser/Node console.
   */
  constructor(options = {}) {
    this.minLevel = options.minLevel ?? 'INFO';
    this.maxEntries = options.maxEntries ?? 400;
    this.mirrorToConsole = options.mirrorToConsole ?? true;
    /** @type {Array<{ simTimeMs: number, level: LogLevel, scope: string, message: string, data?: unknown }>} */
    this.entries = [];
    this.simTimeMs = 0;
    /** @type {Set<(entry: object) => void>} */
    this.listeners = new Set();
  }

  /**
   * Synchronizes the logger's virtual timestamp with the L1 simulation clock.
   * @param {number} simTimeMs - Current deterministic simulation time in milliseconds.
   */
  setSimTime(simTimeMs) {
    this.simTimeMs = Number.isFinite(simTimeMs) ? simTimeMs : 0;
  }

  /**
   * Registers an observer callback for live UI log drawers.
   * @param {(entry: object) => void} listener
   * @returns {() => void} Unsubscribe handle.
   */
  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /**
   * Clears buffered log records (typically invoked on deterministic seek/reset).
   */
  clear() {
    this.entries.length = 0;
  }

  /**
   * Core log writer.
   * @param {LogLevel} level
   * @param {string} scope - Subsystem identifier (e.g. 'L1:SimEngine', 'L2:PixiPool').
   * @param {string} message - Human-readable diagnostic message.
   * @param {unknown} [data] - Optional structured payload.
   */
  log(level, scope, message, data) {
    if (LEVEL_PRIORITY[level] < LEVEL_PRIORITY[this.minLevel]) {
      return;
    }

    const entry = {
      simTimeMs: Math.round(this.simTimeMs * 100) / 100,
      level,
      scope,
      message,
      data,
    };

    // Enforce bounded ring-buffer memory so long-running animations never leak heap.
    if (this.entries.length >= this.maxEntries) {
      this.entries.shift();
    }
    this.entries.push(entry);

    if (this.mirrorToConsole) {
      const prefix = `[t=${entry.simTimeMs.toFixed(1)}ms][${level}][${scope}]`;
      if (level === 'ERROR') {
        console.error(prefix, message, data ?? '');
      } else if (level === 'WARN') {
        console.warn(prefix, message, data ?? '');
      } else {
        console.info(prefix, message, data ?? '');
      }
    }

    for (const listener of this.listeners) {
      try {
        listener(entry);
      } catch (err) {
        console.error('[SimLogger] Listener failed:', err);
      }
    }
  }

  debug(scope, message, data) {
    this.log('DEBUG', scope, message, data);
  }

  info(scope, message, data) {
    this.log('INFO', scope, message, data);
  }

  warn(scope, message, data) {
    this.log('WARN', scope, message, data);
  }

  error(scope, message, data) {
    this.log('ERROR', scope, message, data);
  }
}

export const defaultLogger = new SimLogger({ minLevel: 'INFO', mirrorToConsole: true });
