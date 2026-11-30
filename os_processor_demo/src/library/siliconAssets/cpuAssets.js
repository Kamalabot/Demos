import * as PIXI from 'pixi.js';
import { createLabel, createSiliconModule, drawBitStrip, drawPortNodes, SILICON_THEME } from './primitives.js';

/** 1. Program Counter (PC / RIP): Address track rail + sliding bookmark needle */
export function createProgramCounter(opts = {}) {
  const mod = createSiliconModule({
    title: 'PC / RIP',
    subtitle: '0x00401000',
    w: 162,
    h: 74,
    accent: SILICON_THEME.cyan,
    pins: { right: 2, bottom: 2 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  mod._symbolLayer.addChild(gfx);
  let targetPos = 0.25;
  let curPos = 0.25;
  let isStalled = false;

  const draw = (t) => {
    gfx.clear();
    const x0 = 14, y0 = 38, len = 132;
    gfx.moveTo(x0, y0).lineTo(x0 + len, y0).stroke({ color: SILICON_THEME.borderDim, width: 2 });
    for (let i = 0; i <= 8; i++) {
      const tx = x0 + (len / 8) * i;
      gfx.moveTo(tx, y0 - 4).lineTo(tx, y0 + 4).stroke({ color: SILICON_THEME.borderDim, width: 1.2 });
    }
    const nx = x0 + len * curPos;
    const col = isStalled ? SILICON_THEME.rose : SILICON_THEME.cyan;
    const pulse = 3.5 + Math.sin(t * 6) * 1.2;
    gfx.circle(nx, y0, pulse + 2).fill({ color: col, alpha: 0.22 });
    gfx.poly([nx, y0 - 11, nx + 6, y0 - 3, nx - 6, y0 - 3]).fill({ color: col });
    gfx.circle(nx, y0, 3.5).fill({ color: col });
    drawPortNodes(gfx, { w: 162, h: 74, outPorts: [{ y: 40, color: col }] });
  };

  mod.updateState = ({ address = '0x00401000', active = false, stalled = false } = {}) => {
    isStalled = stalled;
    const hash = (parseInt(String(address).slice(-4), 16) || 0) % 16;
    targetPos = 0.1 + (hash / 15) * 0.8;
    mod.setSubtitle(address, stalled ? SILICON_THEME.rose : SILICON_THEME.cyan);
    mod.setStatus(stalled ? 'STALL' : 'NEXT', stalled ? SILICON_THEME.rose : SILICON_THEME.cyan);
    mod.setActive(active || stalled, stalled ? SILICON_THEME.rose : SILICON_THEME.cyan);
  };
  mod.tick = (dt, elapsed) => {
    curPos += (targetPos - curPos) * Math.min(1, dt * 8);
    draw(elapsed);
  };
  draw(0);
  return mod;
}

/** 2. Instruction Register (IR): 3-chamber byte magazine [OP | MOD | IMM] */
export function createInstructionRegister(opts = {}) {
  const mod = createSiliconModule({
    title: 'IR MAGAZINE',
    subtitle: 'add eax, 1',
    w: 170,
    h: 74,
    accent: SILICON_THEME.cyan,
    pins: { left: 2, right: 2 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  const labels = [0, 1, 2].map((i) => createLabel('--', 29 + i * 44, 39, { size: 10, color: SILICON_THEME.textMain, anchor: 0.5, weight: '700' }));
  mod._symbolLayer.addChild(gfx, ...labels);

  const slotColors = [SILICON_THEME.cyan, SILICON_THEME.amber, SILICON_THEME.emerald];
  let activeState = false;

  const draw = () => {
    gfx.clear();
    for (let i = 0; i < 3; i++) {
      const sx = 12 + i * 44;
      gfx.roundRect(sx, 27, 36, 23, 4)
        .fill({ color: SILICON_THEME.bgCell })
        .stroke({ color: activeState ? slotColors[i] : SILICON_THEME.borderDim, width: 1.4 });
    }
    drawPortNodes(gfx, { w: 170, h: 74, inPorts: [{ y: 38, color: SILICON_THEME.cyan }], outPorts: [{ y: 38, color: SILICON_THEME.cyan }] });
  };

  mod.updateState = ({ bytes = '83 C0 01', mnemonic = 'add eax, 1', active = false } = {}) => {
    activeState = active;
    const parts = String(bytes).split(/\s+/);
    labels.forEach((lbl, i) => {
      lbl.text = parts[i] || '--';
      lbl.style.fill = active ? slotColors[i] : SILICON_THEME.textMain;
    });
    mod.setSubtitle(mnemonic);
    mod.setStatus(active ? 'LATCH' : 'HOLD', active ? SILICON_THEME.cyan : SILICON_THEME.textMuted);
    mod.setActive(active);
    draw();
  };
  draw();
  return mod;
}

/** 3. General-Purpose Register File: Live 8-bit LED binary array + pointer bars */
export function createRegisterFile(opts = {}) {
  const mod = createSiliconModule({
    title: 'REGISTERS',
    subtitle: 'EAX=5 | RBP | RSP',
    w: 186,
    h: 88,
    accent: SILICON_THEME.emerald,
    pins: { left: 3, right: 3 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  const eaxLbl = createLabel('EAX', 12, 28, { size: 9.5, color: SILICON_THEME.emerald, weight: '700' });
  const binLbl = createLabel('00000101', 12, 46, { size: 9, color: SILICON_THEME.textMuted });
  mod._symbolLayer.addChild(gfx, eaxLbl, binLbl);

  let eaxVal = 5;
  let isActive = false;

  const draw = (t) => {
    gfx.clear();
    const bits = [];
    for (let i = 7; i >= 0; i--) bits.push((eaxVal >> i) & 1);
    drawBitStrip(gfx, 44, 28, bits, {
      activeColor: SILICON_THEME.emerald,
      w: 12,
      h: 14,
      gap: 3,
    });
    // RBP / RSP mini bar indicators
    const pulse = isActive ? 0.9 : 0.45;
    gfx.roundRect(78, 49, 92, 5, 2).fill({ color: SILICON_THEME.bgCell });
    gfx.roundRect(78, 49, 64, 5, 2).fill({ color: SILICON_THEME.cyan, alpha: pulse });
    gfx.roundRect(78, 57, 92, 5, 2).fill({ color: SILICON_THEME.bgCell });
    gfx.roundRect(78, 57, 48 + Math.sin(t * 3) * 4, 5, 2).fill({ color: SILICON_THEME.violet, alpha: pulse });
    drawPortNodes(gfx, { w: 186, h: 88, inPorts: [{ y: 42, color: SILICON_THEME.emerald }], outPorts: [{ y: 42, color: SILICON_THEME.emerald }] });
  };

  mod.updateState = ({ eax = 5, active = false } = {}) => {
    eaxVal = Number(eax) & 0xff;
    isActive = active;
    binLbl.text = eaxVal.toString(2).padStart(8, '0');
    mod.setSubtitle(`EAX=${eaxVal} (0x${eaxVal.toString(16).toUpperCase().padStart(2, '0')})`);
    mod.setStatus(active ? 'WRITE' : 'READY', active ? SILICON_THEME.emerald : SILICON_THEME.textMuted);
    mod.setActive(active);
    draw(0);
  };
  mod.tick = (_dt, elapsed) => draw(elapsed);
  draw(0);
  return mod;
}

/** 4. Privilege Ring Badge: Concentric Security Shield Radar (Ring 0 Core vs Ring 3 Sandbox) */
export function createPrivilegeRingBadge(opts = {}) {
  const mod = createSiliconModule({
    title: 'CPL SHIELD',
    subtitle: 'Ring 0 Kernel Mode',
    w: 160,
    h: 76,
    accent: SILICON_THEME.amber,
    pins: { bottom: 2 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  const ringTxt = createLabel('R0', 44, 42, { size: 11, color: SILICON_THEME.amber, anchor: 0.5, weight: '700' });
  const modeDesc = createLabel('ALL ISA\nUNLOCKED', 84, 32, { size: 9, color: SILICON_THEME.amber, weight: '700' });
  mod._symbolLayer.addChild(gfx, ringTxt, modeDesc);

  let curRing = 0;
  const draw = (t) => {
    gfx.clear();
    const cx = 44, cy = 42;
    const isK = curRing === 0;
    const pulse = Math.sin(t * 4) * 1.5;
    // Outer Ring 3 perimeter
    gfx.circle(cx, cy, 18).stroke({ color: isK ? SILICON_THEME.borderDim : SILICON_THEME.cyan, width: isK ? 1.2 : 2.2 });
    // Middle Ring 1/2
    gfx.circle(cx, cy, 13).stroke({ color: SILICON_THEME.borderDim, width: 1 });
    // Inner Ring 0 core
    gfx.circle(cx, cy, (isK ? 9 + pulse : 7)).fill({ color: isK ? SILICON_THEME.amber : SILICON_THEME.bgCell, alpha: isK ? 0.3 : 0.9 })
      .stroke({ color: isK ? SILICON_THEME.amber : SILICON_THEME.borderDim, width: 1.5 });
  };

  mod.updateState = ({ ring = 0, active = true } = {}) => {
    curRing = ring;
    const isK = ring === 0;
    const col = isK ? SILICON_THEME.amber : SILICON_THEME.cyan;
    ringTxt.text = isK ? 'R0' : 'R3';
    ringTxt.style.fill = col;
    modeDesc.text = isK ? 'KERNEL\nFULL ISA' : 'USER\nSANDBOX';
    modeDesc.style.fill = col;
    mod.setSubtitle(isK ? 'Ring 0 Privileged' : 'Ring 3 Sandboxed', col);
    mod.setStatus(`CPL=${ring}`, col);
    mod.setActive(active, col);
    draw(0);
  };
  mod.tick = (_dt, elapsed) => draw(elapsed);
  draw(0);
  return mod;
}

/** 5. Control Unit: 4-Stage Rotary State Dial (F -> D -> E -> W) */
export function createControlUnit(opts = {}) {
  const mod = createSiliconModule({
    title: 'CTRL DIAL',
    subtitle: 'Phase Sequencer',
    w: 162,
    h: 76,
    accent: SILICON_THEME.amber,
    pins: { top: 2, bottom: 3 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  const stageLbl = createLabel('F  D  E  W', 96, 36, { size: 9.5, color: SILICON_THEME.textMuted });
  mod._symbolLayer.addChild(gfx, stageLbl);
  let targetAngle = 0;
  let curAngle = 0;

  const draw = () => {
    gfx.clear();
    const cx = 46, cy = 42, r = 15;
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

/** 6. Instruction Decoder: 1-to-4 Signal Fan-Out Prism */
export function createInstructionDecoder(opts = {}) {
  const mod = createSiliconModule({
    title: 'DECODER PRISM',
    subtitle: 'add eax, 1',
    w: 174,
    h: 76,
    accent: SILICON_THEME.cyan,
    pins: { left: 2, right: 4 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  mod._symbolLayer.addChild(gfx);
  let isActive = false;

  const draw = (t) => {
    gfx.clear();
    const cy = 42;
    const beamCol = isActive ? SILICON_THEME.cyan : SILICON_THEME.borderDim;
    gfx.moveTo(8, cy).lineTo(44, cy).stroke({ color: beamCol, width: isActive ? 2.5 : 1.5 });
    // Prism triangle
    gfx.poly([44, cy - 14, 72, cy, 44, cy + 14]).fill({ color: SILICON_THEME.bgCell }).stroke({ color: beamCol, width: 1.6 });
    const outCols = [SILICON_THEME.cyan, SILICON_THEME.amber, SILICON_THEME.emerald, SILICON_THEME.violet];
    outCols.forEach((col, i) => {
      const oy = 27 + i * 10;
      gfx.moveTo(64, cy).lineTo(162, oy).stroke({ color: isActive ? col : SILICON_THEME.borderDim, width: isActive ? 1.8 : 1, alpha: isActive ? 0.9 : 0.4 });
      if (isActive) {
        const p = (t * 1.4 + i * 0.2) % 1;
        gfx.circle(64 + (162 - 64) * p, cy + (oy - cy) * p, 2.2).fill({ color: col });
      }
    });
    drawPortNodes(gfx, { w: 174, h: 76, inPorts: [{ y: cy, color: SILICON_THEME.cyan }], outPorts: [{ y: 27, color: SILICON_THEME.amber }, { y: 57, color: SILICON_THEME.emerald }] });
  };

  mod.updateState = ({ decoded = 'ADD EAX, 1', opcode = '0x83', active = false } = {}) => {
    isActive = active;
    mod.setSubtitle(`${opcode} -> ${decoded}`);
    mod.setStatus(active ? 'FAN-OUT' : 'IDLE', active ? SILICON_THEME.cyan : SILICON_THEME.textMuted);
    mod.setActive(active);
  };
  mod.tick = (_dt, elapsed) => draw(elapsed);
  draw(0);
  return mod;
}

/** 7. Multiplexer (MUX): 4-Track Railroad Switchboard with Pivoting Arm */
export function createMultiplexer(opts = {}) {
  const w = opts.w ?? 138;
  const h = opts.h ?? 82;
  const root = new PIXI.Container();
  const gfx = new PIXI.Graphics();
  const title = createLabel('MUX SWITCH', w / 2, 12, { size: 9.5, color: SILICON_THEME.amber, anchor: 0.5, weight: '700' });
  const ops = ['AND', 'OR', 'XOR', 'ADD'];
  const opLabels = ops.map((op, i) => createLabel(op, 12, 26 + i * 12, { size: 8.5, color: SILICON_THEME.textMuted, anchor: 0 }));
  root.addChild(gfx, title, ...opLabels);

  let selectedIdx = 3;
  let isActive = false;
  let curY = 62;

  const draw = () => {
    gfx.clear();
    const strokeCol = isActive ? SILICON_THEME.amber : SILICON_THEME.borderDim;
    gfx.poly([6, 4, w - 6, 16, w - 6, h - 14, 6, h - 2])
      .fill({ color: SILICON_THEME.bgModule })
      .stroke({ color: strokeCol, width: isActive ? 2 : 1.4 });
    const targetY = 30 + selectedIdx * 12;
    curY += (targetY - curY) * 0.25;
    ops.forEach((_, i) => {
      const y = 30 + i * 12;
      const sel = i === selectedIdx;
      gfx.moveTo(36, y).lineTo(64, y).stroke({ color: sel && isActive ? SILICON_THEME.amber : SILICON_THEME.borderDim, width: sel ? 2 : 1 });
      opLabels[i].style.fill = sel ? SILICON_THEME.amber : SILICON_THEME.textMuted;
    });
    // Pivoting switch arm -> output pin
    gfx.moveTo(64, curY).lineTo(w - 14, h * 0.52).stroke({ color: isActive ? SILICON_THEME.emerald : SILICON_THEME.amber, width: 2.5 });
    gfx.circle(64, curY, 3).fill({ color: SILICON_THEME.amber });
    gfx.circle(w - 14, h * 0.52, 3.5).fill({ color: isActive ? SILICON_THEME.emerald : SILICON_THEME.borderDim });
  };

  root.updateState = ({ select = 'ADD', active = false } = {}) => {
    const idx = ops.indexOf(String(select).toUpperCase());
    selectedIdx = idx >= 0 ? idx : 3;
    isActive = active;
    draw();
  };
  root.tick = () => draw();
  draw();
  return root;
}

/** 8. System Clock Generator: Live Scrolling Square-Wave Oscilloscope */
export function createClockGenerator(opts = {}) {
  const mod = createSiliconModule({
    title: 'SYS CLOCK',
    subtitle: '3.5 GHz Edge',
    w: 146,
    h: 74,
    accent: SILICON_THEME.amber,
    pins: { right: 2 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  mod._symbolLayer.addChild(gfx);
  let isHigh = false;

  const draw = (t) => {
    gfx.clear();
    const x0 = 12, yLow = 50, yHigh = 30, period = 24;
    const phaseShift = (t * 40) % period;
    const col = isHigh ? SILICON_THEME.amber : SILICON_THEME.cyan;
    gfx.moveTo(x0, yLow);
    for (let i = 0; i < 5; i++) {
      const sx = x0 + i * period - phaseShift * 0.5;
      const sxMid = sx + period * 0.5;
      const sxEnd = sx + period;
      if (sxEnd < x0 || sx > 134) continue;
      gfx.lineTo(Math.max(x0, sx), yLow)
        .lineTo(Math.max(x0, sx), yHigh)
        .lineTo(Math.min(134, sxMid), yHigh)
        .lineTo(Math.min(134, sxMid), yLow);
    }
    gfx.stroke({ color: col, width: 1.8 });
    drawPortNodes(gfx, { w: 146, h: 74, outPorts: [{ y: 40, color: col }] });
  };

  mod.updateState = ({ cycle = 0, high = false } = {}) => {
    isHigh = high;
    mod.setStatus(`#${cycle}`, high ? SILICON_THEME.amber : SILICON_THEME.textMain);
    mod.setActive(high);
  };
  mod.tick = (_dt, elapsed) => draw(elapsed);
  draw(0);
  return mod;
}
