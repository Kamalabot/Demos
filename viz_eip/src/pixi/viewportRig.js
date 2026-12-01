/**
 * @fileoverview Native PixiJS v8 Pan/Zoom Camera Rig & Macro/Meso/Micro LOD Manager.
 *
 * Replaces external `pixi-viewport` to eliminate PixiJS v8 `_x` ObservablePoint
 * incompatibilities and guarantees rock-solid cursor-centered wheel zooming,
 * pointer-drag panning, smooth damped camera transitions, and `fitBounds()` auto-framing.
 */

import { Container } from 'pixi.js';
import { ZOOM_THRESHOLDS } from '../core/tokens.js';
import { defaultLogger } from '../core/logger.js';

/** @typedef {'macro' | 'meso' | 'micro'} ZoomTier */

export class ViewportRig {
  /**
   * @param {import('pixi.js').Application} app
   * @param {object} [options]
   * @param {HTMLElement} [options.interactionTarget] - Canvas or host element receiving mouse/wheel events.
   * @param {(tier: ZoomTier, scale: number) => void} [options.onLodChange]
   * @param {import('../core/logger.js').SimLogger} [options.logger]
   */
  constructor(app, options = {}) {
    this.app = app;
    this.logger = options.logger ?? defaultLogger;
    this.onLodChange = options.onLodChange ?? (() => {});
    this.currentTier = /** @type {ZoomTier} */ ('meso');

    // World container mounted directly on PixiJS v8 stage
    this.viewport = new Container({ label: 'world:camera_root' });
    this.viewport.sortableChildren = true;
    app.stage.addChild(this.viewport);

    this.minScale = 0.28;
    this.maxScale = 3.2;

    // Smooth camera tween target state (used by applyPreset / focusPoint / fitBounds)
    this.tweenTarget = null;
    this.isDragging = false;
    this.lastPointer = { x: 0, y: 0 };

    this.domTarget = options.interactionTarget ?? app.canvas;
    this.bindDomEvents();
  }

  /**
   * Attaches standard DOM pointer & wheel listeners directly to the Pixi canvas.
   * Works deterministically regardless of PixiJS EventSystem internal changes.
   */
  bindDomEvents() {
    const el = this.domTarget;
    if (!el) return;

    el.style.touchAction = 'none';
    el.style.cursor = 'grab';

    this._onPointerDown = (e) => {
      if (e.button !== 0 && e.button !== 1) return;
      this.isDragging = true;
      this.tweenTarget = null;
      this.lastPointer = { x: e.clientX, y: e.clientY };
      el.style.cursor = 'grabbing';
      if (el.setPointerCapture) {
        try {
          el.setPointerCapture(e.pointerId);
        } catch {
          // Ignore capture errors on synthetic events
        }
      }
    };

    this._onPointerMove = (e) => {
      if (!this.isDragging) return;
      const dx = e.clientX - this.lastPointer.x;
      const dy = e.clientY - this.lastPointer.y;
      this.lastPointer = { x: e.clientX, y: e.clientY };
      this.viewport.x += dx;
      this.viewport.y += dy;
    };

    this._onPointerUp = (e) => {
      if (!this.isDragging) return;
      this.isDragging = false;
      el.style.cursor = 'grab';
      if (el.releasePointerCapture) {
        try {
          el.releasePointerCapture(e.pointerId);
        } catch {
          // Ignore
        }
      }
    };

    this._onWheel = (e) => {
      e.preventDefault();
      this.tweenTarget = null;

      const rect = el.getBoundingClientRect();
      const pointerX = e.clientX - rect.left;
      const pointerY = e.clientY - rect.top;

      const zoomFactor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
      const oldScale = this.viewport.scale.x;
      const newScale = Math.max(this.minScale, Math.min(this.maxScale, oldScale * zoomFactor));
      if (newScale === oldScale) return;

      // Zoom anchored cleanly around the cursor world coordinate
      const worldX = (pointerX - this.viewport.x) / oldScale;
      const worldY = (pointerY - this.viewport.y) / oldScale;

      this.viewport.scale.set(newScale, newScale);
      this.viewport.x = pointerX - worldX * newScale;
      this.viewport.y = pointerY - worldY * newScale;

      this.evaluateLod();
    };

    el.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    el.addEventListener('wheel', this._onWheel, { passive: false });
  }

