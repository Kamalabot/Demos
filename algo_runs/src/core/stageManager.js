import Two from 'two.js';
import * as PIXI from 'pixi.js';

/**
 * Unified dual-engine lifecycle manager (Two.js + PixiJS v8) paired with
 * the live Side Data Structure Visualizer (`DsSideVisualizer`).
 */
export class StageManager {
  constructor({ twoEl, pixiEl, statusEl, dsVisualizer = null }) {
    this.twoEl = twoEl;
    this.pixiEl = pixiEl;
    this.statusEl = statusEl;
    this.dsVisualizer = dsVisualizer;

    this.two = null;
    this.pixi = null;
    this.activePattern = null;
    this.activeVisualizer = null;
    this.steps = [];
    this.stepIdx = 0;
    this.playing = true;
    this.speed = 1.0;
    this.timerId = null;
    this.mountToken = 0;
  }

  setStatus(text) {
    if (this.statusEl) {
      this.statusEl.textContent = text;
    }
  }

  async mountPattern(pattern, params, visualizerFn) {
    const token = ++this.mountToken;
    this.teardown();

    this.activePattern = pattern;
    this.speed = params.speed ?? 1.0;
    this.playing = true;
    this.dsVisualizer?.setMode(pattern.dsType, pattern.name);

    if (pattern.engine === 'two') {
      this.pixiEl.classList.add('hidden');
      this.twoEl.classList.remove('hidden');

      const w = Math.max(460, (this.twoEl.clientWidth || 820) - 245);
      const h = Math.max(320, this.twoEl.clientHeight || 460);
      this.two = new Two({ width: w, height: h, type: Two.Types.svg, autostart: true }).appendTo(this.twoEl);
      this.activeVisualizer = visualizerFn({
        engine: 'two',
        two: this.two,
        width: w,
        height: h,
        pattern,
        params,
        setStatus: (msg) => this.setStatus(msg),
      });
    } else {
      this.twoEl.classList.add('hidden');
      this.pixiEl.classList.remove('hidden');

      const app = new PIXI.Application();
      await app.init({
        resizeTo: this.pixiEl,
        backgroundAlpha: 0,
        antialias: true,
        autoDensity: true,
        resolution: Math.min(2, window.devicePixelRatio || 1),
      });

      if (token !== this.mountToken) {
        app.destroy(true, { children: true });
        return;
      }

      this.pixiEl.appendChild(app.canvas);
      this.pixi = app;
      // Reserve right 245px on stage for the live Side Data Structure object panel
      const w = Math.max(460, (app.screen.width || 820) - 245);
      const h = Math.max(320, app.screen.height || 460);

      this.activeVisualizer = visualizerFn({
        engine: 'pixi',
        app,
        stage: app.stage,
        width: w,
        height: h,
        pattern,
        params,
        setStatus: (msg) => this.setStatus(msg),
      });
    }

    this.steps = this.activeVisualizer?.steps || [];
    this.stepIdx = 0;
    if (this.steps.length > 0) {
      this.activeVisualizer.render(this.steps[0], 0);
      this.dsVisualizer?.syncFromStep(pattern, this.steps[0], 0);
      this.setStatus(this.steps[0].status || `${pattern.name} — Step 1/${this.steps.length}`);
    }
    this._scheduleNext();
  }

  togglePlay() {
    this.playing = !this.playing;
    if (this.playing) {
      this._scheduleNext();
    } else if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  stepForward() {
    if (!this.activeVisualizer || this.steps.length === 0) return;
    this.stepIdx = (this.stepIdx + 1) % this.steps.length;
    const step = this.steps[this.stepIdx];
    this.activeVisualizer.render(step, this.stepIdx);
    this.dsVisualizer?.syncFromStep(this.activePattern, step, this.stepIdx);
    this.setStatus(`[Step ${this.stepIdx + 1}/${this.steps.length}] ${step.status}`);
  }

  reset() {
    if (!this.activeVisualizer || this.steps.length === 0) return;
    this.stepIdx = 0;
    const step = this.steps[0];
    this.activeVisualizer.render(step, 0);
    this.dsVisualizer?.syncFromStep(this.activePattern, step, 0);
    this.setStatus(`[Step 1/${this.steps.length}] ${step.status}`);
  }

  setSpeed(newSpeed) {
    this.speed = Math.max(0.2, newSpeed);
  }

  _scheduleNext() {
    if (this.timerId) clearTimeout(this.timerId);
    if (!this.playing || this.steps.length <= 1) return;
    const delayMs = Math.round(1300 / this.speed);
    this.timerId = setTimeout(() => {
      if (!this.playing) return;
      this.stepForward();
      this._scheduleNext();
    }, delayMs);
  }

  teardown() {
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
    if (this.activeVisualizer?.destroy) {
      this.activeVisualizer.destroy();
    }
    this.activeVisualizer = null;

    if (this.two) {
      this.two.pause();
      this.two.clear();
      this.two = null;
    }
    this.twoEl.innerHTML = '';

    if (this.pixi) {
      this.pixi.destroy(true, { children: true });
      this.pixi = null;
    }
    this.pixiEl.innerHTML = '';
  }
}
