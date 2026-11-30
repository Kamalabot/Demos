/**
 * Standardized Hardware Conformance Schema for all 45 Silicon & OS Assets.
 * Decouples simulation state & port voltage booleans (1.0V vs 0.0V) from PixiJS renderers.
 */
export const ASSET_DEFINITIONS = {
  // === CPU CORE & CONTROL (8) ===
  ProgramCounter: {
    id: 'program_counter',
    domain: 'CPU_CORE',
    significance: 'Pointer register holding virtual address of the next instruction in .text RAM.',
    ports: { in: ['pc_next', 'clk_edge'], out: ['va_pc'] },
    defaultVisualState: { address: '0x00401000', stepBytes: 3, isJump: false, active: false, stalled: false },
  },
  InstructionRegister: {
    id: 'instruction_register',
    domain: 'CPU_CORE',
    significance: 'Flip-flop bank latching raw fetched machine opcode bytes (Opcode | ModR/M | Imm).',
    ports: { in: ['l1i_bytes', 'clk_edge'], out: ['ir_opcode_bits'] },
    defaultVisualState: { bytes: '83 C0 01', mnemonic: 'add eax, 1', active: false },
  },
  RegisterFile: {
    id: 'register_file',
    domain: 'CPU_CORE',
    significance: 'Ultra-fast D-flip-flop storage cells (EAX/RAX, RDI, RSI, RDX, RBP, RSP) with Write-Enable.',
    ports: { in: ['alu_result', 'l1d_data', 'reg_wr'], out: ['bus_a', 'bus_b'] },
    defaultVisualState: { eax: 5, rax: 5, rdi: 0, rsi: '0x00000000', rdx: 0, writeEnable: false, active: false },
  },
  PrivilegeRingBadge: {
    id: 'cpl_shield',
    domain: 'OS_KERNEL',
    significance: 'Hardware 2-bit Current Privilege Level toggle (Ring 0 Unlocked Kernel vs Ring 3 Sandboxed User).',
    ports: { in: ['sysret_or_irq'], out: ['cpl_bit'] },
    defaultVisualState: { ring: 0, active: true },
  },
  ControlUnit: {
    id: 'control_unit',
    domain: 'CPU_CORE',
    significance: 'Finite-state sequencer driving Fetch, Decode, Execute, and Write-Back phases.',
    ports: { in: ['clk_edge', 'irq_line'], out: ['phase_ctrl'] },
    defaultVisualState: { phase: 'FETCH', active: false },
  },
  InstructionDecoder: {
    id: 'instruction_decoder',
    domain: 'CPU_CORE',
    significance: 'Combinational gate matrix fanning opcode bits into 1-bit MUX control wires (1.0V vs 0.0V).',
    ports: { in: ['ir_opcode_bits'], out: ['en_add', 'en_sub', 'reg_wr', 'mem_rd', 'en_sys'] },
    defaultVisualState: { decoded: 'ADD EAX, 1', opcode: '0x83', activePin: 'EN_ADD', active: false },
  },
  Multiplexer: {
    id: 'alu_mux',
    domain: 'CPU_CORE',
    significance: 'Railroad switchboard wired to Decoder EN_* pins routing one parallel ALU output onto result bus.',
    ports: { in: ['alu_adder', 'alu_logic', 'alu_shifter', 'en_add'], out: ['alu_result'] },
    defaultVisualState: { select: 'ADD', activePin: 'EN_ADD', active: false },
  },
  ClockGenerator: {
    id: 'sys_clock',
    domain: 'CPU_CORE',
    significance: 'Square-wave oscillator with rising-edge marker (↑) synchronizing flip-flop latches.',
    ports: { in: ['xtal_ref'], out: ['clk_edge'] },
    defaultVisualState: { cycle: 0, high: false, risingEdge: false },
  },

  // === SILICON & LOGIC GATES (10) ===
  AluUnit: {
    id: 'alu_core',
    domain: 'SILICON_CMOS',
    significance: 'Parallel arithmetic/logic circuits (ADDER, LOGIC, SHIFTER) receiving Bus A & Bus B simultaneously.',
    ports: { in: ['bus_a', 'bus_b'], out: ['alu_adder', 'alu_logic', 'alu_shifter'] },
    defaultVisualState: { op: 'ADD', a: 5, b: 1, result: 6, stalled: false, active: false },
  },
  FullAdder: {
    id: 'full_adder',
    domain: 'SILICON_CMOS',
    significance: 'Bit-level CMOS Adder with animated Cout -> Cin carry-ripple wire across Bit 0 -> Bit 1 -> Bit 2.',
    ports: { in: ['a_bits', 'b_bits', 'cin'], out: ['sum_bits', 'cout'] },
    defaultVisualState: { a: [1, 0, 1], b: [1, 0, 0], cin: [0, 1, 0], sum: [0, 1, 1], cout: [1, 0, 0], active: false },
  },
  XorGate: { id: 'xor_gate', domain: 'SILICON_CMOS', significance: 'CMOS XOR gate computing sum bit.', ports: { in: ['a', 'b'], out: ['y'] }, defaultVisualState: { a: 1, b: 0, out: 1, active: false } },
  AndGate: { id: 'and_gate', domain: 'SILICON_CMOS', significance: 'CMOS AND gate computing carry generate.', ports: { in: ['a', 'b'], out: ['y'] }, defaultVisualState: { a: 1, b: 1, out: 1, active: false } },
  OrGate: { id: 'or_gate', domain: 'SILICON_CMOS', significance: 'CMOS OR gate combining half-adder carries.', ports: { in: ['a', 'b'], out: ['y'] }, defaultVisualState: { a: 0, b: 1, out: 1, active: false } },
  NotInverter: { id: 'not_gate', domain: 'SILICON_CMOS', significance: 'CMOS inverter flipping 1.0V <-> 0.0V.', ports: { in: ['a'], out: ['y'] }, defaultVisualState: { a: 1, out: 0, active: false } },
  NandGate: { id: 'nand_gate', domain: 'SILICON_CMOS', significance: 'Universal CMOS NAND gate.', ports: { in: ['a', 'b'], out: ['y'] }, defaultVisualState: { a: 1, b: 1, out: 0, active: false } },
  NorGate: { id: 'nor_gate', domain: 'SILICON_CMOS', significance: 'Universal CMOS NOR gate.', ports: { in: ['a', 'b'], out: ['y'] }, defaultVisualState: { a: 0, b: 0, out: 1, active: false } },
  CmosTransistorPair: { id: 'cmos_pair', domain: 'SILICON_CMOS', significance: 'Complementary pMOS/nMOS MOSFET pair bridging VDD (1.0V) and GND (0.0V).', ports: { in: ['gate'], out: ['drain'] }, defaultVisualState: { gateHigh: false, active: false } },
  DFlipFlopLatch: { id: 'd_flip_flop', domain: 'SILICON_CMOS', significance: 'Edge-triggered D-flip-flop capturing ALU voltage on rising clock edge.', ports: { in: ['d', 'clk_edge'], out: ['q'] }, defaultVisualState: { d: 0, q: 0, latched: false } },

  // === MEMORY & CACHE HIERARCHY (9) ===
  CacheLine64B: { id: 'cache_line_64b', domain: 'CACHE_MMU', significance: 'Atomic 64-byte cache line (Tag + Data).', ports: { in: ['fill_64b'], out: ['line_out'] }, defaultVisualState: { tag: '0x00401000..3F', valid: true, hit: false, miss: false } },
  L1ICacheBank: { id: 'l1i_cache', domain: 'CACHE_MMU', significance: 'Set-associative L1 Instruction SRAM (~1ns) with Tag+Data lines and LRU eviction.', ports: { in: ['pa_pc', 'l2_fill'], out: ['l1i_bytes'] }, defaultVisualState: { status: 'HIT', addr: '0x00401000', lruEvict: false, active: false } },
  L1DCacheBank: { id: 'l1d_cache', domain: 'CACHE_MMU', significance: 'Set-associative L1 Data SRAM (~1ns) holding Stack/Heap variable lines.', ports: { in: ['pa_data', 'l2_fill'], out: ['l1d_data'] }, defaultVisualState: { status: 'HIT', addr: '0x7FFD2004', lruEvict: false, active: false } },
  L2CacheBank: { id: 'l2_cache', domain: 'CACHE_MMU', significance: 'Per-core ~4-5ns unified L2 SRAM holding 64-byte lines.', ports: { in: ['l3_fill'], out: ['l2_fill'] }, defaultVisualState: { status: 'IDLE', active: false } },
  L3SharedCache: { id: 'l3_cache', domain: 'CACHE_MMU', significance: 'Shared all-core ~15-20ns Last-Level Cache.', ports: { in: ['ram_burst'], out: ['l3_fill'] }, defaultVisualState: { status: 'IDLE', active: false } },
  PrefetcherUnit: { id: 'prefetcher', domain: 'CACHE_MMU', significance: 'Stride predictor scanning +64B ahead; invalidated on Far Jump L1i misses.', ports: { in: ['va_pc'], out: ['stride_req'] }, defaultVisualState: { nextLine: '0x00401040', invalidated: false, active: false } },
  RamModuleDimm: { id: 'ddr5_ram', domain: 'PHYSICAL_RAM', significance: 'Off-chip DDR5 RAM (~100ns) delivering 64-byte bursts across memory bus.', ports: { in: ['pa_bus'], out: ['ram_burst'] }, defaultVisualState: { active: false, burst: false, action: 'IDLE' } },
  MemorySegmentBlock: { id: 'ram_segments', domain: 'PHYSICAL_RAM', significance: 'Color-coded .text (Read-Only R-X) vs .data/Heap/Stack (Read-Write RW-) regions.', ports: { in: ['pa_bus'], out: ['seg_data'] }, defaultVisualState: { range: '0x00401000', activeSeg: '.text', fault: false, active: false } },
  StoreBuffer: { id: 'store_buffer', domain: 'CACHE_MMU', significance: 'FIFO store queue buffering write-backs before L1d commit.', ports: { in: ['alu_result'], out: ['l1d_wr'] }, defaultVisualState: { pending: 'MOV [RBP-4], 6', active: false } },

  // === OS, MMU & INTERRUPTS (8) ===
  MmuUnit: { id: 'mmu', domain: 'CACHE_MMU', significance: 'TLB fast-path + 4-level Page Table walk (PML4 -> PDPT -> PD -> PT) with Present=0 #PF fault.', ports: { in: ['va_pc', 'cr3'], out: ['pa_bus', 'pf_irq'] }, defaultVisualState: { va: '0x00401000', pa: '0x1A201000', tlbHit: true, pagePresent: true, fault: false, active: false } },
  PageTableLookup: { id: 'cr3_page_table', domain: 'CACHE_MMU', significance: 'Kernel-managed 4-level Page Table root (CR3) mapping virtual pages to physical frames.', ports: { in: ['cr3_reg'], out: ['pte_entry'] }, defaultVisualState: { pid: 1, cr3: '0x0010F000', pagePresent: true, active: false } },
  TlbCache: { id: 'tlb_cache', domain: 'CACHE_MMU', significance: 'Translation Lookaside Buffer caching recent VA -> PA entries.', ports: { in: ['va'], out: ['pa'] }, defaultVisualState: { hit: true, active: false } },
  IdtVectorTable: { id: 'idt_table', domain: 'OS_KERNEL', significance: '256-row indexed vector table (0x00-0xFF) mapping IRQs/faults to Kernel RIP handlers.', ports: { in: ['irq_vec', 'pf_irq'], out: ['isr_rip'] }, defaultVisualState: { vector: '0x20', handlerRip: '0xFFFF800050', active: false } },
  ApicTimer: { id: 'apic_timer', domain: 'OS_KERNEL', significance: 'Hardware countdown timer firing rising-edge IRQ 0 spike at 0.0ms.', ports: { in: ['xtal_ref'], out: ['irq_line'] }, defaultVisualState: { remainingMs: 4.0, fired: false } },
  SyscallGate: { id: 'syscall_gate', domain: 'OS_KERNEL', significance: 'One-way LSTAR trapdoor verifying RAX=1 (sys_write) before flipping Ring 3 -> Ring 0.', ports: { in: ['rax_id', 'opcode_0f05'], out: ['kernel_entry'] }, defaultVisualState: { rax: 1, call: 'sys_write', active: false } },
  InterruptLineIrq: { id: 'irq_wire', domain: 'OS_KERNEL', significance: 'Physical IRQ 0 electrical wire asserting 1.0V spike into CPU & IDT.', ports: { in: ['apic_irq'], out: ['idt_vec'] }, defaultVisualState: { asserted: false, source: 'IRQ 0' } },
  ContextSwitchFrame: { id: 'context_frame', domain: 'OS_KERNEL', significance: 'Saves/restores RIP, RSP, RFLAGS onto Kernel Stack during preemption.', ports: { in: ['cpu_regs'], out: ['kstack'] }, defaultVisualState: { saving: false, pid: 1 } },

  // === BUSES & I/O PERIPHERALS (10) ===
  DataBus: { id: 'data_bus', domain: 'BUS_IO', significance: '64-bit bidirectional data highway.', ports: { in: ['src'], out: ['dst'] }, defaultVisualState: { active: false, info: '64-bit Bidir' } },
  AddressBus: { id: 'addr_bus', domain: 'BUS_IO', significance: '48-bit physical address highway.', ports: { in: ['mmu'], out: ['ram'] }, defaultVisualState: { active: false, info: '48-bit VA/PA' } },
  ControlBus: { id: 'ctrl_bus', domain: 'BUS_IO', significance: 'R/W | IRQ | CLK control highway.', ports: { in: ['ctrl'], out: ['bus'] }, defaultVisualState: { active: false, info: 'R/W | IRQ' } },
  SignalPacket: { id: 'signal_packet', domain: 'BUS_IO', significance: 'Traveling bit-pattern capsule (64B line, VA key, IRQ spike, or opcode).', ports: { in: [], out: [] }, defaultVisualState: { text: '64B' } },
  CrystalOscillator: { id: 'xtal', domain: 'BUS_IO', significance: '100 MHz motherboard quartz reference.', ports: { in: [], out: ['xtal_ref'] }, defaultVisualState: { active: true } },
  PcieLane: { id: 'pcie_lane', domain: 'BUS_IO', significance: 'PCIe x4 DMA lane.', ports: { in: ['nvme'], out: ['ram'] }, defaultVisualState: { active: false, info: 'DMA' } },
  NvmeController: { id: 'nvme_ssd', domain: 'BUS_IO', significance: 'M.2 NVMe binary storage.', ports: { in: ['cmd'], out: ['dma'] }, defaultVisualState: { active: false, op: 'IDLE' } },
  UartConsole: { id: 'uart_tty', domain: 'BUS_IO', significance: 'Terminal stdout buffer (fd=1) written by Kernel sys_write.', ports: { in: ['sys_write'], out: ['screen'] }, defaultVisualState: { output: '> _', active: false } },
  BranchPredictor: { id: 'branch_pred', domain: 'CPU_CORE', significance: 'Speculative PC branch predictor.', ports: { in: ['pc'], out: ['pc_guess'] }, defaultVisualState: { mispredict: false, active: false } },
  StatusFlagsRegister: { id: 'rflags', domain: 'CPU_CORE', significance: 'ALU Zero/Sign/Carry condition flags.', ports: { in: ['alu'], out: ['branch_pred'] }, defaultVisualState: { zf: 0, sf: 0, cf: 0, active: false } },
};
