/**
 * @fileoverview Standalone Component Library & Purpose-Driven Asset Inspector (`libraryPage.js`).
 *
 * Maps EVERY ONE of the 11 Architectural Primitives, 65 EIP Patterns (`meta.sandbox`),
 * and 5 Moving Packet Actors into an interactive micro-topology that visibly demonstrates
 * its exact Input -> Mechanism -> Output behavior.
 */

import { Application, Container, Graphics, Text } from 'pixi.js';
import { defaultLogger } from './core/logger.js';
import { getCrispTextResolution, resolveTheme } from './core/tokens.js';
import { EIP_CATALOG } from './core/eipCatalog.js';
import { VirtualClock } from './core/clock.js';
import { SimEngine } from './engine/simEngine.js';
import { ContextPool } from './pixi/contextPool.js';
import { ZLayerManager } from './pixi/zLayers.js';
import { ViewportRig } from './pixi/viewportRig.js';
import { ArchPrimitiveView } from './pixi/archPrimitiveView.js';
import { EipNodeView } from './pixi/eipNodeView.js';
import { ChannelView } from './pixi/channelView.js';
import { PacketActorManager } from './pixi/packetActorView.js';
import { FilterEffectsManager } from './augmented/filterEffects.js';
import { LibraryExportPanel } from './augmented/libraryExportPanel.js';
import { pixiColorToHex } from './augmented/svgExporter.js';

const ARCH_LIBRARY = [
  {
    id: 'compute_python',
    kind: 'compute',
    variant: 'python-async',
    label: 'Compute · Python Services',
    io: 'IN: Queued Jobs/Requests -> MECH: Concurrent coroutine pool + CPU/Heap budget -> OUT: Validated state mutations',
    responsibility: 'Evaluates business rules, mutates in-memory state, executes deterministic async/worker tasks.',
    failures: 'CPU saturation, memory leaks, unhandled exceptions.',
    examples: 'Python services, FastAPI workers, Celery tasks',
    supportsDlq: true,
  },
  {
    id: 'compute_workday',
    kind: 'compute',
    variant: 'workday-oms',
    label: 'Compute · Workday OMS',
    io: 'IN: Order/HR Trigger -> MECH: OMS FSM (Draft -> Approved -> Fulfilled) -> OUT: Business Events',
    responsibility: 'Executes enterprise object management state transitions and business process rules.',
    failures: 'CPU saturation, memory leaks, unhandled exceptions.',
    examples: 'Workday OMS, Order/HR State Machines',
    supportsDlq: false,
  },
  {
    id: 'compute_lambda',
    kind: 'compute',
    variant: 'lambda',
    label: 'Compute · AWS Lambda',
    io: 'IN: Event Trigger -> MECH: 400ms Cold-Start spin-up -> Warm Execution -> OUT: Downstream Write',
    responsibility: 'Event-driven serverless compute with deterministic cold-start lifecycle.',
    failures: 'Cold-start latency spikes, unhandled exceptions, concurrency throttling.',
    examples: 'AWS Lambda, Cloud Functions',
    supportsDlq: true,
  },
  {
    id: 'compute_plc',
    kind: 'compute',
    variant: 'plc-scan',
    label: 'Compute · PLC Scan Cycle',
    io: 'IN: Sensor Coils -> MECH: Fixed 3-phase clock (Input -> Logic -> Output) -> OUT: Actuators & Telemetry',
    responsibility: 'Deterministic 3-phase industrial control loop.',
    failures: 'Scan-cycle overrun, CPU saturation, hardware I/O fault.',
    examples: 'PLC scan cycles (Siemens, Allen-Bradley, Modbus)',
    supportsDlq: false,
  },
  {
    id: 'durable_state_pg',
    kind: 'durable_state',
    variant: 'postgresql',
    label: 'Durable State · PostgreSQL / DB',
    io: 'IN: SQL/Put Mutation -> MECH: Lock Table + B-Tree Index + WAL fsync -> OUT: Commit ACK',
    responsibility: 'Enforces ACID/BASE invariants, indexing, concurrency locks, and persistence.',
    failures: 'Lock contention, replication lag, disk IOPS limits.',
    examples: 'PostgreSQL, DynamoDB, S3, Redis (AOF/RDB)',
    supportsDlq: false,
  },
  {
    id: 'event_log_kafka',
    kind: 'event_log',
    variant: 'kafka',
    label: 'Durable Event Log · Kafka / SQS / NATS',
    io: 'IN: Producer Records -> MECH: Partitioned immutable commit log + Offset cursors -> OUT: Consumer Pull',
    responsibility: 'Decouples producers from consumers in time; buffers spikes and guarantees delivery order.',
    failures: 'Consumer lag, partition skew, poison-pill messages.',
    examples: 'Apache Kafka, Amazon SQS, RabbitMQ, NATS JetStream',
    supportsDlq: true,
  },
  {
    id: 'mediation_camel',
    kind: 'mediation_eip',
    variant: 'apache-camel',
    label: 'Mediation & Routing · Camel / Studio / EB',
    io: 'IN: Heterogeneous XML/JSON -> MECH: Schema normalize, enrich, route -> OUT: Canonical Stream',
    responsibility: 'Protocol translation, schema mapping, content-based routing, splitting/aggregating.',
    failures: 'Schema drift, downstream timeouts, memory bloat during large aggregations.',
    examples: 'Apache Camel, Workday Studio, AWS EventBridge',
    supportsDlq: true,
  },
  {
    id: 'edge_envoy',
    kind: 'edge_control',
    variant: 'envoy-apigw-iam',
    label: 'Edge & Control · Envoy / API GW / OTel',
    io: 'IN: Untrusted HTTPS -> MECH: TLS/IAM verify + Circuit Breaker FSM + OTel Tap -> OUT: Routed Request',
    responsibility: 'Ingress termination, authN/authZ, service discovery, circuit breaking, telemetry.',
    failures: 'Cascading retries, expired certs, misconfigured routing rules.',
    examples: 'Envoy, API Gateway, IAM, OpenTelemetry',
    supportsDlq: false,
  },
  {
    id: 'cache_redis',
    kind: 'cache',
    variant: 'redis',
    label: '6. Ephemeral Cache · Redis / Memcached',
    io: 'IN: Read Key -> MECH: HIT (72% fast return) vs MISS (28% SIDE_IO DB fallback) -> OUT: Cached Value',
    responsibility: 'Sub-millisecond hot-tier key-value acceleration via TTL/LRU/LFU eviction.',
    failures: 'Cache stampede (thundering herd), hot-key eviction churn, stale-read drift.',
    examples: 'Redis, Memcached, CloudFront Edge',
    supportsDlq: false,
  },
  {
    id: 'search_opensearch',
    kind: 'search_index',
    variant: 'opensearch',
    label: '7. Search & Vector Index · OpenSearch',
    io: 'IN: Documents/Vectors -> MECH: Shard routing + Inverted/HNSW segment merge -> OUT: Top-K Hits',
    responsibility: 'Inverted-index full-text querying, faceted filtering, and ANN vector search.',
    failures: 'Segment merge I/O spikes, shard imbalance, NRT refresh lag.',
    examples: 'OpenSearch, Elasticsearch, pgvector, Typesense',
    supportsDlq: false,
  },
  {
    id: 'stream_flink',
    kind: 'stream_processor',
    variant: 'apache-flink',
    label: '8. Stream Processor · Apache Flink',
    io: 'IN: Unbounded Events -> MECH: Sliding/Tumbling Window + Advancing Watermark -> OUT: Window Aggregate',
    responsibility: 'Windowed aggregations, temporal joins, and event-time watermark processing.',
    failures: 'Watermark stall, RocksDB checkpoint timeout, late-event drops.',
    examples: 'Apache Flink, Kafka Streams, Spark Streaming',
    supportsDlq: false,
  },
  {
    id: 'batch_temporal',
    kind: 'batch_dag',
    variant: 'temporal',
    label: '9. Batch & DAG Orchestrator · Temporal',
    io: 'IN: Workflow Trigger -> MECH: Sequential 4-stage DAG execution + Saga state -> OUT: Job Complete',
    responsibility: 'Coordinates multi-step workflows, retries, sagas, and dependency DAGs.',
    failures: 'Zombie tasks, scheduler starvation, fan-out OOM.',
    examples: 'Apache Airflow, Temporal, Step Functions, Argo',
    supportsDlq: false,
  },
  {
    id: 'consensus_etcd',
    kind: 'consensus',
    variant: 'consul-etcd',
    label: '10. Consensus · etcd / ZooKeeper / Raft',
    io: 'IN: Config/Lock Write -> MECH: Leader replicates across 5-node Quorum (3/5 ACK) -> OUT: Linearizable Commit',
    responsibility: 'Leader election, distributed locks, leases, and linearizable cluster state.',
    failures: 'Split-brain election thrashing, quorum loss, lease expiration cascades.',
    examples: 'etcd, Apache ZooKeeper, Consul',
    supportsDlq: false,
  },
  {
    id: 'mesh_istio',
    kind: 'service_mesh',
    variant: 'istio-sidecar',
    label: '11. Service Mesh Sidecar · Istio / Linkerd',
    io: 'IN: Plain Service Call -> MECH: Mutual TLS wrap + xDS L7 policy + OTel span -> OUT: Encrypted Mesh',
    responsibility: 'Transparent mTLS encryption, L7 traffic shaping, and per-pod telemetry injection.',
    failures: 'mTLS handshake CPU spike, xDS propagation lag, sidecar memory bloat.',
    examples: 'Istio, Linkerd, Consul Connect, SPIFFE',
    supportsDlq: false,
  },
];

