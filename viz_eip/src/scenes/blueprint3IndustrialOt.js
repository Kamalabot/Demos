/**
 * @fileoverview Blueprint 3: Industrial OT & Stream-to-Lakehouse (Generous Pipe Spacing).
 */

export const blueprint3IndustrialOt = {
  id: 'blueprint-3-industrial-ot',
  title: 'Blueprint 3: PLC Scan Cycles -> NATS -> Camel -> Flink -> S3/Search',
  description:
    'Industrial OT deterministic PLC scan-cycle telemetry flowing through NATS JetStream, Aggregator, Flink Watermarks, and Search Index.',
  durationMs: 18000,
  meta: {
    seed: 777,
    fps: 60,
    resolution: [1920, 1080],
    theme: 'dark-hud',
    zoomPreset: 'meso',
  },
  zones: [
    { id: 'z_ot', label: '1. Edge OT & 3. JetStream Log', x: 25, y: 120, width: 705, height: 265, color: 0xf59e0b },
    { id: 'z_eip_proc', label: '4. Mediation & 8/9. Stream + DAG', x: 785, y: 120, width: 695, height: 465, color: 0x14b8a6 },
    { id: 'z_lake', label: '7. Search Index & 2. Lakehouse', x: 1540, y: 40, width: 260, height: 445, color: 0x6366f1 },
  ],
  primitives: [
    {
      id: 'plc_controller',
      kind: 'compute',
      variant: 'plc-scan',
      label: 'PLC Scan Cycle',
      isSource: true,
      emitIntervalMs: 1250,
      position: { x: 48, y: 170 },
      capacity: { maxConcurrency: 4 },
    },
    {
      id: 'nats_jetstream',
      kind: 'event_log',
      variant: 'nats-jetstream',
      label: 'NATS JetStream',
      position: { x: 425, y: 162 },
      capacity: { partitions: 3, bufferSize: 60 },
    },
    {
      id: 'camel_norm',
      kind: 'mediation_eip',
      variant: 'apache-camel',
      label: 'Camel Normalizer',
      position: { x: 810, y: 170 },
      capacity: {},
      embeddedEip: [{ id: 'c_n', pattern: 'normalizer', label: 'Modbus->Avro' }],
    },
    {
      id: 'flink_stream',
      kind: 'stream_processor',
      variant: 'apache-flink',
      label: 'Flink Windowing',
      position: { x: 1210, y: 170 },
      capacity: {},
    },
    {
      id: 'opensearch_idx',
      kind: 'search_index',
      variant: 'opensearch',
      label: 'OpenSearch Index',
      isSink: true,
      position: { x: 1565, y: 75 },
      capacity: {},
    },
    {
      id: 's3_lakehouse',
      kind: 'durable_state',
      variant: 's3',
      label: 'S3 Parquet Lake',
      isSink: true,
      position: { x: 1565, y: 295 },
      capacity: {},
    },
    {
      id: 'temporal_dag',
      kind: 'batch_dag',
      variant: 'temporal',
      label: 'Compaction DAG',
      position: { x: 1210, y: 400 },
      capacity: {},
    },
  ],
  standaloneEip: [
    {
      id: 'ot_aggregator',
      pattern: 'aggregator',
      label: 'Batch Aggregator',
      position: { x: 830, y: 410 },
      ports: { in: ['IN'], out: ['OUT'] },
    },
  ],
  channels: [
    { id: 'c_plc_nats', from: 'plc_controller:OUT', to: 'nats_jetstream:IN', channelType: 'guaranteed', datatype: 'PROTO', latencyMs: 1250 },
    { id: 'c_nats_camel', from: 'nats_jetstream:OUT', to: 'camel_norm:IN', channelType: 'point_to_point', datatype: 'AVRO', latencyMs: 1300 },
    { id: 'c_camel_flink', from: 'camel_norm:OUT', to: 'flink_stream:IN', channelType: 'point_to_point', latencyMs: 1350 },
    { id: 'c_camel_agg', from: 'camel_norm:SIDE_IO', to: 'ot_aggregator:IN', channelType: 'point_to_point', latencyMs: 1350 },
    { id: 'c_agg_dag', from: 'ot_aggregator:OUT', to: 'temporal_dag:IN', channelType: 'point_to_point', latencyMs: 1350 },
    { id: 'c_flink_search', from: 'flink_stream:OUT', to: 'opensearch_idx:IN', channelType: 'pub_sub', latencyMs: 1300 },
    { id: 'c_flink_s3', from: 'flink_stream:ERR', to: 's3_lakehouse:IN', channelType: 'guaranteed', latencyMs: 1400 },
  ],
  faults: [
    { atMs: 5000, durationMs: 4200, targetId: 'ot_aggregator', fault: 'aggregator_bloat', intensity: 0.8 },
    { atMs: 8500, durationMs: 4200, targetId: 'flink_stream', fault: 'watermark_stall', intensity: 0.85 },
  ],
  augmented: {
    otelTracing: true,
    hudMetrics: [
      { targetId: 'plc_controller', metric: 'rps' },
      { targetId: 'nats_jetstream', metric: 'lag' },
      { targetId: 'ot_aggregator', metric: 'heap' },
      { targetId: 'flink_stream', metric: 'p99' },
    ],
    callouts: [
      { atMs: 5200, durationMs: 3200, targetId: 'ot_aggregator', text: 'Aggregator Memory Bloat: Incomplete correlation windows accumulate heap until timeout flush.', zoom: 'meso' },
      { atMs: 8700, durationMs: 3200, targetId: 'flink_stream', text: 'Watermark Stall: Slow partition freezes event-time watermark bar.', zoom: 'meso' },
    ],
  },
};