  /**
   * Advances smooth camera animations each render frame.
   * @param {number} deltaMs
   */
  update(deltaMs) {
    if (!this.tweenTarget) return;

    const lerpAlpha = Math.min(1, deltaMs * 0.012);
    const curScale = this.viewport.scale.x;
    const nextScale = curScale + (this.tweenTarget.scale - curScale) * lerpAlpha;
    const nextX = this.viewport.x + (this.tweenTarget.x - this.viewport.x) * lerpAlpha;
    const nextY = this.viewport.y + (this.tweenTarget.y - this.viewport.y) * lerpAlpha;

    this.viewport.scale.set(nextScale, nextScale);
    this.viewport.position.set(nextX, nextY);
    this.evaluateLod();

    if (
      Math.abs(this.tweenTarget.scale - nextScale) < 0.002 &&
      Math.abs(this.tweenTarget.x - nextX) < 0.5 &&
      Math.abs(this.tweenTarget.y - nextY) < 0.5
    ) {
      this.viewport.scale.set(this.tweenTarget.scale, this.tweenTarget.scale);
      this.viewport.position.set(this.tweenTarget.x, this.tweenTarget.y);
      this.tweenTarget = null;
      this.evaluateLod();
    }
  }

  /**
   * Evaluates scale against Macro/Meso/Micro LOD thresholds.
   */
  evaluateLod() {
    const scale = this.viewport.scale.x;
    /** @type {ZoomTier} */
    let nextTier = 'meso';
    if (scale < ZOOM_THRESHOLDS.MACRO_MAX) {
      nextTier = 'macro';
    } else if (scale > ZOOM_THRESHOLDS.MESO_MAX) {
      nextTier = 'micro';
    }

    if (nextTier !== this.currentTier) {
      this.currentTier = nextTier;
      this.logger.info('L4:Viewport', `LOD tier switched to ${nextTier.toUpperCase()} (scale=${scale.toFixed(2)}x)`);
    }
    this.onLodChange(nextTier, scale);
  }

  /**
   * Automatically fits and centers a world bounding box inside the current canvas dimensions,
   * eliminating wasted empty whitespace on any monitor resolution.
   * @param {{ minX: number, minY: number, maxX: number, maxY: number }} bounds
   * @param {number} [padding=56]
   * @param {boolean} [instant=false]
   */
  fitBounds(bounds, padding = 56, instant = false) {
    const screenW = Math.max(320, this.app.screen.width);
    const screenH = Math.max(240, this.app.screen.height);

    const contentW = Math.max(100, bounds.maxX - bounds.minX);
    const contentH = Math.max(100, bounds.maxY - bounds.minY);

    const fitScale = Math.min(
      (screenW - padding * 2) / contentW,
      (screenH - padding * 2) / contentH
    );
    const clampedScale = Math.max(this.minScale, Math.min(1.35, fitScale));

    const centerX = (bounds.minX + bounds.maxX) / 2;
    const centerY = (bounds.minY + bounds.maxY) / 2;
    const targetX = screenW / 2 - centerX * clampedScale;
    const targetY = screenH / 2 - centerY * clampedScale;

    if (instant) {
      this.tweenTarget = null;
      this.viewport.scale.set(clampedScale, clampedScale);
      this.viewport.position.set(targetX, targetY);
      this.evaluateLod();
    } else {
      this.tweenTarget = { x: targetX, y: targetY, scale: clampedScale };
    }
  }

  /**
   * Moves camera smoothly to a Macro / Meso / Micro preset centered around `worldCenter`.
   * @param {'macro' | 'meso' | 'micro'} preset
   * @param {{ x: number, y: number }} [worldCenter]
   */
  applyPreset(preset, worldCenter = { x: 640, y: 280 }) {
    const screenW = Math.max(320, this.app.screen.width);
    const screenH = Math.max(240, this.app.screen.height);
    const targetScale = preset === 'macro' ? 0.52 : preset === 'micro' ? 1.72 : 0.95;

    this.tweenTarget = {
      scale: targetScale,
      x: screenW / 2 - worldCenter.x * targetScale,
      y: screenH / 2 - worldCenter.y * targetScale,
    };
  }

  destroy() {
    const el = this.domTarget;
    if (el) {
      el.removeEventListener('pointerdown', this._onPointerDown);
      el.removeEventListener('wheel', this._onWheel);
    }
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
  }
}