const PACKET_VARIANTS = [
  {
    id: 'COMMAND',
    label: 'Command Message',
    desc: 'Imperative blue chevron (#3B82F6) invoking a target Service Activator and receiving a synchronous ACK reply.',
  },
  {
    id: 'DOCUMENT',
    label: 'Document Message',
    desc: 'Entity state snapshot folded green page (#10B981) normalized and persisted into a Message Store.',
  },
  {
    id: 'EVENT',
    label: 'Event Message',
    desc: 'Immutable amber hexagon (#F59E0B) emitting concentric pulse ripples and fanning out to multiple Subscribers.',
  },
  {
    id: 'CLAIM_TICKET',
    label: 'Claim Check Ticket',
    desc: 'Heavy 4MB payload is offloaded into an S3 Vault while a slim indigo TICKET token travels downstream.',
  },
  {
    id: 'POISON',
    label: 'Poison Pill Message',
    desc: 'Corrupted crimson packet failing 3x retries at Consumer before being quarantined into a Dead Letter Queue.',
  },
];

class ComponentLibraryApp {
  constructor() {
    this.hostEl = document.getElementById('inspect-canvas-host');
    this.listEl = document.getElementById('catalog-list');
    this.detailEl = document.getElementById('detail-overview-pane');
    this.exportPaneEl = document.getElementById('detail-export-pane');
    this.lodPillEl = document.getElementById('inspect-lod-pill');
    this.searchEl = /** @type {HTMLInputElement} */ (document.getElementById('lib-search'));
    this.catFilterEl = /** @type {HTMLSelectElement} */ (document.getElementById('lib-cat-filter'));

    this.activeTab = /** @type {'arch' | 'eip' | 'pkt'} */ ('arch');
    this.selectedId = ARCH_LIBRARY[0].id;
    this.activeFault = 'healthy';
    this.themeName = /** @type {'dark-hud' | 'light-print'} */ ('dark-hud');
    this.theme = resolveTheme(this.themeName);
    this.detailMode = /** @type {'overview' | 'export'} */ ('overview');
    this.currentMeta = null;
    this.currentSpec = null;

    this.nodeViews = new Map();
    this.channelViews = new Map();
    this.exportPanel = new LibraryExportPanel(this.exportPaneEl, () => this.getExportContext());
  }

