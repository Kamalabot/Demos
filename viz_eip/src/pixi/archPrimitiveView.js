/**
 * @fileoverview Architectural Primitives Renderer (`@viz-arch`) — Clean Vector Internals
 * (zero stray arc lines) for All 11 Distributed Systems Primitives.
 */

import { Container, Graphics, Text } from 'pixi.js';
import { GEOMETRY_SPECS, getCrispTextResolution } from '../core/tokens.js';

const KIND_TO_DIMS = {
  compute: GEOMETRY_SPECS.ARCH_COMPUTE,
  durable_state: GEOMETRY_SPECS.ARCH_STATE,
  event_log: GEOMETRY_SPECS.ARCH_BROKER,
  mediation_eip: GEOMETRY_SPECS.ARCH_MEDIATION,
  edge_control: GEOMETRY_SPECS.ARCH_EDGE,
  cache: GEOMETRY_SPECS.ARCH_CACHE,
  search_index: GEOMETRY_SPECS.ARCH_SEARCH,
  stream_processor: GEOMETRY_SPECS.ARCH_STREAM,
  batch_dag: GEOMETRY_SPECS.ARCH_ORCHESTRATOR,
  consensus: GEOMETRY_SPECS.ARCH_CONSENSUS,
  service_mesh: GEOMETRY_SPECS.ARCH_SIDECAR,
};

const KIND_ACCENT = {
  compute: 0x38bdf8,
  durable_state: 0x10b981,
  event_log: 0xf59e0b,
  mediation_eip: 0x06b6d4,
  edge_control: 0xa855f7,
  cache: 0xec4899,
  search_index: 0x6366f1,
  stream_processor: 0x14b8a6,
  batch_dag: 0x8b5cf6,
  consensus: 0xeab308,
  service_mesh: 0xc084fc,
};

/**
 * PixiJS v8 Graphics helper: explicitly moves the path cursor to the arc start point
 * before calling `.arc()` so PixiJS never draws a diagonal connecting line from `(0,0)`
 * or the previous subpath.
 * @param {Graphics} g
 * @param {number} cx
 * @param {number} cy
 * @param {number} r
 * @param {number} startAngle
 * @param {number} endAngle
 * @param {object} strokeStyle
 */
function drawCleanArc(g, cx, cy, r, startAngle, endAngle, strokeStyle) {
  const sx = cx + Math.cos(startAngle) * r;
  const sy = cy + Math.sin(startAngle) * r;
  g.moveTo(sx, sy).arc(cx, cy, r, startAngle, endAngle).stroke(strokeStyle);
}

export class ArchPrimitiveView {
  /**
   * @param {any} specNode
   * @param {import('./contextPool.js').ContextPool} pool
   * @param {import('../core/tokens.js').THEMES['dark-hud']} theme
   */
  constructor(specNode, pool, theme) {
    this.spec = specNode;
    this.pool = pool;
    this.theme = theme;

    const dims = KIND_TO_DIMS[specNode.kind] ?? GEOMETRY_SPECS.ARCH_COMPUTE;
    this.width = dims.width;
    this.height = dims.height;

    this.container = new Container({ label: `arch:${specNode.id}` });
    this.container.position.set(specNode.position.x, specNode.position.y);

    this.chassis = new Graphics({ label: 'chassis' });
    this.dynamicLayer = new Graphics({ label: 'dynamic-telemetry' });
    this.mesoContainer = new Container({ label: 'lod-meso' });
    this.microContainer = new Container({ label: 'lod-micro', visible: false });

    this.container.addChild(this.chassis, this.dynamicLayer, this.mesoContainer, this.microContainer);

    const res = getCrispTextResolution();
    this.statusText = new Text({
      label: 'status-label',
      text: 'HEALTHY',
      resolution: res,
      roundPixels: true,
      style: { fontFamily: 'monospace', fontSize: 10, fontWeight: '700', fill: theme.healthy },
    });
    this.metricsText = new Text({
      label: 'metrics-readout',
      text: '',
      resolution: res,
      roundPixels: true,
      style: { fontFamily: 'monospace', fontSize: 9.5, fill: theme.textSecondary },
    });
    this.centerReadout = new Text({
      label: 'center-readout',
      text: '',
      resolution: res,
      roundPixels: true,
      style: { fontFamily: 'monospace', fontSize: 9.5, fontWeight: '700', fill: theme.textPrimary },
    });
    this.auxReadout = new Text({
      label: 'aux-readout',
      text: '',
      resolution: res,
      roundPixels: true,
      style: { fontFamily: 'monospace', fontSize: 8.5, fill: theme.textSecondary },
    });

    this.drawStaticChassis();
    this.buildLabels();
    this.buildStandardPorts();
  }

