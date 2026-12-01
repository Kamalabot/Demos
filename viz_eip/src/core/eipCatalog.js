/**
 * @fileoverview Complete 65-Pattern Hohpe & Woolf EIP Catalog Metadata (`@viz-eip`).
 *
 * Every single pattern specifies:
 *  - `category`, `label`, `glyph`, `size`, `owner`
 *  - `sandbox`: Which interactive micro-topology the Component Library mounts so all
 *    65 patterns show genuine routing, transformation, buffering, or side-channel work.
 *  - `io`: Concise Input -> Mechanism -> Output explanation.
 */

export const EIP_CATALOG = Object.freeze({
  // 4.1 Integration Styles & Root Messaging Concepts (10)
  file_transfer: {
    category: 'Integration Styles', label: 'File Transfer', glyph: 'store', size: 'square', owner: 'durable_state',
    sandbox: 'batch_file', io: 'IN: Scheduled Batch -> MECH: Writes CSV/XML files to Shared Folder -> OUT: Downstream Polling Reads',
  },
  shared_database: {
    category: 'Integration Styles', label: 'Shared DB', glyph: 'lock', size: 'square', owner: 'durable_state',
    sandbox: 'shared_db', io: 'IN: App A & App B Writes -> MECH: Concurrent queries contend on shared tables/locks -> OUT: Committed Rows',
  },
  rpc_invocation: {
    category: 'Integration Styles', label: 'RPC Call', glyph: 'sync', size: 'square', owner: 'compute',
    sandbox: 'reply_arc', io: 'IN: Sync Call -> MECH: Caller blocks waiting for callee execution -> OUT: Dashed Return Response',
  },
  messaging: {
    category: 'Integration Styles', label: 'Messaging', glyph: 'pipe', size: 'square', owner: 'event_log',
    sandbox: 'competing', io: 'IN: Async Events -> MECH: Decoupled Broker queues bursts -> OUT: Balanced Worker Consumers',
  },
  message_channel: {
    category: 'Root Concepts', label: 'Message Channel', glyph: 'pipe', size: 'square', owner: 'event_log',
    sandbox: 'competing', io: 'IN: Producer -> MECH: Typed virtual pipe decouples sender & receiver -> OUT: Sequential Delivery',
  },
  message: {
    category: 'Root Concepts', label: 'Message', glyph: 'doc', size: 'square', owner: 'mediation_eip',
    sandbox: 'transform', io: 'IN: Raw Bytes -> MECH: Encapsulates Header (ID/Format/TTL) + Body -> OUT: Structured Packet',
  },
  pipes_and_filters: {
    category: 'Root Concepts', label: 'Pipes & Filters', glyph: 'filter', size: 'chamber', owner: 'mediation_eip',
    sandbox: 'pipeline_chain', io: 'IN: Raw Order -> MECH: Chained Filter -> Enricher -> Translator stages -> OUT: Ready Payload',
  },
  message_router: {
    category: 'Root Concepts', label: 'Message Router', glyph: 'router', size: 'square', owner: 'mediation_eip',
    sandbox: 'multi_route', io: 'IN: Mixed Stream -> MECH: Evaluates routing rule -> OUT: Steers to Branch A (EU) or Branch B (US)',
  },
  message_translator: {
    category: 'Root Concepts', label: 'Translator', glyph: 'prism', size: 'square', owner: 'mediation_eip',
    sandbox: 'transform', io: 'IN: XML Command -> MECH: Schema prism maps fields -> OUT: CANON Document',
  },
  message_endpoint: {
    category: 'Root Concepts', label: 'Endpoint', glyph: 'plug', size: 'square', owner: 'compute',
    sandbox: 'reply_arc', io: 'IN: Domain Call -> MECH: Adapts app code onto messaging channel -> OUT: Async Packet + ACK',
  },

  // 4.2 Messaging Channels (9)
  point_to_point: {
    category: 'Channels', label: 'Point-to-Point', glyph: 'pipe', size: 'square', owner: 'event_log',
    sandbox: 'competing', io: 'IN: Commands -> MECH: Guarantees ONLY ONE competing worker claims each packet -> OUT: Worker A or B',
  },
  pub_sub: {
    category: 'Channels', label: 'Pub-Sub', glyph: 'fanout', size: 'square', owner: 'event_log',
    sandbox: 'fanout', io: 'IN: Single Event -> MECH: Broadcast manifold clones packet -> OUT: All 3 Subscribers receive simultaneously',
  },
  datatype_channel: {
    category: 'Channels', label: 'Datatype Channel', glyph: 'schema', size: 'square', owner: 'mediation_eip',
    sandbox: 'filter_dlq', io: 'IN: Mixed JSON + XML -> MECH: Rejects mismatched XML type -> OUT: Only JSON reaches Consumer',
  },
  invalid_message_channel: {
    category: 'Channels', label: 'Invalid Msg Ch', glyph: 'dlq', size: 'square', owner: 'mediation_eip',
    sandbox: 'filter_dlq', io: 'IN: Valid + Malformed -> MECH: Schema gate diverts invalid payloads -> OUT: Quarantine Tray',
  },
  dlq: {
    category: 'Channels', label: 'Dead Letter (DLQ)', glyph: 'dlq', size: 'square', owner: 'event_log',
    sandbox: 'poison_dlq', io: 'IN: Failing Packets -> MECH: Exhausts 3x retries -> OUT: Safely quarantined in DLQ Vault',
  },
  guaranteed_delivery: {
    category: 'Channels', label: 'Guaranteed Deliv', glyph: 'lock', size: 'square', owner: 'event_log',
    sandbox: 'tx_persist', io: 'IN: Messages -> MECH: Persisted on disk notches until downstream ACK -> OUT: Zero-loss Delivery',
  },
  channel_adapter: {
    category: 'Channels', label: 'Channel Adapter', glyph: 'plug', size: 'square', owner: 'mediation_eip',
    sandbox: 'transform', io: 'IN: Legacy ERP/PLC Frame -> MECH: Translates proprietary API into EIP packet -> OUT: CANON Event',
  },
  messaging_bridge: {
    category: 'Channels', label: 'Msg Bridge', glyph: 'bridge', size: 'chamber', owner: 'mediation_eip',
    sandbox: 'transform', io: 'IN: Broker A (XML) -> MECH: Bridges network boundary & headers -> OUT: Broker B (CANON)',
  },
  message_bus: {
    category: 'Channels', label: 'Message Bus', glyph: 'bus', size: 'chamber', owner: 'mediation_eip',
    sandbox: 'bus_taps', io: 'IN: Canonical Commands -> MECH: Shared horizontal bus taps address -> OUT: Matching Service A/B/C',
  },

  // 4.3 Message Construction (9)
  command_message: {
    category: 'Construction', label: 'Command Msg', glyph: 'doc', size: 'square', owner: 'compute',
    sandbox: 'reply_arc', io: 'IN: Imperative Command -> MECH: Triggers target method -> OUT: Returns execution ACK',
  },
  document_message: {
    category: 'Construction', label: 'Document Msg', glyph: 'doc', size: 'square', owner: 'durable_state',
    sandbox: 'transform', io: 'IN: Entity Snapshot -> MECH: Transfers full state safely -> OUT: Persisted Document',
  },
  event_message: {
    category: 'Construction', label: 'Event Msg', glyph: 'spark', size: 'square', owner: 'event_log',
    sandbox: 'fanout', io: 'IN: Domain Fact -> MECH: Emits pulse ripples to multiple listeners -> OUT: Parallel Subscribers',
  },
  request_reply: {
    category: 'Construction', label: 'Request-Reply', glyph: 'sync', size: 'square', owner: 'edge_control',
    sandbox: 'reply_arc', io: 'IN: Request + Reply-To -> MECH: Target processes -> OUT: Response returns on dashed teal arc',
  },
  return_address: {
    category: 'Construction', label: 'Return Address', glyph: 'sync', size: 'square', owner: 'mediation_eip',
    sandbox: 'reply_arc', io: 'IN: Packet with Return Tag -> MECH: Responder reads header address -> OUT: Routes reply back cleanly',
  },
  correlation_identifier: {
    category: 'Construction', label: 'Correlation ID', glyph: 'lens', size: 'square', owner: 'mediation_eip',
    sandbox: 'reply_arc', io: 'IN: Async Req (#A4) -> MECH: Matches reply #A4 back to caller -> OUT: Correlated Response',
  },
  message_sequence: {
    category: 'Construction', label: 'Msg Sequence', glyph: 'track', size: 'chamber', owner: 'mediation_eip',
    sandbox: 'split_burst', io: 'IN: Large Payload -> MECH: Breaks into ordered 1/3, 2/3, 3/3 train -> OUT: Staggered Sequence',
  },
  message_expiration: {
    category: 'Construction', label: 'Msg Expiration', glyph: 'clock', size: 'square', owner: 'event_log',
    sandbox: 'ttl_expire', io: 'IN: Stale Packet (Short TTL) -> MECH: Radial TTL arc hits 0 in transit -> OUT: Dissolves before DB',
  },
  format_indicator: {
    category: 'Construction', label: 'Format Indicator', glyph: 'schema', size: 'square', owner: 'mediation_eip',
    sandbox: 'transform', io: 'IN: Tagged XML v1 -> MECH: Reads schema version header & routes -> OUT: Converted CANON v2',
  },

  // 4.4 Message Routing (12)
  content_based_router: {
    category: 'Routing', label: 'Content Router', glyph: 'router', size: 'square', owner: 'mediation_eip',
    sandbox: 'multi_route', io: 'IN: EU/US Packets -> MECH: Inspects payload header -> OUT: Routes EU Top, US Bottom',
  },
  message_filter: {
    category: 'Routing', label: 'Message Filter', glyph: 'filter', size: 'square', owner: 'mediation_eip',
    sandbox: 'filter_dlq', io: 'IN: EU + US Stream -> MECH: Predicate sieve drops US -> OUT: Only EU passes',
  },
  dynamic_router: {
    category: 'Routing', label: 'Dynamic Router', glyph: 'router', size: 'square', owner: 'mediation_eip',
    sandbox: 'control_switch', io: 'IN: Traffic + CTRL Rules -> MECH: Control Bus flips active port live -> OUT: Branch A <-> B',
  },
  recipient_list: {
    category: 'Routing', label: 'Recipient List', glyph: 'fanout', size: 'square', owner: 'mediation_eip',
    sandbox: 'fanout', io: 'IN: Order -> MECH: Computes dynamic recipient subset -> OUT: Clones to Sub A & Sub B',
  },
  splitter: {
    category: 'Routing', label: 'Splitter', glyph: 'split', size: 'square', owner: 'mediation_eip',
    sandbox: 'split_burst', io: 'IN: 1 Composite Order -> MECH: Decomposes line items -> OUT: 3 staggered parts (1/3..3/3)',
  },
  aggregator: {
    category: 'Routing', label: 'Aggregator', glyph: 'grid', size: 'chamber', owner: 'mediation_eip',
    sandbox: 'aggregate_merge', io: 'IN: 3 Fragment Parts -> MECH: Parks in 2x3 correlation buffer -> OUT: 1 Merged BATCHx3',
  },
  resequencer: {
    category: 'Routing', label: 'Resequencer', glyph: 'track', size: 'chamber', owner: 'mediation_eip',
    sandbox: 'aggregate_merge', io: 'IN: Out-of-order (#3,#1,#2) -> MECH: Buffers in numbered 1..4 slots -> OUT: Ordered Release',
  },
  composed_message_processor: {
    category: 'Routing', label: 'Composed Proc', glyph: 'grid', size: 'chamber', owner: 'mediation_eip',
    sandbox: 'pipeline_chain', io: 'IN: Batch -> MECH: Splitter -> Parallel Transform -> Aggregator -> OUT: Unified Result',
  },
  scatter_gather: {
    category: 'Routing', label: 'Scatter-Gather', glyph: 'fanout', size: 'chamber', owner: 'mediation_eip',
    sandbox: 'scatter_gather', io: 'IN: Quote Req -> MECH: Scatters to 2 Vendors, Aggregator collects -> OUT: Best Merged Quote',
  },
  routing_slip: {
    category: 'Routing', label: 'Routing Slip', glyph: 'track', size: 'square', owner: 'mediation_eip',
    sandbox: 'pipeline_chain', io: 'IN: Packet + [Filter,Enrich,Agg] -> MECH: Pops top chip per hop -> OUT: Completes itinerary',
  },
  process_manager: {
    category: 'Routing', label: 'Process Mgr', glyph: 'fsm', size: 'chamber', owner: 'batch_dag',
    sandbox: 'scatter_gather', io: 'IN: Order Saga -> MECH: Central orchestrator steps Inventory -> Payment -> OUT: Confirmed Order',
  },
  message_broker: {
    category: 'Routing', label: 'Message Broker', glyph: 'router', size: 'chamber', owner: 'event_log',
    sandbox: 'multi_route', io: 'IN: Multiple Producers -> MECH: Central hub evaluates routing matrix -> OUT: Decoupled Targets',
  },

  // 4.5 Message Transformation (6)
  envelope_wrapper: {
    category: 'Transformation', label: 'Envelope Wrap', glyph: 'wrap', size: 'square', owner: 'mediation_eip',
    sandbox: 'wrap_shrink', io: 'IN: Raw Payload -> MECH: Wraps outer purple security/routing envelope -> OUT: Enveloped Packet',
  },
  content_enricher: {
    category: 'Transformation', label: 'Content Enricher', glyph: 'enrich', size: 'square', owner: 'mediation_eip',
    sandbox: 'side_lookup', io: 'IN: Sparse ID -> MECH: Queries Lookup DB on SIDE_IO -> OUT: Enriched (#+) Packet',
  },
  content_filter: {
    category: 'Transformation', label: 'Content Filter', glyph: 'trim', size: 'square', owner: 'mediation_eip',
    sandbox: 'wrap_shrink', io: 'IN: Heavy 8KB Payload -> MECH: Strips unused PII/fields -> OUT: Slim Trimmed Packet',
  },
  claim_check: {
    category: 'Transformation', label: 'Claim Check', glyph: 'ticket', size: 'square', owner: 'mediation_eip',
    sandbox: 'side_lookup', io: 'IN: Heavy 4MB Blob -> MECH: Offloads blob to S3 Vault on SIDE_IO -> OUT: Lightweight TICKET',
  },
  normalizer: {
    category: 'Transformation', label: 'Normalizer', glyph: 'prism', size: 'chamber', owner: 'mediation_eip',
    sandbox: 'transform', io: 'IN: Disparate XML/CSV -> MECH: Routes through format translators -> OUT: Unified CANON Model',
  },
  canonical_data_model: {
    category: 'Transformation', label: 'Canonical Model', glyph: 'schema', size: 'square', owner: 'mediation_eip',
    sandbox: 'transform', io: 'IN: Custom Vendor Schema -> MECH: Maps to Enterprise Canonical schema -> OUT: CANON Packet',
  },

  // 4.6 Messaging Endpoints (11)
  messaging_gateway: {
    category: 'Endpoints', label: 'Msg Gateway', glyph: 'plug', size: 'square', owner: 'compute',
    sandbox: 'reply_arc', io: 'IN: Domain Method -> MECH: Encapsulates messaging boilerplate -> OUT: Clean Async Packet',
  },
  messaging_mapper: {
    category: 'Endpoints', label: 'Msg Mapper', glyph: 'prism', size: 'square', owner: 'compute',
    sandbox: 'transform', io: 'IN: In-Memory Domain Object -> MECH: Serializes to wire format -> OUT: CANON Document',
  },
  transactional_client: {
    category: 'Endpoints', label: 'TX Client', glyph: 'lock', size: 'square', owner: 'durable_state',
    sandbox: 'tx_persist', io: 'IN: 3 Operations -> MECH: Holds in TX boundary, commits atomically -> OUT: All-or-Nothing Commit',
  },
  polling_consumer: {
    category: 'Endpoints', label: 'Polling Consumer', glyph: 'clock', size: 'square', owner: 'compute',
    sandbox: 'competing', io: 'IN: Queue Buffer -> MECH: Periodic radar sweep pulls on fixed timer -> OUT: Controlled Pull Rate',
  },
  event_driven_consumer: {
    category: 'Endpoints', label: 'Event Consumer', glyph: 'spark', size: 'square', owner: 'compute',
    sandbox: 'competing', io: 'IN: Idle Listener -> MECH: Zero-CPU sleep until packet sparks callback -> OUT: Instant Invocation',
  },
  competing_consumers: {
    category: 'Endpoints', label: 'Competing Cons', glyph: 'fanout', size: 'chamber', owner: 'compute',
    sandbox: 'competing', io: 'IN: Single Shared Queue -> MECH: 3 parallel workers race to claim next item -> OUT: Scaled Throughput',
  },
  message_dispatcher: {
    category: 'Endpoints', label: 'Msg Dispatcher', glyph: 'router', size: 'square', owner: 'compute',
    sandbox: 'competing', io: 'IN: Single Channel -> MECH: Coordinates & assigns packets to idle worker threads -> OUT: Worker 1/2/3',
  },
  selective_consumer: {
    category: 'Endpoints', label: 'Selective Cons', glyph: 'filter', size: 'square', owner: 'compute',
    sandbox: 'filter_dlq', io: 'IN: Mixed Priority Queue -> MECH: Pulls only matching EU items -> OUT: Filtered Work',
  },
  durable_subscriber: {
    category: 'Endpoints', label: 'Durable Sub', glyph: 'store', size: 'square', owner: 'event_log',
    sandbox: 'durable_sub', io: 'IN: Pub-Sub Stream -> MECH: Buffers missed events while Offline, replays on Reconnect -> OUT: Zero Drops',
  },
  idempotent_receiver: {
    category: 'Endpoints', label: 'Idempotent Rx', glyph: 'shield', size: 'square', owner: 'compute',
    sandbox: 'idempotent', io: 'IN: Duplicate #IDs -> MECH: Tracks Seen-IDs & drops repeats silently -> OUT: Exactly-Once State',
  },
  service_activator: {
    category: 'Endpoints', label: 'Service Activator', glyph: 'spark', size: 'square', owner: 'compute',
    sandbox: 'reply_arc', io: 'IN: Command/Event -> MECH: Invokes target business service method -> OUT: Side Effect + Reply',
  },

  // 4.7 System Management (8)
  control_bus: {
    category: 'Management', label: 'Control Bus', glyph: 'ctrl', size: 'chamber', owner: 'edge_control',
    sandbox: 'control_switch', io: 'IN: Data Stream + CTRL Bus -> MECH: Purple admin pulse mutates routing rule live -> OUT: Rerouted Flow',
  },
  detour: {
    category: 'Management', label: 'Detour', glyph: 'router', size: 'square', owner: 'edge_control',
    sandbox: 'control_switch', io: 'IN: Live Traffic -> MECH: CTRL switch toggles validation detour on/off -> OUT: Normal vs Debug Path',
  },
  wire_tap: {
    category: 'Management', label: 'Wire Tap', glyph: 'eye', size: 'square', owner: 'edge_control',
    sandbox: 'side_lookup', io: 'IN: Live Stream -> MECH: Clones 50% translucent ghost to Audit Store -> OUT: Zero-latency Main Path',
  },
  message_history: {
    category: 'Management', label: 'Msg History', glyph: 'track', size: 'square', owner: 'edge_control',
    sandbox: 'pipeline_chain', io: 'IN: Packet -> MECH: Each hop stamps audit dot onto header trail -> OUT: Full Traceable Lineage',
  },
  message_store: {
    category: 'Management', label: 'Message Store', glyph: 'store', size: 'chamber', owner: 'durable_state',
    sandbox: 'side_lookup', io: 'IN: Audit Stream -> MECH: Persists immutable packet snapshots for replay -> OUT: Queryable Archive',
  },
  smart_proxy: {
    category: 'Management', label: 'Smart Proxy', glyph: 'shield', size: 'square', owner: 'edge_control',
    sandbox: 'reply_arc', io: 'IN: Request-Reply -> MECH: Tracks RTT latency & correlation ID transparently -> OUT: SLA-Checked Flow',
  },
  test_message: {
    category: 'Management', label: 'Test Message', glyph: 'lens', size: 'square', owner: 'edge_control',
    sandbox: 'filter_dlq', io: 'IN: Prod + TEST_PROBE -> MECH: Synthetic probe verified & stripped before DB -> OUT: Clean Prod',
  },
  channel_purger: {
    category: 'Management', label: 'Channel Purger', glyph: 'trim', size: 'square', owner: 'edge_control',
    sandbox: 'filter_dlq', io: 'IN: Stagnant Queue -> MECH: Maintenance flush drains stale messages -> OUT: Clean Channel',
  },
});
