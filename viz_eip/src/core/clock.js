/**
 * @fileoverview Fixed-Timestep Virtual Clock & Deterministic Anime.js v4 Bridge.
 *
 * Implements Section 2.3 & Section 8.3 of the design specification:
 * - Disables Anime.js v4's internal RAF loop (`engine.useDefaultMainLoop = false`)
 *   so PixiJS v8's ticker and L1 simulation share ONE deterministic clock.
 * - Uses a fixed-timestep accumulator (`FIXED_DT_MS = 1000 / 60`) to guarantee
 *   identical queue math, retry counts, and packet trajectories regardless of
 *   monitor refresh rate (60Hz vs 144Hz) or tab throttling.
 * - Supports instant scrubbing (`seek(targetMs)`) by resetting L1 state and
 *   fast-forwarding in fixed `FIXED_DT_MS` steps while silently syncing Anime.js
 *   timelines via `timeline.seek(elapsedMs, true)`.
 */

import { engine } from 'animejs';
import { defaultLogger } from './logger.js';

export const FIXED_DT_MS = 1000 / 60;
export const MAX_FRAME_DELTA_MS = 100;

export class VirtualClock {
  /**
   * @param {object} options
   * @param {(dtMs: number, simTimeMs: number) => void} options.onFixedTick - Invoked once per 16.6667ms quantum.
   * @param {() => void} options.onReset - Invoked before deterministic fast-forward during seek().
   * @param {(simTimeMs: number) => void} [options.onRenderSync] - Invoked once per rendered frame after physics steps.
   * @param {import('./logger.js').SimLogger} [options.logger]
   */
  constructor(options) {
    this.onFixedTick = options.onFixedTick;
    this.onReset = options.onReset;
    this.onRenderSync = options.onRenderSync ?? (() => {});
    this.logger = options.logger ?? defaultLogger;

    this.elapsedMs = 0;
    this.accumulatorMs = 0;
    // Calm default playback speed (0.5x) so packet flow & internal mechanisms stay readable
    this.timeScale = 0.5;
    this.paused = false;

    /** @type {Set<import('animejs').Timeline>} */
    this.timelines = new Set();

    // Take deterministic ownership of Anime.js v4 global engine loop.
    try {
      engine.useDefaultMainLoop = false;
      engine.pauseOnDocumentHidden = true;
    } catch (err) {
      this.logger.warn('L4:Clock', 'Could not configure Anime.js engine flags; continuing with manual seek.', err);
    }
  }

  /**
   * Registers an Anime.js v4 timeline so the clock seeks it deterministically.
   * @param {import('animejs').Timeline} timeline
   */
  registerTimeline(timeline) {
    if (timeline) {
      this.timelines.add(timeline);
    }
  }

  /**
   * Clears all registered timelines (e.g. when switching reference blueprints).
   */
  clearTimelines() {
    this.timelines.clear();
  }

  /**
   * Adjusts playback rate (e.g. `0.25` during Micro-zoom inspection per Section 2.4).
   * @param {number} scale
   */
  setTimeScale(scale) {
    const clamped = Math.max(0.05, Math.min(4.0, scale));
    if (clamped !== this.timeScale) {
      this.timeScale = clamped;
      this.logger.info('L4:Clock', `TimeScale updated to ${clamped.toFixed(2)}x`);
    }
  }

  /**
   * Pauses or resumes simulation stepping.
   * @param {boolean} isPaused
   */
  setPaused(isPaused) {
    this.paused = Boolean(isPaused);
    this.logger.info('L4:Clock', this.paused ? 'Simulation paused (waiting state).' : 'Simulation resumed.');
  }

  /**
   * Advances simulation by a frame delta reported from PixiJS v8 Ticker (`time.deltaMS`).
   * @param {number} rawDeltaMs
   */
  advanceFrame(rawDeltaMs) {
    if (this.paused) {
      this.syncTimelines(true);
      this.onRenderSync(this.elapsedMs);
      return;
    }

    // Clamp huge frame spikes (e.g. debugger pause or tab switch) to preserve stability.
    const scaledDelta = Math.min(Math.max(0, rawDeltaMs), MAX_FRAME_DELTA_MS) * this.timeScale;
    this.accumulatorMs += scaledDelta;

    while (this.accumulatorMs >= FIXED_DT_MS) {
      this.elapsedMs += FIXED_DT_MS;
      this.logger.setSimTime(this.elapsedMs);
      this.onFixedTick(FIXED_DT_MS, this.elapsedMs);
      this.accumulatorMs -= FIXED_DT_MS;
    }

    this.syncTimelines(false);
    this.onRenderSync(this.elapsedMs);
  }

  /**
   * Deterministically scrubs the entire simulation and Anime.js timelines to `targetMs`.
   * Always resets L1 state and replays fixed quanta so state at timestamp `t` is exact.
   * @param {number} targetMs
   */
  seek(targetMs) {
    const clampedTarget = Math.max(0, Number.isFinite(targetMs) ? targetMs : 0);
    this.logger.info('L4:Clock', `Seeking deterministically to ${clampedTarget.toFixed(1)}ms`);

    this.elapsedMs = 0;
    this.accumulatorMs = 0;
    this.logger.setSimTime(0);
    this.onReset();

    const steps = Math.floor(clampedTarget / FIXED_DT_MS);
    for (let i = 0; i < steps; i += 1) {
      this.elapsedMs += FIXED_DT_MS;
      this.logger.setSimTime(this.elapsedMs);
      this.onFixedTick(FIXED_DT_MS, this.elapsedMs);
    }

    this.syncTimelines(true);
    this.onRenderSync(this.elapsedMs);
  }

  /**
   * Synchronizes all registered Anime.js v4 timelines to `elapsedMs`.
   * Uses `muteCallbacks = true` when scrubbing so audio/analytics cues don't misfire.
   * @param {boolean} muteCallbacks
   */
  syncTimelines(muteCallbacks) {
    for (const tl of this.timelines) {
      try {
        if (typeof tl.seek === 'function') {
          const duration = typeof tl.duration === 'number' && tl.duration > 0 ? tl.duration : 1;
          const timeInLoop = this.elapsedMs % duration;
          tl.seek(timeInLoop, muteCallbacks);
        }
      } catch (err) {
        this.logger.error('L3:AnimeBridge', 'Failed seeking Anime.js timeline.', err);
      }
    }
  }
}