  getPortWorldPosition(portName = 'IN') {
    const x0 = this.spec.position.x;
    const y0 = this.spec.position.y;
    const norm = String(portName).toUpperCase();

    if (norm === 'IN' || norm.startsWith('IN')) {
      return { x: x0, y: y0 + this.height * 0.5 };
    }
    if (norm === 'ERR' || norm === 'DLQ') {
      return { x: x0 + this.width * 0.8, y: y0 + this.height };
    }
    if (norm === 'SIDE_IO') {
      return { x: x0 + this.width * 0.4, y: y0 + this.height };
    }
    if (norm === 'CTRL') {
      return { x: x0 + this.width * 0.5, y: y0 };
    }
    return { x: x0 + this.width, y: y0 + this.height * 0.5 };
  }

  drawStaticChassis() {
    const g = this.chassis;
    const accent = KIND_ACCENT[this.spec.kind] ?? this.theme.nodeStroke;
    g.clear();

    g.roundRect(4, 6, this.width, this.height, 15).fill({ color: 0x000000, alpha: 0.36 });
    g.roundRect(0, 0, this.width, this.height, 14)
      .fill(this.theme.nodeFill)
      .stroke({ width: 2, color: accent, alpha: 0.85 });

    g.roundRect(1, 1, this.width - 2, 30, 12).fill(this.theme.nodeHeader);
    g.roundRect(10, 8, 5, 16, 2).fill(accent);
  }

  buildLabels() {
    const res = getCrispTextResolution();
    const title = new Text({
      label: 'title-label',
      text: this.spec.label,
      resolution: res,
      roundPixels: true,
      style: {
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: this.spec.kind === 'service_mesh' ? 11 : 12,
        fontWeight: '700',
        fill: this.theme.textPrimary,
      },
    });
    title.position.set(20, 8);

    const variantBadge = new Text({
      label: 'variant-badge',
      text: `${this.spec.kind.replace('_', ' ').toUpperCase()} · ${this.spec.variant}`,
      resolution: res,
      roundPixels: true,
      style: { fontFamily: 'monospace', fontSize: 9, fill: this.theme.textSecondary },
    });
    variantBadge.position.set(12, 35);

    this.statusText.position.set(12, this.height - 20);
    this.metricsText.position.set(12, this.height - 34);
    this.centerReadout.anchor.set(0.5);
    this.auxReadout.anchor.set(0.5);

    this.mesoContainer.addChild(title, variantBadge, this.statusText, this.centerReadout, this.auxReadout);
    this.microContainer.addChild(this.metricsText);
  }

  buildStandardPorts() {
    const roles = [
      { name: 'IN', role: 'IN' },
      { name: 'OUT', role: 'OUT' },
      { name: 'ERR', role: 'ERR' },
      { name: 'SIDE_IO', role: 'SIDE_IO' },
      { name: 'CTRL', role: 'CTRL' },
    ];
    for (const r of roles) {
      const world = this.getPortWorldPosition(r.name);
      const socket = this.pool.createPortGraphic(/** @type {any} */ (r.role));
      socket.position.set(world.x - this.spec.position.x, world.y - this.spec.position.y);
      this.container.addChild(socket);
    }
  }

  setLod(tier) {
    this.mesoContainer.visible = tier !== 'macro';
    this.microContainer.visible = tier === 'micro';
  }

