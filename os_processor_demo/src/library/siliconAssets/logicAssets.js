import * as PIXI from 'pixi.js';
import { createLabel, createSiliconModule, drawBitStrip, drawPortNodes, SILICON_THEME } from './primitives.js';

/** Shared symbolic IEEE/ANSI Logic Gate with animated current beads along 1.0V / 0.0V wires. */
function createGateBase(name, drawShape, { inputs = 2, w = 96, h = 54 } = {}) {
  const root = new PIXI.Container();
  root.label = `gate-${name.toLowerCase()}`;
  const gfx = new PIXI.Graphics();
  gfx.label = 'gate-schematic';
  const title = createLabel(name, w / 2, h / 2, { size: 9.5, color: SILICON_THEME.textMain, anchor: 0.5, weight: '700' });
  title.label = 'gate-symbol-label';
  const outLbl = createLabel('0V', w + 4, h / 2, { size: 8.5, color: SILICON_THEME.slate, anchor: 0 });
  outLbl.label = 'output-voltage-label';
  outLbl.anchor.set(0, 0.5);
  root.addChild(gfx, title, outLbl);

  let state = { a: 0, b: 0, out: 0, active: false };

  const render = (t = 0) => {
    gfx.clear();
    const { a, b, out, active } = state;
    const aCol = a ? SILICON_THEME.emerald : SILICON_THEME.slate;
    const bCol = b ? SILICON_THEME.emerald : SILICON_THEME.slate;
    const outCol = out ? SILICON_THEME.emerald : SILICON_THEME.slate;
    const strokeCol = active ? (out ? SILICON_THEME.emerald : SILICON_THEME.cyan) : SILICON_THEME.borderDim;

    if (inputs === 2) {
      gfx.moveTo(0, h * 0.3).lineTo(18, h * 0.3).stroke({ color: aCol, width: 2 });
      gfx.moveTo(0, h * 0.7).lineTo(18, h * 0.7).stroke({ color: bCol, width: 2 });
      if (a) gfx.circle(((t * 36) % 18), h * 0.3, 2.3).fill({ color: 0xffffff });
      if (b) gfx.circle(((t * 36 + 8) % 18), h * 0.7, 2.3).fill({ color: 0xffffff });
    } else {
      gfx.moveTo(0, h * 0.5).lineTo(18, h * 0.5).stroke({ color: aCol, width: 2 });
      if (a) gfx.circle(((t * 36) % 18), h * 0.5, 2.3).fill({ color: 0xffffff });
    }
    gfx.moveTo(w - 18, h * 0.5).lineTo(w, h * 0.5).stroke({ color: outCol, width: 2.2 });
    if (out) gfx.circle(w - 18 + ((t * 36) % 18), h * 0.5, 2.5).fill({ color: SILICON_THEME.emerald });

    drawShape(gfx, w, h, strokeCol, active);
    outLbl.text = out ? '1V' : '0V';
    outLbl.style.fill = outCol;
  };

  root.updateState = (patch = {}) => {
    state = { ...state, ...patch };
    render(0);
  };
  root.tick = (_dt, elapsed) => render(elapsed);
  render(0);
  return root;
}

