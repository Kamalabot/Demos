import * as PIXI from 'pixi.js';
import { createLabel, createSiliconModule, drawLevelBar, drawPortNodes, SILICON_THEME } from './primitives.js';

/** Shared Set-Associative SRAM Cache Bank with 64B Tag+Data line slots, HIT/MISS & LRU Eviction. */
function createCacheBankBase({ title, subtitle, accent, slots = 6, tierLevel = 1, w = 182, h = 80 } = {}) {
  const mod = createSiliconModule({ title, subtitle, w, h, accent, pins: { top: 2, bottom: 2 } });
  const gfx = new PIXI.Graphics();
  const tagLbl = createLabel('TAG | 64B DATA', 22, 24, { size: 7, color: SILICON_THEME.textMuted });
  mod._symbolLayer.addChild(gfx, tagLbl);

  let state = { status: 'HIT', addr: '0x00401000', lruEvict: false, active: false, fillRatio: 0.65 };

  const draw = (t) => {
    gfx.clear();
    const isMiss = state.status === 'MISS' || state.status === 'THRASH';
    const col = isMiss ? SILICON_THEME.rose : accent;
    for (let i = 0; i < 3; i++) {
      gfx.rect(10, 54 - i * 6, 5, 4).fill({ color: i < (4 - tierLevel) ? col : SILICON_THEME.bgCell });
    }
    const slotW = Math.floor((w - 38) / slots) - 3;
    const activeSlot = Math.floor(t * 2.5) % slots;
    for (let i = 0; i < slots; i++) {
      const sx = 22 + i * (slotW + 3);
      const isLru = state.lruEvict && i === 0;
      const lit = isMiss ? (i === activeSlot && Math.sin(t * 14) > 0) : (i <= Math.floor(slots * state.fillRatio));
      // Tag top + 64B Data bottom split
      gfx.roundRect(sx, 34, slotW, 15, 2)
        .fill({ color: isLru ? SILICON_THEME.rose : (lit ? col : SILICON_THEME.bgCell), alpha: lit || isLru ? 0.8 : 0.7 })
        .stroke({ color: isLru ? SILICON_THEME.amber : (lit ? col : SILICON_THEME.borderDim), width: 0.9 });
      gfx.moveTo(sx + 2, 39).lineTo(sx + slotW - 2, 39).stroke({ color: SILICON_THEME.bgDeep, width: 1 });
    }
    drawLevelBar(gfx, 22, 53, w - 34, 5, isMiss ? 0.25 : state.fillRatio, col, 10);
    drawPortNodes(gfx, { w, h, inPorts: [{ x: w * 0.5, y: h, color: col }], outPorts: [{ x: w * 0.5, y: 0, color: col }] });
  };

  mod.updateState = (patch = {}) => {
    state = { ...state, ...patch };
    const isMiss = state.status === 'MISS' || state.status === 'THRASH';
    const col = isMiss ? SILICON_THEME.rose : accent;
    tagLbl.text = state.lruEvict ? 'LRU EVICT! THRASHING' : `TAG:${String(state.addr).slice(-6)} | 64B`;
    tagLbl.style.fill = state.lruEvict ? SILICON_THEME.rose : SILICON_THEME.textMuted;
    mod.setStatus(state.status, col);
    if (state.addr) mod.setSubtitle(state.addr, isMiss ? SILICON_THEME.rose : SILICON_THEME.textMuted);
    mod.setActive(state.active || isMiss, col);
  };
  mod.tick = (_dt, elapsed) => draw(elapsed);
  draw(0);
  return mod;
}

/** 19. 64-Byte Cache Line */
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
  return createCacheBankBase({ title: 'L2 CACHE (~4ns)', subtitle: '512 KB Core Unified', accent: SILICON_THEME.amber, slots: 6, tierLevel: 2, w: 186, h: 74, ...opts });
}

/** 23. L3 Shared Cache */
export function createL3SharedCache(opts = {}) {
  return createCacheBankBase({ title: 'L3 LLC (~18ns)', subtitle: '16 MB All-Core', accent: SILICON_THEME.violet, slots: 8, tierLevel: 3, w: 204, h: 74, ...opts });
}

