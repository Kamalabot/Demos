import * as PIXI from 'pixi.js';
import { animate } from 'animejs';
import {
  SILICON_THEME,
  createLabel,
  createPrivilegeRingBadge,
  createProgramCounter,
  createInstructionRegister,
  createControlUnit,
  createInstructionDecoder,
  createMultiplexer,
  createAluUnit,
  createRegisterFile,
  createClockGenerator,
  createFullAdder,
  createXorGate,
  createAndGate,
  createOrGate,
  createCmosTransistorPair,
  createDFlipFlopLatch,
  createL1ICacheBank,
  createL1DCacheBank,
  createPrefetcherUnit,
  createL2CacheBank,
  createL3SharedCache,
  createMmuUnit,
  createPageTableLookup,
  createIdtVectorTable,
  createApicTimer,
  createSyscallGate,
  createInterruptLineIrq,
  createContextSwitchFrame,
  createRamModuleDimm,
  createMemorySegmentBlock,
  createUartConsole,
  createBranchPredictor,
  createSignalPacket,
} from '../library/siliconAssets/index.js';

const COLOR_MAP = {
  cyan: SILICON_THEME.cyan,
  emerald: SILICON_THEME.emerald,
  amber: SILICON_THEME.amber,
  violet: SILICON_THEME.violet,
  rose: SILICON_THEME.rose,
};

/**
 * Unified PixiJS v8 Interactive Hardware Stage.
 * Renders the entire OS -> MMU -> Cache Hierarchy -> CPU Core -> CMOS Silicon Grid
 * with orthogonal PCB routing, continuous `tick()` component animations,
 * traveling energy-capsule packets, and impact shockwave rings.
 */
export class HardwareStage {
  constructor(containerEl, { onModuleSelect } = {}) {
    this.containerEl = containerEl;
    this.onModuleSelect = onModuleSelect || (() => {});
    this.app = null;
    this.world = new PIXI.Container();
    this.traceGfx = new PIXI.Graphics();
    this.fxGfx = new PIXI.Graphics();
    this.packetLayer = new PIXI.Container();
    this.modules = {};
    this.anchors = {};
    this.activePackets = [];
    this.ripples = [];
    this.currentLens = 'system';
    this.followPackets = false;
    this._elapsed = 0;
    this._dragging = false;
    this._dragStart = { x: 0, y: 0 };
    this._camAnim = null;
  }

  async init() {
    this.app = new PIXI.Application();
    await this.app.init({
      resizeTo: this.containerEl,
      backgroundColor: SILICON_THEME.bgDeep,
      antialias: true,
      resolution: Math.max(window.devicePixelRatio || 1, 3),
      autoDensity: true,
      roundPixels: true,
    });
    this.containerEl.appendChild(this.app.canvas);

    this._buildUnifiedBoard();
    this.world.addChild(this.traceGfx);
    for (const mod of Object.values(this.modules)) {
      this.world.addChild(mod);
    }
    this.world.addChild(this.fxGfx, this.packetLayer);
    this.app.stage.addChild(this.world);

    this._bindPanZoom();
    this.setLens('system', false);

    // Continuous game-like animation loop driving all 45-library assets & packet trails
    this.app.ticker.add((ticker) => {
      const dt = Math.min(0.05, ticker.deltaMS / 1000);
      this._elapsed += dt;
      for (const mod of Object.values(this.modules)) {
        mod.tick?.(dt, this._elapsed);
      }
      this._updatePacketsAndRipples(dt);
    });

    this._resizeObserver = new ResizeObserver(() => {
      if (!this.app) return;
      this.app.resize();
      this.setLens(this.currentLens, false);
    });
    this._resizeObserver.observe(this.containerEl);
  }

  _place(key, instance, x, y, desc) {
    instance.position.set(x, y);
    instance.on('pointertap', () => {
      this.onModuleSelect({ key, desc });
    });
    this.world.addChild(instance);
    this.modules[key] = instance;
    const b = instance.getLocalBounds();
    this.boxes = this.boxes || {};
    this.boxes[key] = { x, y, w: b.width, h: b.height };
    this.anchors[key] = { x: x + b.width / 2, y: y + b.height / 2 };
    return instance;
  }