  update(nodeState) {
    if (!nodeState) return;
    const g = this.dynamicLayer;
    g.clear();
    this.centerReadout.visible = false;
    this.auxReadout.visible = false;

    const statusColor =
      nodeState.status === 'CRITICAL' || nodeState.status === 'TRIPPED'
        ? this.theme.critical
        : nodeState.status === 'WARNING'
          ? this.theme.warning
          : nodeState.status === 'IDLE'
            ? 0x64748b
            : this.theme.healthy;

    this.statusText.text = nodeState.breakerFsm
      ? `● BREAKER: ${nodeState.breakerFsm.currentState}`
      : nodeState.lambdaFsm
        ? `● LAMBDA: ${nodeState.lambdaFsm.currentState}`
        : `● ${nodeState.status}`;
    this.statusText.style.fill = statusColor;

    this.metricsText.text = `cpu:${Math.round(nodeState.cpuPct)}% heap:${Math.round(nodeState.heapPct)}% p99:${nodeState.p99Ms}ms`;

    switch (this.spec.kind) {
      case 'compute':
        this.drawComputeInternals(g, nodeState);
        break;
      case 'durable_state':
        this.drawDurableStateInternals(g, nodeState);
        break;
      case 'event_log':
        this.drawEventLogPartitions(g, nodeState);
        break;
      case 'mediation_eip':
        this.drawMediationInternals(g, nodeState);
        break;
      case 'edge_control':
        this.drawEdgeBreakerInternals(g, nodeState);
        break;
      case 'cache':
        this.drawCacheGrid(g, nodeState);
        break;
      case 'search_index':
        this.drawSearchShards(g, nodeState);
        break;
      case 'stream_processor':
        this.drawStreamWatermark(g, nodeState);
        break;
      case 'batch_dag':
        this.drawDagPipeline(g, nodeState);
        break;
      case 'consensus':
        this.drawConsensusQuorum(g, nodeState);
        break;
      case 'service_mesh':
        this.drawServiceMeshCollar(g, nodeState);
        break;
      default:
        break;
    }
  }

  drawComputeInternals(g, s) {
    const cx = this.width - 42;
    const cy = 84;
    const r = 23;

    // CPU Radial Ring (using clean arc helper — zero stray lines!)
    const pct = Math.min(1, s.cpuPct / 100);
    const arcColor = pct > 0.85 ? this.theme.critical : pct > 0.6 ? this.theme.warning : this.theme.pipeActive;
    g.circle(cx, cy, r).stroke({ width: 5, color: this.theme.nodeHeader });
    if (pct > 0.01) {
      drawCleanArc(g, cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct, {
        width: 5,
        color: arcColor,
        cap: 'round',
      });
    }

    this.centerReadout.visible = true;
    this.centerReadout.text = `${Math.round(s.cpuPct)}%`;
    this.centerReadout.position.set(cx, cy);

    // Heap Memory Bar
    const heapW = 104;
    const heapPct = Math.min(1, s.heapPct / 100);
    g.roundRect(12, 54, heapW, 9, 4).fill(this.theme.nodeHeader);
    g.roundRect(12, 54, heapW * heapPct, 9, 4).fill(heapPct > 0.82 ? this.theme.critical : this.theme.document);

    if (s.variant === 'plc-scan') {
      // 3-Sector PLC Scan Cycle Dial: IN -> LOGIC -> OUT
      const phaseNames = ['IN', 'LOG', 'OUT'];
      const angles = [-Math.PI / 2, -Math.PI / 2 + (2 * Math.PI) / 3, -Math.PI / 2 + (4 * Math.PI) / 3];
      for (let i = 0; i < 3; i += 1) {
        const active = s.plcPhase === i;
        drawCleanArc(g, 48, 94, 18, angles[i] + 0.12, angles[i] + 1.82, {
          width: active ? 5.5 : 2.5,
          color: active ? this.theme.warning : this.theme.pipeBase,
          cap: 'round',
        });
      }
      g.circle(48, 94, 5).fill(this.theme.warning);
      this.auxReadout.visible = true;
      this.auxReadout.text = `SCAN:${phaseNames[s.plcPhase]}`;
      this.auxReadout.position.set(84, 114);
    } else if (s.lambdaFsm) {
      const state = s.lambdaFsm.currentState;
      const ringColor = state === 'COLD_START' ? this.theme.warning : state === 'WARM' ? this.theme.healthy : 0x475569;
      g.circle(44, 92, 16).stroke({ width: state === 'COLD_START' ? 4.5 : 2.5, color: ringColor });
      g.poly([47, 81, 38, 93, 45, 93, 41, 103, 51, 91, 44, 91]).fill(ringColor);
      this.auxReadout.visible = true;
      this.auxReadout.text = state === 'COLD_START' ? 'INIT 400ms' : state;
      this.auxReadout.position.set(88, 92);
    } else if (s.variant === 'workday-oms') {
      const stages = ['DRF', 'APR', 'FUL'];
      const activeStage = s.processedCount % 3;
      for (let i = 0; i < 3; i += 1) {
        const sx = 12 + i * 36;
        g.roundRect(sx, 78, 30, 22, 4)
          .fill(i === activeStage ? this.theme.pipeActive : this.theme.nodeHeader)
          .stroke({ width: 1.2, color: this.theme.pipeBase });
      }
      this.auxReadout.visible = true;
      this.auxReadout.text = `OMS: ${stages[activeStage]}`;
      this.auxReadout.position.set(62, 112);
    } else {
      const activeIdx = s.processedCount % 4;
      for (let i = 0; i < 4; i += 1) {
        g.roundRect(12 + i * 26, 76, 20, 24, 4)
          .fill(i === activeIdx ? this.theme.pipeActive : this.theme.nodeHeader)
          .stroke({ width: 1.2, color: this.theme.pipeBase });
      }
      this.auxReadout.visible = true;
      this.auxReadout.text = `WORKERS: 4`;
      this.auxReadout.position.set(62, 112);
    }
  }