/** 24. Prefetcher: Stride Predictor Window (+64B) that visibly invalidates on Far Jump */
export function createPrefetcherUnit(opts = {}) {
  const mod = createSiliconModule({
    title: 'PREFETCHER',
    subtitle: 'Stride +64B Window',
    w: 172,
    h: 74,
    accent: SILICON_THEME.cyan,
    pins: { left: 1, right: 1 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  const winLbl = createLabel('+64B STRIDE', 120, 39, { size: 7.5, color: SILICON_THEME.cyan, anchor: 0.5, weight: '700' });
  mod._symbolLayer.addChild(gfx, winLbl);
  let isActive = false;
  let invalidated = false;

  const draw = (t) => {
    gfx.clear();
    const col = invalidated ? SILICON_THEME.rose : isActive ? SILICON_THEME.cyan : SILICON_THEME.slate;
    const offset = isActive && !invalidated ? (t * 28) % 20 : 0;
    for (let i = 0; i < 4; i++) {
      const cx = 14 + i * 16 + offset * 0.5;
      gfx.moveTo(cx, 31).lineTo(cx + 6, 39).lineTo(cx, 47).stroke({ color: col, width: 2, alpha: 0.45 + (i / 4) * 0.55 });
    }
    // Stride +64B prediction window
    gfx.roundRect(84, 28, 72, 22, 3).fill({ color: SILICON_THEME.bgCell }).stroke({ color: col, width: 1.3 });
    if (invalidated) {
      gfx.moveTo(14, 30).lineTo(156, 48).stroke({ color: SILICON_THEME.rose, width: 1.8 });
    }
    drawPortNodes(gfx, { w: 172, h: 74, outPorts: [{ y: 39, color: col }] });
  };

  mod.updateState = ({ nextLine = '0x00401040', invalidated: inv = false, active = false } = {}) => {
    isActive = active;
    invalidated = inv;
    winLbl.text = inv ? 'INVALID!' : '+64B WIN';
    winLbl.style.fill = inv ? SILICON_THEME.rose : SILICON_THEME.cyan;
    mod.setSubtitle(inv ? 'FAR JUMP FLUSHED STRIDE!' : `STREAM ${nextLine}`, inv ? SILICON_THEME.rose : SILICON_THEME.textMuted);
    mod.setStatus(inv ? 'INVALID' : active ? 'STRIDE' : 'IDLE', inv ? SILICON_THEME.rose : SILICON_THEME.cyan);
    mod.setActive(active || inv, inv ? SILICON_THEME.rose : SILICON_THEME.cyan);
  };
  mod.tick = (_dt, elapsed) => draw(elapsed);
  draw(0);
  return mod;
}

/** 25. DDR5 RAM DIMM: 8 DRAM Chips + 64B Burst Transfer Sweep */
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
    for (let i = 0; i < 8; i++) {
      const cx = 12 + i * 25;
      const lit = i === sweep;
      gfx.roundRect(cx, 27, 20, 26, 2)
        .fill({ color: lit ? SILICON_THEME.amber : 0x080e18 })
        .stroke({ color: lit ? 0xffffff : SILICON_THEME.emerald, width: lit ? 1.4 : 0.9, alpha: lit ? 1 : 0.5 });
    }
    for (let i = 0; i < 18; i++) {
      gfx.rect(14 + i * 11, 57, 6, 5).fill({ color: SILICON_THEME.amber, alpha: 0.75 });
    }
    drawPortNodes(gfx, { w: 224, h: 82, inPorts: [{ x: 112, y: 0, color: SILICON_THEME.amber }] });
  };

  mod.updateState = ({ active = false, action = 'IDLE' } = {}) => {
    isActive = active;
    mod.setSubtitle(action === 'IDLE' ? 'Off-Chip DDR5 (80-100ns)' : action, active ? SILICON_THEME.amber : SILICON_THEME.textMuted);
    mod.setStatus(active ? '64B BURST' : 'READY', active ? SILICON_THEME.amber : SILICON_THEME.emerald);
    mod.setActive(active, SILICON_THEME.amber);
  };
  mod.tick = (_dt, elapsed) => draw(elapsed);
  draw(0);
  return mod;
}

/** 26. Virtual RAM Segments: Color-coded .text (R-X Read-Only) vs .data/Heap/Stack (RW-) */
export function createMemorySegmentBlock(opts = {}) {
  const mod = createSiliconModule({
    title: 'RAM SEGMENTS',
    subtitle: '.text (R-X) vs Stack (RW-)',
    w: 196,
    h: 82,
    accent: SILICON_THEME.cyan,
    pins: { left: 2 },
    ...opts,
  });
  const gfx = new PIXI.Graphics();
  const segNames = ['.text  [R-X]', '.data  [RW-]', 'Heap ▲ [RW-]', 'Stack▼ [RW-]'];
  const segLbls = segNames.map((n, i) => createLabel(n, 20, 26 + i * 10, { size: 7.5, color: SILICON_THEME.textMain }));
  mod._symbolLayer.addChild(gfx, ...segLbls);

  let state = { active: false, fault: false, range: '0x00401000', activeSeg: '.text' };

  const draw = (t) => {
    gfx.clear();
    const cols = [SILICON_THEME.cyan, SILICON_THEME.violet, SILICON_THEME.emerald, SILICON_THEME.amber];
    const pulse = 0.55 + Math.sin(t * 5) * 0.35;
    const activeRow = state.activeSeg === 'Stack' ? 3 : state.activeSeg === 'Heap' ? 2 : 0;
    for (let i = 0; i < 4; i++) {
      const y = 26 + i * 10;
      const isFaultRow = state.fault && i === 2;
      const isHot = state.active && i === activeRow;
      gfx.roundRect(12, y, 172, 9, 2)
        .fill({ color: isFaultRow ? SILICON_THEME.rose : cols[i], alpha: isHot ? pulse : 0.2 })
        .stroke({ color: isFaultRow ? SILICON_THEME.rose : cols[i], width: isHot ? 1.2 : 0.7 });
    }
  };

  mod.updateState = (patch = {}) => {
    state = { ...state, ...patch };
    mod.setStatus(state.fault ? '#PF FAULT' : 'MAPPED', state.fault ? SILICON_THEME.rose : SILICON_THEME.cyan);
    mod.setSubtitle(state.fault ? 'UNMAPPED VA -> SIGSEGV!' : state.range, state.fault ? SILICON_THEME.rose : SILICON_THEME.textMuted);
    mod.setActive(state.active || state.fault, state.fault ? SILICON_THEME.rose : SILICON_THEME.cyan);
  };
  mod.tick = (_dt, elapsed) => draw(elapsed);
  draw(0);
  return mod;
}

/** 27. Store Buffer */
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
