import { BASE_TIMELINE, HARDWARE_EVENTS } from './simulationTimeline.js';

/**
 * Deterministic OS-to-Silicon Simulation Engine.
 * Drives the unified PixiJS hardware stage and Anime.js/DOM inspector in lockstep.
 */
export class SimulationEngine {
  constructor() {
    this.timeline = BASE_TIMELINE;
    this.stepIndex = 0;
    this.isPlaying = false;
    this.speed = 1;
    this.clockCycles = 0;
    this.totalLatencyNs = 0;
    this.wastedCycles = 0;
    this.activeOverride = null;
    this.listeners = new Set();
    this._timer = null;
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  get currentFrame() {
    return this.activeOverride ?? this.timeline[this.stepIndex];
  }

  emit(eventType = 'step') {
    const payload = {
      eventType,
      frame: this.currentFrame,
      stepIndex: this.stepIndex,
      totalSteps: this.timeline.length,
      isPlaying: this.isPlaying,
      speed: this.speed,
      clockCycles: this.clockCycles,
      totalLatencyNs: this.totalLatencyNs,
      wastedCycles: this.wastedCycles,
    };
    for (const fn of this.listeners) fn(payload);
  }

  stepForward() {
    this.activeOverride = null;
    this.stepIndex = (this.stepIndex + 1) % this.timeline.length;
    const f = this.currentFrame;
    this.clockCycles += Math.max(1, Math.round((f.latencyNs || 1) * 3.5));
    this.totalLatencyNs += f.latencyNs || 0;
    this.wastedCycles += f.wastedCycles || 0;
    this.emit('step');
  }

  stepBackward() {
    this.activeOverride = null;
    this.stepIndex = (this.stepIndex - 1 + this.timeline.length) % this.timeline.length;
    this.emit('step');
  }

  jumpToStep(index) {
    this.activeOverride = null;
    this.stepIndex = Math.max(0, Math.min(index, this.timeline.length - 1));
    this.emit('step');
  }

  injectHardwareEvent(key) {
    const evt = HARDWARE_EVENTS[key];
    if (!evt) return;
    this.pause();
    this.activeOverride = evt;
    this.clockCycles += Math.max(1, Math.round((evt.latencyNs || 1) * 3.5));
    this.totalLatencyNs += evt.latencyNs || 0;
    this.wastedCycles += evt.wastedCycles || 0;
    this.emit('interrupt');
  }

  play() {
    if (this.isPlaying) return;
    this.isPlaying = true;
    this.emit('transport');
    this._scheduleNext();
  }

  pause() {
    this.isPlaying = false;
    if (this._timer) {
      clearTimeout(this._timer);
      this._timer = null;
    }
    this.emit('transport');
  }

  togglePlay() {
    if (this.isPlaying) this.pause();
    else this.play();
  }

  setSpeed(speed) {
    this.speed = speed;
    this.emit('transport');
  }

  reset() {
    this.pause();
    this.activeOverride = null;
    this.stepIndex = 0;
    this.clockCycles = 0;
    this.totalLatencyNs = 0;
    this.wastedCycles = 0;
    this.emit('reset');
  }

  _scheduleNext() {
    if (!this.isPlaying) return;
    const delayMs = Math.max(450, Math.round(2400 / this.speed));
    this._timer = setTimeout(() => {
      if (!this.isPlaying) return;
      this.stepForward();
      this._scheduleNext();
    }, delayMs);
  }
}
