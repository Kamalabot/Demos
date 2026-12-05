export * from './primitives.js';
export * from './assetDefinitions.js';
export * from './cpuAssets.js';
export * from './logicAssets.js';
export * from './memoryAssets.js';
export * from './osMmuAssets.js';
export * from './busIoAssets.js';
export * from './svgExporter.js';

import * as cpu from './cpuAssets.js';
import * as logic from './logicAssets.js';
import * as mem from './memoryAssets.js';
import * as osMmu from './osMmuAssets.js';
import * as busIo from './busIoAssets.js';
import { exportAssetToSvg } from './svgExporter.js';

/**
 * Complete catalog of all 45 reusable PixiJS v8 Silicon & OS Hardware Assets.
 * Every asset exposes `updateState(patch)` and `tick(dt, elapsed)`.
 */
export const SILICON_ASSET_CATALOG = [
  // CPU Core & Control (8)
  { id: 'ProgramCounter', category: 'CPU Core', factory: cpu.createProgramCounter, desc: 'Address track rail with a sliding bookmark needle for the next .text instruction.', demoState: { address: '0x00401006', active: true } },
  { id: 'InstructionRegister', category: 'CPU Core', factory: cpu.createInstructionRegister, desc: '3-chamber byte magazine ([OP][MOD][IMM]) latching fetched machine code.', demoState: { bytes: '83 C0 01', mnemonic: 'add eax, 1', active: true } },
  { id: 'RegisterFile', category: 'CPU Core', factory: cpu.createRegisterFile, desc: 'Live 8-bit LED binary strip (00000110) and RBP/RSP pointer gauges.', demoState: { eax: 6, active: true } },
  { id: 'PrivilegeRingBadge', category: 'CPU Core', factory: cpu.createPrivilegeRingBadge, desc: 'Concentric Ring Shield Radar showing Ring 0 Kernel vs Ring 3 User Sandbox.', demoState: { ring: 3, active: true } },
  { id: 'ControlUnit', category: 'CPU Core', factory: cpu.createControlUnit, desc: '4-quadrant rotary sequencer dial (Fetch -> Decode -> Exec -> WB).', demoState: { phase: 'EXECUTE', active: true } },
  { id: 'InstructionDecoder', category: 'CPU Core', factory: cpu.createInstructionDecoder, desc: '1-to-4 optical fan-out prism splitting opcodes into control-line beams.', demoState: { decoded: 'ADD EAX, 1', opcode: '0x83', active: true } },
  { id: 'Multiplexer', category: 'CPU Core', factory: cpu.createMultiplexer, desc: '4-track railroad switchboard with a pivoting mechanical arm locking onto ADD.', demoState: { select: 'ADD', active: true } },
  { id: 'ClockGenerator', category: 'CPU Core', factory: cpu.createClockGenerator, desc: 'Live scrolling square-wave 3.5 GHz oscilloscope heartbeat.', demoState: { cycle: 42, high: true } },

  // Silicon & Logic (10)
  { id: 'AluUnit', category: 'Silicon & Logic', factory: logic.createAluUnit, desc: 'V-shaped dual-input funnel with spinning execution ring & stall shutter.', demoState: { op: 'ADD', a: 5, b: 1, result: 6, active: true } },
  { id: 'FullAdder', category: 'Silicon & Logic', factory: logic.createFullAdder, desc: '1-bit binary Full Adder internal schematic (XOR + AND + OR).', demoState: { bit: 0, a: 1, b: 1, cin: 0, sum: 0, cout: 1, active: true } },
  { id: 'XorGate', category: 'Silicon & Logic', factory: logic.createXorGate, desc: 'IEEE XOR gate with animated current beads along 1.0V/0.0V leads.', demoState: { a: 1, b: 0, out: 1, active: true } },
  { id: 'AndGate', category: 'Silicon & Logic', factory: logic.createAndGate, desc: 'IEEE AND gate computing carry-out with live current flow.', demoState: { a: 1, b: 1, out: 1, active: true } },
  { id: 'OrGate', category: 'Silicon & Logic', factory: logic.createOrGate, desc: 'IEEE OR gate combining carry signals.', demoState: { a: 0, b: 1, out: 1, active: true } },
  { id: 'NotInverter', category: 'Silicon & Logic', factory: logic.createNotInverter, desc: 'CMOS inverter flipping 1.0V <-> 0.0V with inversion bubble.', demoState: { a: 1, out: 0, active: true } },
  { id: 'NandGate', category: 'Silicon & Logic', factory: logic.createNandGate, desc: 'Universal CMOS NAND gate with live signal beads.', demoState: { a: 1, b: 1, out: 0, active: true } },
  { id: 'NorGate', category: 'Silicon & Logic', factory: logic.createNorGate, desc: 'Universal CMOS NOR gate with live signal beads.', demoState: { a: 0, b: 0, out: 1, active: true } },
  { id: 'CmosTransistorPair', category: 'Silicon & Logic', factory: logic.createCmosTransistorPair, desc: 'pMOS/nMOS transistor schematic between VDD (1.0V) and GND (0.0V).', demoState: { gateHigh: true, active: true } },
  { id: 'DFlipFlopLatch', category: 'Silicon & Logic', factory: logic.createDFlipFlopLatch, desc: 'Edge-triggered flip-flop with clock triangle and latched Q LED.', demoState: { d: 1, q: 1, latched: true } },

  // Memory & Cache (9)
  { id: 'CacheLine64B', category: 'Memory & Cache', factory: mem.createCacheLine64B, desc: '8-cell horizontal 64-byte block strip pulsing on HIT or cracking on MISS.', demoState: { tag: '0x00401000..3F', hit: true } },
  { id: 'L1ICacheBank', category: 'Memory & Cache', factory: mem.createL1ICacheBank, desc: 'On-die ~1ns SRAM way slots & occupancy bar for instruction bytes.', demoState: { status: 'HIT', addr: '0x00401000', active: true } },
  { id: 'L1DCacheBank', category: 'Memory & Cache', factory: mem.createL1DCacheBank, desc: 'On-die ~1ns SRAM way slots & occupancy bar for Stack/Heap variables.', demoState: { status: 'HIT', addr: '0x7FFD2004', active: true } },
  { id: 'L2CacheBank', category: 'Memory & Cache', factory: mem.createL2CacheBank, desc: 'Per-core ~4ns unified cache bank with tier speed bars.', demoState: { status: 'HIT', active: true } },
  { id: 'L3SharedCache', category: 'Memory & Cache', factory: mem.createL3SharedCache, desc: 'Shared all-core ~18ns LLC bank with active fill slots.', demoState: { status: 'FILL', active: true } },
  { id: 'PrefetcherUnit', category: 'Memory & Cache', factory: mem.createPrefetcherUnit, desc: 'Conveyor lookahead scanner firing >>> chevron waves into L1i.', demoState: { nextLine: '0x00401040', active: true } },
  { id: 'RamModuleDimm', category: 'Memory & Cache', factory: mem.createRamModuleDimm, desc: 'DDR5 DIMM PCB with 8 DRAM chips, gold edge pins, and strobe sweep.', demoState: { active: true, action: 'STREAM 64B LINE' } },
  { id: 'MemorySegmentBlock', category: 'Memory & Cache', factory: mem.createMemorySegmentBlock, desc: '4-layer virtual memory tower (.text, .data, Heap, Stack) with fault barrier.', demoState: { range: '0x00401000', active: true } },
  { id: 'StoreBuffer', category: 'Memory & Cache', factory: mem.createStoreBuffer, desc: '3-slot FIFO conveyor chute advancing write-backs to L1d.', demoState: { pending: 'MOV [RBP-4], 6', active: true } },

  // OS & MMU (8)
  { id: 'MmuUnit', category: 'OS & MMU', factory: osMmu.createMmuUnit, desc: 'Keyhole translation bridge (VA -> PA) or red #PF vault gate.', demoState: { va: '0x00401000', pa: '0x1A201000', active: true } },
  { id: 'PageTableLookup', category: 'OS & MMU', factory: osMmu.createPageTableLookup, desc: '2-column VA -> PA mapping matrix with active translation beam.', demoState: { pid: 1, cr3: '0x0010F000', active: true } },
  { id: 'TlbCache', category: 'OS & MMU', factory: osMmu.createTlbCache, desc: 'Fast associative page lookup grid.', demoState: { hit: true, active: true } },
  { id: 'IdtVectorTable', category: 'OS & MMU', factory: osMmu.createIdtVectorTable, desc: 'Interrupt dispatch switchboard with active ISR laser pointer.', demoState: { vector: '0x20: TimerISR', active: true } },
  { id: 'ApicTimer', category: 'OS & MMU', factory: osMmu.createApicTimer, desc: 'Radial countdown chronometer emitting shockwave ring at 0.0ms.', demoState: { remainingMs: 0.0, fired: true } },
  { id: 'SyscallGate', category: 'OS & MMU', factory: osMmu.createSyscallGate, desc: 'Dual-door Ring 3 -> Ring 0 airlock portal sliding open on SYSCALL.', demoState: { call: 'sys_write', active: true } },
  { id: 'InterruptLineIrq', category: 'OS & MMU', factory: osMmu.createInterruptLineIrq, desc: 'Oscilloscope IRQ wire crackling with jagged voltage spike.', demoState: { asserted: true, source: 'APIC' } },
  { id: 'ContextSwitchFrame', category: 'OS & MMU', factory: osMmu.createContextSwitchFrame, desc: '3 stacked saved register cards sliding onto the Kernel Stack.', demoState: { saving: true, pid: 1 } },

  // Buses & I/O (10)
  { id: 'DataBus', category: 'Buses & I/O', factory: busIo.createDataBus, desc: 'Multi-lane 64-bit PCB highway with continuously flowing chevrons.', demoState: { active: true, info: '64B Cache Fill' } },
  { id: 'AddressBus', category: 'Buses & I/O', factory: busIo.createAddressBus, desc: 'Multi-lane address bus carrying VA/PA signals.', demoState: { active: true, info: 'PA: 0x1A201000' } },
  { id: 'ControlBus', category: 'Buses & I/O', factory: busIo.createControlBus, desc: 'Multi-lane control bus carrying R/W, IRQ, and CLK signals.', demoState: { active: true, info: 'MEM_READ | CLK' } },
  { id: 'SignalPacket', category: 'Buses & I/O', factory: busIo.createSignalPacket, desc: 'Glowing energy capsule with shape-coded icon and aura.', demoState: { text: '64B' } },
  { id: 'CrystalOscillator', category: 'Buses & I/O', factory: busIo.createCrystalOscillator, desc: 'Pulsing quartz crystal resonator.', demoState: { active: true } },
  { id: 'PcieLane', category: 'Buses & I/O', factory: busIo.createPcieLane, desc: 'High-speed PCIe x4 serial DMA lane.', demoState: { active: true, info: 'Load ELF' } },
  { id: 'NvmeController', category: 'Buses & I/O', factory: busIo.createNvmeController, desc: 'M.2 NVMe SSD PCB with blinking DMA activity LED.', demoState: { active: true, op: 'DMA -> RAM' } },
  { id: 'UartConsole', category: 'Buses & I/O', factory: busIo.createUartConsole, desc: 'Mini retro CRT terminal with blinking cursor.', demoState: { output: '> 6', active: true } },
  { id: 'BranchPredictor', category: 'Buses & I/O', factory: busIo.createBranchPredictor, desc: '2-way Y-fork track with confidence gauge and flush alert.', demoState: { mispredict: false, active: true } },
  { id: 'StatusFlagsRegister', category: 'Buses & I/O', factory: busIo.createStatusFlagsRegister, desc: '3 cockpit indicator lamps (ZF, SF, CF) from ALU.', demoState: { zf: 0, sf: 0, cf: 0, active: true } },
];

/**
 * Instantiate any catalog asset by ID, apply state & tick, and serialize to SVG + layers.
 */
export function exportCatalogAssetToSvg(assetId, state, options = {}) {
  const entry = SILICON_ASSET_CATALOG.find((item) => item.id === assetId);
  if (!entry) {
    throw new Error(`Unknown silicon asset ID: ${assetId}`);
  }
  const instance = entry.factory();
  const effectiveState = state !== undefined ? state : entry.demoState;
  instance.updateState?.(effectiveState);
  instance.tick?.(options.dt ?? 0.016, options.elapsed ?? 1.2);
  return exportAssetToSvg(instance, { assetId: entry.id, ...options });
}
