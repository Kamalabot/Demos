import * as PIXI from 'pixi.js';
import { createLabel, createSiliconModule, drawBitStrip, drawPortNodes, SILICON_THEME } from './primitives.js';

/** Shared symbolic IEEE/ANSI Logic Gate with animated current beads along 1.0V / 0.0V wires. */
function createGateBase(name, drawShape, { inputs = 2, w = 96, h = 54 } = {}) {
  const root = new PIXI.Container();
  const gfx = new PIXI.Graphics();
  const title = createLabel(name, w / 2, h / 2, { size: 9.5, color: SILICON_THEME.textMain, anchor: 0.5, weight: '700' });
  const outLbl = createLabel('0V', w + 4, h / 2, { size: 8.5, color: SILICON_THEME.slate, anchor: 0 });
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

/** 9. Arithmetic Logic Unit (ALU): V-shaped Dual-Input Execution Funnel + Spinning Gear */
export function createAluUnit(opts = {}) {
  const mod = createSiliconModule({
    title: 'ALU CORE',
    subtitle: 'ADD (5, 1) -> 6',
    w: 186,
    h: 88,
    accent: SILICON_THEME.emerald,
    pins: { left: 3, top: 2, right: 2 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  const gearLbl = createLabel('ADD', 120, 44, { size: 10, color: SILICON_THEME.emerald, anchor: 0.5, weight: '700' });
  mod._symbolLayer.addChild(gfx, gearLbl);

  let state = { op: 'ADD', a: 5, b: 1, result: 6, stalled: false, active: false };

  const draw = (t) => {
    gfx.clear();
    const col = state.stalled ? SILICON_THEME.rose : state.active ? SILICON_THEME.emerald : SILICON_THEME.borderDim;
    // Classic V-notched ALU silhouette
    gfx.poly([16, 26, 62, 26, 70, 44, 62, 62, 16, 62, 28, 44])
      .fill({ color: SILICON_THEME.bgCell })
      .stroke({ color: col, width: 1.8 });
    // Spinning execution ring inside right chamber
    const cx = 120, cy = 44, r = 14;
    gfx.circle(cx, cy, r).stroke({ color: col, width: 1.4, alpha: 0.6 });
    const ang = state.active && !state.stalled ? t * 4 : 0;
    for (let i = 0; i < 4; i++) {
      const a = ang + (Math.PI / 2) * i;
      gfx.circle(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 2.2).fill({ color: col });
    }
    drawPortNodes(gfx, { w: 186, h: 88, inPorts: [{ y: 34, color: SILICON_THEME.emerald }, { y: 54, color: SILICON_THEME.cyan }], outPorts: [{ y: 44, color: col }] });
  };

  mod.updateState = (patch = {}) => {
    state = { ...state, ...patch };
    if (state.stalled) {
      gearLbl.text = 'STALL';
      gearLbl.style.fill = SILICON_THEME.rose;
      mod.setSubtitle('PIPELINE FROZEN (WAIT RAM)', SILICON_THEME.rose);
      mod.setStatus('STALLED', SILICON_THEME.rose);
      mod.setActive(true, SILICON_THEME.rose);
    } else {
      gearLbl.text = state.op;
      gearLbl.style.fill = SILICON_THEME.emerald;
      mod.setSubtitle(`${state.op}(${state.a}, ${state.b}) -> ${state.result}`);
      mod.setStatus(`=${state.result}`, state.active ? SILICON_THEME.emerald : SILICON_THEME.textMain);
      mod.setActive(state.active, SILICON_THEME.emerald);
    }
  };
  mod.tick = (_dt, elapsed) => draw(elapsed);
  draw(0);
  return mod;
}

/** 10. 1-Bit Full Adder: Internal 2-Half-Adder Schematic */
export function createFullAdder(opts = {}) {
  const mod = createSiliconModule({
    title: 'FULL ADDER',
    subtitle: 'Bit 0: 1+1 -> S=0 C=1',
    w: 162,
    h: 76,
    accent: SILICON_THEME.emerald,
    pins: { left: 3, right: 2 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  mod._symbolLayer.addChild(gfx);
  let state = { bit: 0, a: 1, b: 1, cin: 0, sum: 0, cout: 1, active: false };

  const draw = () => {
    gfx.clear();
    const { a, b, cin, sum, cout, active } = state;
    const cA = a ? SILICON_THEME.emerald : SILICON_THEME.slate;
    const cB = b ? SILICON_THEME.emerald : SILICON_THEME.slate;
    const cS = sum ? SILICON_THEME.emerald : SILICON_THEME.slate;
    const cC = cout ? SILICON_THEME.amber : SILICON_THEME.slate;

    gfx.moveTo(8, 30).lineTo(44, 30).stroke({ color: cA, width: 2 });
    gfx.moveTo(8, 42).lineTo(44, 42).stroke({ color: cB, width: 2 });
    gfx.moveTo(8, 54).lineTo(86, 54).stroke({ color: cin ? SILICON_THEME.amber : SILICON_THEME.slate, width: 1.6 });

    // Half-adder XOR & AND blocks
    gfx.roundRect(44, 25, 34, 20, 4).fill({ color: SILICON_THEME.bgCell }).stroke({ color: active ? SILICON_THEME.cyan : SILICON_THEME.borderDim, width: 1.3 });
    gfx.roundRect(96, 28, 34, 20, 4).fill({ color: SILICON_THEME.bgCell }).stroke({ color: active ? SILICON_THEME.emerald : SILICON_THEME.borderDim, width: 1.3 });

    gfx.moveTo(130, 34).lineTo(156, 34).stroke({ color: cS, width: 2.2 });
    gfx.moveTo(130, 48).lineTo(156, 48).stroke({ color: cC, width: 2.2 });
    drawPortNodes(gfx, { w: 162, h: 76, inPorts: [{ y: 30, color: cA }, { y: 42, color: cB }], outPorts: [{ y: 34, color: cS }, { y: 48, color: cC }] });
  };

  mod.updateState = (patch = {}) => {
    state = { ...state, ...patch };
    mod.setSubtitle(`B${state.bit}: ${state.a}+${state.b}+C${state.cin} -> S=${state.sum} C=${state.cout}`);
    mod.setStatus(`S:${state.sum} C:${state.cout}`, state.active ? SILICON_THEME.emerald : SILICON_THEME.textMuted);
    mod.setActive(state.active);
    draw();
  };
  draw();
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
    w: 156,
    h: 78,
    accent: SILICON_THEME.emerald,
    pins: { top: 1, bottom: 1, left: 1, right: 1 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  const vddLbl = createLabel('VDD', 110, 25, { size: 8, color: SILICON_THEME.emerald });
  const gndLbl = createLabel('GND', 110, 50, { size: 8, color: SILICON_THEME.slate });
  mod._symbolLayer.addChild(gfx, vddLbl, gndLbl);

  let gateHigh = false;
  let isActive = false;

  const draw = (t) => {
    gfx.clear();
    const pmosCol = !gateHigh ? SILICON_THEME.emerald : SILICON_THEME.slate;
    const nmosCol = gateHigh ? SILICON_THEME.cyan : SILICON_THEME.slate;
    // Vertical power rail
    gfx.moveTo(92, 26).lineTo(92, 58).stroke({ color: SILICON_THEME.borderDim, width: 2 });
    // pMOS top symbol (with bubble)
    gfx.rect(72, 28, 12, 10).stroke({ color: pmosCol, width: 1.5 });
    gfx.circle(69, 33, 2.5).stroke({ color: pmosCol, width: 1.3 });
    // nMOS bottom symbol
    gfx.rect(72, 44, 12, 10).stroke({ color: nmosCol, width: 1.5 });
    // Gate lead
    gfx.moveTo(14, 41).lineTo(66, 41).stroke({ color: gateHigh ? SILICON_THEME.emerald : SILICON_THEME.slate, width: 2 });
    // Output lead
    gfx.moveTo(92, 41).lineTo(148, 41).stroke({ color: gateHigh ? SILICON_THEME.cyan : SILICON_THEME.emerald, width: 2 });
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
    w: 152,
    h: 78,
    accent: SILICON_THEME.amber,
    pins: { left: 2, right: 2 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  const dLbl = createLabel('D', 20, 30, { size: 9, color: SILICON_THEME.textMuted });
  const qLbl = createLabel('Q', 124, 30, { size: 9, color: SILICON_THEME.amber });
  mod._symbolLayer.addChild(gfx, dLbl, qLbl);

  let state = { d: 0, q: 0, latched: false };

  const draw = () => {
    gfx.clear();
    const col = state.latched ? SILICON_THEME.amber : SILICON_THEME.borderDim;
    gfx.roundRect(42, 26, 68, 34, 4).fill({ color: SILICON_THEME.bgCell }).stroke({ color: col, width: 1.6 });
    // Clock edge triangle '>'
    gfx.poly([42, 48, 52, 53, 42, 58]).stroke({ color: SILICON_THEME.amber, width: 1.4 });
    // Stored Q LED inside box
    drawBitStrip(gfx, 70, 36, [state.q], { activeColor: SILICON_THEME.amber, w: 16, h: 14 });
    drawPortNodes(gfx, { w: 152, h: 78, inPorts: [{ y: 34, color: SILICON_THEME.emerald }], outPorts: [{ y: 34, color: col }] });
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