  drawDurableStateInternals(g, s) {
    const dbX = this.width - 38;
    const dbY = 74;
    const dbColor = s.activeFaults.has('iops_limit') ? this.theme.critical : this.theme.document;
    g.ellipse(dbX, dbY - 12, 22, 7).fill(this.theme.nodeHeader).stroke({ width: 1.8, color: dbColor });
    g.rect(dbX - 22, dbY - 12, 44, 28).fill(this.theme.nodeHeader);
    g.moveTo(dbX - 22, dbY - 12).lineTo(dbX - 22, dbY + 16).stroke({ width: 1.8, color: dbColor });
    g.moveTo(dbX + 22, dbY - 12).lineTo(dbX + 22, dbY + 16).stroke({ width: 1.8, color: dbColor });
    g.ellipse(dbX, dbY + 4, 22, 6).stroke({ width: 1.2, color: dbColor, alpha: 0.65 });
    g.ellipse(dbX, dbY + 16, 22, 7).fill(this.theme.nodeHeader).stroke({ width: 1.8, color: dbColor });

    const iopsPct = Math.min(1, s.iopsPct / 100);
    g.roundRect(12, 54, 114, 11, 4).fill(this.theme.nodeHeader);
    g.roundRect(12, 54, 114 * iopsPct, 11, 4).fill(iopsPct > 0.85 ? this.theme.critical : this.theme.document);

    const repPct = Math.min(1, s.replicationLagMs / 4000);
    g.roundRect(12, 73, 114, 10, 4).fill(this.theme.nodeHeader);
    g.roundRect(12, 73, 114 * repPct, 10, 4).fill(repPct > 0.25 ? this.theme.warning : this.theme.pipeReturn);

    const locked = s.lockContentionCount > 0;
    g.roundRect(12, 92, 40, 22, 5)
      .fill(locked ? 0x450a0a : this.theme.nodeHeader)
      .stroke({ width: 1.5, color: locked ? this.theme.critical : this.theme.pipeBase });
    g.circle(32, 103, 5).fill(locked ? this.theme.critical : this.theme.healthy);

    this.centerReadout.visible = true;
    this.centerReadout.text = locked ? `LOCK:${s.lockContentionCount}` : `ACID WAL`;
    this.centerReadout.position.set(92, 103);
  }