  async init() {
    const dpr = Math.max(2, window.devicePixelRatio || 1);
    this.app = new Application();
    await this.app.init({
      resizeTo: this.hostEl,
      backgroundColor: this.theme.bgColor,
      resolution: dpr,
      autoDensity: true,
      antialias: true,
      preference: 'webgl',
    });
    this.hostEl.prepend(this.app.canvas);

    this.pool = new ContextPool(this.theme);
    this.viewportRig = new ViewportRig(this.app, {
      interactionTarget: this.app.canvas,
      onLodChange: (tier, scale) => {
        if (this.lodPillEl) {
          this.lodPillEl.textContent = `INSPECTOR · ${tier.toUpperCase()} · ${scale.toFixed(2)}x`;
        }
        for (const v of this.nodeViews.values()) v.setLod(tier);
        this.packetActors.setLod(tier);
      },
    });
    this.zLayers = new ZLayerManager(this.viewportRig.viewport, this.theme);
    this.packetActors = new PacketActorManager(this.zLayers.planes.ACTIVE_ACTORS, this.pool, this.theme);
    this.filters = new FilterEffectsManager(defaultLogger);

    this.clock = new VirtualClock({
      onFixedTick: (dt) => this.simEngine?.step(dt),
      onReset: () => {
        this.simEngine?.reset();
        this.packetActors.clear();
      },
      onRenderSync: (t) => this.renderFrame(t),
    });

    this.populateCategoryFilter();
    this.bindEvents();
    this.renderCatalogList();
    this.mountSelectedAsset();

    this.app.ticker.add((ticker) => {
      this.viewportRig.update(ticker.deltaMS);
      this.clock.advanceFrame(ticker.deltaMS);
    });

    window.addEventListener('resize', () => {
      this.viewportRig?.fitBounds(this.getCurrentBounds(), 48, true);
    });
  }

  populateCategoryFilter() {
    const cats = ['All Categories', ...new Set(Object.values(EIP_CATALOG).map((e) => e.category))];
    for (const c of cats) {
      const opt = document.createElement('option');
      opt.value = c;
      opt.textContent = c;
      this.catFilterEl.appendChild(opt);
    }
  }

  renderCatalogList() {
    const q = this.searchEl.value.trim().toLowerCase();
    const catFilter = this.catFilterEl.value;
    this.listEl.innerHTML = '';

    let items = [];
    if (this.activeTab === 'arch') {
      items = ARCH_LIBRARY.map((a) => ({
        id: a.id,
        title: a.label,
        sub: a.examples,
        badge: a.kind,
      }));
    } else if (this.activeTab === 'eip') {
      items = Object.entries(EIP_CATALOG)
        .filter(([, meta]) => catFilter === 'All Categories' || meta.category === catFilter)
        .map(([key, meta]) => ({
          id: key,
          title: meta.label,
          sub: `${meta.category} · ${meta.sandbox}`,
          badge: meta.glyph,
        }));
    } else {
      items = PACKET_VARIANTS.map((p) => ({
        id: p.id,
        title: p.label,
        sub: p.desc,
        badge: p.id,
      }));
    }

    const filtered = items.filter(
      (it) => !q || it.title.toLowerCase().includes(q) || it.sub.toLowerCase().includes(q) || it.id.toLowerCase().includes(q)
    );

    for (const it of filtered) {
      const btn = document.createElement('button');
      btn.className = `cat-item ${it.id === this.selectedId ? 'selected' : ''}`;
      btn.innerHTML = `
        <div>
          <div class="name">${it.title}</div>
          <div class="sub">${it.sub}</div>
        </div>
        <span class="cat-badge">${it.badge}</span>
      `;
      btn.addEventListener('click', () => {
        this.selectedId = it.id;
        this.renderCatalogList();
        this.mountSelectedAsset();
      });
      this.listEl.appendChild(btn);
    }
  }

  /**
   * Dispatches to the exact interactive topology builder for Arch, EIP (65), or Packet (5).
   */
  mountSelectedAsset() {
    this.packetActors.clear();
    this.zLayers.clearSceneLayers();
    this.nodeViews.clear();
    this.channelViews.clear();

    const faults =
      this.activeFault === 'healthy'
        ? []
        : [{ atMs: 0, durationMs: 999999, targetId: 'target_asset', fault: this.activeFault, intensity: 0.9 }];

    let result;
    if (this.activeTab === 'arch') {
      result = this.buildArchSandbox(faults);
    } else if (this.activeTab === 'eip') {
      result = this.buildEipSandbox(faults);
    } else {
      result = this.buildPacketSandbox();
    }

    const { spec, detailMeta } = result;
    this.currentMeta = detailMeta;
    this.currentSpec = spec;
    this.renderDetailCard(detailMeta, spec);
    this.simEngine = new SimEngine(spec, { logger: defaultLogger });

    for (const p of spec.primitives) {
      const v = new ArchPrimitiveView(p, this.pool, this.theme);
      this.nodeViews.set(p.id, v);
      this.zLayers.planes.NODES_STATIC.addChild(v.container);
    }
    for (const e of spec.standaloneEip) {
      const v = new EipNodeView(e, this.pool, this.theme);
      this.nodeViews.set(e.id, v);
      this.zLayers.planes.NODES_STATIC.addChild(v.container);
    }
    for (const ch of spec.channels) {
      const [fromId, fp = 'OUT'] = ch.from.split(':');
      const [toId, tp = 'IN'] = ch.to.split(':');
      const fv = this.nodeViews.get(fromId);
      const tv = this.nodeViews.get(toId);
      if (fv && tv) {
        const cv = new ChannelView(ch, fv.getPortWorldPosition(fp), tv.getPortWorldPosition(tp), this.theme);
        const plane =
          ch.channelType === 'return_reply'
            ? this.zLayers.planes.RETURN_PATHS
            : ch.channelType === 'control_bus'
              ? this.zLayers.planes.CONTROL_BUS
              : this.zLayers.planes.CHANNELS_PIPES;
        plane.addChild(cv.container);
        this.channelViews.set(ch.id, cv);
      }
    }

    this.clock.seek(0);
    this.viewportRig.fitBounds(this.getCurrentBounds(), 48, true);
    if (this.detailMode === 'export') {
      this.exportPanel.render();
    }
  }

