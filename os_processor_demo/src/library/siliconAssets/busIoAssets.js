import * as PIXI from 'pixi.js';
import { createLabel, createSiliconModule, drawLevelBar, SILICON_THEME } from './primitives.js';

/** Shared Multi-Lane Animated PCB Highway Bus */
function createBusBase(title, subtitle, accent, opts = {}) {
  const w = opts.w ?? 206;
  const h = opts.h ?? 44;
  const root = new PIXI.Container();
  root.label = title.toLowerCase().replace(/\s+/g, '-');
  const gfx = new PIXI.Graphics();
  gfx.label = 'bus-lanes';
  const lbl = createLabel(`${title} · ${subtitle}`, 10, 6, { size: 9, color: accent, weight: '700' });
  lbl.label = 'bus-label';
  root.addChild(gfx, lbl);

  let isActive = false;

  const draw = (t) => {
    gfx.clear();
    gfx.roundRect(0, 0, w, h, 4).fill({ color: SILICON_THEME.bgDeep }).stroke({ color: isActive ? accent : SILICON_THEME.borderDim, width: isActive ? 1.8 : 1 });
    for (let lane = 0; lane < 2; lane++) {
      const ly = 24 + lane * 10;
      gfx.moveTo(8, ly).lineTo(w - 8, ly).stroke({ color: isActive ? accent : SILICON_THEME.borderDim, width: 1.2, alpha: 0.45 });
      if (isActive) {
        const shift = (t * 48 + lane * 14) % 28;
        for (let cx = 12 + shift; cx < w - 12; cx += 28) {
          gfx.moveTo(cx - 4, ly - 3).lineTo(cx + 2, ly).lineTo(cx - 4, ly + 3).stroke({ color: accent, width: 1.5 });
        }
      }
    }
  };

  root.updateState = ({ active = false, info = subtitle } = {}) => {
    isActive = active;
    lbl.text = `${title} · ${info}`;
    draw(0);
  };
  root.tick = (_dt, elapsed) => draw(elapsed);
  draw(0);
  return root;
}

/** 36. Data Bus */
export function createDataBus(opts = {}) {
  return createBusBase('DATA BUS', '64-bit Bidir', SILICON_THEME.emerald, opts);
}

/** 37. Address Bus */
export function createAddressBus(opts = {}) {
  return createBusBase('ADDR BUS', '48-bit VA/PA', SILICON_THEME.violet, opts);
}

/** 38. Control Bus */
export function createControlBus(opts = {}) {
  return createBusBase('CTRL BUS', 'R/W | IRQ | CLK', SILICON_THEME.amber, opts);
}

/** 39. Animated Game-Style Energy Signal Packet (64B block, IRQ bolt, or Opcode capsule) */
export function createSignalPacket({ label = '64B', color = SILICON_THEME.cyan, w = 78, h = 26 } = {}) {
  const root = new PIXI.Container();
  root.label = 'signal-packet';
  const gfx = new PIXI.Graphics();
  gfx.label = 'packet-capsule';
  const txt = createLabel(label, 8, 0, { size: 9.5, color, anchor: 0.5, weight: '700' });
  txt.label = 'packet-label';
  root.addChild(gfx, txt);

  let curTint = color;
  let curText = label;

  const draw = (t = 0) => {
    gfx.clear();
    const glow = 0.25 + Math.sin(t * 10) * 0.12;
    // Outer aura
    gfx.roundRect(-w / 2 - 3, -h / 2 - 3, w + 6, h + 6, 8).fill({ color: curTint, alpha: glow });
    // Capsule body
    gfx.roundRect(-w / 2, -h / 2, w, h, 6).fill({ color: SILICON_THEME.bgDeep }).stroke({ color: curTint, width: 1.8 });
    // Left symbolic micro-badge (8-block grid for 64B, diamond for IRQ/others)
    const ix = -w / 2 + 8;
    if (String(curText).includes('64B')) {
      for (let i = 0; i < 4; i++) {
        gfx.rect(ix + (i % 2) * 5, -5 + Math.floor(i / 2) * 5, 4, 4).fill({ color: curTint });
      }
    } else {
      gfx.poly([ix + 4, -6, ix + 9, 0, ix + 4, 6, ix - 1, 0]).fill({ color: curTint });
    }
  };

  root.updateState = ({ text = label, tint = color } = {}) => {
    curText = text;
    curTint = tint;
    txt.text = text;
    txt.style.fill = tint;
    draw(0);
  };
  root.tick = (_dt, elapsed) => draw(elapsed);
  draw(0);
  return root;
}