/** 9. ALU Core: Parallel Sub-Blocks (ADDER, LOGIC, SHIFTER) receiving Bus A & B simultaneously */
export function createAluUnit(opts = {}) {
  const mod = createSiliconModule({
    title: 'ALU PARALLEL',
    subtitle: 'ADDER | LOGIC | SHIFTER',
    w: 192,
    h: 92,
    accent: SILICON_THEME.emerald,
    pins: { left: 2, top: 2, right: 3 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  const units = ['ADDER', 'LOGIC', 'SHIFT'];
  const unitLbls = units.map((u, i) => createLabel(u, 114, 29 + i * 15, { size: 7.5, color: SILICON_THEME.textMain, anchor: 0.5, weight: '700' }));
  mod._symbolLayer.addChild(gfx, ...unitLbls);

  let state = { op: 'ADD', a: 5, b: 1, result: 6, stalled: false, active: false };

  const draw = (t) => {
    gfx.clear();
    const col = state.stalled ? SILICON_THEME.rose : state.active ? SILICON_THEME.emerald : SILICON_THEME.borderDim;
    // Bus A & B fan-in to ALL 3 parallel circuits
    const busCol = state.active && !state.stalled ? SILICON_THEME.cyan : SILICON_THEME.slate;
    gfx.moveTo(10, 34).lineTo(54, 42).stroke({ color: busCol, width: 1.8 });
    gfx.moveTo(10, 56).lineTo(54, 42).stroke({ color: busCol, width: 1.8 });

    units.forEach((u, i) => {
      const y = 23 + i * 15;
      const isWinner = (state.op === 'ADD' && i === 0) || (state.op === 'LOGIC' && i === 1) || (state.op === 'SHIFT' && i === 2);
      const boxCol = state.stalled ? SILICON_THEME.rose : (state.active && isWinner ? SILICON_THEME.emerald : SILICON_THEME.cyan);
      gfx.moveTo(54, 42).lineTo(80, y + 6).stroke({ color: state.active ? boxCol : SILICON_THEME.borderDim, width: 1.3 });
      gfx.roundRect(80, y, 68, 12, 2.5)
        .fill({ color: state.active && isWinner ? SILICON_THEME.emerald : SILICON_THEME.bgCell, alpha: state.active && isWinner ? 0.28 : 0.85 })
        .stroke({ color: state.active ? boxCol : SILICON_THEME.borderDim, width: isWinner ? 1.5 : 1 });
      gfx.moveTo(148, y + 6).lineTo(182, y + 6).stroke({ color: state.active && isWinner ? SILICON_THEME.emerald : SILICON_THEME.slate, width: isWinner ? 2 : 1 });
      if (state.active && !state.stalled) {
        const px = 80 + ((t * 44 + i * 12) % 68);
        gfx.circle(px, y + 6, 2).fill({ color: boxCol });
      }
      unitLbls[i].style.fill = state.active && isWinner ? SILICON_THEME.emerald : SILICON_THEME.textMuted;
    });
    drawPortNodes(gfx, { w: 192, h: 92, inPorts: [{ y: 34, color: SILICON_THEME.cyan }, { y: 56, color: SILICON_THEME.emerald }], outPorts: [{ y: 29, color: col }] });
  };

  mod.updateState = (patch = {}) => {
    state = { ...state, ...patch };
    if (state.stalled) {
      mod.setSubtitle('STALLED WAITING FOR CACHE', SILICON_THEME.rose);
      mod.setStatus('STALL', SILICON_THEME.rose);
      mod.setActive(true, SILICON_THEME.rose);
    } else {
      mod.setSubtitle(`All Compute -> MUX Picks ${state.op} (${state.result})`);
      mod.setStatus(`=${state.result}`, state.active ? SILICON_THEME.emerald : SILICON_THEME.textMain);
      mod.setActive(state.active, SILICON_THEME.emerald);
    }
  };
  mod.tick = (_dt, elapsed) => draw(elapsed);
  draw(0);
  return mod;
}

/** 10. CMOS Full-Adder Grid: Animated Carry-Ripple Wire (Cout -> Cin) across Bit 0 -> Bit 1 -> Bit 2 */
export function createFullAdder(opts = {}) {
  const mod = createSiliconModule({
    title: 'RIPPLE ADDER',
    subtitle: 'Cout -> Cin Bit 0..2',
    w: 176,
    h: 92,
    accent: SILICON_THEME.emerald,
    pins: { left: 3, right: 2 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  const bitLbls = [0, 1, 2].map((b) => createLabel(`B${b}`, 30 + b * 54, 24, { size: 7.5, color: SILICON_THEME.textMuted, anchor: 0.5 }));
  const sumLbls = [0, 1, 2].map((b) => createLabel('S:0', 30 + b * 54, 62, { size: 7.5, color: SILICON_THEME.emerald, anchor: 0.5, weight: '700' }));
  mod._symbolLayer.addChild(gfx, ...bitLbls, ...sumLbls);

  let state = { a: [1, 0, 1], b: [1, 0, 0], cin: [0, 1, 0], sum: [0, 1, 1], cout: [1, 0, 0], active: false };

  const draw = (t) => {
    gfx.clear();
    const { sum, cout, active } = state;
    for (let i = 0; i < 3; i++) {
      const x = 14 + i * 54;
      const sumCol = sum[i] ? SILICON_THEME.emerald : SILICON_THEME.slate;
      gfx.roundRect(x, 31, 34, 22, 3)
        .fill({ color: SILICON_THEME.bgCell })
        .stroke({ color: active ? sumCol : SILICON_THEME.borderDim, width: 1.4 });
      sumLbls[i].text = `S:${sum[i]}`;
      sumLbls[i].style.fill = sum[i] ? SILICON_THEME.emerald : SILICON_THEME.slate;

      // Carry-ripple wire (Cout[i] -> Cin[i+1])
      if (i < 2) {
        const carryHigh = Boolean(cout[i]);
        const cCol = carryHigh ? SILICON_THEME.amber : SILICON_THEME.slate;
        gfx.moveTo(x + 34, 42).lineTo(x + 54, 42).stroke({ color: cCol, width: carryHigh ? 2.2 : 1.2 });
        if (active && carryHigh) {
          const px = x + 34 + ((t * 36) % 20);
          gfx.circle(px, 42, 2.5).fill({ color: 0xffffff });
        }
      }
    }
    drawPortNodes(gfx, { w: 176, h: 92, inPorts: [{ y: 42, color: SILICON_THEME.emerald }], outPorts: [{ y: 42, color: SILICON_THEME.emerald }] });
  };

  mod.updateState = (patch = {}) => {
    state = { ...state, ...patch };
    const resVal = (state.sum[2] << 2) | (state.sum[1] << 1) | state.sum[0];
    mod.setSubtitle(`Ripple 101+001 -> ${state.sum[2]}${state.sum[1]}${state.sum[0]} (${resVal})`);
    mod.setStatus(`SUM=${resVal}`, state.active ? SILICON_THEME.emerald : SILICON_THEME.textMuted);
    mod.setActive(state.active);
    draw(0);
  };
  mod.tick = (_dt, elapsed) => draw(elapsed);
  draw(0);
  return mod;
}

/** 11. XOR Gate */
export function createXorGate(opts = {}) {
  return createGateBase('XOR', (gfx, w, h, stroke) => {
    gfx.moveTo(13, 8).quadraticCurveTo(23, h / 2, 13, h - 8).stroke({ color: stroke, width: 1.8 });
    gfx.moveTo(19, 8).quadraticCurveTo(28, h / 2, 19, h - 8)
      .lineTo(w - 28, h - 8).quadraticCurveTo(w - 14, h / 2, w - 28, 8).closePath()
      .fill({ color: SILICON_THEME.bgModule }).stroke({ color: stroke, width: 1.8 });
  }, opts);
}

/** 12. AND Gate */
export function createAndGate(opts = {}) {
  return createGateBase('AND', (gfx, w, h, stroke) => {
    gfx.moveTo(18, 8).lineTo(w - 34, 8)
      .bezierCurveTo(w - 14, 8, w - 14, h - 8, w - 34, h - 8)
      .lineTo(18, h - 8).closePath()
      .fill({ color: SILICON_THEME.bgModule }).stroke({ color: stroke, width: 1.8 });
  }, opts);
}

/** 13. OR Gate */
export function createOrGate(opts = {}) {
  return createGateBase('OR', (gfx, w, h, stroke) => {
    gfx.moveTo(18, 8).quadraticCurveTo(28, h / 2, 18, h - 8)
      .lineTo(w - 28, h - 8).quadraticCurveTo(w - 14, h / 2, w - 28, 8).closePath()
      .fill({ color: SILICON_THEME.bgModule }).stroke({ color: stroke, width: 1.8 });
  }, opts);
}

/** 14. NOT Inverter */
export function createNotInverter(opts = {}) {
  return createGateBase('NOT', (gfx, w, h, stroke) => {
    gfx.poly([18, 8, w - 24, h / 2, 18, h - 8]).fill({ color: SILICON_THEME.bgModule }).stroke({ color: stroke, width: 1.8 });
    gfx.circle(w - 20, h / 2, 4).fill({ color: SILICON_THEME.bgDeep }).stroke({ color: stroke, width: 1.6 });
  }, { inputs: 1, ...opts });
}

/** 15. NAND Gate */
export function createNandGate(opts = {}) {
  return createGateBase('NAND', (gfx, w, h, stroke) => {
    gfx.moveTo(18, 8).lineTo(w - 38, 8)
      .bezierCurveTo(w - 18, 8, w - 18, h - 8, w - 38, h - 8)
      .lineTo(18, h - 8).closePath()
      .fill({ color: SILICON_THEME.bgModule }).stroke({ color: stroke, width: 1.8 });
    gfx.circle(w - 18, h / 2, 4).fill({ color: SILICON_THEME.bgDeep }).stroke({ color: stroke, width: 1.6 });
  }, opts);
}

/** 16. NOR Gate */
export function createNorGate(opts = {}) {
  return createGateBase('NOR', (gfx, w, h, stroke) => {
    gfx.moveTo(18, 8).quadraticCurveTo(28, h / 2, 18, h - 8)
      .lineTo(w - 30, h - 8).quadraticCurveTo(w - 18, h / 2, w - 30, 8).closePath()
      .fill({ color: SILICON_THEME.bgModule }).stroke({ color: stroke, width: 1.8 });
    gfx.circle(w - 17, h / 2, 4).fill({ color: SILICON_THEME.bgDeep }).stroke({ color: stroke, width: 1.6 });
  }, opts);
}

/** 17. CMOS Transistor Pair: pMOS (top) + nMOS (bottom) between VDD & GND */
export function createCmosTransistorPair(opts = {}) {
  const mod = createSiliconModule({
    title: 'CMOS pMOS/nMOS',
    subtitle: '1.0V VDD <-> GND',
    w: 162,
    h: 78,
    accent: SILICON_THEME.emerald,
    pins: { top: 1, bottom: 1, left: 1, right: 1 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  const vddLbl = createLabel('VDD 1V', 106, 25, { size: 7.5, color: SILICON_THEME.emerald });
  const gndLbl = createLabel('GND 0V', 106, 50, { size: 7.5, color: SILICON_THEME.slate });
  mod._symbolLayer.addChild(gfx, vddLbl, gndLbl);

  let gateHigh = false;
  let isActive = false;

  const draw = (t) => {
    gfx.clear();
    const pmosCol = !gateHigh ? SILICON_THEME.emerald : SILICON_THEME.slate;
    const nmosCol = gateHigh ? SILICON_THEME.cyan : SILICON_THEME.slate;
    gfx.moveTo(92, 26).lineTo(92, 58).stroke({ color: SILICON_THEME.borderDim, width: 2 });
    gfx.rect(72, 28, 12, 10).stroke({ color: pmosCol, width: 1.5 });
    gfx.circle(69, 33, 2.5).stroke({ color: pmosCol, width: 1.3 });
    gfx.rect(72, 44, 12, 10).stroke({ color: nmosCol, width: 1.5 });
    gfx.moveTo(14, 41).lineTo(66, 41).stroke({ color: gateHigh ? SILICON_THEME.emerald : SILICON_THEME.slate, width: 2 });
    gfx.moveTo(92, 41).lineTo(150, 41).stroke({ color: gateHigh ? SILICON_THEME.cyan : SILICON_THEME.emerald, width: 2 });
    if (isActive) {
      const cy = gateHigh ? 41 + ((t * 28) % 16) : 26 + ((t * 28) % 15);
      gfx.circle(92, cy, 2.8).fill({ color: 0xffffff });
    }
  };

  mod.updateState = ({ gateHigh: gh = false, active = false } = {}) => {
    gateHigh = gh;
    isActive = active;
    mod.setSubtitle(gh ? 'nMOS CONDUCT (0V)' : 'pMOS PULL-UP (1V)');
    mod.setStatus(gh ? '1.0V' : '0.0V', gh ? SILICON_THEME.emerald : SILICON_THEME.slate);
    mod.setActive(active, gh ? SILICON_THEME.emerald : SILICON_THEME.cyan);
  };
  mod.tick = (_dt, elapsed) => draw(elapsed);
  draw(0);
  return mod;
}

/** 18. D-Flip-Flop Latch: Edge-Triggered Clock Triangle + Latched Bit LED */
export function createDFlipFlopLatch(opts = {}) {
  const mod = createSiliconModule({
    title: 'D-FLIP-FLOP',
    subtitle: 'Rising-Edge Latch',
    w: 158,
    h: 78,
    accent: SILICON_THEME.amber,
    pins: { left: 2, right: 2 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  const dLbl = createLabel('D', 20, 30, { size: 9, color: SILICON_THEME.textMuted });
  const qLbl = createLabel('Q', 128, 30, { size: 9, color: SILICON_THEME.amber });
  mod._symbolLayer.addChild(gfx, dLbl, qLbl);

  let state = { d: 0, q: 0, latched: false };

  const draw = () => {
    gfx.clear();
    const col = state.latched ? SILICON_THEME.amber : SILICON_THEME.borderDim;
    gfx.roundRect(44, 26, 68, 34, 4).fill({ color: SILICON_THEME.bgCell }).stroke({ color: col, width: 1.6 });
    gfx.poly([44, 48, 54, 53, 44, 58]).stroke({ color: SILICON_THEME.amber, width: 1.4 });
    drawBitStrip(gfx, 72, 36, [state.q], { activeColor: SILICON_THEME.amber, w: 16, h: 14 });
    drawPortNodes(gfx, { w: 158, h: 78, inPorts: [{ y: 34, color: SILICON_THEME.emerald }], outPorts: [{ y: 34, color: col }] });
  };

  mod.updateState = (patch = {}) => {
    state = { ...state, ...patch };
    mod.setStatus(state.latched ? 'LOCKED' : 'HOLD', state.latched ? SILICON_THEME.amber : SILICON_THEME.textMuted);
    mod.setSubtitle(`D=${state.d} -> Q=${state.q}`);
    mod.setActive(state.latched);
    draw();
  };
  draw();
  return mod;
}