  buildArchSandbox(faults) {
    const meta = ARCH_LIBRARY.find((a) => a.id === this.selectedId) ?? ARCH_LIBRARY[0];
    const primitives = [
      {
        id: 'target_asset',
        kind: meta.kind,
        variant: meta.variant,
        label: meta.label,
        position: { x: 380, y: 175 },
        capacity: { partitions: 3, bufferSize: 24 },
        embeddedEip: meta.kind === 'mediation_eip' ? [{ id: 'e1', pattern: 'normalizer', label: 'XML->Canon' }] : [],
      },
    ];
    const standaloneEip = [
      { id: 'test_src', pattern: 'messaging_gateway', label: 'Upstream Source', isSource: true, emitIntervalMs: 1400, position: { x: 50, y: 185 }, ports: { in: [], out: ['OUT'] } },
      { id: 'test_sink', pattern: 'service_activator', label: 'Downstream Target', isSink: true, position: { x: 810, y: 185 }, ports: { in: ['IN'], out: [] } },
    ];
    const channels = [
      { id: 'c1', from: 'test_src:OUT', to: 'target_asset:IN', channelType: 'guaranteed', datatype: 'JSON', latencyMs: 1200 },
      { id: 'c2', from: 'target_asset:OUT', to: 'test_sink:IN', channelType: 'point_to_point', datatype: 'CANON', latencyMs: 1200 },
    ];

    if (meta.kind === 'cache') {
      primitives.push({ id: 'side_db', kind: 'durable_state', variant: 'postgresql', label: 'Backing DB (On Miss)', isSink: true, position: { x: 365, y: 400 }, capacity: {} });
      channels.push({ id: 'c_miss', from: 'target_asset:SIDE_IO', to: 'side_db:IN', channelType: 'return_reply', datatype: 'MISS', latencyMs: 1100 });
    }
    if (meta.supportsDlq || this.activeFault === 'poison_pill') {
      standaloneEip.push({ id: 'test_dlq', pattern: 'dlq', label: 'DLQ Vault', isSink: true, position: { x: 420, y: 405 }, ports: { in: ['IN'], out: [] } });
      channels.push({ id: 'c_dlq', from: 'target_asset:ERR', to: 'test_dlq:IN', channelType: 'dlq', latencyMs: 1250 });
    }

    return {
      detailMeta: meta,
      spec: {
        meta: { seed: 42, fps: 60, resolution: [1280, 720], theme: this.themeName, zoomPreset: 'meso' },
        primitives,
        standaloneEip,
        channels,
        faults,
        augmented: { otelTracing: false, hudMetrics: [], callouts: [] },
      },
    };
  }

