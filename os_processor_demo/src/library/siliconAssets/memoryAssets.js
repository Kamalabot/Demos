import * as PIXI from 'pixi.js';
import { createLabel, createSiliconModule, drawLevelBar, drawPortNodes, SILICON_THEME } from './primitives.js';

/** Shared symbolic SRAM Cache Bank with animated way slots & occupancy bar. */
function createCacheBankBase({ title, subtitle, accent, slots = 6, tierLevel = 1, w = 178, h = 76 } = {}) {
  const mod = createSiliconModule({ title, subtitle, w, h, accent, pins: { top: 2, bottom: 2 } });
  const gfx = new PIXI.Graphics();
  mod._symbolLayer.addChild(gfx);

  let state = { status: 'HIT', addr: '0x00401000', active: false, fillRatio: 0.65 };

  const draw = (t) => {
    gfx.clear();
    const isMiss = state.status === 'MISS' || state.status === 'THRASH';
    const col = isMiss ? SILICON_THEME.rose : accent;
    // Speed tier bars on left (L1=3 bars, L2=2, L3=1)
    for (let i = 0; i < 3; i++) {
      gfx.rect(10, 48 - i * 6, 5, 4).fill({ color: i < (4 - tierLevel) ? col : SILICON_THEME.bgCell });
    }
    // SRAM Cache Line Slots
    const slotW = Math.floor((w - 38) / slots) - 3;
    const activeSlot = Math.floor(t * 2.5) % slots;
    for (let i = 0; i < slots; i++) {
      const sx = 22 + i * (slotW + 3);
      const lit = isMiss ? (i === activeSlot && Math.sin(t * 14) > 0) : (i <= Math.floor(slots * state.fillRatio));
      gfx.roundRect(sx, 27, slotW, 14, 2)
        .fill({ color: lit ? col : SILICON_THEME.bgCell, alpha: lit ? (i === activeSlot && state.active ? 1 : 0.65) : 0.7 })
        .stroke({ color: lit ? col : SILICON_THEME.borderDim, width: 0.9 });
    }
    // Occupancy / Hit-Rate meter
    drawLevelBar(gfx, 22, 46, w - 34, 6, isMiss ? 0.25 : state.fillRatio, col, 10);
    drawPortNodes(gfx, { w, h, inPorts: [{ x: w * 0.5, y: h, color: col }], outPorts: [{ x: w * 0.5, y: 0, color: col }] });
  };

  mod.updateState = (patch = {}) => {
    state = { ...state, ...patch };
    const isMiss = state.status === 'MISS' || state.status === 'THRASH';
    const col = isMiss ? SILICON_THEME.rose : accent;
    mod.setStatus(state.status, col);
    if (state.addr) mod.setSubtitle(state.addr, isMiss ? SILICON_THEME.rose : SILICON_THEME.textMuted);
    mod.setActive(state.active || isMiss, col);
  };
  mod.tick = (_dt, elapsed) => draw(elapsed);
  draw(0);
  return mod;
}

