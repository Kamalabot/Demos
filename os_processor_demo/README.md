
# Silicon-to-OS: Interactive Hardware, Memory & Cache Visualizer

An interactive, single-board visualization of how an **Operating System Kernel**, **MMU**, **Split L1i/L1d -> L2 -> L3 Cache Hierarchy**, **DDR5 RAM**, and **CMOS Silicon Transistor Grid** execute code (`x = x + 1; print(x)`) and handle hardware interrupts.

Built with **PixiJS v8**, **Anime.js v4**, **Augmented-UI v2**, and **Vite**.

---

## How to Run (`npx vite`)

### What `npx vite` Does

- `npx` locates the local `vite` binary in `d:\gitFolders\Demos\node_modules\.bin` (no global install or extra download required).
- `vite` starts a local dev server with instant ES Module resolution (`pixi.js`, `animejs`, `augmented-ui`) and Hot Module Replacement (HMR).

### Why `npx vite os_processor_demo` Is Used

The root `d:\gitFolders\Demos\vite.config.js` is intentionally kept untouched with `root: 'algo_runs'` so the `algo_runs` studio continues to work unchanged. To launch **this** app from `d:\gitFolders\Demos`, pass `os_processor_demo` as the root or use the dedicated npm script:

```cmd
cd d:\gitFolders\Demos
npx vite os_processor_demo
```

Or via `package.json` scripts:

```cmd
npm run dev:os
```

To create a production bundle:

```cmd
npx vite build os_processor_demo
```

---

## Interactive Features

1. **Unified Hardware Stage (Zoom & Pan)**:
   - **All-in-One System Board**: OS Kernel (`CPL Ring 0/3`, `IDT`, `APIC Timer`, `SYSCALL`), CPU Core (`PC/RIP`, `IR`, `Decoder`, `MUX`), CMOS Silicon Grid (`ALU`, `FullAdder`, `XOR/AND/OR`, `pMOS/nMOS`, `D-Flip-Flop`), Cache Hierarchy (`L1i`, `L1d`, `L2`, `L3`, `Prefetcher`), `MMU` (`CR3`), and `DDR5 RAM`.
   - **Depth Lenses**: Switch smoothly between *All-in-One System Board*, *Cache Hierarchy & MMU*, and *CMOS Transistor & ALU Grid*, or pan/scroll freely.
2. **Live Hardware Event Injectors**:
   - **APIC Timer IRQ**: Forces `Ring 3 -> Ring 0` preemption, saves context, and swaps `CR3`.
   - **Far Jump (`L1i` Miss)**: Triggers a 350-cycle pipeline stall and streams a 64-byte cache line from `DDR5 RAM -> L3 -> L2 -> L1i`.
   - **Code Bloat (`L1i` Thrash)**: Demonstrates cache-line eviction on oversized loops.
   - **Invalid Pointer (`#PF SIGSEGV`)**: Triggers an MMU translation failure and kernel crash handler.

---

## Reusable Silicon Asset Library (`src/library/siliconAssets/`)

All **45 PixiJS v8 hardware & silicon components** are packaged as a standalone, zero-coupling library in `src/library/siliconAssets/`:

- **CPU Core (8)**: `ProgramCounter`, `InstructionRegister`, `RegisterFile`, `PrivilegeRingBadge`, `ControlUnit`, `InstructionDecoder`, `Multiplexer`, `ClockGenerator`
- **Silicon & Logic (10)**: `AluUnit`, `FullAdder`, `XorGate`, `AndGate`, `OrGate`, `NotInverter`, `NandGate`, `NorGate`, `CmosTransistorPair`, `DFlipFlopLatch`
- **Memory & Cache (9)**: `CacheLine64B`, `L1ICacheBank`, `L1DCacheBank`, `L2CacheBank`, `L3SharedCache`, `PrefetcherUnit`, `RamModuleDimm`, `MemorySegmentBlock`, `StoreBuffer`
- **OS & MMU (8)**: `MmuUnit`, `PageTableLookup`, `TlbCache`, `IdtVectorTable`, `ApicTimer`, `SyscallGate`, `InterruptLineIrq`, `ContextSwitchFrame`
- **Buses & I/O (10)**: `DataBus`, `AddressBus`, `ControlBus`, `SignalPacket`, `CrystalOscillator`, `PcieLane`, `NvmeController`, `UartConsole`, `BranchPredictor`, `StatusFlagsRegister`

Click **"Silicon Asset Library (45)"** in the top bar of the app to browse live interactive previews and copy standalone usage snippets.