  buildEipSandbox(faults) {
    const pattern = this.selectedId;
    const meta = EIP_CATALOG[pattern] ?? EIP_CATALOG.content_based_router;
    const sb = meta.sandbox;

    const standaloneEip = [
      {
        id: 'test_src',
        pattern: 'messaging_gateway',
        label: sb === 'ttl_expire' ? 'Stale Producer' : sb === 'idempotent' ? 'Duplicate Retry Src' : 'Inbound Producer',
        isSource: true,
        emitIntervalMs: sb === 'aggregate_merge' ? 950 : 1450,
        forcedTtlMs: sb === 'ttl_expire' ? 1350 : undefined,
        forcedDuplicateMode: sb === 'idempotent',
        position: { x: 40, y: 195 },
        ports: { in: [], out: ['OUT'] },
      },
    ];
    const channels = [];

    if (sb === 'multi_route' || sb === 'fanout' || sb === 'competing' || sb === 'bus_taps' || sb === 'control_switch') {
      const outPorts = sb === 'fanout' || sb === 'competing' || sb === 'bus_taps' ? ['OUT_0', 'OUT_1', 'OUT_2'] : ['OUT_0', 'OUT_1'];
      standaloneEip.push({
        id: 'target_asset',
        pattern,
        label: meta.label,
        rule: sb === 'control_switch' ? 'CTRL flips Branch A/B' : sb === 'multi_route' ? 'EU -> Top | US -> Bot' : undefined,
        position: { x: 360, y: 195 },
        ports: { in: ['IN'], out: outPorts, ctrl: sb === 'control_switch' ? 'CTRL' : undefined },
      });
      channels.push({ id: 'c_in', from: 'test_src:OUT', to: 'target_asset:IN', channelType: 'point_to_point', datatype: 'JSON', latencyMs: 1150 });

      if (sb === 'control_switch') {
        standaloneEip.push({ id: 'ctrl_admin', pattern: 'control_bus', label: 'Admin Control Bus', isSink: true, position: { x: 330, y: 15 }, ports: { in: [], out: ['CTRL'] } });
        channels.push({ id: 'c_ctrl', from: 'ctrl_admin:CTRL', to: 'target_asset:CTRL', channelType: 'control_bus', latencyMs: 1400 });
      }

      const targets =
        outPorts.length === 3
          ? [
              { id: 'sink_0', y: 45, lbl: sb === 'competing' ? 'Worker 1' : sb === 'bus_taps' ? 'Billing Tap' : 'Subscriber A' },
              { id: 'sink_1', y: 195, lbl: sb === 'competing' ? 'Worker 2' : sb === 'bus_taps' ? 'Orders Tap' : 'Subscriber B' },
              { id: 'sink_2', y: 345, lbl: sb === 'competing' ? 'Worker 3' : sb === 'bus_taps' ? 'Audit Tap' : 'Subscriber C' },
            ]
          : [
              { id: 'sink_0', y: 95, lbl: sb === 'control_switch' ? 'Primary Route' : 'Branch A (EU)' },
              { id: 'sink_1', y: 300, lbl: sb === 'control_switch' ? 'Detour / Canary' : 'Branch B (US)' },
            ];

      targets.forEach((t, idx) => {
        standaloneEip.push({
          id: t.id,
          pattern: sb === 'competing' ? 'event_driven_consumer' : 'service_activator',
          label: t.lbl,
          isSink: true,
          position: { x: 760, y: t.y },
          ports: { in: ['IN'], out: [] },
        });
        channels.push({
          id: `c_out_${idx}`,
          from: `target_asset:OUT_${idx}`,
          to: `${t.id}:IN`,
          channelType: sb === 'fanout' ? 'pub_sub' : 'point_to_point',
          latencyMs: 1150,
        });
      });
    } else if (sb === 'split_burst' || sb === 'scatter_gather') {
      standaloneEip.push(
        { id: 'target_asset', pattern, label: meta.label, position: { x: 340, y: 195 }, ports: { in: ['IN'], out: ['OUT_0', 'OUT_1'] } },
        { id: 'mid_a', pattern: 'message_translator', label: sb === 'scatter_gather' ? 'Vendor Quote A' : 'Line Worker A', position: { x: 670, y: 105 }, ports: { in: ['IN'], out: ['OUT'] } },
        { id: 'mid_b', pattern: 'content_enricher', label: sb === 'scatter_gather' ? 'Vendor Quote B' : 'Line Worker B', position: { x: 670, y: 295 }, ports: { in: ['IN'], out: ['OUT'] } },
        { id: 'gather_agg', pattern: 'aggregator', label: 'Re-Aggregator', isSink: true, position: { x: 990, y: 195 }, ports: { in: ['IN'], out: [] } }
      );
      channels.push(
        { id: 'c_in', from: 'test_src:OUT', to: 'target_asset:IN', channelType: 'point_to_point', datatype: 'ORDER', latencyMs: 1100 },
        { id: 'c_sa', from: 'target_asset:OUT_0', to: 'mid_a:IN', channelType: 'point_to_point', latencyMs: 1150 },
        { id: 'c_sb', from: 'target_asset:OUT_1', to: 'mid_b:IN', channelType: 'point_to_point', latencyMs: 1150 },
        { id: 'c_ag_a', from: 'mid_a:OUT', to: 'gather_agg:IN', channelType: 'point_to_point', latencyMs: 1150 },
        { id: 'c_ag_b', from: 'mid_b:OUT', to: 'gather_agg:IN', channelType: 'point_to_point', latencyMs: 1150 }
      );
    } else if (sb === 'pipeline_chain') {
      standaloneEip.push(
        { id: 'stage_1', pattern: 'message_filter', label: '1. Validate', position: { x: 290, y: 195 }, ports: { in: ['IN'], out: ['OUT'] } },
        { id: 'target_asset', pattern, label: `2. ${meta.label}`, position: { x: 560, y: 195 }, ports: { in: ['IN'], out: ['OUT'] } },
        { id: 'stage_3', pattern: 'message_translator', label: '3. Normalize', position: { x: 860, y: 195 }, ports: { in: ['IN'], out: ['OUT'] } },
        { id: 'test_sink', pattern: 'service_activator', label: '4. Final Target', isSink: true, position: { x: 1130, y: 195 }, ports: { in: ['IN'], out: [] } }
      );
      channels.push(
        { id: 'c1', from: 'test_src:OUT', to: 'stage_1:IN', channelType: 'point_to_point', datatype: 'XML', latencyMs: 1050 },
        { id: 'c2', from: 'stage_1:OUT', to: 'target_asset:IN', channelType: 'point_to_point', latencyMs: 1050 },
        { id: 'c3', from: 'target_asset:OUT', to: 'stage_3:IN', channelType: 'point_to_point', latencyMs: 1050 },
        { id: 'c4', from: 'stage_3:OUT', to: 'test_sink:IN', channelType: 'guaranteed', datatype: 'CANON', latencyMs: 1050 }
      );
    } else if (sb === 'filter_dlq' || sb === 'poison_dlq') {
      standaloneEip.push(
        { id: 'target_asset', pattern, label: meta.label, rule: 'Accept EU / Reject US', position: { x: 370, y: 175 }, ports: { in: ['IN'], out: ['OUT'], err: 'ERR' } },
        { id: 'test_sink', pattern: 'service_activator', label: 'Valid Consumer', isSink: true, position: { x: 760, y: 120 }, ports: { in: ['IN'], out: [] } },
        { id: 'reject_vault', pattern: 'invalid_message_channel', label: sb === 'poison_dlq' ? 'DLQ Vault' : 'Quarantine / Dropped', isSink: true, position: { x: 760, y: 330 }, ports: { in: ['IN'], out: [] } }
      );
      channels.push(
        { id: 'c1', from: 'test_src:OUT', to: 'target_asset:IN', channelType: 'point_to_point', datatype: 'MIXED', latencyMs: 1150 },
        { id: 'c2', from: 'target_asset:OUT', to: 'test_sink:IN', channelType: 'guaranteed', datatype: 'VALID', latencyMs: 1150 },
        { id: 'c3', from: 'target_asset:ERR', to: 'reject_vault:IN', channelType: 'dlq', latencyMs: 1200 }
      );
    } else if (sb === 'side_lookup') {
      standaloneEip.push(
        { id: 'target_asset', pattern, label: meta.label, position: { x: 370, y: 150 }, ports: { in: ['IN'], out: ['OUT'], sideIo: 'SIDE_IO' } },
        { id: 'test_sink', pattern: 'service_activator', label: pattern === 'claim_check' ? 'Unclaimer Target' : 'Consumer', isSink: true, position: { x: 760, y: 150 }, ports: { in: ['IN'], out: [] } },
        { id: 'side_db', pattern: 'message_store', label: pattern === 'claim_check' ? 'S3 Blob Vault' : pattern === 'wire_tap' ? 'Audit Tap Log' : 'Reference DB', isSink: true, position: { x: 370, y: 370 }, ports: { in: ['IN'], out: [] } }
      );
      channels.push(
        { id: 'c1', from: 'test_src:OUT', to: 'target_asset:IN', channelType: 'point_to_point', datatype: pattern === 'claim_check' ? '4MB' : 'JSON', latencyMs: 1150 },
        { id: 'c2', from: 'target_asset:OUT', to: 'test_sink:IN', channelType: 'guaranteed', datatype: pattern === 'claim_check' ? 'TICKET' : undefined, latencyMs: 1150 },
        { id: 'c3', from: 'target_asset:SIDE_IO', to: 'side_db:IN', channelType: 'point_to_point', latencyMs: 1100 }
      );
    } else if (sb === 'reply_arc') {
      standaloneEip.push(
        { id: 'target_asset', pattern, label: meta.label, position: { x: 370, y: 175 }, ports: { in: ['IN'], out: ['OUT'] } },
        { id: 'test_sink', pattern: 'service_activator', label: 'Responder Service', isSink: true, position: { x: 760, y: 175 }, ports: { in: ['IN'], out: [] } }
      );
      channels.push(
        { id: 'c1', from: 'test_src:OUT', to: 'target_asset:IN', channelType: 'point_to_point', datatype: 'REQ', latencyMs: 1150 },
        { id: 'c2', from: 'target_asset:OUT', to: 'test_sink:IN', channelType: 'guaranteed', datatype: 'CMD', latencyMs: 1150 },
        { id: 'c_reply', from: 'test_sink:IN', to: 'target_asset:IN', channelType: 'return_reply', datatype: 'ACK', latencyMs: 1200 }
      );
    } else if (sb === 'shared_db') {
      standaloneEip.push(
        { id: 'app_b', pattern: 'messaging_gateway', label: 'Billing App B', isSource: true, emitIntervalMs: 1600, position: { x: 40, y: 340 }, ports: { in: [], out: ['OUT'] } },
        { id: 'target_asset', pattern, label: meta.label, isSink: true, position: { x: 440, y: 260 }, ports: { in: ['IN'], out: [] } }
      );
      channels.push(
        { id: 'c1', from: 'test_src:OUT', to: 'target_asset:IN', channelType: 'point_to_point', datatype: 'SQL_W', latencyMs: 1200 },
        { id: 'c2', from: 'app_b:OUT', to: 'target_asset:IN', channelType: 'point_to_point', datatype: 'SQL_W', latencyMs: 1200 }
      );
    } else {
      // transform, wrap_shrink, aggregate_merge, ttl_expire, idempotent, durable_sub, tx_persist, batch_file
      standaloneEip.push(
        {
          id: 'target_asset',
          pattern,
          label: meta.label,
          position: { x: 370, y: 195 },
          ports: { in: ['IN'], out: ['OUT'] },
        },
        {
          id: 'test_sink',
          pattern: sb === 'batch_file' ? 'polling_consumer' : 'service_activator',
          label: sb === 'idempotent' ? 'Unique State Sink' : sb === 'aggregate_merge' ? 'Batch Sink' : 'Downstream Target',
          isSink: true,
          position: { x: 780, y: 195 },
          ports: { in: ['IN'], out: [] },
        }
      );
      channels.push(
        {
          id: 'c1',
          from: 'test_src:OUT',
          to: 'target_asset:IN',
          channelType: sb === 'tx_persist' ? 'guaranteed' : 'point_to_point',
          datatype: sb === 'transform' ? 'XML' : sb === 'wrap_shrink' ? 'RAW_8KB' : 'JSON',
          latencyMs: sb === 'ttl_expire' ? 2400 : 1200,
        },
        {
          id: 'c2',
          from: 'target_asset:OUT',
          to: 'test_sink:IN',
          channelType: 'guaranteed',
          datatype: sb === 'transform' ? 'CANON' : sb === 'wrap_shrink' ? (pattern === 'content_filter' ? 'SLIM' : 'WRAPPED') : undefined,
          latencyMs: 1200,
        }
      );
    }

    return {
      detailMeta: { id: pattern, ...meta },
      spec: {
        meta: { seed: 42, fps: 60, resolution: [1280, 720], theme: this.themeName, zoomPreset: 'meso' },
        primitives: [],
        standaloneEip,
        channels,
        faults,
        augmented: { otelTracing: false, hudMetrics: [], callouts: [] },
      },
    };
  }