/** 19. 64-Byte Cache Line: 8-cell horizontal block strip (8B x 8) */
export function createCacheLine64B(opts = {}) {
  const mod = createSiliconModule({
    title: '64B CACHE LINE',
    subtitle: '0x00401000..3F',
    w: 174,
    h: 66,
    accent: SILICON_THEME.cyan,
    pins: { left: 2, right: 2 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  mod._symbolLayer.addChild(gfx);
  let state = { tag: '0x00401000..3F', valid: true, hit: false, miss: false };

  const draw = (t) => {
    gfx.clear();
    const col = state.miss ? SILICON_THEME.rose : state.hit ? SILICON_THEME.emerald : SILICON_THEME.cyan;
    const sweep = Math.floor(t * 8) % 8;
    for (let i = 0; i < 8; i++) {
      const cx = 12 + i * 19;
      const bright = state.hit ? (i === sweep ? 1 : 0.75) : state.valid ? 0.45 : 0.15;
      gfx.roundRect(cx, 28, 16, 16, 2)
        .fill({ color: state.miss ? SILICON_THEME.rose : col, alpha: state.miss ? (i % 2 === 0 ? 0.5 : 0.15) : bright })
        .stroke({ color: col, width: 0.9 });
    }
  };

  mod.updateState = (patch = {}) => {
    state = { ...state, ...patch };
    const col = state.miss ? SILICON_THEME.rose : state.hit ? SILICON_THEME.emerald : SILICON_THEME.cyan;
    mod.setSubtitle(state.tag);
    mod.setStatus(state.miss ? 'MISS' : state.hit ? 'HIT' : '64B', col);
    mod.setActive(state.hit || state.miss, col);
  };
  mod.tick = (_dt, elapsed) => draw(elapsed);
  draw(0);
  return mod;
}

/** 20. L1i Instruction Cache Bank */
export function createL1ICacheBank(opts = {}) {
  return createCacheBankBase({ title: 'L1i SRAM (~1ns)', subtitle: '0x00401000', accent: SILICON_THEME.cyan, slots: 8, tierLevel: 1, ...opts });
}

/** 21. L1d Data Cache Bank */
export function createL1DCacheBank(opts = {}) {
  return createCacheBankBase({ title: 'L1d SRAM (~1ns)', subtitle: '0x7FFD2004', accent: SILICON_THEME.emerald, slots: 8, tierLevel: 1, ...opts });
}

/** 22. L2 Unified Core Cache */
export function createL2CacheBank(opts = {}) {
  return createCacheBankBase({ title: 'L2 CACHE (~4ns)', subtitle: '512 KB Core Unified', accent: SILICON_THEME.amber, slots: 6, tierLevel: 2, w: 186, h: 70, ...opts });
}

/** 23. L3 Shared Cache */
export function createL3SharedCache(opts = {}) {
  return createCacheBankBase({ title: 'L3 LLC (~18ns)', subtitle: '16 MB All-Core', accent: SILICON_THEME.violet, slots: 8, tierLevel: 3, w: 204, h: 70, ...opts });
}

/** 24. Hardware Prefetcher: Animated >>> Lookahead Conveyor */
export function createPrefetcherUnit(opts = {}) {
  const mod = createSiliconModule({
    title: 'PREFETCHER',
    subtitle: 'Next +64B Lookahead',
    w: 170,
    h: 68,
    accent: SILICON_THEME.cyan,
    pins: { left: 1, right: 1 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  mod._symbolLayer.addChild(gfx);
  let isActive = false;

  const draw = (t) => {
    gfx.clear();
    const col = isActive ? SILICON_THEME.cyan : SILICON_THEME.slate;
    const offset = isActive ? (t * 28) % 24 : 0;
    for (let i = 0; i < 5; i++) {
      const cx = 18 + i * 26 + offset * 0.6;
      if (cx > 148) continue;
      gfx.moveTo(cx, 28).lineTo(cx + 8, 36).lineTo(cx, 44).stroke({ color: col, width: 2, alpha: 0.4 + (i / 5) * 0.6 });
    }
    drawPortNodes(gfx, { w: 170, h: 68, outPorts: [{ y: 36, color: col }] });
  };

  mod.updateState = ({ nextLine = '0x00401040', active = false } = {}) => {
    isActive = active;
    mod.setSubtitle(`STREAM ${nextLine}`);
    mod.setStatus(active ? 'PREFETCH' : 'IDLE', active ? SILICON_THEME.cyan : SILICON_THEME.textMuted);
    mod.setActive(active);
  };
  mod.tick = (_dt, elapsed) => draw(elapsed);
  draw(0);
  return mod;
}

/** 25. DDR5 RAM DIMM: Physical PCB with 8 DRAM Chips, Gold Pins & Strobe Sweep */
export function createRamModuleDimm(opts = {}) {
  const mod = createSiliconModule({
    title: 'DDR5 RAM (~100ns)',
    subtitle: '350 Cycle Bus Latency',
    w: 224,
    h: 82,
    accent: SILICON_THEME.emerald,
    pins: { top: 6 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  mod._symbolLayer.addChild(gfx);
  let isActive = false;

  const draw = (t) => {
    gfx.clear();
    const sweep = isActive ? Math.floor(t * 10) % 8 : -1;
    // 8 black DRAM chips along the DIMM stick
    for (let i = 0; i < 8; i++) {
      const cx = 12 + i * 25;
      const lit = i === sweep;
      gfx.roundRect(cx, 27, 20, 26, 2)
        .fill({ color: lit ? SILICON_THEME.amber : 0x080e18 })
        .stroke({ color: lit ? 0xffffff : SILICON_THEME.emerald, width: lit ? 1.4 : 0.9, alpha: lit ? 1 : 0.5 });
    }
    // Gold edge connector contacts
    for (let i = 0; i < 18; i++) {
      gfx.rect(14 + i * 11, 57, 6, 5).fill({ color: SILICON_THEME.amber, alpha: 0.75 });
    }
    drawPortNodes(gfx, { w: 224, h: 82, inPorts: [{ x: 112, y: 0, color: SILICON_THEME.amber }] });
  };

  mod.updateState = ({ active = false, action = 'IDLE' } = {}) => {
    isActive = active;
    mod.setSubtitle(action === 'IDLE' ? 'Off-Chip DDR5 (80-100ns)' : action, active ? SILICON_THEME.amber : SILICON_THEME.textMuted);
    mod.setStatus(active ? '64B XFER' : 'READY', active ? SILICON_THEME.amber : SILICON_THEME.emerald);
    mod.setActive(active, SILICON_THEME.amber);
  };
  mod.tick = (_dt, elapsed) => draw(elapsed);
  draw(0);
  return mod;
}

/** 26. Virtual Memory Segment Tower (.text / .data / Heap / Stack) */
export function createMemorySegmentBlock(opts = {}) {
  const mod = createSiliconModule({
    title: 'RAM SEGMENTS',
    subtitle: '.text | .data | Heap | Stack',
    w: 186,
    h: 82,
    accent: SILICON_THEME.cyan,
    pins: { left: 2 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  const segNames = ['.text (R-X)', '.data (RW-)', 'Heap  (▲)', 'Stack (▼)'];
  const segLbls = segNames.map((n, i) => createLabel(n, 20, 26 + i * 10, { size: 7.5, color: SILICON_THEME.textMain }));
  mod._symbolLayer.addChild(gfx, ...segLbls);

  let state = { active: false, fault: false, range: '0x00401000' };

  const draw = (t) => {
    gfx.clear();
    const cols = [SILICON_THEME.cyan, SILICON_THEME.violet, SILICON_THEME.emerald, SILICON_THEME.amber];
    const pulse = 0.55 + Math.sin(t * 5) * 0.35;
    for (let i = 0; i < 4; i++) {
      const y = 26 + i * 10;
      const isFaultRow = state.fault && i === 2;
      gfx.roundRect(12, y, 162, 9, 2)
        .fill({ color: isFaultRow ? SILICON_THEME.rose : cols[i], alpha: state.active ? (i === 0 ? pulse : 0.28) : 0.18 })
        .stroke({ color: isFaultRow ? SILICON_THEME.rose : cols[i], width: 0.8 });
    }
  };

  mod.updateState = (patch = {}) => {
    state = { ...state, ...patch };
    mod.setStatus(state.fault ? '#PF FAULT' : 'MAPPED', state.fault ? SILICON_THEME.rose : SILICON_THEME.cyan);
    mod.setSubtitle(state.fault ? 'UNMAPPED ACCESS!' : state.range, state.fault ? SILICON_THEME.rose : SILICON_THEME.textMuted);
    mod.setActive(state.active || state.fault, state.fault ? SILICON_THEME.rose : SILICON_THEME.cyan);
  };
  mod.tick = (_dt, elapsed) => draw(elapsed);
  draw(0);
  return mod;
}

/** 27. Store Buffer: 3-Slot FIFO Conveyor Chute */
export function createStoreBuffer(opts = {}) {
  const mod = createSiliconModule({
    title: 'STORE BUFFER',
    subtitle: 'Write-Back Queue',
    w: 162,
    h: 68,
    accent: SILICON_THEME.emerald,
    pins: { left: 1, right: 1 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  mod._symbolLayer.addChild(gfx);
  let isActive = false;

  const draw = (t) => {
    gfx.clear();
    const activeSlot = isActive ? Math.floor(t * 4) % 3 : -1;
    for (let i = 0; i < 3; i++) {
      const sx = 18 + i * 44;
      const lit = i === activeSlot;
      gfx.roundRect(sx, 28, 36, 18, 3)
        .fill({ color: lit ? SILICON_THEME.emerald : SILICON_THEME.bgCell, alpha: lit ? 0.85 : 0.8 })
        .stroke({ color: isActive ? SILICON_THEME.emerald : SILICON_THEME.borderDim, width: 1.2 });
    }
    drawPortNodes(gfx, { w: 162, h: 68, inPorts: [{ y: 37, color: SILICON_THEME.emerald }], outPorts: [{ y: 37, color: SILICON_THEME.emerald }] });
  };

  mod.updateState = ({ pending = 'MOV [RBP-4], 6', active = false } = {}) => {
    isActive = active;
    mod.setSubtitle(active ? pending : 'FIFO Committed');
    mod.setStatus(active ? 'FLUSH' : 'EMPTY', active ? SILICON_THEME.emerald : SILICON_THEME.textMuted);
    mod.setActive(active);
  };
  mod.tick = (_dt, elapsed) => draw(elapsed);
  draw(0);
  return mod;
}
