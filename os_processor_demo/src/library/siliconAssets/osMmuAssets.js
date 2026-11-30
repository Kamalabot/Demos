import * as PIXI from 'pixi.js';
import { createLabel, createSiliconModule, drawPortNodes, SILICON_THEME } from './primitives.js';

/** 28. MMU: Hardware Translation Bridge (VA Key -> Prism -> PA Frame or #PF Vault Gate) */
export function createMmuUnit(opts = {}) {
  const mod = createSiliconModule({
    title: 'MMU BRIDGE',
    subtitle: 'VA -> PA Translator',
    w: 184,
    h: 78,
    accent: SILICON_THEME.violet,
    pins: { left: 2, right: 2, bottom: 2 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  const arrowTxt = createLabel('VA ══▶ PA', 92, 42, { size: 9.5, color: SILICON_THEME.violet, anchor: 0.5, weight: '700' });
  mod._symbolLayer.addChild(gfx, arrowTxt);

  let state = { va: '0x00401000', pa: '0x1A201000', fault: false, active: false };

  const draw = (t) => {
    gfx.clear();
    const col = state.fault ? SILICON_THEME.rose : SILICON_THEME.violet;
    // Left VA node -> Center translation gate -> Right PA node
    gfx.roundRect(14, 29, 44, 26, 4).fill({ color: SILICON_THEME.bgCell }).stroke({ color: col, width: 1.3 });
    gfx.roundRect(126, 29, 44, 26, 4).fill({ color: SILICON_THEME.bgCell }).stroke({ color: state.fault ? SILICON_THEME.rose : SILICON_THEME.emerald, width: 1.3 });
    if (state.fault) {
      // Red firewall gate slamming shut
      gfx.moveTo(92, 24).lineTo(92, 60).stroke({ color: SILICON_THEME.rose, width: 3.5 });
      gfx.circle(92, 42, 8 + Math.sin(t * 10) * 2).stroke({ color: SILICON_THEME.rose, width: 1.5 });
    } else if (state.active) {
      const px = 58 + ((t * 68) % 68);
      gfx.circle(px, 42, 3).fill({ color: SILICON_THEME.violet });
    }
    drawPortNodes(gfx, { w: 184, h: 78, inPorts: [{ y: 42, color: SILICON_THEME.violet }], outPorts: [{ y: 42, color: state.fault ? SILICON_THEME.rose : SILICON_THEME.emerald }] });
  };

  mod.updateState = (patch = {}) => {
    state = { ...state, ...patch };
    arrowTxt.text = state.fault ? '✖ #PF BLOCK' : 'VA ══▶ PA';
    arrowTxt.style.fill = state.fault ? SILICON_THEME.rose : SILICON_THEME.violet;
    mod.setSubtitle(state.fault ? 'UNMAPPED PAGE!' : `${state.va} -> ${state.pa}`, state.fault ? SILICON_THEME.rose : SILICON_THEME.textMuted);
    mod.setStatus(state.fault ? '#PF' : 'OK', state.fault ? SILICON_THEME.rose : SILICON_THEME.violet);
    mod.setActive(state.active || state.fault, state.fault ? SILICON_THEME.rose : SILICON_THEME.violet);
  };
  mod.tick = (_dt, elapsed) => draw(elapsed);
  draw(0);
  return mod;
}

/** 29. CR3 Page Table Lookup: 2-Column VA -> PA Mapping Matrix */
export function createPageTableLookup(opts = {}) {
  const mod = createSiliconModule({
    title: 'CR3 PAGE TABLE',
    subtitle: 'PID 1 Map (0x0010F000)',
    w: 176,
    h: 74,
    accent: SILICON_THEME.violet,
    pins: { top: 2, bottom: 2 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  mod._symbolLayer.addChild(gfx);
  let state = { pid: 1, cr3: '0x0010F000', active: false };

  const draw = (t) => {
    gfx.clear();
    const row = state.active ? Math.floor(t * 2) % 3 : 0;
    for (let i = 0; i < 3; i++) {
      const y = 26 + i * 10;
      const hit = i === row && state.active;
      gfx.roundRect(14, y, 60, 8, 1.5).fill({ color: hit ? SILICON_THEME.violet : SILICON_THEME.bgCell });
      gfx.moveTo(76, y + 4).lineTo(98, y + 4).stroke({ color: hit ? SILICON_THEME.emerald : SILICON_THEME.borderDim, width: 1.4 });
      gfx.roundRect(100, y, 62, 8, 1.5).fill({ color: hit ? SILICON_THEME.emerald : SILICON_THEME.bgCell });
    }
  };

  mod.updateState = (patch = {}) => {
    state = { ...state, ...patch };
    mod.setSubtitle(`CR3: ${state.cr3} (PID ${state.pid})`);
    mod.setStatus(`P${state.pid}`, SILICON_THEME.violet);
    mod.setActive(state.active);
    draw(0);
  };
  mod.tick = (_dt, elapsed) => draw(elapsed);
  draw(0);
  return mod;
}

/** 30. TLB Cache: Fast Associative Match Grid */
export function createTlbCache(opts = {}) {
  const mod = createSiliconModule({
    title: 'TLB CACHE',
    subtitle: '0-Cycle Page Lookup',
    w: 162,
    h: 66,
    accent: SILICON_THEME.violet,
    pins: { left: 1, right: 1 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  mod._symbolLayer.addChild(gfx);
  let state = { hit: true, active: false };

  const draw = () => {
    gfx.clear();
    const col = state.hit ? SILICON_THEME.violet : SILICON_THEME.rose;
    for (let i = 0; i < 4; i++) {
      gfx.roundRect(16 + i * 33, 28, 28, 16, 3)
        .fill({ color: i === 1 && state.active ? col : SILICON_THEME.bgCell })
        .stroke({ color: col, width: 1 });
    }
  };

  mod.updateState = (patch = {}) => {
    state = { ...state, ...patch };
    mod.setStatus(state.hit ? 'HIT' : 'WALK', state.hit ? SILICON_THEME.violet : SILICON_THEME.rose);
    mod.setActive(state.active, state.hit ? SILICON_THEME.violet : SILICON_THEME.rose);
    draw();
  };
  draw();
  return mod;
}

/** 31. Interrupt Descriptor Table (IDT): Vector Switchboard Laser */
export function createIdtVectorTable(opts = {}) {
  const mod = createSiliconModule({
    title: 'IDT (IDTR)',
    subtitle: '0x20: TimerISR',
    w: 174,
    h: 74,
    accent: SILICON_THEME.amber,
    pins: { left: 2, right: 2 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  const vecs = ['0x0E #PF', '0x20 IRQ', '0x80 SYS'];
  const vecLbls = vecs.map((v, i) => createLabel(v, 18, 26 + i * 10, { size: 7.5, color: SILICON_THEME.textMain }));
  mod._symbolLayer.addChild(gfx, ...vecLbls);

  let isActive = false;
  let activeRow = 1;

  const draw = () => {
    gfx.clear();
    for (let i = 0; i < 3; i++) {
      const y = 26 + i * 10;
      const sel = i === activeRow && isActive;
      gfx.roundRect(14, y, 64, 9, 2).fill({ color: sel ? SILICON_THEME.amber : SILICON_THEME.bgCell, alpha: sel ? 0.35 : 0.85 });
      if (sel) {
        gfx.moveTo(80, y + 4.5).lineTo(156, 40).stroke({ color: SILICON_THEME.amber, width: 2 });
      }
    }
    gfx.circle(156, 40, 5).fill({ color: isActive ? SILICON_THEME.amber : SILICON_THEME.bgCell }).stroke({ color: SILICON_THEME.amber, width: 1.2 });
  };

  mod.updateState = ({ vector = '0x20: TimerISR', active = false } = {}) => {
    isActive = active;
    activeRow = vector.includes('0x0E') ? 0 : vector.includes('0x80') ? 2 : 1;
    mod.setSubtitle(vector);
    mod.setStatus(active ? 'JUMP ISR' : 'ARMED', active ? SILICON_THEME.amber : SILICON_THEME.textMuted);
    mod.setActive(active);
    draw();
  };
  draw();
  return mod;
}

/** 32. APIC Hardware Timer: Radial Countdown Chronometer + IRQ Shockwave */
export function createApicTimer(opts = {}) {
  const mod = createSiliconModule({
    title: 'APIC TIMER',
    subtitle: '4.0 ms Slice',
    w: 162,
    h: 74,
    accent: SILICON_THEME.amber,
    pins: { right: 2 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  const timeTxt = createLabel('4.0', 44, 41, { size: 9.5, color: SILICON_THEME.amber, anchor: 0.5, weight: '700' });
  mod._symbolLayer.addChild(gfx, timeTxt);
  let remaining = 4.0;
  let fired = false;

  const draw = (t) => {
    gfx.clear();
    const cx = 44, cy = 41, r = 15;
    const col = fired ? SILICON_THEME.rose : SILICON_THEME.amber;
    gfx.circle(cx, cy, r).stroke({ color: SILICON_THEME.bgCell, width: 3.5 });
    const frac = Math.max(0.05, remaining / 4.0);
    gfx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac).stroke({ color: col, width: 3.2 });
    if (fired) {
      const wave = 16 + ((t * 30) % 14);
      gfx.circle(cx, cy, wave).stroke({ color: SILICON_THEME.rose, width: 1.5, alpha: 1 - (wave - 16) / 14 });
    }
    drawPortNodes(gfx, { w: 162, h: 74, outPorts: [{ y: 41, color: col }] });
  };

  mod.updateState = ({ remainingMs = 4.0, fired: f = false } = {}) => {
    remaining = remainingMs;
    fired = f || remainingMs <= 0;
    timeTxt.text = fired ? '0!' : remaining.toFixed(1);
    timeTxt.style.fill = fired ? SILICON_THEME.rose : SILICON_THEME.amber;
    mod.setSubtitle(fired ? 'PREEMPT IRQ FIRED!' : `T-Minus ${remaining.toFixed(1)} ms`);
    mod.setStatus(fired ? 'IRQ!' : 'TICK', fired ? SILICON_THEME.rose : SILICON_THEME.amber);
    mod.setActive(fired, fired ? SILICON_THEME.rose : SILICON_THEME.amber);
  };
  mod.tick = (_dt, elapsed) => draw(elapsed);
  draw(0);
  return mod;
}

/** 33. SYSCALL / LSTAR Gate: Dual-Door Ring 3 -> Ring 0 Airlock */
export function createSyscallGate(opts = {}) {
  const mod = createSiliconModule({
    title: 'SYSCALL GATE',
    subtitle: 'LSTAR Entry (Ring 3->0)',
    w: 170,
    h: 72,
    accent: SILICON_THEME.amber,
    pins: { left: 2, right: 2 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  mod._symbolLayer.addChild(gfx);
  let isActive = false;

  const draw = (t) => {
    gfx.clear();
    const open = isActive ? 10 : 1;
    const col = isActive ? SILICON_THEME.amber : SILICON_THEME.borderDim;
    gfx.rect(52, 26, 66, 26).fill({ color: SILICON_THEME.bgDeep }).stroke({ color: col, width: 1.4 });
    // Sliding airlock doors
    gfx.rect(54, 28, 30 - open, 22).fill({ color: SILICON_THEME.bgCell }).stroke({ color: col, width: 1 });
    gfx.rect(86 + open, 28, 30 - open, 22).fill({ color: SILICON_THEME.bgCell }).stroke({ color: col, width: 1 });
    if (isActive) {
      const py = 50 - ((t * 36) % 22);
      gfx.circle(85, py, 3).fill({ color: SILICON_THEME.amber });
    }
    drawPortNodes(gfx, { w: 170, h: 72, inPorts: [{ y: 39, color: SILICON_THEME.cyan }], outPorts: [{ y: 39, color: SILICON_THEME.amber }] });
  };

  mod.updateState = ({ call = 'sys_write', active = false } = {}) => {
    isActive = active;
    mod.setSubtitle(active ? `OPEN -> ${call}` : 'LSTAR Airlock Armed');
    mod.setStatus(active ? 'OPEN' : 'LOCK', active ? SILICON_THEME.amber : SILICON_THEME.textMuted);
    mod.setActive(active);
  };
  mod.tick = (_dt, elapsed) => draw(elapsed);
  draw(0);
  return mod;
}

/** 34. IRQ Interrupt Line: Oscilloscope Voltage Wire with Jagged Spike */
export function createInterruptLineIrq(opts = {}) {
  const mod = createSiliconModule({
    title: 'IRQ WIRE',
    subtitle: '0.0V Quiet',
    w: 162,
    h: 64,
    accent: SILICON_THEME.rose,
    pins: { left: 1, right: 1 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  mod._symbolLayer.addChild(gfx);
  let asserted = false;

  const draw = (t) => {
    gfx.clear();
    const col = asserted ? SILICON_THEME.rose : SILICON_THEME.slate;
    gfx.moveTo(12, 36);
    if (asserted) {
      const jitter = Math.sin(t * 30) * 3;
      gfx.lineTo(42, 36).lineTo(52, 24 + jitter).lineTo(64, 44 - jitter).lineTo(76, 23).lineTo(88, 36).lineTo(150, 36);
    } else {
      gfx.lineTo(150, 36);
    }
    gfx.stroke({ color: col, width: asserted ? 2.4 : 1.6 });
  };

  mod.updateState = ({ asserted: a = false, source = 'APIC' } = {}) => {
    asserted = a;
    mod.setSubtitle(a ? `SPIKE! (${source})` : '0.0V Quiet');
    mod.setStatus(a ? '1.0V!' : '0.0V', a ? SILICON_THEME.rose : SILICON_THEME.slate);
    mod.setActive(a, SILICON_THEME.rose);
  };
  mod.tick = (_dt, elapsed) => draw(elapsed);
  draw(0);
  return mod;
}

/** 35. Context Switch Frame: Stacked Saved Register Cards */
export function createContextSwitchFrame(opts = {}) {
  const mod = createSiliconModule({
    title: 'CTX FRAME',
    subtitle: 'Kernel Stack Snapshot',
    w: 174,
    h: 72,
    accent: SILICON_THEME.amber,
    pins: { top: 2, bottom: 2 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  mod._symbolLayer.addChild(gfx);
  let saving = false;

  const draw = (t) => {
    gfx.clear();
    const col = saving ? SILICON_THEME.amber : SILICON_THEME.borderDim;
    const offset = saving ? Math.sin(t * 6) * 2 : 0;
    for (let i = 0; i < 3; i++) {
      gfx.roundRect(22 + i * 6, 27 + i * 7 + offset, 120, 10, 2)
        .fill({ color: SILICON_THEME.bgCell })
        .stroke({ color: col, width: 1.2 });
    }
  };

  mod.updateState = ({ saving: s = false, pid = 1 } = {}) => {
    saving = s;
    mod.setSubtitle(s ? `Saving PID ${pid} RIP/RSP...` : `PID ${pid} Context Ready`);
    mod.setStatus(s ? 'PUSH' : 'IDLE', s ? SILICON_THEME.amber : SILICON_THEME.textMuted);
    mod.setActive(s);
  };
  mod.tick = (_dt, elapsed) => draw(elapsed);
  draw(0);
  return mod;
}