  buildPacketSandbox() {
    const pMeta = PACKET_VARIANTS.find((p) => p.id === this.selectedId) ?? PACKET_VARIANTS[0];
    const standaloneEip = [
      {
        id: 'test_src',
        pattern: 'messaging_gateway',
        label: `Emitter (${pMeta.id})`,
        isSource: true,
        forcedMsgType: pMeta.id,
        emitIntervalMs: 1550,
        position: { x: 50, y: 195 },
        ports: { in: [], out: ['OUT'] },
      },
    ];
    const channels = [];

    if (pMeta.id === 'EVENT') {
      standaloneEip.push(
        { id: 'broker', pattern: 'pub_sub', label: 'Event Manifold', position: { x: 370, y: 195 }, ports: { in: ['IN'], out: ['OUT_0', 'OUT_1'] } },
        { id: 'sub_1', pattern: 'event_driven_consumer', label: 'Analytics Sub', isSink: true, position: { x: 760, y: 95 }, ports: { in: ['IN'], out: [] } },
        { id: 'sub_2', pattern: 'event_driven_consumer', label: 'Notify Sub', isSink: true, position: { x: 760, y: 295 }, ports: { in: ['IN'], out: [] } }
      );
      channels.push(
        { id: 'c1', from: 'test_src:OUT', to: 'broker:IN', channelType: 'pub_sub', datatype: 'EVT', latencyMs: 1650 },
        { id: 'c2', from: 'broker:OUT_0', to: 'sub_1:IN', channelType: 'pub_sub', latencyMs: 1500 },
        { id: 'c3', from: 'broker:OUT_1', to: 'sub_2:IN', channelType: 'pub_sub', latencyMs: 1500 }
      );
    } else if (pMeta.id === 'COMMAND') {
      standaloneEip.push(
        { id: 'svc', pattern: 'service_activator', label: 'Command Handler', isSink: true, position: { x: 560, y: 195 }, ports: { in: ['IN'], out: [] } }
      );
      channels.push(
        { id: 'c1', from: 'test_src:OUT', to: 'svc:IN', channelType: 'point_to_point', datatype: 'CMD', latencyMs: 1700 },
        { id: 'c_ack', from: 'svc:IN', to: 'test_src:OUT', channelType: 'return_reply', datatype: 'ACK', latencyMs: 1500 }
      );
    } else if (pMeta.id === 'CLAIM_TICKET') {
      standaloneEip.push(
        { id: 'cc', pattern: 'claim_check', label: 'Claim Check', position: { x: 360, y: 175 }, ports: { in: ['IN'], out: ['OUT'], sideIo: 'SIDE_IO' } },
        { id: 's3', pattern: 'message_store', label: 'S3 Blob Vault', isSink: true, position: { x: 360, y: 380 }, ports: { in: ['IN'], out: [] } },
        { id: 'dst', pattern: 'service_activator', label: 'Light Consumer', isSink: true, position: { x: 750, y: 175 }, ports: { in: ['IN'], out: [] } }
      );
      channels.push(
        { id: 'c1', from: 'test_src:OUT', to: 'cc:IN', channelType: 'point_to_point', datatype: '4MB_DOC', latencyMs: 1450 },
        { id: 'c2', from: 'cc:SIDE_IO', to: 's3:IN', channelType: 'point_to_point', latencyMs: 1350 },
        { id: 'c3', from: 'cc:OUT', to: 'dst:IN', channelType: 'guaranteed', datatype: 'TICKET', latencyMs: 1550 }
      );
    } else if (pMeta.id === 'POISON') {
      standaloneEip.push(
        { id: 'cons', pattern: 'service_activator', label: 'Consumer (3x Retry)', isSink: true, position: { x: 430, y: 175 }, ports: { in: ['IN'], out: [], err: 'ERR' } },
        { id: 'dlq', pattern: 'dlq', label: 'DLQ Quarantine', isSink: true, position: { x: 750, y: 330 }, ports: { in: ['IN'], out: [] } }
      );
      channels.push(
        { id: 'c1', from: 'test_src:OUT', to: 'cons:IN', channelType: 'point_to_point', datatype: 'CORRUPT', latencyMs: 1350 },
        { id: 'c2', from: 'cons:ERR', to: 'dlq:IN', channelType: 'dlq', latencyMs: 1450 }
      );
    } else {
      // DOCUMENT
      standaloneEip.push(
        { id: 'norm', pattern: 'normalizer', label: 'Schema Normalizer', position: { x: 370, y: 195 }, ports: { in: ['IN'], out: ['OUT'] } },
        { id: 'store', pattern: 'message_store', label: 'Entity Store', isSink: true, position: { x: 760, y: 195 }, ports: { in: ['IN'], out: [] } }
      );
      channels.push(
        { id: 'c1', from: 'test_src:OUT', to: 'norm:IN', channelType: 'guaranteed', datatype: 'DOC_V1', latencyMs: 1650 },
        { id: 'c2', from: 'norm:OUT', to: 'store:IN', channelType: 'guaranteed', datatype: 'CANON', latencyMs: 1650 }
      );
    }

    return {
      detailMeta: {
        ...pMeta,
        io: `IN: ${pMeta.label} -> MECH: Demonstrates native ${pMeta.id} choreography -> OUT: Target Processing`,
      },
      spec: {
        meta: { seed: 42, fps: 60, resolution: [1280, 720], theme: this.themeName, zoomPreset: 'micro' },
        primitives: [],
        standaloneEip,
        channels,
        faults: pMeta.id === 'POISON' ? [{ atMs: 0, durationMs: 999999, targetId: 'cons', fault: 'poison_pill', intensity: 1 }] : [],
        augmented: { otelTracing: false, hudMetrics: [], callouts: [] },
      },
    };
  }

