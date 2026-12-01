/**
 * @fileoverview Standalone `@viz-eip` Playground Scene (Generous Pipe Spacing).
 */

export const standaloneEipPlayground = {
  id: 'standalone-eip-playground',
  title: 'Standalone @viz-eip: Pure Hohpe & Woolf EIP Pipeline',
  description:
    'Domain-agnostic EIP topology showcasing Splitter, CBR, Enricher, Aggregator, Wire Tap, and Dead Letter Channel.',
  durationMs: 18000,
  meta: {
    seed: 2026,
    fps: 60,
    resolution: [1920, 1080],
    theme: 'dark-hud',
    zoomPreset: 'meso',
  },
  zones: [
    { id: 'z_eip_in', label: 'Endpoints & Split', x: 25, y: 155, width: 470, height: 220, color: 0x8b5cf6 },
    { id: 'z_eip_route', label: 'Routing & Transformation', x: 540, y: 45, width: 830, height: 500, color: 0x06b6d4 },
    { id: 'z_eip_obs', label: 'System Management & Activation', x: 1420, y: 155, width: 450, height: 390, color: 0xa855f7 },
  ],
  primitives: [],
  standaloneEip: [
    {
      id: 'eip_gateway',
      pattern: 'messaging_gateway',
      label: 'Order Gateway',
      isSource: true,
      emitIntervalMs: 1650,
      position: { x: 45, y: 195 },
      ports: { in: [], out: ['OUT'] },
    },
    {
      id: 'eip_splitter',
      pattern: 'splitter',
      label: 'Order Splitter',
      position: { x: 330, y: 195 },
      ports: { in: ['IN'], out: ['OUT_0', 'OUT_1'] },
    },
    {
      id: 'eip_cbr',
      pattern: 'content_based_router',
      label: 'Region CBR',
      rule: "headers.region == 'EU'",
      position: { x: 575, y: 195 },
      ports: { in: ['IN'], out: ['OUT_0', 'OUT_1'], err: 'ERR' },
    },
    {
      id: 'eip_enricher',
      pattern: 'content_enricher',
      label: 'Tax Enricher',
      position: { x: 855, y: 80 },
      ports: { in: ['IN'], out: ['OUT'], sideIo: 'SIDE_IO' },
    },
    {
      id: 'eip_translator',
      pattern: 'message_translator',
      label: 'XML -> JSON',
      position: { x: 855, y: 295 },
      ports: { in: ['IN'], out: ['OUT'] },
    },
    {
      id: 'eip_aggregator',
      pattern: 'aggregator',
      label: 'Line Aggregator',
      position: { x: 1140, y: 195 },
      ports: { in: ['IN'], out: ['OUT'] },
    },
    {
      id: 'eip_wiretap',
      pattern: 'wire_tap',
      label: 'Audit Wire Tap',
      position: { x: 1445, y: 195 },
      ports: { in: ['IN'], out: ['OUT'], sideIo: 'SIDE_IO' },
    },
    {
      id: 'eip_audit_store',
      pattern: 'message_store',
      label: 'Audit Store',
      isSink: true,
      position: { x: 1415, y: 395 },
      ports: { in: ['IN'], out: [] },
    },
    {
      id: 'eip_service_sink',
      pattern: 'service_activator',
      label: 'Fulfillment App',
      isSink: true,
      position: { x: 1715, y: 195 },
      ports: { in: ['IN'], out: [] },
    },
    {
      id: 'eip_dlq',
      pattern: 'dlq',
      label: 'Dead Letter Ch',
      isSink: true,
      position: { x: 575, y: 395 },
      ports: { in: ['IN'], out: [] },
    },
  ],
  channels: [
    { id: 'ec_gw_split', from: 'eip_gateway:OUT', to: 'eip_splitter:IN', channelType: 'point_to_point', datatype: 'XML', latencyMs: 1250 },
    { id: 'ec_split_cbr', from: 'eip_splitter:OUT_0', to: 'eip_cbr:IN', channelType: 'point_to_point', latencyMs: 1250 },
    { id: 'ec_cbr_enr', from: 'eip_cbr:OUT_0', to: 'eip_enricher:IN', channelType: 'point_to_point', datatype: 'JSON', latencyMs: 1300 },
    { id: 'ec_cbr_trans', from: 'eip_cbr:OUT_1', to: 'eip_translator:IN', channelType: 'point_to_point', datatype: 'XML', latencyMs: 1300 },
    { id: 'ec_enr_agg', from: 'eip_enricher:OUT', to: 'eip_aggregator:IN', channelType: 'point_to_point', latencyMs: 1250 },
    { id: 'ec_trans_agg', from: 'eip_translator:OUT', to: 'eip_aggregator:IN', channelType: 'point_to_point', datatype: 'CANON', latencyMs: 1250 },
    { id: 'ec_agg_tap', from: 'eip_aggregator:OUT', to: 'eip_wiretap:IN', channelType: 'guaranteed', latencyMs: 1300 },
    { id: 'ec_tap_store', from: 'eip_wiretap:SIDE_IO', to: 'eip_audit_store:IN', channelType: 'point_to_point', latencyMs: 1350 },
    { id: 'ec_tap_sink', from: 'eip_wiretap:OUT', to: 'eip_service_sink:IN', channelType: 'point_to_point', latencyMs: 1250 },
    { id: 'ec_cbr_dlq', from: 'eip_cbr:ERR', to: 'eip_dlq:IN', channelType: 'dlq', latencyMs: 1400 },
  ],
  faults: [
    { atMs: 5500, durationMs: 4000, targetId: 'eip_aggregator', fault: 'aggregator_bloat', intensity: 0.7 },
  ],
  augmented: {
    otelTracing: true,
    hudMetrics: [
      { targetId: 'eip_splitter', metric: 'rps' },
      { targetId: 'eip_aggregator', metric: 'heap' },
      { targetId: 'eip_dlq', metric: 'dlq_count' },
    ],
    callouts: [
      { atMs: 1600, durationMs: 3200, targetId: 'eip_splitter', text: 'Splitter Pattern: 1 composite Order bursts into 3 sequenced sub-messages (1/3..3/3).', zoom: 'meso' },
      { atMs: 5600, durationMs: 3200, targetId: 'eip_aggregator', text: 'Aggregator Grid: Correlates 3 parts in 2x3 buffer before emitting 1 merged document.', zoom: 'meso' },
    ],
  },
};
