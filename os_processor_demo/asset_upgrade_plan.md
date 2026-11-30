# Plan: Symbolic & Game-Like Upgrade for All 45 Silicon Assets & Hardware Stage

## Goal Description
Upgrade the **45 reusable PixiJS v8 assets** (`os_processor_demo/src/lib/siliconAssets/`) and the **unified stage** (`hardwareStage.js`) from text-heavy boxes into **symbolic, animated, game-like hardware components**. Every component will visually communicate **what enters, how it transforms, which level/tier it operates at, and where it moves next** using procedural vector schematics, bit-level LEDs, rotating dials, level meters, moving charge particles, and shockwave feedback.

---

## Core Architectural Upgrades

### 1. Standardized Symbolic & Game-Loop Contract (`primitives.js`)
Upgrade `createSiliconModule` and shared drawing helpers so every asset supports:
- **`tick(dt, elapsed)` Animation Hook**: Driven by `app.ticker` on both the main stage and the Asset Gallery live inspector, enabling continuous idle/active animations (flowing bus chevrons, pulsing crystal oscillators, spinning execution gears, draining timer arcs, and conducting transistor charge carriers).
- **Directional I/O Port Sockets**: Color-coded entry (left/top) and exit (right/bottom) port nodes that flash brightly when a signal packet enters or leaves a module.
- **Level / Occupancy / Voltage Gauges**: Built-in micro-bars (`drawLevelBar`) and bit-LED strips (`drawBitStrip`) so state changes are visible at a glance without reading paragraphs of text.
- **Compact Title + Icon Header**: Short symbolic badges (`PC`, `L1i`, `ALU`, `MMU`) paired with procedural hardware silhouettes taking ~75% of the asset footprint.

### 2. Orthogonal PCB Routing & Game-Style Energy Packets (`hardwareStage.js`)
- **Orthogonal Circuit Traces**: Replace straight diagonal lines with 90° PCB-style copper traces with corner vias (solder pads) and animated directional pulse dots along active paths.
- **Game-Like Particle Packets (`SignalPacket`)**: Packets travel smoothly along the orthogonal waypoints with glowing comet trails, distinct visual shapes per type (64B 8-chunk block, `01` opcode capsule, `IRQ` lightning orb, `VA` key token), and impact ripple rings upon arrival.
- **Data Transformation Feedback**:
  - **Cache Tier Travel**: Visually differentiates latency across tiers (`RAM` slow deep-amber trek -> `L3` -> `L2` -> `L1i`/`L1d` instant cyan/emerald flash) while lighting up cache-line slot bars.
  - **ALU & CMOS Switching**: Animated MUX track arm locks onto `ADD`, CMOS charge carriers flow between `VDD`/`GND`, and Register LEDs physically flip from `0101` (`5`) to `0110` (`6`).

---

## Symbolic Upgrade Breakdown Across All 45 Assets

### Category A: CPU Core & Control (`cpuAssets.js` — 8 Assets)
| Asset | Symbolic Visual & Game-Like Motion |
| :--- | :--- |
| **1. `ProgramCounter`** | Address rail with tick marks and a **sliding glowing bookmark needle** that steps/jumps along `.text` offsets. |
| **2. `InstructionRegister`** | **3-chamber byte magazine** (`[OP][MOD][IMM]`) where incoming hex bytes snap into distinct color-coded slots. |
| **3. `RegisterFile`** | **Live 8-bit LED bar matrix** (`00000101` -> `00000110`) for `EAX` plus pointer gauges for `RBP`/`RSP` that flash on latch. |
| **4. `PrivilegeRingBadge`** | **Concentric Ring Shield Radar**: Outer cyan Ring 3 perimeter vs. inner glowing amber Ring 0 core star that expands/contracts on `SYSRET`/`IRQ`. |
| **5. `ControlUnit`** | **4-quadrant rotary state dial** (`FETCH` -> `DECODE` -> `EXEC` -> `WB`) with a sweeping illuminated pointer arc. |
| **6. `InstructionDecoder`** | **1-to-4 optical/signal prism**: 1 opcode beam enters left and splits into 4 glowing control lines (`ALU_OP`, `REG_RD`, `IMM`, `WB`). |
| **7. `Multiplexer`** | **Railroad switchboard**: 4 input tracks (`AND`, `OR`, `XOR`, `ADD`) with a **pivoting mechanical track arm** locking onto the selected op. |
| **8. `ClockGenerator`** | **Live scrolling square-wave oscilloscope** with a pulsing rising-edge (`^`) heartbeat beacon. |

### Category B: Silicon & Logic Gates (`logicAssets.js` — 10 Assets)
| Asset | Symbolic Visual & Game-Like Motion |
| :--- | :--- |
| **9. `AluUnit`** | **V-shaped dual-funnel execution core** with spinning internal computation gear; flashes emerald on result or drops a red hazard shutter on `STALL`. |
| **10. `FullAdder`** | **Internal schematic** (`XOR -> XOR -> Sum` & `AND -> OR -> Cout`) with live glowing traces and bit indicators (`A`, `B`, `Cin`, `Sum`, `Cout`). |
| **11–16. `XorGate`, `AndGate`, `OrGate`, `NotInverter`, `NandGate`, `NorGate`** | **True IEEE/ANSI curved logic gate shapes** with **animated current beads** traveling along high (`1.0V` emerald) vs. low (`0.0V` slate) leads and inversion bubbles. |
| **17. `CmosTransistorPair`** | **pMOS (top, bubble gate) + nMOS (bottom)** schematic between `VDD (1.0V)` and `GND (0.0V)` rails with animated charge carriers flowing through the active channel. |
| **18. `DFlipFlopLatch`** | **Clock-triangle latch box (`>`)** with input `D` gate, stored `Q` LED, and a golden snap-lock ring on rising clock edge. |