  getCurrentBounds() {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const view of this.nodeViews.values()) {
      minX = Math.min(minX, view.spec.position.x);
      minY = Math.min(minY, view.spec.position.y);
      maxX = Math.max(maxX, view.spec.position.x + view.width);
      maxY = Math.max(maxY, view.spec.position.y + view.height);
    }
    return Number.isFinite(minX) ? { minX, minY, maxX, maxY } : { minX: 40, minY: 60, maxX: 960, maxY: 500 };
  }

  renderFrame(simTimeMs) {
    if (!this.simEngine) return;
    for (const [id, view] of this.nodeViews.entries()) {
      const state = this.simEngine.nodes.get(id);
      view.update(state);
      this.filters.applyToNode(view.container, state, null, simTimeMs);
    }
    for (const [id, chView] of this.channelViews.entries()) {
      chView.update(simTimeMs, this.simEngine.channels.get(id));
    }
    this.packetActors.sync(this.simEngine.packets, this.channelViews, simTimeMs);
  }

  buildPacketPreviewContainer(packetId) {
    const root = new Container({ label: `packet-${packetId.toLowerCase()}` });
    const body = this.pool.acquirePacketGraphic(packetId);
    const overlay = new Graphics({ label: 'packet-overlay' });
    if (packetId === 'EVENT') {
      overlay.circle(0, 0, 22).stroke({ width: 1.6, color: this.theme.event, alpha: 0.75 });
    } else if (packetId === 'DOCUMENT') {
      overlay.moveTo(-16, 10).lineTo(14, 10).stroke({ width: 1.4, color: 0xa7f3d0, alpha: 0.7 });
    } else if (packetId === 'POISON') {
      overlay.circle(-8, -21, 3.5).fill(this.theme.critical);
      overlay.circle(2, -21, 3.5).fill(this.theme.critical);
      overlay.circle(12, -21, 3.5).fill(this.theme.critical);
    }
    const badge = new Text({
      label: 'packet-badge',
      text: packetId === 'CLAIM_TICKET' ? 'TICKET' : packetId === 'POISON' ? 'POISON!' : packetId,
      resolution: getCrispTextResolution(),
      roundPixels: true,
      style: { fontFamily: 'monospace', fontSize: 8.5, fontWeight: '700', fill: 0xffffff },
    });
    badge.anchor.set(0.5);
    root.addChild(body, overlay, badge);
    return root;
  }

  getExportContext() {
    const specNode = this.currentSpec?.primitives?.[0]
      ?? this.currentSpec?.standaloneEip?.find((n) => n.id === 'target_asset')
      ?? this.currentSpec?.standaloneEip?.[0]
      ?? null;

    let container = null;
    if (this.activeTab === 'pkt') {
      const livePkt = [...this.packetActors.views.values()][0]?.root;
      container = livePkt || this.buildPacketPreviewContainer(this.selectedId);
    } else {
      container = this.nodeViews.get('target_asset')?.container
        ?? [...this.nodeViews.values()][0]?.container
        ?? null;
    }

    return {
      tab: this.activeTab,
      id: this.selectedId,
      label: this.currentMeta?.label ?? this.selectedId,
      container,
      fullSceneContainer: this.zLayers?.viewport ?? null,
      specNode,
      packetMeta: this.activeTab === 'pkt' ? this.currentMeta : null,
      themeName: this.themeName,
      themeBgHex: pixiColorToHex(this.theme.bgColor, '#0b1020'),
    };
  }

  switchDetailMode(mode) {
    this.detailMode = mode;
    const isExp = mode === 'export';
    document.getElementById('dtab-overview')?.classList.toggle('active', !isExp);
    document.getElementById('dtab-export')?.classList.toggle('active', isExp);
    this.detailEl.classList.toggle('hidden', isExp);
    this.exportPaneEl.classList.toggle('hidden', !isExp);
    if (isExp) {
      this.exportPanel.render();
    }
  }

  renderDetailCard(meta, spec) {
    const jsonPreview = JSON.stringify(spec.primitives[0] ?? spec.standaloneEip[1] ?? meta, null, 2);
    this.detailEl.innerHTML = `
      <h2 class="detail-title">${meta.label}</h2>
      <div class="detail-sub">${meta.kind ?? meta.category ?? 'PACKET ACTOR'} · ${meta.variant ?? meta.id}</div>
      <div class="exp-row" style="margin-bottom:10px">
        <button id="ov-open-export" class="exp-btn primary" style="flex:1">{ } Open JS &amp; SVG Layer Export →</button>
      </div>
      ${
        meta.io
          ? `<div class="meta-card" style="border-color:#38bdf8"><div class="meta-label" style="color:#38bdf8">INPUT -> MECHANISM -> OUTPUT</div><div>${meta.io}</div></div>`
          : ''
      }
      ${
        meta.responsibility
          ? `<div class="meta-card"><div class="meta-label">CORE RESPONSIBILITY</div><div>${meta.responsibility}</div></div>`
          : ''
      }
      ${
        meta.failures
          ? `<div class="meta-card"><div class="meta-label">FAILURE MODES / BOTTLENECKS</div><div style="color:#fca5a5">${meta.failures}</div></div>`
          : ''
      }
      ${
        meta.owner
          ? `<div class="meta-card"><div class="meta-label">OWNING ARCHITECTURAL PRIMITIVE</div><div>${meta.owner} (sandbox: <code>${meta.sandbox}</code>, glyph: <code>${meta.glyph}</code>)</div></div>`
          : ''
      }
      ${
        meta.desc
          ? `<div class="meta-card"><div class="meta-label">PACKET ANATOMY</div><div>${meta.desc}</div></div>`
          : ''
      }
      <div class="meta-label" style="margin-top:12px">L0 DECLARATIVE JSON SPEC</div>
      <pre class="json-box">${jsonPreview}</pre>
    `;
    this.detailEl.querySelector('#ov-open-export')?.addEventListener('click', () => {
      this.switchDetailMode('export');
    });
  }

  bindEvents() {
    const tabArch = document.getElementById('tab-arch');
    const tabEip = document.getElementById('tab-eip');
    const tabPkt = document.getElementById('tab-pkt');

    const switchTab = (tab) => {
      this.activeTab = tab;
      tabArch.classList.toggle('active', tab === 'arch');
      tabEip.classList.toggle('active', tab === 'eip');
      tabPkt.classList.toggle('active', tab === 'pkt');
      this.catFilterEl.style.display = tab === 'eip' ? 'block' : 'none';

      if (tab === 'arch') this.selectedId = ARCH_LIBRARY[0].id;
      else if (tab === 'eip') this.selectedId = Object.keys(EIP_CATALOG)[0];
      else this.selectedId = PACKET_VARIANTS[0].id;

      this.renderCatalogList();
      this.mountSelectedAsset();
    };

    tabArch.addEventListener('click', () => switchTab('arch'));
    tabEip.addEventListener('click', () => switchTab('eip'));
    tabPkt.addEventListener('click', () => switchTab('pkt'));
    this.searchEl.addEventListener('input', () => this.renderCatalogList());
    this.catFilterEl.addEventListener('change', () => this.renderCatalogList());

    document.getElementById('fault-bar').addEventListener('click', (e) => {
      const btn = /** @type {HTMLElement} */ (e.target).closest('button[data-fault]');
      if (!btn) return;
      this.activeFault = btn.getAttribute('data-fault');
      for (const b of document.querySelectorAll('#fault-bar button')) {
        b.classList.toggle('active', b === btn);
      }
      this.mountSelectedAsset();
    });

    const playBtn = document.getElementById('lib-play');
    playBtn.addEventListener('click', () => {
      const nextPaused = !this.clock.paused;
      this.clock.setPaused(nextPaused);
      playBtn.textContent = nextPaused ? '▶ Play' : '⏸ Pause';
      playBtn.classList.toggle('is-paused', nextPaused);
    });

    document.getElementById('lib-fit').addEventListener('click', () => {
      this.viewportRig.fitBounds(this.getCurrentBounds(), 48, false);
    });
    document.getElementById('lib-zoom-in').addEventListener('click', () => {
      const b = this.getCurrentBounds();
      this.viewportRig.applyPreset('micro', { x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2 });
    });
    document.getElementById('lib-zoom-out').addEventListener('click', () => {
      const b = this.getCurrentBounds();
      this.viewportRig.applyPreset('meso', { x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2 });
    });

    const themeBtn = document.getElementById('lib-theme');
    themeBtn.addEventListener('click', () => {
      this.themeName = this.themeName === 'dark-hud' ? 'light-print' : 'dark-hud';
      this.theme = resolveTheme(this.themeName);
      this.app.renderer.background.color = this.theme.bgColor;
      this.pool.buildContexts(this.theme);
      this.zLayers.redrawGrid(this.theme);
      themeBtn.textContent = this.themeName === 'dark-hud' ? 'Theme: Dark HUD' : 'Theme: Light Print';
      this.mountSelectedAsset();
    });

    document.getElementById('dtab-overview')?.addEventListener('click', () => this.switchDetailMode('overview'));
    document.getElementById('dtab-export')?.addEventListener('click', () => this.switchDetailMode('export'));
    document.getElementById('lib-open-export')?.addEventListener('click', () => this.switchDetailMode('export'));
    document.getElementById('dtab-expand')?.addEventListener('click', (e) => {
      const layoutEl = document.querySelector('main.layout');
      layoutEl?.classList.toggle('expanded-detail');
      const expanded = layoutEl?.classList.contains('expanded-detail');
      e.currentTarget.textContent = expanded ? '⤡' : '⤢';
      setTimeout(() => this.viewportRig?.fitBounds(this.getCurrentBounds(), 48, true), 180);
    });
  }
}

const inspector = new ComponentLibraryApp();
inspector.init();