  drawEventLogPartitions(g, s) {
    const laneX = 14;
    const laneW = this.width - 28;
    const startY = 52;
    const laneH = 22;

    for (let i = 0; i < s.partitions.length; i += 1) {
      const part = s.partitions[i];
      const y = startY + i * (laneH + 7);
      const isHot = part.lag > 4;

      g.roundRect(laneX, y, laneW, laneH, 5)
        .fill(this.theme.nodeHeader)
        .stroke({ width: 1.5, color: isHot ? this.theme.critical : this.theme.pipeBase });

      // Render discrete immutable offset segments inside each partition lane
      const visibleBlocks = Math.min(10, part.headOffset);
      for (let b = 0; b < visibleBlocks; b += 1) {
        const bx = laneX + 6 + b * 22;
        const isUncommitted = b >= visibleBlocks - Math.min(visibleBlocks, part.lag);
        g.roundRect(bx, y + 4, 18, laneH - 8, 2).fill(
          isUncommitted ? (isHot ? this.theme.critical : this.theme.warning) : this.theme.pipeActive
        );
      }
    }
  }

  drawMediationInternals(g, s) {
    const eips = s.embeddedEip ?? [];
    const count = Math.max(1, eips.length);
    const boxW = Math.min(92, (this.width - 28 - (count - 1) * 10) / count);

    for (let i = 0; i < count; i += 1) {
      const x = 14 + i * (boxW + 10);
      g.roundRect(x, 54, boxW, 46, 7)
        .fill(this.theme.nodeHeader)
        .stroke({ width: 1.8, color: s.activeFaults.size > 0 ? this.theme.critical : this.theme.pipeActive });
      const mx = x + boxW / 2;
      const my = 77;
      g.poly([mx, my - 10, mx + 12, my, mx, my + 10, mx - 12, my]).stroke({
        width: 1.5,
        color: this.theme.warning,
      });
      if (i < count - 1) {
        g.moveTo(x + boxW, my).lineTo(x + boxW + 10, my).stroke({ width: 2, color: this.theme.pipeActive });
      }
    }
    this.auxReadout.visible = true;
    this.auxReadout.text = eips.map((e) => e.label).join(' -> ') || 'EIP ROUTE';
    this.auxReadout.position.set(this.width / 2, 114);
  }

  drawEdgeBreakerInternals(g, s) {
    const state = s.breakerFsm?.currentState ?? 'CLOSED';
    const tlsBroken = s.activeFaults.has('expired_cert');

    g.poly([38, 58, 56, 66, 52, 90, 38, 102, 24, 90, 20, 66])
      .fill(this.theme.nodeHeader)
      .stroke({ width: 2.2, color: tlsBroken ? this.theme.critical : this.theme.healthy });

    const bx = 88;
    const by = 84;
    const leverColor =
      state === 'OPEN' ? this.theme.critical : state === 'HALF_OPEN' ? this.theme.warning : this.theme.healthy;
    const angle = state === 'OPEN' ? -0.82 : state === 'HALF_OPEN' ? -0.38 : 0;

    g.circle(bx, by, 6).fill(leverColor);
    g.moveTo(bx, by)
      .lineTo(bx + Math.cos(angle) * 64, by + Math.sin(angle) * 64)
      .stroke({ width: 4.5, color: leverColor, cap: 'round' });
    g.circle(bx + 64, by, 6).fill(this.theme.nodeHeader).stroke({ width: 2, color: leverColor });

    this.auxReadout.visible = true;
    this.auxReadout.text = tlsBroken ? 'TLS EXPIRED' : 'TLS + AUTH OK';
    this.auxReadout.position.set(38, 116);
  }

  drawCacheGrid(g, s) {
    const stampede = s.activeFaults.has('cache_stampede');
    for (let r = 0; r < 2; r += 1) {
      for (let c = 0; c < 4; c += 1) {
        g.roundRect(14 + c * 38, 52 + r * 22, 32, 17, 4).fill(
          stampede ? this.theme.critical : (r + c) % 2 === 0 ? this.theme.healthy : this.theme.pipeActive
        );
      }
    }
    this.centerReadout.visible = true;
    this.centerReadout.text = `HIT:${s.cacheHits} MISS:${s.cacheMisses}`;
    this.centerReadout.position.set(this.width / 2, this.height - 32);
  }