### Category C: Memory & Cache Hierarchy (`memoryAssets.js` — 9 Assets)
| Asset | Symbolic Visual & Game-Like Motion |
| :--- | :--- |
| **19. `CacheLine64B`** | **8-cell horizontal block strip** (`[8B x 8]`) pulsing emerald on `HIT` or cracking red on `MISS`. |
| **20–23. `L1ICacheBank`, `L1DCacheBank`, `L2CacheBank`, `L3SharedCache`** | **Multi-slot SRAM Way Banks + Speed Tier Chevron + Occupancy Meter**: Individual cache-line bars light up on hit, fill sequentially on `FILL`, and flash/evict on `THRASH`. |
| **24. `PrefetcherUnit`** | **Conveyor lookahead scanner** firing animated `>>>` chevron waves ahead of `PC` into `L1i`. |
| **25. `RamModuleDimm`** | **DDR5 PCB stick** with gold bottom edge pins, 8 DRAM IC chips, and an active **row/column strobe sweep** during 64B fetches. |
| **26. `MemorySegmentBlock`** | **4-layer Virtual Memory Stack Tower** (`.text` R-X, `.data`, `Heap ^`, `Stack v`) with animated pointer arrows and a red firewall gate on fault. |
| **27. `StoreBuffer`** | **3-slot FIFO conveyor chute** showing queued write-backs sliding out to `L1d`. |

### Category D: OS, MMU & Interrupts (`osMmuAssets.js` — 8 Assets)
| Asset | Symbolic Visual & Game-Like Motion |
| :--- | :--- |
| **28. `MmuUnit`** | **Keyhole Translation Bridge**: Virtual Key (`VA`) enters, passes through a lookup prism into a Physical Frame (`PA`), or slams a red **Vault Gate (`#PF`)** on violation. |
| **29. `PageTableLookup`** | **2-column VA -> PA lookup matrix** with glowing active mapping beam and `CR3` selector arrow. |
| **30. `TlbCache`** | **Fast associative cache grid** flashing violet on `TLB HIT` or amber walk beam on `TLB MISS`. |
| **31. `IdtVectorTable`** | **Interrupt dispatch switchboard** (`0x0E`, `0x20`, `0x80`) with an active laser selector locking onto the triggered ISR vector. |
| **32. `ApicTimer`** | **Radial countdown chronometer** whose ring drains from `4.0ms` to `0.0ms` and emits an expanding shockwave ring on `IRQ`. |
| **33. `SyscallGate`** | **Dual-door airlock portal** between Ring 3 and Ring 0 (`LSTAR`) whose chevron doors slide open on `SYSCALL`. |
| **34. `InterruptLineIrq`** | **Oscilloscope voltage wire** that stays flat at `0.0V` and crackles with an animated jagged spike when `asserted`. |
| **35. `ContextSwitchFrame`** | **3 stacked register cards (`RIP`, `RSP`, `RFLAGS`)** physically sliding into a Kernel Stack slot. |

### Category E: Buses & I/O Peripherals (`busIoAssets.js` — 10 Assets)
| Asset | Symbolic Visual & Game-Like Motion |
| :--- | :--- |
| **36–38, 41. `DataBus`, `AddressBus`, `ControlBus`, `PcieLane`** | **Multi-lane PCB highway tracks** with continuously flowing directional chevrons (`>>>` / `<<<`) animated via `tick()`. |
| **39. `SignalPacket`** | **Glowing energy capsule** with shape-coded core icon (8-chunk block for `64B`, key for `VA`, bolt for `IRQ`, bit chip for opcodes) + trailing particle glow. |
| **40. `CrystalOscillator`** | **Quartz crystal & fork icon** pulsing rhythmically with concentric timing rings. |
| **42. `NvmeController`** | **M.2 NVMe SSD PCB** with gold connector pins and blinking DMA activity LED bar. |
| **43. `UartConsole`** | **Mini retro CRT terminal** with glowing scanline frame, output text (`> 6`), and blinking cursor `_`. |
| **44. `BranchPredictor`** | **2-way Y-fork railway track** (`TAKEN` / `NOT TAKEN`) with confidence gauge and red `FLUSH` burst on mispredict. |
| **45. `StatusFlagsRegister`** | **3 cockpit indicator lamps (`ZF`, `SF`, `CF`)** that illuminate brightly when asserted. |

---

## Asset Gallery Upgrade (`assetGallery.js`)
- Add a **Live Animated Inspector** at the top of the Asset Gallery modal powered by `app.ticker`, so clicking any of the 45 assets lets you watch its symbolic animations (`tick()`), toggle states (`Active` / `Stalled` / `Fault` / `Hit` / `Miss`), and copy its standalone import snippet.

---

## Verification Plan
1. Run `npx vite build os_processor_demo` to verify zero bundling/import errors across all 45 upgraded assets.
2. Verify all 45 assets in `SILICON_ASSET_CATALOG` instantiate cleanly, support `updateState()` and `tick(dt, elapsed)`, and render crisply at `HI_RES`.
3. Inspect the running Vite app to confirm orthogonal PCB bus traces, moving game-like packets, LED bit flips, cache-tier level bars, and smooth animations work across all timeline steps and hardware interrupt triggers.
