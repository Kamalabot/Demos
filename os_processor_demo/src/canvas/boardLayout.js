import { SILICON_THEME } from '../library/siliconAssets/index.js';

/**
 * Deterministic Zone, Module Placement, and Strictly Planar Orthogonal PCB Route Graph.
 * Verified by tests/verifyLayoutAndAssets.mjs: 0 overlaps, 0 loose ends, 0 crossings, 0 box cuts.
 */
export const BOARD_ZONES = [
  { x: 20, y: 10, w: 396, h: 434, title: 'OS KERNEL, INTERRUPTS & SANDBOX CONTROL', color: SILICON_THEME.amber },
  { x: 436, y: 10, w: 474, h: 434, title: 'CPU CORE: FETCH / DECODE / EXECUTE', color: SILICON_THEME.cyan },
  { x: 930, y: 10, w: 440, h: 434, title: 'SILICON CMOS TRANSISTOR & ADDER GRID', color: SILICON_THEME.emerald },
  { x: 20, y: 474, w: 864, h: 316, title: 'SPLIT L1i/L1d -> L2 -> L3 -> MMU TRANSLATION', color: SILICON_THEME.violet },
  { x: 904, y: 474, w: 466, h: 316, title: 'PHYSICAL DDR5 RAM & VIRTUAL SEGMENTS', color: SILICON_THEME.emerald },
];