  _buildUnifiedBoard() {
    const zones = new PIXI.Graphics();
    this.world.addChild(zones);
    const drawZone = (x, y, w, h, title, col) => {
      zones.roundRect(x, y, w, h, 10)
        .fill({ color: 0x09101c, alpha: 0.78 })
        .stroke({ color: col, width: 1.2, alpha: 0.45 });
      const lbl = createLabel(title, x + 12, y + 8, { size: 10, color: col, weight: '700' });
      this.world.addChild(lbl);
    };

    drawZone(10, 10, 410, 380, 'OS KERNEL, INTERRUPTS & SANDBOX CONTROL', SILICON_THEME.amber);
    drawZone(440, 10, 470, 380, 'CPU CORE: FETCH / DECODE / EXECUTE', SILICON_THEME.cyan);
    drawZone(930, 10, 390, 380, 'SILICON CMOS TRANSISTOR & ADDER GRID', SILICON_THEME.emerald);
    drawZone(10, 408, 820, 290, 'SPLIT L1i/L1d -> L2 -> L3 -> MMU TRANSLATION', SILICON_THEME.violet);
    drawZone(850, 408, 470, 290, 'PHYSICAL DDR5 RAM & VIRTUAL SEGMENTS', SILICON_THEME.emerald);

    // 1. OS Kernel & Trapdoors
    this._place('PrivilegeRingBadge', createPrivilegeRingBadge(), 26, 36, 'Current Privilege Level (Ring 0 Kernel vs Ring 3 User Sandbox).');
    this._place('ApicTimer', createApicTimer(), 204, 36, 'Hardware countdown timer that forces preemption via IRQ.');
    this._place('InterruptLineIrq', createInterruptLineIrq(), 26, 124, 'Physical IRQ wire asserting voltage spike into CPU core.');
    this._place('IdtVectorTable', createIdtVectorTable(), 204, 120, 'Interrupt Descriptor Table (IDTR) mapping traps to Kernel ISRs.');
    this._place('SyscallGate', createSyscallGate(), 26, 204, 'Controlled Ring 3 -> Ring 0 entry via SYSCALL / LSTAR.');
    this._place('ContextSwitchFrame', createContextSwitchFrame(), 204, 204, 'Saves/restores RIP, RSP, and registers during context switch.');
    this._place('UartConsole', createUartConsole(), 26, 294, 'Terminal stdout buffer written by Kernel sys_write.');

    // 2. CPU Core
    this._place('ClockGenerator', createClockGenerator(), 456, 36, '3.5 GHz system clock edge driving D-flip-flop latches.');
    this._place('ControlUnit', createControlUnit(), 616, 36, 'Coordinates Fetch, Decode, Execute, and Write-Back.');
    this._place('BranchPredictor', createBranchPredictor(), 456, 120, 'Predicts conditional jumps ahead of Program Counter.');
    this._place('ProgramCounter', createProgramCounter(), 642, 120, 'Holds virtual address of next instruction in .text RAM.');
    this._place('InstructionRegister', createInstructionRegister(), 456, 204, 'Latches fetched machine-code bytes (e.g. 83 C0 01).');
    this._place('InstructionDecoder', createInstructionDecoder(), 642, 204, 'Decodes opcode bits into ALU multiplexer control lines.');
    this._place('RegisterFile', createRegisterFile(), 456, 290, 'General-purpose registers (EAX, RBP, RSP) with live bit LEDs.');
    this._place('Multiplexer', createMultiplexer(), 660, 292, 'Silicon switchboard selecting ADD/AND/OR/XOR circuit.');

    // 3. Silicon CMOS Grid
    this._place('AluUnit', createAluUnit(), 946, 36, 'Fixed combinational arithmetic & logic circuits.');
    this._place('FullAdder', createFullAdder(), 1144, 36, '1-bit binary Full Adder (XOR + AND + OR).');
    this._place('XorGate', createXorGate(), 946, 148, 'CMOS XOR gate computing Sum bit.');
    this._place('AndGate', createAndGate(), 1068, 148, 'CMOS AND gate generating Carry-Out.');
    this._place('OrGate', createOrGate(), 1190, 148, 'CMOS OR gate combining carries.');
    this._place('CmosTransistorPair', createCmosTransistorPair(), 946, 236, 'pMOS/nMOS transistor switch (1.0V / 0.0V).');
    this._place('DFlipFlopLatch', createDFlipFlopLatch(), 1114, 236, 'Latches settled voltage pattern on rising clock edge.');

    // 4. Cache Hierarchy & MMU
    this._place('PrefetcherUnit', createPrefetcherUnit(), 26, 440, 'Streams sequential 64-byte .text blocks into L1i.');
    this._place('L1ICacheBank', createL1ICacheBank(), 214, 440, 'On-die ~1ns SRAM dedicated to instruction bytes.');
    this._place('L1DCacheBank', createL1DCacheBank(), 410, 440, 'On-die ~1ns SRAM dedicated to Stack/Heap variables.');
    this._place('MmuUnit', createMmuUnit(), 610, 440, 'Translates Virtual -> Physical addresses & enforces sandbox.');
    this._place('L2CacheBank', createL2CacheBank(), 214, 532, 'Per-core ~4-5ns unified cache (12-15 cycles).');
    this._place('PageTableLookup', createPageTableLookup(), 610, 532, 'Kernel-managed Page Table pointed to by CR3.');
    this._place('L3SharedCache', createL3SharedCache(), 214, 616, 'Shared all-core ~15-20ns Last-Level Cache.');

    // 5. Physical RAM & Segments
    this._place('RamModuleDimm', createRamModuleDimm(), 868, 440, 'Off-chip DDR5 RAM (~80-100ns, ~350 wasted CPU cycles).');
    this._place('MemorySegmentBlock', createMemorySegmentBlock(), 1108, 440, 'Virtual RAM segments mapped to physical frames.');

    this._drawOrthogonalTraces();
  }