  drawSearchShards(g, s) {
    const activeShard = s.processedCount % 4;
    for (let i = 0; i < 4; i += 1) {
      g.poly([22 + i * 44, 56, 52 + i * 44, 56, 44 + i * 44, 96, 14 + i * 44, 96])
        .fill(i === activeShard ? 0x312e81 : this.theme.nodeHeader)
        .stroke({ width: 1.8, color: i === activeShard ? this.theme.warning : this.theme.pipeActive });
    }
    this.auxReadout.visible = true;
    this.auxReadout.text = `SHARDS: 4 · NRT SYNC`;
    this.auxReadout.position.set(this.width / 2, 112);
  }

  drawStreamWatermark(g, s) {
    const stalled = s.activeFaults.has('watermark_stall');
    g.roundRect(14, 54, this.width - 28, 44, 6).fill(this.theme.nodeHeader);
    for (let w = 0; w < 3; w += 1) {
      g.roundRect(22 + w * 64, 62, 52, 28, 4).stroke({ width: 1.2, color: this.theme.pipeBase });
    }
    const wmX = stalled ? 88 : 26 + ((s.watermarkMs * 0.03) % (this.width - 52));
    g.moveTo(wmX, 48)
      .lineTo(wmX, 104)
      .stroke({ width: 3, color: stalled ? this.theme.critical : this.theme.warning });

    this.auxReadout.visible = true;
    this.auxReadout.text = stalled ? 'WATERMARK STALLED' : 'TUMBLING 5s WINDOW';
    this.auxReadout.position.set(this.width / 2, 114);
  }

  drawDagPipeline(g, s) {
    const steps = 4;
    const active = Math.floor((s.processedCount / 2) % steps);
    for (let i = 0; i < steps; i += 1) {
      const cx = 30 + i * 58;
      if (i < steps - 1) {
        g.moveTo(cx + 12, 78).lineTo(cx + 46, 78).stroke({ width: 2, color: this.theme.pipeBase });
      }
      g.circle(cx, 78, 13)
        .fill(i === active ? this.theme.healthy : this.theme.nodeHeader)
        .stroke({ width: 2, color: this.theme.pipeActive });
    }
    this.auxReadout.visible = true;
    this.auxReadout.text = `DAG STEP ${active + 1}/4`;
    this.auxReadout.position.set(this.width / 2, 112);
  }

  drawConsensusQuorum(g, s) {
    const cx = this.width / 2;
    const cy = 84;
    const pts = [];
    for (let i = 0; i < 5; i += 1) {
      const ang = (i / 5) * Math.PI * 2 - Math.PI / 2;
      pts.push({ x: cx + Math.cos(ang) * 28, y: cy + Math.sin(ang) * 28 });
    }
    for (let i = 0; i < 5; i += 1) {
      const next = pts[(i + 1) % 5];
      g.moveTo(pts[i].x, pts[i].y).lineTo(next.x, next.y).stroke({ width: 1.2, color: this.theme.pipeBase });
    }
    for (let i = 0; i < 5; i += 1) {
      const isLeader = i === s.consensusLeaderIdx;
      g.circle(pts[i].x, pts[i].y, isLeader ? 9 : 6).fill(
        !s.quorumHealthy && i > 2 ? this.theme.critical : isLeader ? this.theme.warning : this.theme.healthy
      );
    }
  }

  drawServiceMeshCollar(g, s) {
    const state = s.breakerFsm?.currentState ?? 'CLOSED';
    const color = state === 'OPEN' ? this.theme.critical : this.theme.healthy;
    g.roundRect(14, 56, this.width - 28, 52, 8).fill(this.theme.nodeHeader).stroke({ width: 2, color });
    g.poly([42, 66, 56, 72, 53, 88, 42, 96, 31, 88, 28, 72]).stroke({ width: 2, color });
    this.centerReadout.visible = true;
    this.centerReadout.text = 'mTLS OK';
    this.centerReadout.position.set(100, 82);
  }
}