export const BOARD_NODES = {
  // 1. OS Kernel & Trapdoors
  PrivilegeRingBadge: { x: 28, y: 38, w: 170, h: 78, desc: 'Hardware 2-position privilege toggle (Ring 0 Kernel vs Ring 3 User).' },
  ApicTimer:          { x: 224, y: 38, w: 170, h: 78, desc: 'Hardware countdown timer asserting rising-edge IRQ 0 at 0.0ms.' },
  InterruptLineIrq:   { x: 28, y: 142, w: 162, h: 64, desc: 'Physical IRQ 0 wire asserting 1.0V voltage spike.' },
  IdtVectorTable:     { x: 218, y: 136, w: 186, h: 82, desc: '256-row indexed Interrupt Descriptor Table outputting Kernel RIP.' },
  ContextSwitchFrame: { x: 28, y: 238, w: 174, h: 72, desc: 'Saves/restores RIP, RSP, and registers on Kernel Stack.' },
  UartConsole:        { x: 227, y: 238, w: 168, h: 72, desc: 'Terminal stdout buffer (fd=1) written by Kernel sys_write.' },
  SyscallGate:        { x: 222, y: 344, w: 178, h: 76, desc: 'One-way LSTAR airlock checking RAX=1 (sys_write) before Ring 0 entry.' },

  // 2. CPU Core (PC at Row 2, IR at Row 4 directly above L1i!)
  ClockGenerator:      { x: 454, y: 38, w: 152, h: 78, desc: 'Square-wave oscillator with rising-edge (↑) latch marker.' },
  ControlUnit:         { x: 640, y: 38, w: 162, h: 78, desc: 'Sequencer driving Fetch, Decode, Execute, and Write-Back.' },
  ProgramCounter:      { x: 454, y: 138, w: 174, h: 78, desc: 'Pointer register with (+3B / +2B / JMP) length incrementer.' },
  InstructionDecoder:  { x: 682, y: 138, w: 184, h: 82, desc: 'Combinational matrix fanning opcodes to 1.0V EN_* control pins.' },
  BranchPredictor:     { x: 454, y: 242, w: 170, h: 70, desc: 'Speculative branch predictor tracking TAKEN / FLUSH.' },
  InstructionRegister: { x: 454, y: 344, w: 184, h: 82, desc: 'Bit-sliced IR holding [Opcode | ModR/M | Imm8].' },
  RegisterFile:        { x: 668, y: 340, w: 196, h: 94, desc: 'Segmented 64/32-bit registers (RAX, RDI, RSI, RDX) with WE latch.' },

  // 3. Silicon CMOS Grid
  CmosTransistorPair: { x: 952, y: 38, w: 162, h: 78, desc: 'Complementary pMOS/nMOS MOSFETs bridging VDD (1V) & GND (0V).' },
  XorGate:            { x: 1140, y: 38, w: 96, h: 54, desc: 'CMOS XOR gate computing Sum bit.' },
  AndGate:            { x: 1252, y: 38, w: 96, h: 54, desc: 'CMOS AND gate generating Carry-Out.' },
  Multiplexer:        { x: 952, y: 136, w: 150, h: 86, desc: 'Switchboard wired to Decoder EN_* pins selecting ALU output.' },
  OrGate:             { x: 1140, y: 138, w: 96, h: 54, desc: 'CMOS OR gate combining carries.' },
  DFlipFlopLatch:     { x: 1140, y: 230, w: 158, h: 78, desc: 'Edge-triggered flip-flop latching voltage on rising clock edge.' },
  AluUnit:            { x: 952, y: 340, w: 192, h: 92, desc: 'Parallel circuits (ADDER, LOGIC, SHIFTER) computing simultaneously.' },
  FullAdder:          { x: 1176, y: 340, w: 176, h: 92, desc: 'Bit-level CMOS Adder animating Cout -> Cin carry-ripple.' },

  // 4. Cache Hierarchy & MMU
  MmuUnit:         { x: 24, y: 504, w: 196, h: 82, desc: 'TLB fast-path + 4-level Page Table walk (PML4->PDPT->PD->PT).' },
  L1ICacheBank:    { x: 240, y: 504, w: 182, h: 80, desc: 'Set-associative L1 Instruction SRAM (~1ns) with LRU eviction.' },
  L2CacheBank:     { x: 446, y: 504, w: 186, h: 74, desc: 'Per-core ~4-5ns unified L2 SRAM holding 64-byte lines.' },
  L1DCacheBank:    { x: 668, y: 504, w: 182, h: 80, desc: 'Set-associative L1 Data SRAM (~1ns) for Stack/Heap variables.' },
  PageTableLookup: { x: 29, y: 612, w: 186, h: 76, desc: 'Kernel-managed CR3 Page Table; Present=0 triggers #PF.' },
  PrefetcherUnit:  { x: 245, y: 612, w: 172, h: 74, desc: 'Stride +64B lookahead predictor; invalidated on Far Jump.' },
  L3SharedCache:   { x: 437, y: 612, w: 204, h: 74, desc: 'Shared all-core ~15-20ns Last-Level Cache.' },

  // 5. Physical DDR5 RAM & Segments
  RamModuleDimm:      { x: 916, y: 504, w: 224, h: 82, desc: 'Off-chip DDR5 RAM (~100ns) streaming 64-byte bursts.' },
  MemorySegmentBlock: { x: 1164, y: 504, w: 196, h: 82, desc: 'Color-coded .text (R-X) vs .data/Heap/Stack (RW-) RAM segments.' },
};

/** Exact border port coordinate on a placed node. */
export function portPoint(nodeKey, side, offsetFrac = 0.5) {
  const n = BOARD_NODES[nodeKey];
  if (!n) throw new Error(`Unknown board node: ${nodeKey}`);
  if (side === 'left') return { x: n.x, y: Math.round(n.y + n.h * offsetFrac) };
  if (side === 'right') return { x: n.x + n.w, y: Math.round(n.y + n.h * offsetFrac) };
  if (side === 'top') return { x: Math.round(n.x + n.w * offsetFrac), y: n.y };
  return { x: Math.round(n.x + n.w * offsetFrac), y: n.y + n.h };
}

const ramBotRight = portPoint('RamModuleDimm', 'bottom', 0.78);

/**
 * Strictly Planar, Non-Crossing, Obstacle-Free Orthogonal PCB Traces.
 * Verified by tests/verifyLayoutAndAssets.mjs.
 */