  _getTracePoints(a, b) {
    const ba = this.boxes?.[a];
    const bb = this.boxes?.[b];
    if (!ba || !bb) {
      const p1 = this.anchors[a];
      const p2 = this.anchors[b];
      if (!p1 || !p2) return null;
      const mx = (p1.x + p2.x) * 0.5;
      return [{ x: p1.x, y: p1.y }, { x: mx, y: p1.y }, { x: mx, y: p2.y }, { x: p2.x, y: p2.y }];
    }
    // Exit from bottom->top when stacked vertically so traces never cut through module interiors
    if (a === 'ApicTimer' && b === 'InterruptLineIrq') {
      const sx = ba.x + ba.w * 0.5;
      const sy = ba.y + ba.h;
      const ex = bb.x + bb.w * 0.5;
      const ey = bb.y;
      const my = (sy + ey) * 0.5;
      return [{ x: sx, y: sy }, { x: sx, y: my }, { x: ex, y: my }, { x: ex, y: ey }];
    }
    const p1 = this.anchors[a];
    const p2 = this.anchors[b];
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    if (Math.abs(dy) > Math.abs(dx) * 1.2) {
      const sy = dy > 0 ? ba.y + ba.h : ba.y;
      const ey = dy > 0 ? bb.y : bb.y + bb.h;
      const my = (sy + ey) * 0.5;
      return [{ x: p1.x, y: sy }, { x: p1.x, y: my }, { x: p2.x, y: my }, { x: p2.x, y: ey }];
    }
    const sx = dx >= 0 ? ba.x + ba.w : ba.x;
    const ex = dx >= 0 ? bb.x : bb.x + bb.w;
    const mx = (sx + ex) * 0.5;
    return [{ x: sx, y: p1.y }, { x: mx, y: p1.y }, { x: mx, y: p2.y }, { x: ex, y: p2.y }];
  }

