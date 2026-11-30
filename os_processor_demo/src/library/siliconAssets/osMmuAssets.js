import * as PIXI from 'pixi.js';
import { createLabel, createSiliconModule, drawPortNodes, SILICON_THEME } from './primitives.js';

/** 28. MMU: TLB Fast-Path + 4-Level Page Table Walk (PML4 -> PDPT -> PD -> PT) */
export function createMmuUnit(opts = {}) {
  const mod = createSiliconModule({
    title: 'MMU + TLB WALK',
    subtitle: 'PML4 -> PDPT -> PD -> PT',
    w: 196,
    h: 82,
    accent: SILICON_THEME.violet,
    pins: { left: 2, right: 2, bottom: 2 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  const levels = ['PML4', 'PDPT', 'PD', 'PT'];
  const lvlLbls = levels.map((l, i) => createLabel(l, 29 + i * 42, 41, { size: 7, color: SILICON_THEME.textMain, anchor: 0.5, weight: '700' }));
  const tlbLbl = createLabel('TLB:FAST', 100, 26, { size: 7, color: SILICON_THEME.emerald, anchor: 0.5, weight: '700' });
  mod._symbolLayer.addChild(gfx, tlbLbl, ...lvlLbls);

  let state = { va: '0x00401000', pa: '0x1A201000', tlbHit: true, pagePresent: true, fault: false, active: false };

  const draw = (t) => {
    gfx.clear();
    const isFault = state.fault || !state.pagePresent;
    const walkIdx = isFault ? 3 : Math.floor(t * 5) % 4;
    levels.forEach((_, i) => {
      const x = 12 + i * 42;
      const bad = isFault && i === 3;
      const lit = state.active && (i <= walkIdx || state.tlbHit);
      const col = bad ? SILICON_THEME.rose : lit ? SILICON_THEME.violet : SILICON_THEME.borderDim;
      gfx.roundRect(x, 34, 34, 15, 2.5).fill({ color: bad ? SILICON_THEME.rose : SILICON_THEME.bgCell, alpha: bad ? 0.35 : 0.9 }).stroke({ color: col, width: 1.2 });
      if (i < 3) gfx.moveTo(x + 34, 41).lineTo(x + 42, 41).stroke({ color: col, width: 1.3 });
    });
    drawPortNodes(gfx, { w: 196, h: 82, inPorts: [{ y: 41, color: SILICON_THEME.violet }], outPorts: [{ y: 41, color: isFault ? SILICON_THEME.rose : SILICON_THEME.emerald }] });
  };

  mod.updateState = (patch = {}) => {
    state = { ...state, ...patch };
    const isFault = state.fault || !state.pagePresent;
    tlbLbl.text = isFault ? 'P=0 FAULT (#PF)' : state.tlbHit ? 'TLB HIT (0 cyc)' : '4-LVL WALK';
    tlbLbl.style.fill = isFault ? SILICON_THEME.rose : state.tlbHit ? SILICON_THEME.emerald : SILICON_THEME.amber;
    mod.setSubtitle(isFault ? 'Present=0 -> #PF!' : `${state.va} -> ${state.pa}`, isFault ? SILICON_THEME.rose : SILICON_THEME.textMuted);
    mod.setStatus(isFault ? '#PF P=0' : 'OK', isFault ? SILICON_THEME.rose : SILICON_THEME.violet);
    mod.setActive(state.active || isFault, isFault ? SILICON_THEME.rose : SILICON_THEME.violet);
  };
  mod.tick = (_dt, elapsed) => draw(elapsed);
  draw(0);
  return mod;
}

/** 29. CR3 Page Table Lookup */
export function createPageTableLookup(opts = {}) {
  const mod = createSiliconModule({
    title: 'CR3 PAGE TABLE',
    subtitle: 'PID 1 Map (0x0010F000)',
    w: 186,
    h: 76,
    accent: SILICON_THEME.violet,
    pins: { top: 2, bottom: 2 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  mod._symbolLayer.addChild(gfx);
  let state = { pid: 1, cr3: '0x0010F000', pagePresent: true, active: false };

  const draw = (t) => {
    gfx.clear();
    const row = state.active ? Math.floor(t * 2) % 3 : 0;
    for (let i = 0; i < 3; i++) {
      const y = 26 + i * 10;
      const isBad = !state.pagePresent && i === 2;
      const hit = i === row && state.active;
      gfx.roundRect(14, y, 64, 8, 1.5).fill({ color: isBad ? SILICON_THEME.rose : hit ? SILICON_THEME.violet : SILICON_THEME.bgCell });
      gfx.moveTo(80, y + 4).lineTo(104, y + 4).stroke({ color: isBad ? SILICON_THEME.rose : hit ? SILICON_THEME.emerald : SILICON_THEME.borderDim, width: 1.4 });
      gfx.roundRect(106, y, 66, 8, 1.5).fill({ color: isBad ? SILICON_THEME.rose : hit ? SILICON_THEME.emerald : SILICON_THEME.bgCell });
    }
  };

  mod.updateState = (patch = {}) => {
    state = { ...state, ...patch };
    mod.setSubtitle(!state.pagePresent ? 'PTE Present=0 -> #PF!' : `CR3: ${state.cr3} (PID ${state.pid})`, !state.pagePresent ? SILICON_THEME.rose : SILICON_THEME.textMuted);
    mod.setStatus(!state.pagePresent ? 'P=0' : `P${state.pid}`, !state.pagePresent ? SILICON_THEME.rose : SILICON_THEME.violet);
    mod.setActive(state.active || !state.pagePresent, !state.pagePresent ? SILICON_THEME.rose : SILICON_THEME.violet);
    draw(0);
  };
  mod.tick = (_dt, elapsed) => draw(elapsed);
  draw(0);
  return mod;
}

/** 30. TLB Cache */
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

/** 31. IDT: 256-Row Indexed Vector Table (0x00..0xFF) outputting Kernel RIP pointer */
export function createIdtVectorTable(opts = {}) {
  const mod = createSiliconModule({
    title: 'IDT [0x00..FF]',
    subtitle: '0x20 -> 0xFFFF800050',
    w: 186,
    h: 82,
    accent: SILICON_THEME.amber,
    pins: { left: 2, right: 2 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  const vecs = ['0x00 DIV', '0x0E #PF', '0x20 IRQ0', '0xFF SPUR'];
  const vecLbls = vecs.map((v, i) => createLabel(v, 14, 24 + i * 9.5, { size: 7, color: SILICON_THEME.textMain }));
  const ripLbl = createLabel('RIP→', 142, 34, { size: 7.5, color: SILICON_THEME.amber, anchor: 0.5, weight: '700' });
  mod._symbolLayer.addChild(gfx, ...vecLbls, ripLbl);

  let isActive = false;
  let activeRow = 2;

  const draw = () => {
    gfx.clear();
    for (let i = 0; i < 4; i++) {
      const y = 24 + i * 9.5;
      const sel = i === activeRow && isActive;
      gfx.roundRect(10, y, 66, 8.5, 1.5).fill({ color: sel ? SILICON_THEME.amber : SILICON_THEME.bgCell, alpha: sel ? 0.35 : 0.85 });
      if (sel) {
        gfx.moveTo(78, y + 4).lineTo(122, 42).stroke({ color: SILICON_THEME.amber, width: 2 });
      }
    }
    gfx.roundRect(122, 29, 54, 26, 3).fill({ color: SILICON_THEME.bgCell }).stroke({ color: isActive ? SILICON_THEME.amber : SILICON_THEME.borderDim, width: 1.3 });
    drawPortNodes(gfx, { w: 186, h: 82, outPorts: [{ y: 42, color: SILICON_THEME.amber }] });
  };

  mod.updateState = ({ vector = '0x20', handlerRip = '0xFFFF800050', active = false } = {}) => {
    isActive = active;
    activeRow = vector.includes('0x0E') ? 1 : vector.includes('0x00') ? 0 : vector.includes('0xFF') ? 3 : 2;
    ripLbl.text = active ? `RIP:\n${handlerRip.slice(-6)}` : 'RIP→\nISR';
    mod.setSubtitle(`${vector} -> ${handlerRip}`);
    mod.setStatus(active ? 'JUMP RIP' : '256 VEC', active ? SILICON_THEME.amber : SILICON_THEME.textMuted);
    mod.setActive(active);
    draw();
  };
  draw();
  return mod;
}

/** 32. APIC Timer: Radial Countdown Arc + Rising-Edge Voltage Spike (IRQ 0) at 0.0ms */
export function createApicTimer(opts = {}) {
  const mod = createSiliconModule({
    title: 'APIC TIMER',
    subtitle: '4.0 ms Slice',
    w: 170,
    h: 78,
    accent: SILICON_THEME.amber,
    pins: { right: 2 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  const timeTxt = createLabel('4.0', 36, 42, { size: 9.5, color: SILICON_THEME.amber, anchor: 0.5, weight: '700' });
  const irqBadge = createLabel('IRQ 0 ↑', 118, 42, { size: 8.5, color: SILICON_THEME.slate, anchor: 0.5, weight: '700' });
  mod._symbolLayer.addChild(gfx, timeTxt, irqBadge);
  let remaining = 4.0;
  let fired = false;

  const draw = (t) => {
    gfx.clear();
    const cx = 36, cy = 42, r = 15;
    const col = fired ? SILICON_THEME.rose : SILICON_THEME.amber;
    gfx.circle(cx, cy, r).stroke({ color: SILICON_THEME.bgCell, width: 3.5 });
    const frac = Math.max(0.05, remaining / 4.0);
    gfx.beginPath();
    gfx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
    gfx.stroke({ color: col, width: 3.2 });
    // Rising-edge IRQ 0 spike indicator shooting toward IDT
    gfx.roundRect(78, 32, 78, 20, 3).fill({ color: SILICON_THEME.bgCell }).stroke({ color: fired ? SILICON_THEME.rose : SILICON_THEME.borderDim, width: 1.2 });
    if (fired) {
      const wave = 16 + ((t * 30) % 12);
      gfx.circle(cx, cy, wave).stroke({ color: SILICON_THEME.rose, width: 1.4, alpha: 1 - (wave - 16) / 12 });
    }
    drawPortNodes(gfx, { w: 170, h: 78, outPorts: [{ y: 42, color: col }] });
  };

  mod.updateState = ({ remainingMs = 4.0, fired: f = false } = {}) => {
    remaining = remainingMs;
    fired = f || remainingMs <= 0;
    timeTxt.text = fired ? '0!' : remaining.toFixed(1);
    timeTxt.style.fill = fired ? SILICON_THEME.rose : SILICON_THEME.amber;
    irqBadge.text = fired ? 'IRQ 0 ↑!' : 'IRQ 0 (0V)';
    irqBadge.style.fill = fired ? SILICON_THEME.rose : SILICON_THEME.slate;
    mod.setSubtitle(fired ? 'RISING EDGE IRQ 0 -> IDT!' : `T-Minus ${remaining.toFixed(1)} ms`);
    mod.setStatus(fired ? 'IRQ 0' : 'TICK', fired ? SILICON_THEME.rose : SILICON_THEME.amber);
    mod.setActive(fired, fired ? SILICON_THEME.rose : SILICON_THEME.amber);
  };
  mod.tick = (_dt, elapsed) => draw(elapsed);
  draw(0);
  return mod;
}

/** 33. SYSCALL Gate: Airlock Valve + RAX=1 (sys_write) Register Check Badge */
export function createSyscallGate(opts = {}) {
  const mod = createSiliconModule({
    title: 'SYSCALL GATE',
    subtitle: 'RAX=1 -> sys_write (0F 05)',
    w: 178,
    h: 76,
    accent: SILICON_THEME.amber,
    pins: { left: 2, right: 2 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  const raxBadge = createLabel('RAX=1\nRDI=1', 34, 41, { size: 7.5, color: SILICON_THEME.cyan, anchor: 0.5, weight: '700' });
  mod._symbolLayer.addChild(gfx, raxBadge);
  let isActive = false;

  const draw = (t) => {
    gfx.clear();
    const open = isActive ? 10 : 1;
    const col = isActive ? SILICON_THEME.amber : SILICON_THEME.borderDim;
    // Register check badge on left
    gfx.roundRect(10, 27, 48, 28, 3).fill({ color: SILICON_THEME.bgCell }).stroke({ color: isActive ? SILICON_THEME.emerald : SILICON_THEME.borderDim, width: 1.2 });
    // One-way airlock doors on right
    gfx.rect(68, 27, 94, 28).fill({ color: SILICON_THEME.bgDeep }).stroke({ color: col, width: 1.4 });
    gfx.rect(70, 29, 44 - open, 24).fill({ color: SILICON_THEME.bgCell }).stroke({ color: col, width: 1 });
    gfx.rect(116 + open, 29, 44 - open, 24).fill({ color: SILICON_THEME.bgCell }).stroke({ color: col, width: 1 });
    if (isActive) {
      const px = 68 + ((t * 58) % 94);
      gfx.circle(px, 41, 3).fill({ color: SILICON_THEME.amber });
    }
    drawPortNodes(gfx, { w: 178, h: 76, inPorts: [{ y: 41, color: SILICON_THEME.cyan }], outPorts: [{ y: 41, color: SILICON_THEME.amber }] });
  };

  mod.updateState = ({ rax = 1, call = 'sys_write', active = false } = {}) => {
    isActive = active;
    raxBadge.text = `RAX=${rax}\nOK`;
    raxBadge.style.fill = active ? SILICON_THEME.emerald : SILICON_THEME.cyan;
    mod.setSubtitle(active ? `RAX=${rax} VERIFIED -> ${call}` : 'LSTAR Airlock (0F 05)');
    mod.setStatus(active ? 'OPEN' : 'LOCK', active ? SILICON_THEME.amber : SILICON_THEME.textMuted);
    mod.setActive(active);
  };
  mod.tick = (_dt, elapsed) => draw(elapsed);
  draw(0);
  return mod;
}

/** 34. IRQ Interrupt Line */
export function createInterruptLineIrq(opts = {}) {
  const mod = createSiliconModule({
    title: 'IRQ 0 WIRE',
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

  mod.updateState = ({ asserted: a = false, source = 'IRQ 0' } = {}) => {
    asserted = a;
    mod.setSubtitle(a ? `SPIKE! (${source})` : '0.0V Quiet');
    mod.setStatus(a ? '1.0V!' : '0.0V', a ? SILICON_THEME.rose : SILICON_THEME.slate);
    mod.setActive(a, SILICON_THEME.rose);
  };
  mod.tick = (_dt, elapsed) => draw(elapsed);
  draw(0);
  return mod;
}

/** 35. Context Switch Frame */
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
