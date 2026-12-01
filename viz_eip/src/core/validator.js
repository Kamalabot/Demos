/**
 * @fileoverview L0 Declarative Scene Specification Validator.
 *
 * Validates UnifiedSceneSpec objects before L1 simulation or L2 PixiJS scene graph
 * construction begins, preventing cryptic runtime errors from malformed JSON specs.
 */

export const VALID_PRIMITIVE_KINDS = new Set([
  'compute',
  'durable_state',
  'event_log',
  'mediation_eip',
  'edge_control',
  'cache',
  'search_index',
  'stream_processor',
  'batch_dag',
  'consensus',
  'service_mesh',
]);

export const VALID_CHANNEL_TYPES = new Set([
  'point_to_point',
  'pub_sub',
  'guaranteed',
  'dlq',
  'return_reply',
  'control_bus',
]);

export const VALID_FAULTS = new Set([
  'cpu_saturation',
  'memory_leak',
  'unhandled_exception',
  'lock_contention',
  'replication_lag',
  'iops_limit',
  'consumer_lag',
  'partition_skew',
  'poison_pill',
  'schema_drift',
  'downstream_timeout',
  'aggregator_bloat',
  'retry_storm',
  'expired_cert',
  'misconfigured_route',
  'cache_stampede',
  'watermark_stall',
  'split_brain',
]);

/**
 * Validates a UnifiedSceneSpec and returns a structured validation report.
 * @param {any} spec - Candidate scene specification.
 * @returns {{ valid: boolean, errors: string[], warnings: string[] }}
 */
export function validateSceneSpec(spec) {
  /** @type {string[]} */
  const errors = [];
  /** @type {string[]} */
  const warnings = [];

  if (!spec || typeof spec !== 'object') {
    return { valid: false, errors: ['Scene specification must be a non-null object.'], warnings };
  }

  // 1. Validate meta block
  if (!spec.meta || typeof spec.meta !== 'object') {
    errors.push('Missing required `meta` object.');
  } else {
    if (typeof spec.meta.seed !== 'number' || !Number.isFinite(spec.meta.seed)) {
      errors.push('`meta.seed` must be a finite number for deterministic replay.');
    }
    if (spec.meta.fps !== 60 && spec.meta.fps !== 30) {
      warnings.push(`Unusual meta.fps (${spec.meta.fps}); runtime enforces 60Hz fixed physics step.`);
    }
  }

  // 2. Collect all valid node IDs across primitives and standalone EIP nodes
  const nodeIds = new Set();
  const primitives = Array.isArray(spec.primitives) ? spec.primitives : [];
  const standaloneEip = Array.isArray(spec.standaloneEip) ? spec.standaloneEip : [];

  if (primitives.length === 0 && standaloneEip.length === 0) {
    errors.push('Scene must define at least one node in `primitives` or `standaloneEip`.');
  }

  for (let i = 0; i < primitives.length; i += 1) {
    const node = primitives[i];
    if (!node || !node.id) {
      errors.push(`primitives[${i}] is missing required \`id\`.`);
      continue;
    }
    if (nodeIds.has(node.id)) {
      errors.push(`Duplicate node id detected: "${node.id}".`);
    }
    nodeIds.add(node.id);

    if (!VALID_PRIMITIVE_KINDS.has(node.kind)) {
      errors.push(`primitives[${i}] ("${node.id}") has unknown kind "${node.kind}".`);
    }
  }

  for (let i = 0; i < standaloneEip.length; i += 1) {
    const eip = standaloneEip[i];
    if (!eip || !eip.id) {
      errors.push(`standaloneEip[${i}] is missing required \`id\`.`);
      continue;
    }
    if (nodeIds.has(eip.id)) {
      errors.push(`Duplicate node id detected: "${eip.id}".`);
    }
    nodeIds.add(eip.id);
  }

  // 3. Validate channels reference existing nodes
  const channels = Array.isArray(spec.channels) ? spec.channels : [];
  const channelIds = new Set();

  for (let i = 0; i < channels.length; i += 1) {
    const ch = channels[i];
    if (!ch || !ch.id) {
      errors.push(`channels[${i}] is missing required \`id\`.`);
      continue;
    }
    if (channelIds.has(ch.id)) {
      errors.push(`Duplicate channel id detected: "${ch.id}".`);
    }
    channelIds.add(ch.id);

    const [fromNode] = String(ch.from ?? '').split(':');
    const [toNode] = String(ch.to ?? '').split(':');

    if (!nodeIds.has(fromNode)) {
      errors.push(`Channel "${ch.id}" references unknown source node "${fromNode}".`);
    }
    if (!nodeIds.has(toNode)) {
      errors.push(`Channel "${ch.id}" references unknown target node "${toNode}".`);
    }
    if (ch.channelType && !VALID_CHANNEL_TYPES.has(ch.channelType)) {
      warnings.push(`Channel "${ch.id}" uses non-standard channelType "${ch.channelType}".`);
    }
  }

  // 4. Validate fault injections
  const faults = Array.isArray(spec.faults) ? spec.faults : [];
  for (let i = 0; i < faults.length; i += 1) {
    const f = faults[i];
    if (!nodeIds.has(f.targetId)) {
      errors.push(`Fault[${i}] targets unknown node "${f.targetId}".`);
    }
    if (!VALID_FAULTS.has(f.fault)) {
      warnings.push(`Fault[${i}] uses custom fault type "${f.fault}".`);
    }
    if (typeof f.atMs !== 'number' || f.atMs < 0) {
      errors.push(`Fault[${i}] requires non-negative numeric \`atMs\`.`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}
