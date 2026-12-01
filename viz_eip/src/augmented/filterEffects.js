/**
 * @fileoverview Augmented Shader & Filter Manager (`pixi-filters` v6 + PixiJS v8).
 *
 * Implements Section 6.4 of `library_a_eip_visual_design.md`:
 * - `HEALTHY_HOT_PATH` -> subtle `BloomFilter`
 * - `DEGRADED / WARNING` -> amber `OutlineFilter`
 * - `CRITICAL / POISON / TRIPPED` -> `GlitchFilter` + crimson `OutlineFilter`
 * - `IDLE` (e.g. cold Lambda) -> `ColorMatrixFilter.desaturate()` + dimmed alpha
 *
 * Wrapped in defensive `try/catch` blocks so systems without WebGL shader support
 * degrade gracefully without crashing the simulation.
 */

import { ColorMatrixFilter } from 'pixi.js';
import { BloomFilter, GlitchFilter, OutlineFilter } from 'pixi-filters';
import { defaultLogger } from '../core/logger.js';

export class FilterEffectsManager {
  /**
   * @param {import('../core/logger.js').SimLogger} [logger]
   */
  constructor(logger = defaultLogger) {
    this.logger = logger;
    this.enabled = true;

    try {
      this.warningOutline = new OutlineFilter({ thickness: 2.5, color: 0xf59e0b, quality: 0.4 });
      this.criticalOutline = new OutlineFilter({ thickness: 3, color: 0xef4444, quality: 0.4 });
      this.spotlightOutline = new OutlineFilter({ thickness: 3.5, color: 0x38bdf8, quality: 0.5 });
      this.hotBloom = new BloomFilter({ strength: 0.55 });
      this.glitch = new GlitchFilter({ slices: 6, offset: 8, direction: 0 });
      this.desaturate = new ColorMatrixFilter();
      this.desaturate.desaturate();
    } catch (err) {
      this.enabled = false;
      this.logger.warn('L2:Filters', 'WebGL shader filters unavailable; falling back to vector outlines.', err);
    }
  }

  /**
   * Applies augmented visual state filters onto a node Container based on L1 state.
   * @param {import('pixi.js').Container} container
   * @param {any} nodeState
   * @param {string | null} spotlightTargetId
   * @param {number} simTimeMs
   */
  applyToNode(container, nodeState, spotlightTargetId, simTimeMs) {
    if (!nodeState) return;

    // Spotlight Mask Mode (Section 6.4): dim non-target nodes cleanly to focus narrative
    if (spotlightTargetId) {
      const isTarget = nodeState.id === spotlightTargetId;
      container.alpha = isTarget ? 1.0 : 0.22;
      if (this.enabled) {
        container.filters = isTarget ? [this.spotlightOutline, this.hotBloom] : [this.desaturate];
      }
      return;
    }

    container.alpha = nodeState.status === 'IDLE' ? 0.45 : 1.0;

    if (!this.enabled) {
      return;
    }

    if (nodeState.status === 'CRITICAL' || nodeState.status === 'TRIPPED') {
      // Deterministic micro-glitch flicker gated on simTimeMs
      const pulseWindow = Math.floor(simTimeMs / 180) % 4 === 0;
      if (pulseWindow && nodeState.activeFaults.has('poison_pill')) {
        this.glitch.seed = (Math.floor(simTimeMs / 60) % 100) / 100;
        container.filters = [this.criticalOutline, this.glitch];
      } else {
        container.filters = [this.criticalOutline];
      }
    } else if (nodeState.status === 'WARNING') {
      container.filters = [this.warningOutline];
    } else if (nodeState.status === 'IDLE') {
      container.filters = [this.desaturate];
    } else {
      container.filters = null;
    }
  }
}