export const BOARD_TRACES = [
  // OS Kernel Traps
  {
    from: 'ApicTimer', to: 'InterruptLineIrq', color: SILICON_THEME.rose,
    pts: [portPoint('ApicTimer', 'bottom', 0.5), { x: 309, y: 124 }, { x: 109, y: 124 }, portPoint('InterruptLineIrq', 'top', 0.5)],
  },
  {
    from: 'InterruptLineIrq', to: 'IdtVectorTable', color: SILICON_THEME.amber,
    pts: [portPoint('InterruptLineIrq', 'right', 0.5), portPoint('IdtVectorTable', 'left', 0.46)],
  },
  {
    from: 'SyscallGate', to: 'UartConsole', color: SILICON_THEME.emerald,
    pts: [portPoint('SyscallGate', 'top', 0.5), portPoint('UartConsole', 'bottom', 0.5)],
  },
  {
    from: 'MmuUnit', to: 'IdtVectorTable', color: SILICON_THEME.rose,
    pts: [portPoint('MmuUnit', 'top', 0.9), { x: 200, y: 462 }, { x: 210, y: 462 }, { x: 210, y: 204 }, portPoint('IdtVectorTable', 'left', 0.83)],
  },

  // ControlUnit outer buses
  {
    from: 'ControlUnit', to: 'PageTableLookup', color: SILICON_THEME.violet,
    pts: [portPoint('ControlUnit', 'top', 0.5), { x: 721, y: 6 }, { x: 6, y: 6 }, { x: 6, y: 716 }, { x: 122, y: 716 }, portPoint('PageTableLookup', 'bottom', 0.5)],
  },
  {
    from: 'ControlUnit', to: 'IdtVectorTable', color: SILICON_THEME.amber,
    pts: [portPoint('ControlUnit', 'top', 0.25), { x: 681, y: 14 }, { x: 422, y: 14 }, { x: 422, y: 162 }, portPoint('IdtVectorTable', 'right', 0.32)],
  },

  // Privilege -> PC (top corridor y=28 -> x=432 -> PC left)
  {
    from: 'PrivilegeRingBadge', to: 'ProgramCounter', color: SILICON_THEME.cyan,
    pts: [portPoint('PrivilegeRingBadge', 'top', 0.5), { x: 113, y: 28 }, { x: 432, y: 28 }, { x: 432, y: 160 }, portPoint('ProgramCounter', 'left', 0.28)],
  },
  {
    from: 'ProgramCounter', to: 'SyscallGate', color: SILICON_THEME.amber,
    pts: [portPoint('ProgramCounter', 'left', 0.72), { x: 428, y: 194 }, { x: 428, y: 368 }, portPoint('SyscallGate', 'right', 0.32)],
  },
  {
    from: 'ProgramCounter', to: 'MmuUnit', color: SILICON_THEME.violet,
    pts: [portPoint('ProgramCounter', 'left', 0.88), { x: 420, y: 207 }, { x: 420, y: 226 }, { x: 14, y: 226 }, { x: 14, y: 488 }, { x: 122, y: 488 }, portPoint('MmuUnit', 'top', 0.5)],
  },

  // CPU Core internal: RegisterFile, IR, Decoder, MUX
  {
    from: 'RegisterFile', to: 'SyscallGate', color: SILICON_THEME.cyan,
    pts: [portPoint('RegisterFile', 'top', 0.2), { x: 707, y: 326 }, { x: 650, y: 326 }, { x: 650, y: 446 }, { x: 410, y: 446 }, { x: 410, y: 394 }, portPoint('SyscallGate', 'right', 0.66)],
  },
  {
    from: 'L1ICacheBank', to: 'InstructionRegister', color: SILICON_THEME.cyan,
    pts: [portPoint('L1ICacheBank', 'top', 0.5), { x: 331, y: 466 }, { x: 442, y: 466 }, { x: 442, y: 385 }, portPoint('InstructionRegister', 'left', 0.5)],
  },
  {
    from: 'InstructionRegister', to: 'InstructionDecoder', color: SILICON_THEME.cyan,
    pts: [portPoint('InstructionRegister', 'right', 0.25), { x: 654, y: 364 }, { x: 654, y: 179 }, portPoint('InstructionDecoder', 'left', 0.5)],
  },
  {
    from: 'InstructionDecoder', to: 'Multiplexer', color: SILICON_THEME.amber,
    pts: [portPoint('InstructionDecoder', 'right', 0.5), portPoint('Multiplexer', 'left', 0.5)],
  },
  {
    from: 'Multiplexer', to: 'AluUnit', color: SILICON_THEME.emerald,
    pts: [portPoint('Multiplexer', 'bottom', 0.5), portPoint('AluUnit', 'top', 0.39)],
  },

  // CPU <-> Silicon ALU & FullAdder
  {
    from: 'RegisterFile', to: 'AluUnit', color: SILICON_THEME.emerald,
    pts: [portPoint('RegisterFile', 'right', 0.34), portPoint('AluUnit', 'left', 0.35)],
  },
  {
    from: 'AluUnit', to: 'RegisterFile', color: SILICON_THEME.emerald,
    pts: [portPoint('AluUnit', 'left', 0.67), portPoint('RegisterFile', 'right', 0.66)],
  },
  {
    from: 'AluUnit', to: 'FullAdder', color: SILICON_THEME.emerald,
    pts: [portPoint('AluUnit', 'right', 0.5), portPoint('FullAdder', 'left', 0.5)],
  },

  // Cache Hierarchy & MMU <-> CPU <-> DDR5 RAM
  {
    from: 'PrefetcherUnit', to: 'L1ICacheBank', color: SILICON_THEME.cyan,
    pts: [portPoint('PrefetcherUnit', 'top', 0.5), portPoint('L1ICacheBank', 'bottom', 0.5)],
  },
  {
    from: 'MmuUnit', to: 'PageTableLookup', color: SILICON_THEME.violet,
    pts: [portPoint('MmuUnit', 'bottom', 0.5), portPoint('PageTableLookup', 'top', 0.5)],
  },
  {
    from: 'MmuUnit', to: 'RamModuleDimm', color: SILICON_THEME.violet,
    pts: [portPoint('MmuUnit', 'bottom', 0.88), { x: 196, y: 598 }, { x: 226, y: 598 }, { x: 226, y: 740 }, { x: ramBotRight.x, y: 740 }, ramBotRight],
  },
  {
    from: 'RamModuleDimm', to: 'MemorySegmentBlock', color: SILICON_THEME.emerald,
    pts: [portPoint('RamModuleDimm', 'right', 0.5), portPoint('MemorySegmentBlock', 'left', 0.5)],
  },
  {
    from: 'RamModuleDimm', to: 'L3SharedCache', color: SILICON_THEME.amber,
    pts: [portPoint('RamModuleDimm', 'bottom', 0.5), { x: 1028, y: 700 }, { x: 539, y: 700 }, portPoint('L3SharedCache', 'bottom', 0.5)],
  },
  {
    from: 'L3SharedCache', to: 'L2CacheBank', color: SILICON_THEME.amber,
    pts: [portPoint('L3SharedCache', 'top', 0.5), portPoint('L2CacheBank', 'bottom', 0.5)],
  },
  {
    from: 'L2CacheBank', to: 'L1ICacheBank', color: SILICON_THEME.cyan,
    pts: [portPoint('L2CacheBank', 'left', 0.5), portPoint('L1ICacheBank', 'right', 0.46)],
  },
  {
    from: 'L2CacheBank', to: 'L1DCacheBank', color: SILICON_THEME.emerald,
    pts: [portPoint('L2CacheBank', 'right', 0.5), portPoint('L1DCacheBank', 'left', 0.46)],
  },
  {
    from: 'L1DCacheBank', to: 'RegisterFile', color: SILICON_THEME.emerald,
    pts: [portPoint('L1DCacheBank', 'top', 0.5), { x: 759, y: 434 }],
  },
];
