import * as PIXI from 'pixi.js';
import { createLabel, createSiliconModule, drawBitStrip, drawPortNodes, SILICON_THEME } from './primitives.js';

/** 1. Program Counter (PC / RIP): Address rail + sliding needle + (+3B / +2B / JMP) incrementer badge */
export function createProgramCounter(opts = {}) {
  const mod = createSiliconModule({
    title: 'PC / RIP',
    subtitle: '0x00401000',
    w: 174,
    h: 78,
    accent: SILICON_THEME.cyan,
    pins: { right: 2, bottom: 2 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  const incBadge = createLabel('+3B', 146, 39, { size: 9, color: SILICON_THEME.emerald, anchor: 0.5, weight: '700' });
  mod._symbolLayer.addChild(gfx, incBadge);
  let targetPos = 0.25;
  let curPos = 0.25;
  let isStalled = false;
  let isJump = false;

  const draw = (t) => {
    gfx.clear();
    const x0 = 12, y0 = 40, len = 108;
    gfx.moveTo(x0, y0).lineTo(x0 + len, y0).stroke({ color: SILICON_THEME.borderDim, width: 2 });
    for (let i = 0; i <= 6; i++) {
      const tx = x0 + (len / 6) * i;
      gfx.moveTo(tx, y0 - 4).lineTo(tx, y0 + 4).stroke({ color: SILICON_THEME.borderDim, width: 1.2 });
    }
    const nx = x0 + len * curPos;
    const col = isStalled ? SILICON_THEME.rose : isJump ? SILICON_THEME.amber : SILICON_THEME.cyan;
    const pulse = 3.5 + Math.sin(t * 6) * 1.1;
    gfx.circle(nx, y0, pulse + 2).fill({ color: col, alpha: 0.22 });
    gfx.poly([nx, y0 - 11, nx + 5, y0 - 3, nx - 5, y0 - 3]).fill({ color: col });
    gfx.circle(nx, y0, 3.2).fill({ color: col });
    // Incrementer (+3B / JMP) adder badge
    gfx.roundRect(126, 29, 40, 20, 3).fill({ color: SILICON_THEME.bgCell }).stroke({ color: col, width: 1.2 });
    drawPortNodes(gfx, { w: 174, h: 78, outPorts: [{ y: 40, color: col }] });
  };

  mod.updateState = ({ address = '0x00401000', stepBytes = 3, isJump: jmp = false, active = false, stalled = false } = {}) => {
    isStalled = stalled;
    isJump = jmp;
    const hash = (parseInt(String(address).slice(-4), 16) || 0) % 16;
    targetPos = 0.1 + (hash / 15) * 0.8;
    incBadge.text = stalled ? 'HOLD' : jmp ? 'JMP!' : `+${stepBytes}B`;
    incBadge.style.fill = stalled ? SILICON_THEME.rose : jmp ? SILICON_THEME.amber : SILICON_THEME.emerald;
    mod.setSubtitle(address, stalled ? SILICON_THEME.rose : SILICON_THEME.cyan);
    mod.setStatus(stalled ? 'STALL' : jmp ? 'OVERWRITE' : 'STEP', stalled ? SILICON_THEME.rose : SILICON_THEME.cyan);
    mod.setActive(active || stalled, stalled ? SILICON_THEME.rose : SILICON_THEME.cyan);
  };
  mod.tick = (dt, elapsed) => {
    curPos += (targetPos - curPos) * Math.min(1, dt * 8);
    draw(elapsed);
  };
  draw(0);
  return mod;
}

/** 2. Instruction Register (IR): Bit-field slices [Opcode | ModR/M | Imm8] */
export function createInstructionRegister(opts = {}) {
  const mod = createSiliconModule({
    title: 'IR BIT-SLICES',
    subtitle: 'add eax, 1',
    w: 184,
    h: 82,
    accent: SILICON_THEME.cyan,
    pins: { left: 2, right: 2 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  const sliceTitles = ['OP', 'MOD', 'IMM'];
  const hexLbls = [0, 1, 2].map((i) => createLabel('--', 36 + i * 54, 34, { size: 9.5, color: SILICON_THEME.textMain, anchor: 0.5, weight: '700' }));
  const bitLbls = [0, 1, 2].map((i) => createLabel('00000000', 36 + i * 54, 48, { size: 6.5, color: SILICON_THEME.textMuted, anchor: 0.5 }));
  const tagLbls = sliceTitles.map((t, i) => createLabel(t, 36 + i * 54, 24, { size: 6.5, color: SILICON_THEME.textMuted, anchor: 0.5 }));
  mod._symbolLayer.addChild(gfx, ...tagLbls, ...hexLbls, ...bitLbls);

  const slotColors = [SILICON_THEME.cyan, SILICON_THEME.amber, SILICON_THEME.emerald];
  let activeState = false;

  const draw = () => {
    gfx.clear();
    for (let i = 0; i < 3; i++) {
      const sx = 11 + i * 54;
      gfx.roundRect(sx, 27, 50, 29, 3)
        .fill({ color: SILICON_THEME.bgCell })
        .stroke({ color: activeState ? slotColors[i] : SILICON_THEME.borderDim, width: 1.3 });
    }
    drawPortNodes(gfx, { w: 184, h: 82, inPorts: [{ y: 41, color: SILICON_THEME.cyan }], outPorts: [{ y: 41, color: SILICON_THEME.cyan }] });
  };

  mod.updateState = ({ bytes = '83 C0 01', mnemonic = 'add eax, 1', active = false } = {}) => {
    activeState = active;
    const parts = String(bytes).split(/\s+/);
    hexLbls.forEach((lbl, i) => {
      const hex = parts[i] || '--';
      lbl.text = hex;
      lbl.style.fill = active ? slotColors[i] : SILICON_THEME.textMain;
      const val = parseInt(hex, 16);
      bitLbls[i].text = Number.isNaN(val) ? '--------' : val.toString(2).padStart(8, '0');
    });
    mod.setSubtitle(mnemonic);
    mod.setStatus(active ? 'LATCH' : 'HOLD', active ? SILICON_THEME.cyan : SILICON_THEME.textMuted);
    mod.setActive(active);
    draw();
  };
  draw();
  return mod;
}

/** 3. Register File: 32/64-bit segmented cells (EAX/RAX, RDI, RSI, RDX) + WE latch flash */
export function createRegisterFile(opts = {}) {
  const mod = createSiliconModule({
    title: 'REGISTER FILE',
    subtitle: 'RAX=5 | RDI=0 | RDX=0',
    w: 196,
    h: 94,
    accent: SILICON_THEME.emerald,
    pins: { left: 3, right: 3 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  const eaxLbl = createLabel('RAX', 10, 27, { size: 8.5, color: SILICON_THEME.emerald, weight: '700' });
  const weBadge = createLabel('WE:0', 160, 27, { size: 8, color: SILICON_THEME.slate, weight: '700' });
  const abiLbl = createLabel('RDI:0  RSI:0x0  RDX:0', 10, 56, { size: 8, color: SILICON_THEME.textMuted });
  mod._symbolLayer.addChild(gfx, eaxLbl, weBadge, abiLbl);

  let state = { eax: 5, rax: 5, rdi: 0, rsi: '0x0000', rdx: 0, writeEnable: false, active: false };

  const draw = () => {
    gfx.clear();
    const val = Number(state.rax ?? state.eax ?? 0) & 0xff;
    const bits = [];
    for (let i = 7; i >= 0; i--) bits.push((val >> i) & 1);
    drawBitStrip(gfx, 34, 26, bits, {
      activeColor: state.writeEnable ? SILICON_THEME.amber : SILICON_THEME.emerald,
      w: 12,
      h: 13,
      gap: 2.5,
    });
    // Segmented 64-bit / 32-bit cell bar for RDI/RSI/RDX
    gfx.roundRect(10, 44, 176, 8, 2).fill({ color: SILICON_THEME.bgCell });
    for (let i = 0; i < 4; i++) {
      const lit = (i === 0 && val > 0) || (i === 1 && state.rdi > 0) || (i === 2 && state.rsi !== '0x0000') || (i === 3 && state.rdx > 0);
      gfx.roundRect(12 + i * 44, 45, 40, 6, 1.5).fill({ color: lit ? SILICON_THEME.cyan : 0x1a2942 });
    }
    drawPortNodes(gfx, { w: 196, h: 94, inPorts: [{ y: 47, color: SILICON_THEME.emerald }], outPorts: [{ y: 47, color: SILICON_THEME.emerald }] });
  };

  mod.updateState = (patch = {}) => {
    state = { ...state, ...patch };
    const r = state.rax ?? state.eax ?? 0;
    weBadge.text = state.writeEnable ? 'WE:1' : 'WE:0';
    weBadge.style.fill = state.writeEnable ? SILICON_THEME.amber : SILICON_THEME.slate;
    abiLbl.text = `RDI:${state.rdi} RSI:${String(state.rsi).slice(-6)} RDX:${state.rdx}`;
    mod.setSubtitle(`RAX=${r} (0x${Number(r).toString(16).toUpperCase().padStart(2, '0')})`);
    mod.setStatus(state.writeEnable ? 'WE LATCH' : state.active ? 'READ' : 'IDLE', state.writeEnable ? SILICON_THEME.amber : SILICON_THEME.emerald);
    mod.setActive(state.active || state.writeEnable, state.writeEnable ? SILICON_THEME.amber : SILICON_THEME.emerald);
    draw();
  };
  draw();
  return mod;
}

/** 4. Privilege Ring Badge (CPL Shield): Concentric Radar + Physical 2-Position Hardware Toggle (0 vs 3) */
export function createPrivilegeRingBadge(opts = {}) {
  const mod = createSiliconModule({
    title: 'CPL SHIELD',
    subtitle: 'Ring 0 Kernel Mode',
    w: 170,
    h: 78,
    accent: SILICON_THEME.amber,
    pins: { bottom: 2 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  const ringTxt = createLabel('R0', 36, 42, { size: 10.5, color: SILICON_THEME.amber, anchor: 0.5, weight: '700' });
  const swLbl = createLabel('0 ◄─► 3', 114, 26, { size: 8, color: SILICON_THEME.textMuted, anchor: 0.5 });
  const modeDesc = createLabel('UNLOCKED', 114, 52, { size: 8.5, color: SILICON_THEME.amber, anchor: 0.5, weight: '700' });
  mod._symbolLayer.addChild(gfx, ringTxt, swLbl, modeDesc);

  let curRing = 0;
  let knobX = 88;

  const draw = (t) => {
    gfx.clear();
    const cx = 36, cy = 42;
    const isK = curRing === 0;
    const pulse = Math.sin(t * 4) * 1.4;
    gfx.circle(cx, cy, 17).stroke({ color: isK ? SILICON_THEME.borderDim : SILICON_THEME.cyan, width: isK ? 1.2 : 2.2 });
    gfx.circle(cx, cy, (isK ? 10 + pulse : 7)).fill({ color: isK ? SILICON_THEME.amber : SILICON_THEME.bgCell, alpha: isK ? 0.3 : 0.9 })
      .stroke({ color: isK ? SILICON_THEME.amber : SILICON_THEME.borderDim, width: 1.5 });

    // Physical 2-position hardware toggle switch (left=0 Kernel, right=3 User)
    const targetKnob = isK ? 88 : 134;
    knobX += (targetKnob - knobX) * 0.25;
    gfx.roundRect(78, 33, 70, 14, 7).fill({ color: SILICON_THEME.bgCell }).stroke({ color: isK ? SILICON_THEME.amber : SILICON_THEME.cyan, width: 1.3 });
    gfx.circle(knobX + 4, 40, 5.5).fill({ color: isK ? SILICON_THEME.amber : SILICON_THEME.cyan });
  };

  mod.updateState = ({ ring = 0, active = true } = {}) => {
    curRing = ring;
    const isK = ring === 0;
    const col = isK ? SILICON_THEME.amber : SILICON_THEME.cyan;
    ringTxt.text = isK ? 'R0' : 'R3';
    ringTxt.style.fill = col;
    modeDesc.text = isK ? 'KERNEL ISA' : 'USER SANDBOX';
    modeDesc.style.fill = col;
    mod.setSubtitle(isK ? 'Ring 0 Privileged' : 'Ring 3 Sandboxed', col);
    mod.setStatus(`CPL=${ring}`, col);
    mod.setActive(active, col);
  };
  mod.tick = (_dt, elapsed) => draw(elapsed);
  draw(0);
  return mod;
}

/** 5. Control Unit: 4-Stage Rotary State Dial */
export function createControlUnit(opts = {}) {
  const mod = createSiliconModule({
    title: 'CTRL DIAL',
    subtitle: 'Phase Sequencer',
    w: 162,
    h: 78,
    accent: SILICON_THEME.amber,
    pins: { top: 2, bottom: 3 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  const stageLbl = createLabel('F · D · E · W', 112, 41, { size: 9, color: SILICON_THEME.textMuted, anchor: 0.5 });
  mod._symbolLayer.addChild(gfx, stageLbl);
  let targetAngle = 0;
  let curAngle = 0;

  const draw = () => {
    gfx.clear();
    const cx = 42, cy = 42, r = 15;
    gfx.circle(cx, cy, r).fill({ color: SILICON_THEME.bgCell }).stroke({ color: SILICON_THEME.amber, width: 1.5 });
    const px = cx + Math.cos(curAngle) * (r - 3);
    const py = cy + Math.sin(curAngle) * (r - 3);
    gfx.moveTo(cx, cy).lineTo(px, py).stroke({ color: SILICON_THEME.amber, width: 2.2 });
    gfx.circle(cx, cy, 3).fill({ color: SILICON_THEME.amber });
    gfx.circle(px, py, 2.5).fill({ color: 0xffffff });
  };

  mod.updateState = ({ phase = 'FETCH', active = false } = {}) => {
    const p = String(phase).toUpperCase();
    if (p.includes('DECODE')) targetAngle = Math.PI * 0.5;
    else if (p.includes('CMOS') || p.includes('EXEC')) targetAngle = Math.PI;
    else if (p.includes('SYS') || p.includes('TRAP')) targetAngle = Math.PI * 1.5;
    else targetAngle = 0;
    mod.setSubtitle(phase);
    mod.setStatus(active ? 'SYNC' : 'IDLE', active ? SILICON_THEME.amber : SILICON_THEME.textMuted);
    mod.setActive(active);
  };
  mod.tick = (dt) => {
    curAngle += (targetAngle - curAngle) * Math.min(1, dt * 8);
    draw();
  };
  draw();
  return mod;
}

/** 6. Instruction Decoder: Discrete 1-bit Control Output Pins (EN_ADD, EN_SUB, REG_WR, MEM_RD, EN_SYS) */
export function createInstructionDecoder(opts = {}) {
  const mod = createSiliconModule({
    title: 'INSTR DECODER',
    subtitle: 'Opcode -> 1.0V Pins',
    w: 184,
    h: 82,
    accent: SILICON_THEME.cyan,
    pins: { left: 2, right: 5 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  const pinNames = ['EN_ADD', 'EN_SUB', 'REG_WR', 'MEM_RD', 'EN_SYS'];
  const pinLbls = pinNames.map((n, i) => createLabel(n, 134, 22 + i * 9, { size: 6.8, color: SILICON_THEME.slate, weight: '700' }));
  mod._symbolLayer.addChild(gfx, ...pinLbls);

  let isActive = false;
  let activePins = new Set(['EN_ADD', 'REG_WR']);

  const draw = () => {
    gfx.clear();
    const cy = 42;
    gfx.moveTo(8, cy).lineTo(36, cy).stroke({ color: isActive ? SILICON_THEME.cyan : SILICON_THEME.borderDim, width: 2 });
    gfx.poly([36, cy - 14, 66, cy - 8, 66, cy + 8, 36, cy + 14]).fill({ color: SILICON_THEME.bgCell }).stroke({ color: isActive ? SILICON_THEME.cyan : SILICON_THEME.borderDim, width: 1.5 });
    pinNames.forEach((name, i) => {
      const py = 26 + i * 9;
      const high = isActive && activePins.has(name);
      const col = high ? (name === 'EN_SYS' ? SILICON_THEME.amber : SILICON_THEME.emerald) : SILICON_THEME.slate;
      gfx.moveTo(66, cy).lineTo(108, py).lineTo(130, py).stroke({ color: col, width: high ? 1.8 : 0.9, alpha: high ? 1 : 0.45 });
      gfx.circle(130, py, 2.5).fill({ color: col });
      pinLbls[i].style.fill = high ? col : SILICON_THEME.slate;
    });
    drawPortNodes(gfx, { w: 184, h: 82, inPorts: [{ y: cy, color: SILICON_THEME.cyan }] });
  };

  mod.updateState = ({ decoded = 'ADD EAX, 1', opcode = '0x83', activePin = 'EN_ADD', active = false } = {}) => {
    isActive = active;
    activePins = new Set(Array.isArray(activePin) ? activePin : [activePin, 'REG_WR']);
    if (String(decoded).includes('syscall')) activePins = new Set(['EN_SYS']);
    if (String(decoded).includes('mov eax, [')) activePins = new Set(['MEM_RD', 'REG_WR']);
    mod.setSubtitle(`${opcode} -> ${decoded}`);
    mod.setStatus(active ? '1.0V' : '0.0V', active ? SILICON_THEME.emerald : SILICON_THEME.textMuted);
    mod.setActive(active);
    draw();
  };
  draw();
  return mod;
}

/** 7. Multiplexer (MUX Switch): Wired to Decoder EN_* Selector Lines */
export function createMultiplexer(opts = {}) {
  const w = opts.w ?? 150;
  const h = opts.h ?? 86;
  const root = new PIXI.Container();
  root.label = 'multiplexer';
  const gfx = new PIXI.Graphics();
  gfx.label = 'mux-schematic';
  const title = createLabel('MUX SWITCH', w / 2, 11, { size: 9, color: SILICON_THEME.amber, anchor: 0.5, weight: '700' });
  title.label = 'title-label';
  const ops = ['AND', 'OR', 'XOR', 'ADD'];
  const opLabels = ops.map((op, i) => {
    const lbl = createLabel(op, 14, 24 + i * 13, { size: 8, color: SILICON_THEME.textMuted });
    lbl.label = `op-label-${op.toLowerCase()}`;
    return lbl;
  });
  const selLbl = createLabel('EN_ADD=1V', w / 2, h - 10, { size: 7.5, color: SILICON_THEME.amber, anchor: 0.5, weight: '700' });
  selLbl.label = 'selector-label';
  root.addChild(gfx, title, ...opLabels, selLbl);

  let selectedIdx = 3;
  let isActive = false;
  let curY = 66;

  const draw = () => {
    gfx.clear();
    const strokeCol = isActive ? SILICON_THEME.amber : SILICON_THEME.borderDim;
    gfx.poly([6, 4, w - 6, 16, w - 6, h - 16, 6, h - 4])
      .fill({ color: SILICON_THEME.bgModule })
      .stroke({ color: strokeCol, width: isActive ? 2 : 1.4 });
    const targetY = 28 + selectedIdx * 13;
    curY += (targetY - curY) * 0.25;
    ops.forEach((_, i) => {
      const y = 28 + i * 13;
      const sel = i === selectedIdx;
      gfx.moveTo(42, y).lineTo(72, y).stroke({ color: sel && isActive ? SILICON_THEME.emerald : SILICON_THEME.borderDim, width: sel ? 2 : 1 });
      opLabels[i].style.fill = sel ? SILICON_THEME.emerald : SILICON_THEME.textMuted;
    });
    gfx.moveTo(72, curY).lineTo(w - 14, h * 0.5).stroke({ color: isActive ? SILICON_THEME.emerald : SILICON_THEME.amber, width: 2.5 });
    gfx.circle(72, curY, 3).fill({ color: SILICON_THEME.amber });
    gfx.circle(w - 14, h * 0.5, 3.5).fill({ color: isActive ? SILICON_THEME.emerald : SILICON_THEME.borderDim });
  };

  root.updateState = ({ select = 'ADD', activePin = 'EN_ADD', active = false } = {}) => {
    const idx = ops.indexOf(String(select).toUpperCase());
    selectedIdx = idx >= 0 ? idx : 3;
    isActive = active;
    selLbl.text = active ? `${activePin}=1.0V` : `${activePin}=0.0V`;
    selLbl.style.fill = active ? SILICON_THEME.emerald : SILICON_THEME.slate;
    draw();
  };
  root.tick = () => draw();
  draw();
  return root;
}

/** 8. SYS Clock Generator: Square-Wave Oscilloscope with Rising-Edge Marker (↑) */
export function createClockGenerator(opts = {}) {
  const mod = createSiliconModule({
    title: 'SYS CLOCK',
    subtitle: '3.5 GHz Edge ↑',
    w: 152,
    h: 78,
    accent: SILICON_THEME.amber,
    pins: { right: 2 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  const edgeLbl = createLabel('↑', 76, 22, { size: 11, color: SILICON_THEME.amber, anchor: 0.5, weight: '700' });
  mod._symbolLayer.addChild(gfx, edgeLbl);
  let isHigh = false;

  const draw = (t) => {
    gfx.clear();
    const x0 = 12, yLow = 52, yHigh = 32, period = 26;
    const phaseShift = (t * 42) % period;
    const col = isHigh ? SILICON_THEME.amber : SILICON_THEME.cyan;
    gfx.moveTo(x0, yLow);
    let edgeX = 76;
    for (let i = 0; i < 6; i++) {
      const sx = x0 + i * period - phaseShift * 0.6;
      const sxMid = sx + period * 0.5;
      const sxEnd = sx + period;
      if (sxEnd < x0 || sx > 140) continue;
      if (sx >= 50 && sx <= 100) edgeX = sx;
      gfx.lineTo(Math.max(x0, sx), yLow)
        .lineTo(Math.max(x0, sx), yHigh)
        .lineTo(Math.min(140, sxMid), yHigh)
        .lineTo(Math.min(140, sxMid), yLow);
    }
    gfx.stroke({ color: col, width: 1.8 });
    edgeLbl.x = edgeX;
    edgeLbl.style.fill = isHigh ? SILICON_THEME.amber : SILICON_THEME.slate;
    gfx.circle(edgeX, (yHigh + yLow) / 2, isHigh ? 4.5 : 2.5).fill({ color: isHigh ? SILICON_THEME.amber : SILICON_THEME.cyan, alpha: isHigh ? 0.85 : 0.4 });
    drawPortNodes(gfx, { w: 152, h: 78, outPorts: [{ y: 40, color: col }] });
  };

  mod.updateState = ({ cycle = 0, high = false } = {}) => {
    isHigh = high;
    mod.setStatus(`#${cycle}`, high ? SILICON_THEME.amber : SILICON_THEME.textMain);
    mod.setSubtitle(high ? 'RISING EDGE ↑ LATCH' : '3.5 GHz Square Wave');
    mod.setActive(high);
  };
  mod.tick = (_dt, elapsed) => draw(elapsed);
  draw(0);
  return mod;
}