  /** Draw 90-degree PCB copper traces with corner solder vias. */
  _drawOrthogonalTraces() {
    const links = [
      ['ProgramCounter', 'MmuUnit', SILICON_THEME.violet],
      ['MmuUnit', 'PageTableLookup', SILICON_THEME.violet],
      ['MmuUnit', 'RamModuleDimm', SILICON_THEME.violet],
      ['RamModuleDimm', 'L3SharedCache', SILICON_THEME.amber],
      ['L3SharedCache', 'L2CacheBank', SILICON_THEME.amber],
      ['L2CacheBank', 'L1ICacheBank', SILICON_THEME.cyan],
      ['L2CacheBank', 'L1DCacheBank', SILICON_THEME.emerald],
      ['PrefetcherUnit', 'L1ICacheBank', SILICON_THEME.cyan],
      ['L1ICacheBank', 'InstructionRegister', SILICON_THEME.cyan],
      ['L1DCacheBank', 'RegisterFile', SILICON_THEME.emerald],
      ['InstructionRegister', 'InstructionDecoder', SILICON_THEME.cyan],
      ['InstructionDecoder', 'Multiplexer', SILICON_THEME.amber],
      ['Multiplexer', 'AluUnit', SILICON_THEME.emerald],
      ['AluUnit', 'FullAdder', SILICON_THEME.emerald],
      ['AluUnit', 'RegisterFile', SILICON_THEME.emerald],
      ['ApicTimer', 'InterruptLineIrq', SILICON_THEME.rose],
      ['InterruptLineIrq', 'IdtVectorTable', SILICON_THEME.amber],
      ['SyscallGate', 'UartConsole', SILICON_THEME.emerald],
    ];
    this.traceGfx.clear();
    for (const [a, b, col] of links) {
      const pts = this._getTracePoints(a, b);
      if (!pts) continue;
      this.traceGfx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        this.traceGfx.lineTo(pts[i].x, pts[i].y);
      }
      this.traceGfx.stroke({ color: col, width: 1.6, alpha: 0.42 });
      this.traceGfx.circle(pts[1].x, pts[1].y, 2.2).fill({ color: col, alpha: 0.65 });
      this.traceGfx.circle(pts[2].x, pts[2].y, 2.2).fill({ color: col, alpha: 0.65 });
    }
  }

  _bindPanZoom() {
    const canvas = this.app.canvas;
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (this._camAnim) {
        this._camAnim.pause?.();
        this._camAnim = null;
      }
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const oldScale = this.world.scale.x;
      const factor = e.deltaY < 0 ? 1.08 : 0.92;
      const nextScale = Math.max(0.45, Math.min(4.0, oldScale * factor));
      const wx = (mx - this.world.x) / oldScale;
      const wy = (my - this.world.y) / oldScale;
      this.world.scale.set(nextScale);
      this.world.position.set(mx - wx * nextScale, my - wy * nextScale);
    }, { passive: false });

    canvas.addEventListener('pointerdown', (e) => {
      if (this._camAnim) {
        this._camAnim.pause?.();
        this._camAnim = null;
      }
      this._dragging = true;
      this._dragStart = { x: e.clientX - this.world.x, y: e.clientY - this.world.y };
    });
    window.addEventListener('pointermove', (e) => {
      if (!this._dragging) return;
      this.world.position.set(e.clientX - this._dragStart.x, e.clientY - this._dragStart.y);
    });
    window.addEventListener('pointerup', () => {
      this._dragging = false;
    });
  }

  /** Smoothly focus the camera on System, Cache/MMU, or Silicon Transistor Grid. */
  setLens(lens, animateCam = true) {
    this.currentLens = lens;
    const w = this.containerEl.clientWidth || 900;
    const h = this.containerEl.clientHeight || 560;
    const fitScale = Math.min(w / 1350, (h - 70) / 715, 1);
    let target = { x: 14, y: 10, s: fitScale };

    if (lens === 'cache') {
      const s = Math.min(w / 1340, (h - 70) / 340, 1.08);
      target = { x: 14, y: -392 * s + 16, s };
    } else if (lens === 'silicon') {
      const s = Math.min(w / 440, (h - 70) / 390, 1.35);
      target = { x: -915 * s + 24, y: 12, s };
    }

    // Only track packets when optional Auto-Zoom & Follow is enabled
    const followActive = this.followPackets && (lens !== 'system' || this.world.scale.x > fitScale * 1.12) && this.activePackets.some((p) => !p.done);
    if (followActive && this.activePackets[0]?.waypoints?.[0]) {
      const p0 = this.activePackets[0].waypoints[0];
      target.x = w * 0.5 - p0.x * target.s;
      target.y = (h - 76) * 0.48 - p0.y * target.s;
    }

    if (this._camAnim) {
      this._camAnim.pause?.();
      this._camAnim = null;
    }

    if (animateCam) {
      const cam = { x: this.world.x, y: this.world.y, s: this.world.scale.x };
      this._camAnim = animate(cam, {
        x: target.x,
        y: target.y,
        s: target.s,
        duration: 520,
        ease: 'outCubic',
        onUpdate: () => {
          if (!this._dragging) {
            this.world.scale.set(cam.s);
            if (!followActive) this.world.position.set(cam.x, cam.y);
          }
        },
      });
    } else {
      this.world.position.set(target.x, target.y);
      this.world.scale.set(target.s);
    }
  }

  /** Update all modules and spawn animated orthogonal-routed energy packets. */
  applyFrame(frame) {
    const activeSet = new Set(frame.activeModules || []);
    for (const [key, mod] of Object.entries(this.modules)) {
      if (mod.setActive) mod.setActive(activeSet.has(key));
    }

    this.modules.PrivilegeRingBadge?.updateState({ ring: frame.cpl ?? 3, active: activeSet.has('PrivilegeRingBadge') });
    this.modules.ControlUnit?.updateState({ phase: frame.phase || 'FETCH', active: activeSet.has('ControlUnit') });
    this.modules.ProgramCounter?.updateState({ address: frame.pc, active: activeSet.has('ProgramCounter'), stalled: frame.aluStalled });
    this.modules.InstructionRegister?.updateState({ bytes: frame.bytes, mnemonic: frame.mnemonic, active: activeSet.has('InstructionRegister') });
    this.modules.InstructionDecoder?.updateState({ decoded: frame.mnemonic, opcode: frame.bytes?.split(' ')[0] || '0x83', active: activeSet.has('InstructionDecoder') });
    this.modules.Multiplexer?.updateState({ select: 'ADD', active: activeSet.has('Multiplexer') });
    this.modules.RegisterFile?.updateState({ eax: frame.eax ?? 5, active: activeSet.has('RegisterFile') });
    this.modules.AluUnit?.updateState({ op: 'ADD', a: 5, b: 1, result: frame.eax ?? 6, stalled: frame.aluStalled, active: activeSet.has('AluUnit') });
    this.modules.L1ICacheBank?.updateState({ status: frame.l1iStatus || 'HIT', addr: frame.pc, active: activeSet.has('L1ICacheBank') });
    this.modules.L1DCacheBank?.updateState({ status: frame.l1dStatus || 'HIT', addr: '0x7FFD2004', active: activeSet.has('L1DCacheBank') });
    this.modules.L2CacheBank?.updateState({ status: frame.l2Status || 'IDLE', active: activeSet.has('L2CacheBank') });
    this.modules.L3SharedCache?.updateState({ status: frame.l3Status || 'IDLE', active: activeSet.has('L3SharedCache') });
    this.modules.PrefetcherUnit?.updateState({ nextLine: '0x00401040', active: activeSet.has('PrefetcherUnit') });
    this.modules.RamModuleDimm?.updateState({ active: activeSet.has('RamModuleDimm'), action: frame.ramAction || 'IDLE' });
    this.modules.MemorySegmentBlock?.updateState({ range: frame.pc || '0x00401000', active: activeSet.has('MemorySegmentBlock'), fault: frame.mmuFault });
    this.modules.MmuUnit?.updateState({ va: frame.pc, fault: frame.mmuFault, active: activeSet.has('MmuUnit') });
    this.modules.PageTableLookup?.updateState({ cr3: frame.cr3 || '0x0010F000', active: activeSet.has('PageTableLookup') });
    this.modules.ApicTimer?.updateState({ remainingMs: frame.apicMs ?? 3.5, fired: frame.apicMs === 0 });
    this.modules.InterruptLineIrq?.updateState({ asserted: frame.apicMs === 0, source: 'APIC' });
    this.modules.SyscallGate?.updateState({ call: 'sys_write', active: activeSet.has('SyscallGate') });
    this.modules.ContextSwitchFrame?.updateState({ saving: activeSet.has('ContextSwitchFrame'), pid: frame.cr3 === '0x0024A000' ? 2 : 1 });
    this.modules.BranchPredictor?.updateState({ mispredict: frame.l1iStatus === 'MISS', active: activeSet.has('BranchPredictor') });
    this.modules.UartConsole?.updateState({ output: frame.terminalOut || '> _', active: activeSet.has('UartConsole') });
    this.modules.ClockGenerator?.updateState({ cycle: Math.round((frame.latencyNs || 1) * 3.5), high: activeSet.has('ClockGenerator') });

    if (frame.cmos) {
      const c = frame.cmos;
      this.modules.FullAdder?.updateState({ bit: 0, a: c.a[0], b: c.b[0], cin: c.cin[0], sum: c.sum[0], cout: c.cout[0], active: activeSet.has('FullAdder') });
      this.modules.XorGate?.updateState({ a: c.a[0], b: c.b[0], out: c.a[0] ^ c.b[0], active: activeSet.has('XorGate') });
      this.modules.AndGate?.updateState({ a: c.a[0], b: c.b[0], out: c.a[0] & c.b[0], active: activeSet.has('AndGate') });
      this.modules.OrGate?.updateState({ a: c.cout[0], b: c.cout[1], out: c.cout[0] | c.cout[1], active: activeSet.has('OrGate') });
      this.modules.CmosTransistorPair?.updateState({ gateHigh: c.sum[1] === 1, active: activeSet.has('CmosTransistorPair') });
      this.modules.DFlipFlopLatch?.updateState({ d: c.sum[1], q: c.sum[1], latched: c.latched });
    }

    this._spawnPackets(frame.packets || []);
  }

  _spawnPackets(packets) {
    this.packetLayer.removeChildren();
    this.activePackets = [];
    packets.forEach((p, idx) => {
      const waypoints = this._getTracePoints(p.from, p.to);
      if (!waypoints) return;
      const color = COLOR_MAP[p.color] || SILICON_THEME.cyan;
      const pkt = createSignalPacket({ label: p.label, color });
      pkt.position.set(waypoints[0].x, waypoints[0].y);
      this.packetLayer.addChild(pkt);

      this.activePackets.push({
        sprite: pkt,
        color,
        waypoints,
        progress: -idx * 0.25,
        speed: 0.85,
        trail: [],
        done: false,
      });
    });
  }

  _samplePolyline(pts, t) {
    const segs = [];
    let total = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const len = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
      segs.push({ a: pts[i], b: pts[i + 1], len });
      total += len;
    }
    let dist = Math.max(0, Math.min(1, t)) * total;
    for (const s of segs) {
      if (dist <= s.len || s === segs[segs.length - 1]) {
        const u = s.len > 0 ? dist / s.len : 1;
        return { x: s.a.x + (s.b.x - s.a.x) * u, y: s.a.y + (s.b.y - s.a.y) * u };
      }
      dist -= s.len;
    }
    return pts[pts.length - 1];
  }

  _updatePacketsAndRipples(dt) {
    this.fxGfx.clear();
    let trackedPos = null;

    for (const item of this.activePackets) {
      item.sprite.tick?.(dt, this._elapsed);
      if (item.done) continue;
      item.progress += dt * item.speed;
      if (item.progress < 0) {
        item.sprite.visible = false;
        continue;
      }
      item.sprite.visible = true;
      const pos = this._samplePolyline(item.waypoints, item.progress);
      item.sprite.position.set(pos.x, pos.y);
      if (!trackedPos) trackedPos = pos;
      item.trail.push({ x: pos.x, y: pos.y });
      if (item.trail.length > 14) item.trail.shift();

      // Draw glowing particle trail
      item.trail.forEach((pt, idx) => {
        const ratio = (idx + 1) / item.trail.length;
        this.fxGfx.circle(pt.x, pt.y, 2 + ratio * 3).fill({ color: item.color, alpha: ratio * 0.45 });
      });

      if (item.progress >= 1) {
        item.done = true;
        const end = item.waypoints[item.waypoints.length - 1];
        this.ripples.push({ x: end.x, y: end.y, r: 8, color: item.color, alpha: 0.9 });
      }
    }

    // Move camera smoothly along with the active packet only when Auto-Zoom & Follow is enabled
    if (this.followPackets && trackedPos && !this._dragging) {
      const w = this.containerEl.clientWidth || 900;
      const h = this.containerEl.clientHeight || 560;
      const fitScale = Math.min(w / 1350, (h - 70) / 715, 1);
      if (this.currentLens !== 'system' || this.world.scale.x > fitScale * 1.12) {
        const s = this.world.scale.x;
        const targetX = w * 0.5 - trackedPos.x * s;
        const targetY = (h - 76) * 0.48 - trackedPos.y * s;
        const followRate = Math.min(1, dt * 5.5);
        this.world.x += (targetX - this.world.x) * followRate;
        this.world.y += (targetY - this.world.y) * followRate;
      }
    }

    // Draw expanding shockwave rings at arrival ports
    this.ripples = this.ripples.filter((rp) => {
      rp.r += dt * 75;
      rp.alpha -= dt * 1.4;
      if (rp.alpha <= 0) return false;
      this.fxGfx.circle(rp.x, rp.y, rp.r).stroke({ color: rp.color, width: 2, alpha: rp.alpha });
      return true;
    });
  }
}
