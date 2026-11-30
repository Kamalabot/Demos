import { animate } from 'animejs';

/**
 * Augmented-UI + Anime.js v4 Live Hardware Inspector & Telemetry HUD.
 */
export class InspectorHud {
  constructor() {
    this.els = {
      phaseBadge: document.getElementById('hud-phase'),
      title: document.getElementById('hud-title'),
      narration: document.getElementById('hud-narration'),
      bridge: document.getElementById('hud-bridge'),
      cycles: document.getElementById('stat-cycles'),
      latency: document.getElementById('stat-latency'),
      wasted: document.getElementById('stat-wasted'),
      cpl: document.getElementById('reg-cpl'),
      pc: document.getElementById('reg-pc'),
      ir: document.getElementById('reg-ir'),
      eax: document.getElementById('reg-eax'),
      cr3: document.getElementById('reg-cr3'),
      opcodeBin: document.getElementById('opcode-bin'),
      cmosGrid: document.getElementById('cmos-grid'),
      eventLog: document.getElementById('event-log'),
      playBtn: document.getElementById('btn-play'),
      timelineDots: document.getElementById('timeline-dots'),
    };
    this._counters = { cycles: 0, latency: 0, wasted: 0 };
  }

  renderTimelineDots(timeline, onJump) {
    this.els.timelineDots.innerHTML = '';
    timeline.forEach((step, idx) => {
      const btn = document.createElement('button');
      btn.className = 'step-pill';
      btn.textContent = `${idx + 1}. ${step.phase}`;
      btn.title = step.title;
      btn.addEventListener('click', () => onJump(idx));
      this.els.timelineDots.appendChild(btn);
    });
  }

  update(payload) {
    const { frame, stepIndex, isPlaying, clockCycles, totalLatencyNs, wastedCycles } = payload;

    this.els.playBtn.textContent = isPlaying ? '❚❚ Pause' : '▶ Run';
    this.els.phaseBadge.textContent = frame.phase;
    this.els.title.textContent = frame.title;
    this.els.narration.textContent = frame.narration;
    this.els.bridge.textContent = frame.layerBridge;

    // Highlight active timeline pill
    [...this.els.timelineDots.children].forEach((el, idx) => {
      el.classList.toggle('active', idx === stepIndex && payload.eventType !== 'interrupt');
    });

    // Smooth Anime.js counter rollups
    animate(this._counters, {
      cycles: clockCycles,
      latency: totalLatencyNs,
      wasted: wastedCycles,
      duration: 380,
      ease: 'outQuad',
      onUpdate: () => {
        this.els.cycles.textContent = Math.round(this._counters.cycles).toLocaleString();
        this.els.latency.textContent = `${this._counters.latency.toFixed(1)} ns`;
        this.els.wasted.textContent = Math.round(this._counters.wasted).toLocaleString();
      },
    });

    // Register updates with subtle flash
    const isKernel = (frame.cpl ?? 3) === 0;
    this.els.cpl.textContent = isKernel ? 'RING 0 (KERNEL)' : 'RING 3 (USER)';
    this.els.cpl.className = `reg-val ${isKernel ? 'amber' : 'cyan'}`;
    this.els.pc.textContent = frame.pc || '0x00401000';
    this.els.ir.textContent = `${frame.bytes || ''} (${frame.mnemonic || ''})`;
    this.els.eax.textContent = `0x${Number(frame.eax ?? 0).toString(16).toUpperCase().padStart(8, '0')} (${frame.eax ?? 0})`;
    this.els.cr3.textContent = frame.cr3 || '0x0010F000';

    // Binary breakdown of opcode bytes
    const bin = (frame.bytes || '83 C0 01')
      .split(' ')
      .map((hex) => {
        const val = parseInt(hex, 16);
        return Number.isNaN(val) ? hex : `${hex}:${val.toString(2).padStart(8, '0')}`;
      })
      .join('  ');
    this.els.opcodeBin.textContent = bin;

    // CMOS 3-Bit Full-Adder grid
    if (frame.cmos) {
      const c = frame.cmos;
      this.els.cmosGrid.innerHTML = [0, 1, 2].map((bit) => `
        <div class="cmos-row ${c.latched ? 'latched' : ''}">
          <span>Bit ${bit}</span>
          <span>A=${c.a[bit]}V</span>
          <span>B=${c.b[bit]}V</span>
          <span>Cin=${c.cin[bit]}</span>
          <span class="sum">Sum=${c.sum[bit]}</span>
          <span>Cout=${c.cout[bit]}</span>
        </div>
      `).join('');
    }

    // Append to chronological hardware event log
    const entry = document.createElement('div');
    entry.className = `log-item ${payload.eventType === 'interrupt' ? 'alert' : ''}`;
    entry.innerHTML = `<span class="log-tag">[${frame.phase}]</span> ${frame.layerBridge}`;
    this.els.eventLog.prepend(entry);
    while (this.els.eventLog.children.length > 18) {
      this.els.eventLog.lastChild.remove();
    }
  }

  showModuleInfo({ key, desc }) {
    const entry = document.createElement('div');
    entry.className = 'log-item inspect';
    entry.innerHTML = `<span class="log-tag">[INSPECT ${key}]</span> ${desc}`;
    this.els.eventLog.prepend(entry);
  }
}