/** 40. Crystal Oscillator: Pulsing Quartz Resonator */
export function createCrystalOscillator(opts = {}) {
  const mod = createSiliconModule({
    title: 'XTAL 100MHz',
    subtitle: 'Quartz Reference',
    w: 158,
    h: 66,
    accent: SILICON_THEME.amber,
    pins: { right: 2 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  mod._symbolLayer.addChild(gfx);
  let active = true;

  const draw = (t) => {
    gfx.clear();
    const cx = 79, cy = 38;
    const r = active ? 8 + Math.sin(t * 8) * 3 : 8;
    gfx.circle(cx, cy, r + 4).stroke({ color: SILICON_THEME.amber, width: 1, alpha: 0.35 });
    gfx.poly([cx, cy - 10, cx + 10, cy, cx, cy + 10, cx - 10, cy])
      .fill({ color: SILICON_THEME.bgCell })
      .stroke({ color: SILICON_THEME.amber, width: 1.6 });
  };

  mod.updateState = ({ active: a = true } = {}) => {
    active = a;
    mod.setStatus(a ? 'OSC' : 'OFF', a ? SILICON_THEME.amber : SILICON_THEME.slate);
    mod.setActive(a);
  };
  mod.tick = (_dt, elapsed) => draw(elapsed);
  draw(0);
  return mod;
}

/** 41. PCIe x4 Lane */
export function createPcieLane(opts = {}) {
  return createBusBase('PCIe x4', 'DMA Lane', SILICON_THEME.cyan, opts);
}

/** 42. NVMe SSD Controller: M.2 PCB + Gold Pins + DMA LEDs */
export function createNvmeController(opts = {}) {
  const mod = createSiliconModule({
    title: 'NVMe M.2 SSD',
    subtitle: 'ELF Binary Storage',
    w: 168,
    h: 68,
    accent: SILICON_THEME.cyan,
    pins: { top: 2 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  mod._symbolLayer.addChild(gfx);
  let active = false;

  const draw = (t) => {
    gfx.clear();
    for (let i = 0; i < 3; i++) {
      gfx.roundRect(24 + i * 38, 28, 30, 16, 2).fill({ color: 0x090f1a }).stroke({ color: SILICON_THEME.borderDim, width: 1 });
    }
    const blink = active && Math.sin(t * 14) > 0;
    gfx.circle(148, 36, 4).fill({ color: blink ? SILICON_THEME.emerald : SILICON_THEME.slate });
  };

  mod.updateState = ({ active: a = false, op = 'IDLE' } = {}) => {
    active = a;
    mod.setSubtitle(op === 'IDLE' ? 'program.py / ELF' : op);
    mod.setStatus(a ? 'DMA' : 'DISK', a ? SILICON_THEME.cyan : SILICON_THEME.textMuted);
    mod.setActive(a, SILICON_THEME.cyan);
  };
  mod.tick = (_dt, elapsed) => draw(elapsed);
  draw(0);
  return mod;
}

/** 43. UART / Terminal Buffer: Retro CRT Screen + Blinking Cursor */
export function createUartConsole(opts = {}) {
  const mod = createSiliconModule({
    title: 'TERMINAL CRT',
    subtitle: 'stdout (fd=1)',
    w: 168,
    h: 72,
    accent: SILICON_THEME.emerald,
    pins: { left: 2 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  const outLbl = createLabel('> _', 18, 30, { size: 11, color: SILICON_THEME.emerald, weight: '700' });
  mod._symbolLayer.addChild(gfx, outLbl);
  let curOut = '> _';
  let active = false;

  const draw = (t) => {
    gfx.clear();
    gfx.roundRect(12, 26, 144, 24, 3).fill({ color: 0x04080e }).stroke({ color: active ? SILICON_THEME.emerald : SILICON_THEME.borderDim, width: 1.2 });
    const cursor = Math.sin(t * 5) > 0 ? '█' : '';
    outLbl.text = curOut.endsWith('_') ? curOut : `${curOut} ${cursor}`;
  };

  mod.updateState = ({ output = '> _', active: a = false } = {}) => {
    curOut = output;
    active = a;
    mod.setStatus(a ? 'WRITE' : 'TTY', a ? SILICON_THEME.emerald : SILICON_THEME.textMuted);
    mod.setActive(a);
  };
  mod.tick = (_dt, elapsed) => draw(elapsed);
  draw(0);
  return mod;
}

/** 44. Branch Predictor: 2-Way Y-Fork Track + Confidence Bar */
export function createBranchPredictor(opts = {}) {
  const mod = createSiliconModule({
    title: 'BRANCH PRED',
    subtitle: 'Speculative PC',
    w: 170,
    h: 70,
    accent: SILICON_THEME.cyan,
    pins: { left: 1, right: 1 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  mod._symbolLayer.addChild(gfx);
  let state = { mispredict: false, active: false };

  const draw = () => {
    gfx.clear();
    const col = state.mispredict ? SILICON_THEME.rose : SILICON_THEME.cyan;
    // Y-fork track
    gfx.moveTo(14, 38).lineTo(54, 38).stroke({ color: col, width: 2 });
    gfx.moveTo(54, 38).lineTo(96, 29).stroke({ color: state.mispredict ? SILICON_THEME.rose : SILICON_THEME.emerald, width: 2 });
    gfx.moveTo(54, 38).lineTo(96, 47).stroke({ color: SILICON_THEME.borderDim, width: 1.4 });
    drawLevelBar(gfx, 104, 34, 52, 8, state.mispredict ? 0.15 : 0.9, col, 6);
  };

  mod.updateState = (patch = {}) => {
    state = { ...state, ...patch };
    const col = state.mispredict ? SILICON_THEME.rose : SILICON_THEME.cyan;
    mod.setStatus(state.mispredict ? 'FLUSH' : '98%', col);
    mod.setSubtitle(state.mispredict ? 'MISPREDICT -> FLUSH!' : 'PREDICT: TAKEN');
    mod.setActive(state.active || state.mispredict, col);
    draw();
  };
  draw();
  return mod;
}

/** 45. RFLAGS Status Register: 3 Cockpit Indicator Lamps (ZF, SF, CF) */
export function createStatusFlagsRegister(opts = {}) {
  const mod = createSiliconModule({
    title: 'RFLAGS',
    subtitle: 'ALU Condition Lamps',
    w: 162,
    h: 68,
    accent: SILICON_THEME.emerald,
    pins: { left: 2, right: 1 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  const names = ['ZF', 'SF', 'CF'];
  const lbls = names.map((n, i) => createLabel(n, 32 + i * 44, 36, { size: 9, color: SILICON_THEME.textMain, anchor: 0.5, weight: '700' }));
  mod._symbolLayer.addChild(gfx, ...lbls);
  let flags = [0, 0, 0];

  const draw = () => {
    gfx.clear();
    flags.forEach((v, i) => {
      const cx = 32 + i * 44;
      gfx.circle(cx, 36, 11)
        .fill({ color: v ? SILICON_THEME.emerald : SILICON_THEME.bgCell, alpha: v ? 0.35 : 0.9 })
        .stroke({ color: v ? SILICON_THEME.emerald : SILICON_THEME.borderDim, width: 1.5 });
    });
  };

  mod.updateState = ({ zf = 0, sf = 0, cf = 0, active = false } = {}) => {
    flags = [zf, sf, cf];
    mod.setStatus(`${zf}${sf}${cf}`, active ? SILICON_THEME.emerald : SILICON_THEME.textMuted);
    mod.setActive(active);
    draw();
  };
  draw();
  return mod;
}
