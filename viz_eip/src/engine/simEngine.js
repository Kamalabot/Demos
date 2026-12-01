/**
 * @fileoverview L1 Pure Deterministic Simulation Engine (`SimEngine`).
 *
 * Implements:
 *  - Anti-bunching channel dispatch queues (`MIN_PACKET_SPACING = 0.34`).
 *  - Full Input -> Mechanism -> Output simulation for all 65 EIP patterns,
 *    11 Architectural Primitives, and 5 distinct Packet Actor types.
 */

import { SeededRandom } from '../core/prng.js';
import { defaultLogger } from '../core/logger.js';
import { validateSceneSpec } from '../core/validator.js';
import { createCircuitBreakerFSM, createLambdaLifecycleFSM } from './fsm.js';
import { TelemetryBus } from './telemetryBus.js';

const MIN_PACKET_SPACING = 0.34;

export class SimEngine {
  /**
   * @param {any} sceneSpec
   * @param {object} [options]
   * @param {import('../core/logger.js').SimLogger} [options.logger]
   * @param {TelemetryBus} [options.telemetry]
   */
  constructor(sceneSpec, options = {}) {
    this.logger = options.logger ?? defaultLogger;
    this.telemetry = options.telemetry ?? new TelemetryBus();

    const validation = validateSceneSpec(sceneSpec);
    if (!validation.valid) {
      const msg = `Invalid UnifiedSceneSpec: ${validation.errors.join(' | ')}`;
      this.logger.error('L1:SimEngine', msg);
      throw new Error(msg);
    }

    this.spec = sceneSpec;
    this.prng = new SeededRandom(sceneSpec.meta.seed);

    this.simTimeMs = 0;
    this.nextPacketSeq = 1;
    this.sampleAccumulatorMs = 0;

    this.nodes = new Map();
    this.channels = new Map();
    this.outgoingByNode = new Map();
    this.packets = [];
    this.activeFaultKeys = new Set();

    this.stats = {
      producedTotal: 0,
      completedTotal: 0,
      dlqTotal: 0,
      droppedTotal: 0,
      retriedTotal: 0,
      activeInFlight: 0,
    };

    this.reset();
  }

  reset() {
    this.prng.reset(this.spec.meta.seed);
    this.simTimeMs = 0;
    this.nextPacketSeq = 1;
    this.sampleAccumulatorMs = 0;
    this.packets.length = 0;
    this.activeFaultKeys.clear();
    this.nodes.clear();
    this.channels.clear();
    this.outgoingByNode.clear();
    this.telemetry.reset();

    this.stats = {
      producedTotal: 0,
      completedTotal: 0,
      dlqTotal: 0,
      droppedTotal: 0,
      retriedTotal: 0,
      activeInFlight: 0,
    };

    for (const p of this.spec.primitives ?? []) {
      this.nodes.set(p.id, this.createInitialNodeState(p, false));
      this.outgoingByNode.set(p.id, []);
    }

    for (const e of this.spec.standaloneEip ?? []) {
      this.nodes.set(e.id, this.createInitialNodeState(e, true));
      this.outgoingByNode.set(e.id, []);
    }

    for (const ch of this.spec.channels ?? []) {
      const [fromNode, fromPort = 'OUT'] = ch.from.split(':');
      const [toNode, toPort = 'IN'] = ch.to.split(':');
      const chState = {
        ...ch,
        fromNode,
        fromPort,
        toNode,
        toPort,
        pendingQueue: [],
        throughputPerSec: 0,
        windowDeliveries: 0,
        backpressureActive: false,
        lastPacketAtMs: -1,
      };
      this.channels.set(ch.id, chState);
      if (this.outgoingByNode.has(fromNode)) {
        this.outgoingByNode.get(fromNode).push(chState);
      }
    }

    this.logger.info('L1:SimEngine', 'Simulation reset cleanly.', {
      nodes: this.nodes.size,
      channels: this.channels.size,
      seed: this.spec.meta.seed,
    });
  }

  createInitialNodeState(specNode, isStandaloneEip) {
    const kind = isStandaloneEip ? 'standalone_eip' : specNode.kind;
    const variant = specNode.variant ?? specNode.pattern ?? 'generic';
    const partitionsCount = specNode.capacity?.partitions ?? 3;

    const base = {
      id: specNode.id,
      isStandaloneEip,
      kind,
      pattern: specNode.pattern ?? null,
      variant,
      label: specNode.label,
      position: specNode.position ?? { x: 100, y: 100 },
      capacity: specNode.capacity ?? {},
      embeddedEip: specNode.embeddedEip ?? [],
      rule: specNode.rule ?? null,
      cpuPct: 14,
      heapPct: 20,
      iopsPct: 12,
      queueDepth: 0,
      maxBuffer: specNode.capacity?.bufferSize ?? 24,
      lag: 0,
      replicationLagMs: 35,
      lockContentionCount: 0,
      dlqCount: 0,
      processedCount: 0,
      rejectedCount: 0,
      duplicateDrops: 0,
      errorCount: 0,
      p99Ms: 18,
      rps: 0,
      windowProcessed: 0,
      status: 'HEALTHY',
      activeFaults: new Set(),
      partitions: Array.from({ length: partitionsCount }, (_, idx) => ({
        index: idx,
        headOffset: 0,
        committedOffset: 0,
        lag: 0,
        loadPct: 0,
      })),
      aggregatorBuffer: new Map(),
      txBuffer: [],
      durableBuffer: [],
      isOffline: false,
      offlineTimerMs: 0,
      roundRobinIdx: 0,
      activeBranchIdx: 0,
      controlSwitchTimerMs: 0,
      pollPhase: 0,
      seenIds: [],
      plcPhase: 0,
      plcCycleAccumulatorMs: 0,
      emitTimerMs: 0,
      emitIntervalMs: specNode.emitIntervalMs ?? 1500,
      forcedMsgType: specNode.forcedMsgType ?? null,
      forcedTtlMs: specNode.forcedTtlMs ?? null,
      forcedDuplicateMode: Boolean(specNode.forcedDuplicateMode),
      isSource: Boolean(specNode.isSource),
      isSink: Boolean(specNode.isSink),
      watermarkMs: 0,
      cacheHits: 0,
      cacheMisses: 0,
      consensusLeaderIdx: 0,
      quorumHealthy: true,
      breakerFsm:
        kind === 'edge_control' || kind === 'service_mesh'
          ? createCircuitBreakerFSM(specNode.id, { errorRateThreshold: 0.45, cooldownMs: 2800 }, this.logger)
          : null,
      lambdaFsm: variant === 'lambda' ? createLambdaLifecycleFSM(specNode.id, this.logger) : null,
    };

    if (variant === 'lambda') {
      base.status = 'IDLE';
    }
    return base;
  }

  step(dtMs) {
    this.simTimeMs += dtMs;
    this.updateActiveFaults();

    for (const node of this.nodes.values()) {
      this.stepNode(node, dtMs);
    }

    this.flushChannelQueues();
    this.stepPackets(dtMs);

    this.sampleAccumulatorMs += dtMs;
    if (this.sampleAccumulatorMs >= 180) {
      this.flushTelemetryWindow(this.sampleAccumulatorMs);
      this.sampleAccumulatorMs = 0;
    }

    this.stats.activeInFlight = this.packets.length;
  }

  flushChannelQueues() {
    for (const ch of this.channels.values()) {
      if (ch.pendingQueue.length === 0) continue;
      if (this.packets.length >= 140) continue;

      let minProgress = 1.0;
      for (let i = 0; i < this.packets.length; i += 1) {
        if (this.packets[i].channelId === ch.id && this.packets[i].progress < minProgress) {
          minProgress = this.packets[i].progress;
        }
      }

      if (minProgress >= MIN_PACKET_SPACING) {
        const nextPkt = ch.pendingQueue.shift();
        this.packets.push(nextPkt);
      }
    }
  }

  updateActiveFaults() {
    for (const node of this.nodes.values()) {
      node.activeFaults.clear();
    }

    const faults = this.spec.faults ?? [];
    for (let i = 0; i < faults.length; i += 1) {
      const f = faults[i];
      const endMs = f.atMs + f.durationMs;
      const key = `${i}:${f.targetId}:${f.fault}`;
      const isActive = this.simTimeMs >= f.atMs && this.simTimeMs <= endMs;

      if (isActive) {
        const target = this.nodes.get(f.targetId);
        if (target) target.activeFaults.add(f.fault);
        if (!this.activeFaultKeys.has(key)) {
          this.activeFaultKeys.add(key);
          this.logger.warn('L1:FaultInjector', `Fault ACTIVATED: ${f.fault} on "${f.targetId}"`);
        }
      } else if (this.activeFaultKeys.has(key)) {
        this.activeFaultKeys.delete(key);
        this.logger.info('L1:FaultInjector', `Fault CLEARED: ${f.fault} on "${f.targetId}"`);
      }
    }
  }

  stepNode(node, dtMs) {
    // Polling consumer radar sweep phase
    if (node.pattern === 'polling_consumer') {
      node.pollPhase = (node.pollPhase + dtMs * 0.0025) % (Math.PI * 2);
    }

    // Dynamic Router / Control Bus / Detour periodic rule flip every 4.2s
    if (node.pattern === 'dynamic_router' || node.pattern === 'control_bus' || node.pattern === 'detour') {
      node.controlSwitchTimerMs += dtMs;
      if (node.controlSwitchTimerMs >= 4200) {
        node.controlSwitchTimerMs = 0;
        node.activeBranchIdx = (node.activeBranchIdx + 1) % 2;
      }
    }

    // Durable Subscriber offline/online cycle (buffers while offline, replays on reconnect)
    if (node.pattern === 'durable_subscriber') {
      node.offlineTimerMs += dtMs;
      if (!node.isOffline && node.offlineTimerMs >= 4800) {
        node.isOffline = true;
        node.offlineTimerMs = 0;
      } else if (node.isOffline && node.offlineTimerMs >= 3600) {
        node.isOffline = false;
        node.offlineTimerMs = 0;
        const outgoing = (this.outgoingByNode.get(node.id) ?? []).filter((c) => c.channelType !== 'dlq');
        if (outgoing.length > 0) {
          while (node.durableBuffer.length > 0) {
            const buffered = node.durableBuffer.shift();
            this.spawnPacketOnChannel(outgoing[0], buffered);
          }
        }
      }
    }

    if (node.variant === 'plc-scan') {
      node.plcCycleAccumulatorMs += dtMs;
      const phaseDuration = 280;
      if (node.plcCycleAccumulatorMs >= phaseDuration) {
        node.plcCycleAccumulatorMs -= phaseDuration;
        node.plcPhase = (node.plcPhase + 1) % 3;
      }
    }

    if (node.breakerFsm) {
      const hasRetryStorm = node.activeFaults.has('retry_storm') || node.activeFaults.has('expired_cert');
      const downstreams = this.outgoingByNode.get(node.id) ?? [];
      const downstreamStressed = downstreams.some((c) => {
        const dst = this.nodes.get(c.toNode);
        return dst && (dst.activeFaults.has('iops_limit') || dst.activeFaults.has('cpu_saturation') || dst.status === 'CRITICAL');
      });

      node.breakerFsm.context.errorRate = hasRetryStorm || downstreamStressed ? 0.72 : 0.05;
      if (node.breakerFsm.currentState === 'HALF_OPEN' && !downstreamStressed && !hasRetryStorm) {
        node.breakerFsm.context.probeSucceeded = true;
      }
      node.breakerFsm.tick(dtMs);
    }

    if (node.lambdaFsm) {
      node.lambdaFsm.tick(dtMs);
    }

    const targetCpu = node.activeFaults.has('cpu_saturation')
      ? 98
      : node.activeFaults.has('retry_storm')
        ? 89
        : 18 + Math.min(55, node.queueDepth * 3.5);
    node.cpuPct += (targetCpu - node.cpuPct) * 0.08;

    if (node.activeFaults.has('memory_leak') || node.activeFaults.has('aggregator_bloat')) {
      node.heapPct = Math.min(100, node.heapPct + dtMs * 0.014);
      if (node.heapPct >= 99.5) {
        this.logger.error('L1:SimEngine', `OOMKilled triggered on "${node.id}"!`);
        node.heapPct = 14;
        node.aggregatorBuffer.clear();
        node.errorCount += 1;
      }
    } else {
      node.heapPct += (22 - node.heapPct) * 0.05;
    }

    const targetIops = node.activeFaults.has('iops_limit') ? 99 : 16 + Math.min(48, node.queueDepth * 2.5);
    node.iopsPct += (targetIops - node.iopsPct) * 0.09;

    const targetRepLag = node.activeFaults.has('replication_lag') ? 4200 : 35;
    node.replicationLagMs += (targetRepLag - node.replicationLagMs) * 0.07;
    node.lockContentionCount = node.activeFaults.has('lock_contention') ? 4 + Math.floor(this.prng.next() * 3) : 0;

    if (node.kind === 'stream_processor' && !node.activeFaults.has('watermark_stall')) {
      node.watermarkMs = this.simTimeMs - 250;
    }

    node.quorumHealthy = !node.activeFaults.has('split_brain');

    if (node.kind === 'event_log') {
      let totalLag = 0;
      for (const p of node.partitions) {
        if (p.committedOffset < p.headOffset) {
          const stalled =
            (node.activeFaults.has('poison_pill') && p.index === 0) ||
            node.activeFaults.has('consumer_lag');
          if (!stalled && this.prng.next() < 0.09) {
            p.committedOffset = Math.min(p.headOffset, p.committedOffset + 1);
          }
        }
        p.lag = Math.max(0, p.headOffset - p.committedOffset);
        p.loadPct = Math.min(100, p.lag * 12);
        totalLag += p.lag;
      }
      node.lag = totalLag;
    }

    if (node.breakerFsm?.currentState === 'OPEN') {
      node.status = 'TRIPPED';
    } else if (
      node.activeFaults.size > 0 ||
      node.cpuPct > 85 ||
      node.iopsPct > 85 ||
      node.heapPct > 82 ||
      node.lag > 8
    ) {
      node.status = 'CRITICAL';
    } else if (node.lag > 3 || node.replicationLagMs > 800 || node.breakerFsm?.currentState === 'HALF_OPEN') {
      node.status = 'WARNING';
    } else if (node.isOffline || (node.lambdaFsm && node.lambdaFsm.currentState === 'IDLE')) {
      node.status = 'IDLE';
    } else {
      node.status = 'HEALTHY';
    }

    if (node.isSource) {
      node.emitTimerMs += dtMs;
      const effectiveInterval = node.activeFaults.has('retry_storm') ? node.emitIntervalMs * 0.52 : node.emitIntervalMs;
      if (node.emitTimerMs >= effectiveInterval) {
        node.emitTimerMs = 0;
        this.emitFromSource(node);
      }
    }
  }

  emitFromSource(sourceNode) {
    const outgoing = this.outgoingByNode.get(sourceNode.id) ?? [];
    if (outgoing.length === 0) return;

    if (sourceNode.breakerFsm?.currentState === 'OPEN') {
      sourceNode.errorCount += 1;
      this.stats.droppedTotal += 1;
      return;
    }

    const msgTypes = ['COMMAND', 'DOCUMENT', 'EVENT'];
    const msgType = sourceNode.forcedMsgType
      ? sourceNode.forcedMsgType === 'CLAIM_TICKET' || sourceNode.forcedMsgType === 'POISON'
        ? 'DOCUMENT'
        : sourceNode.forcedMsgType
      : sourceNode.variant === 'plc-scan'
        ? 'EVENT'
        : this.prng.pick(msgTypes);

    // Deterministic duplicate IDs for Idempotent Receiver demos
    const seqBase = sourceNode.forcedDuplicateMode
      ? Math.ceil(this.nextPacketSeq / 2)
      : this.nextPacketSeq;
    const corrId = `#${(100 + (seqBase % 899)).toString(16).toUpperCase()}`;
    const routeKey = this.nextPacketSeq % 2 === 0 ? 'EU' : 'US';

    const isPoison =
      sourceNode.forcedMsgType === 'POISON' ||
      (this.hasScheduledFaultNearby('poison_pill') && this.prng.next() < 0.25);

    const isRetryStorm = sourceNode.activeFaults.has('retry_storm');
    const cloneCount = isRetryStorm ? 2 : 1;

    for (let c = 0; c < cloneCount; c += 1) {
      const ch = outgoing[c % outgoing.length];
      if (ch.channelType === 'dlq' || ch.channelType === 'control_bus') continue;

      this.spawnPacketOnChannel(ch, {
        msgType,
        correlationId: corrId,
        routeKey,
        format: ch.datatype ?? (sourceNode.forcedMsgType === 'COMMAND' ? 'CMD' : 'XML'),
        isPoison,
        isClaimTicket: sourceNode.forcedMsgType === 'CLAIM_TICKET',
        isRetryClone: c > 0,
        ttlMs: sourceNode.forcedTtlMs ?? 24000,
        sequence: null,
        slip: sourceNode.isStandaloneEip ? ['Filter', 'Enrich', 'Agg'] : [],
      });
      this.stats.producedTotal += 1;
    }
  }

  hasScheduledFaultNearby(faultName) {
    for (const node of this.nodes.values()) {
      if (node.activeFaults.has(faultName)) return true;
    }
    return false;
  }

  spawnPacketOnChannel(channel, meta) {
    if (channel.pendingQueue.length >= 18) return;

    const packet = {
      id: `pkt_${this.nextPacketSeq++}`,
      traceId: meta.traceId ?? `tr_${(1000 + this.nextPacketSeq).toString(16)}`,
      channelId: channel.id,
      progress: 0,
      latencyMs: Math.max(950, (channel.latencyMs ?? 1200) + this.prng.range(-80, 80)),
      msgType: meta.msgType ?? 'EVENT',
      correlationId: meta.correlationId ?? '#A4',
      routeKey: meta.routeKey ?? null,
      format: meta.format ?? 'JSON',
      enriched: Boolean(meta.enriched),
      isPoison: Boolean(meta.isPoison),
      isRetryClone: Boolean(meta.isRetryClone),
      isGhostWireTap: Boolean(meta.isGhostWireTap),
      isClaimTicket: Boolean(meta.isClaimTicket),
      isBatchMerged: Boolean(meta.isBatchMerged),
      isRejected: Boolean(meta.isRejected),
      isWrapped: Boolean(meta.isWrapped),
      isTrimmed: Boolean(meta.isTrimmed),
      historyCount: meta.historyCount ?? 0,
      ttlMs: meta.ttlMs ?? 24000,
      maxTtlMs: meta.ttlMs ?? 24000,
      retries: meta.retries ?? 0,
      sequence: meta.sequence ?? null,
      slip: Array.isArray(meta.slip) ? [...meta.slip] : [],
      partitionIndex: meta.partitionIndex ?? 0,
    };

    channel.pendingQueue.push(packet);
  }

  stepPackets(dtMs) {
    for (let i = this.packets.length - 1; i >= 0; i -= 1) {
      const pkt = this.packets[i];
      const ch = this.channels.get(pkt.channelId);
      if (!ch) {
        this.packets.splice(i, 1);
        continue;
      }

      pkt.ttlMs -= dtMs;
      if (pkt.ttlMs <= 0) {
        this.packets.splice(i, 1);
        this.stats.droppedTotal += 1;
        continue;
      }

      const targetNode = this.nodes.get(ch.toNode);
      const speedFactor =
        targetNode && (targetNode.activeFaults.has('iops_limit') || targetNode.activeFaults.has('consumer_lag'))
          ? 0.45
          : 1.0;

      ch.backpressureActive = speedFactor < 1.0;
      pkt.progress += (dtMs / pkt.latencyMs) * speedFactor;

      if (pkt.progress >= 1.0) {
        this.packets.splice(i, 1);
        ch.windowDeliveries += 1;
        ch.lastPacketAtMs = this.simTimeMs;
        this.handlePacketArrival(pkt, ch, targetNode);
      }
    }
  }

  handlePacketArrival(pkt, channel, node) {
    if (!node) return;

    node.processedCount += 1;
    node.windowProcessed += 1;

    this.telemetry.recordSpan({
      traceId: pkt.traceId,
      spanId: `${node.id}_${this.nextPacketSeq}`,
      nodeId: node.id,
      label: node.label,
      startMs: this.simTimeMs,
      durationMs: Math.round(pkt.latencyMs),
      status: pkt.isPoison ? 'ERROR' : node.status === 'WARNING' ? 'WARN' : 'OK',
    });

    if (pkt.isGhostWireTap || channel.channelType === 'dlq' || channel.channelType === 'return_reply' || pkt.isRejected) {
      if (channel.channelType === 'dlq') {
        node.dlqCount += 1;
        this.stats.dlqTotal += 1;
      }
      return;
    }

    if (node.lambdaFsm) {
      node.lambdaFsm.context.pendingInvocation = true;
    }

    if (node.kind === 'cache') {
      const stampede = node.activeFaults.has('cache_stampede');
      const isHit = !stampede && this.prng.next() < 0.72;
      if (isHit) {
        node.cacheHits += 1;
      } else {
        node.cacheMisses += 1;
        const dbSide = (this.outgoingByNode.get(node.id) ?? []).find((c) => c.fromPort === 'SIDE_IO');
        if (dbSide) {
          this.spawnPacketOnChannel(dbSide, { ...pkt, isGhostWireTap: true, msgType: 'COMMAND', format: 'DB_MISS' });
        }
      }
    }

    if (node.kind === 'event_log') {
      const skewed = node.activeFaults.has('partition_skew');
      const weights = skewed ? [0.85, 0.08, 0.07] : [0.34, 0.33, 0.33];
      const partIdx = this.prng.weightedIndex(weights.slice(0, node.partitions.length));
      pkt.partitionIndex = partIdx;
      node.partitions[partIdx].headOffset += 1;
    }

    if (node.kind === 'edge_control' && node.activeFaults.has('expired_cert')) {
      node.errorCount += 1;
      this.stats.droppedTotal += 1;
      return;
    }

    // Idempotent Receiver: drop duplicate Correlation IDs cleanly
    if (node.pattern === 'idempotent_receiver') {
      if (node.seenIds.includes(pkt.correlationId)) {
        node.duplicateDrops += 1;
        this.stats.droppedTotal += 1;
        return;
      }
      node.seenIds.push(pkt.correlationId);
      if (node.seenIds.length > 6) node.seenIds.shift();
    }

    // Message Filter / Selective Consumer / Datatype Channel / Test Message / Channel Purger
    if (
      node.pattern === 'message_filter' ||
      node.pattern === 'selective_consumer' ||
      node.pattern === 'datatype_channel' ||
      node.pattern === 'invalid_message_channel' ||
      node.pattern === 'test_message' ||
      node.pattern === 'channel_purger'
    ) {
      if (pkt.routeKey === 'US') {
        node.rejectedCount += 1;
        this.stats.droppedTotal += 1;
        const errCh = (this.outgoingByNode.get(node.id) ?? []).find((c) => c.channelType === 'dlq' || c.fromPort === 'ERR');
        if (errCh) {
          this.spawnPacketOnChannel(errCh, { ...pkt, isRejected: true, format: 'DROP' });
        }
        return;
      }
    }

    // Durable Subscriber offline buffering
    if (node.pattern === 'durable_subscriber' && node.isOffline) {
      if (node.durableBuffer.length < 10) {
        node.durableBuffer.push({ ...pkt, format: 'REPLAY' });
      }
      return;
    }

    // Transactional Client atomic 3-message commit
    if (node.pattern === 'transactional_client' || node.pattern === 'guaranteed_delivery') {
      node.txBuffer.push({ ...pkt, format: 'COMMIT' });
      if (node.txBuffer.length < 3) {
        return;
      }
      const outgoing = (this.outgoingByNode.get(node.id) ?? []).filter((c) => c.channelType !== 'dlq');
      if (outgoing.length > 0) {
        while (node.txBuffer.length > 0) {
          this.spawnPacketOnChannel(outgoing[0], node.txBuffer.shift());
        }
      }
      return;
    }

    // Poison Pill retry exhaustion -> Dead Letter Channel diversion
    const dlqChan = (this.outgoingByNode.get(node.id) ?? []).find((c) => c.channelType === 'dlq');
    if (node.activeFaults.has('poison_pill') && !pkt.isPoison && this.prng.next() < 0.38) {
      pkt.isPoison = true;
    }

    if (pkt.isPoison && (dlqChan || node.activeFaults.has('poison_pill'))) {
      if (pkt.retries < 2) {
        pkt.retries += 1;
        this.stats.retriedTotal += 1;
        node.errorCount += 1;
        this.spawnPacketOnChannel(channel, { ...pkt, retries: pkt.retries });
        return;
      }
      if (dlqChan) {
        this.logger.warn('L1:DLQ', `Poison pill ${pkt.id} exceeded retries -> routed to DLQ "${dlqChan.toNode}"`);
        this.spawnPacketOnChannel(dlqChan, { ...pkt, retries: pkt.retries + 1 });
        return;
      }
    }

    if (pkt.slip.length > 0) {
      pkt.slip.shift();
    }

    const outgoing = this.outgoingByNode.get(node.id) ?? [];
    if (node.isSink || outgoing.length === 0) {
      this.stats.completedTotal += 1;
      const replyCh = outgoing.find((c) => c.channelType === 'return_reply');
      if (replyCh) {
        this.spawnPacketOnChannel(replyCh, {
          ...pkt,
          msgType: 'DOCUMENT',
          format: 'ACK',
        });
      }
      return;
    }

    this.forwardFromNode(node, pkt, outgoing);
  }

  forwardFromNode(node, pkt, outgoing) {
    const dataChannels = outgoing.filter((c) => c.channelType !== 'dlq' && c.channelType !== 'control_bus');
    if (dataChannels.length === 0) {
      this.stats.completedTotal += 1;
      return;
    }

    const sideIoChan = dataChannels.find((c) => c.fromPort === 'SIDE_IO');
    if (sideIoChan) {
      if (node.pattern === 'wire_tap' || node.kind === 'edge_control' || node.pattern === 'message_store') {
        this.spawnPacketOnChannel(sideIoChan, { ...pkt, isGhostWireTap: true, format: 'AUDIT' });
      } else if (node.pattern === 'content_enricher') {
        this.spawnPacketOnChannel(sideIoChan, { ...pkt, isGhostWireTap: true, msgType: 'COMMAND', format: 'LOOKUP' });
      } else if (node.pattern === 'claim_check') {
        this.spawnPacketOnChannel(sideIoChan, { ...pkt, isGhostWireTap: true, msgType: 'DOCUMENT', format: '4MB_BLOB' });
      }
    }

    const primaryOut = dataChannels.filter((c) => c.fromPort !== 'SIDE_IO' && c.channelType !== 'return_reply');
    if (primaryOut.length === 0) return;

    // Splitter / Message Sequence: burst 1 composite packet into 3 numbered fragments
    if (node.pattern === 'splitter' || node.pattern === 'message_sequence') {
      for (let s = 1; s <= 3; s += 1) {
        const ch = primaryOut[(s - 1) % primaryOut.length];
        this.spawnPacketOnChannel(ch, {
          ...pkt,
          msgType: 'DOCUMENT',
          sequence: `${s}/3`,
        });
      }
      return;
    }

    // Aggregator / Resequencer: collect 3 parts before emitting 1 merged batch
    if (node.pattern === 'aggregator' || node.pattern === 'resequencer') {
      const entry = node.aggregatorBuffer.get(pkt.correlationId) ?? { count: 0 };
      entry.count += 1;
      node.aggregatorBuffer.set(pkt.correlationId, entry);
      if (entry.count >= 3 && !node.activeFaults.has('aggregator_bloat')) {
        node.aggregatorBuffer.delete(pkt.correlationId);
        this.spawnPacketOnChannel(primaryOut[0], {
          ...pkt,
          msgType: 'DOCUMENT',
          isBatchMerged: true,
          sequence: null,
        });
      }
      return;
    }

    // Pub-Sub / Event Message / Recipient List / Scatter-Gather fan-out
    const hasPubSub = primaryOut.some((c) => c.channelType === 'pub_sub');
    if (
      hasPubSub ||
      node.pattern === 'scatter_gather' ||
      node.pattern === 'recipient_list' ||
      node.pattern === 'event_message'
    ) {
      for (const ch of primaryOut) {
        this.spawnPacketOnChannel(ch, {
          ...pkt,
          isClaimTicket: node.pattern === 'claim_check',
          historyCount: pkt.historyCount + 1,
        });
      }
      return;
    }

    // Competing Consumers / Point-to-Point / Message Dispatcher / Message Bus -> Round-Robin across workers
    let chosen = primaryOut[0];
    if (primaryOut.length > 1) {
      if (
        node.pattern === 'competing_consumers' ||
        node.pattern === 'point_to_point' ||
        node.pattern === 'message_dispatcher' ||
        node.pattern === 'messaging' ||
        node.pattern === 'message_channel' ||
        node.pattern === 'message_bus' ||
        node.pattern === 'polling_consumer' ||
        node.pattern === 'event_driven_consumer'
      ) {
        chosen = primaryOut[node.roundRobinIdx % primaryOut.length];
        node.roundRobinIdx += 1;
      } else if (node.pattern === 'dynamic_router' || node.pattern === 'control_bus' || node.pattern === 'detour') {
        chosen = primaryOut[node.activeBranchIdx % primaryOut.length];
      } else {
        const branchIdx = pkt.routeKey === 'US' ? 1 : 0;
        chosen = primaryOut[branchIdx % primaryOut.length];
      }
    }

    const isTranslator =
      node.pattern === 'message_translator' ||
      node.pattern === 'normalizer' ||
      node.pattern === 'canonical_data_model' ||
      node.pattern === 'format_indicator' ||
      node.pattern === 'channel_adapter' ||
      node.pattern === 'messaging_bridge' ||
      node.pattern === 'messaging_mapper';

    this.spawnPacketOnChannel(chosen, {
      ...pkt,
      msgType: isTranslator ? 'DOCUMENT' : pkt.msgType,
      format: isTranslator ? 'CANON' : node.pattern === 'content_filter' ? 'SLIM' : pkt.format,
      enriched: node.pattern === 'content_enricher' ? true : pkt.enriched,
      isClaimTicket: node.pattern === 'claim_check' ? true : pkt.isClaimTicket,
      isWrapped: node.pattern === 'envelope_wrapper' ? true : pkt.isWrapped,
      isTrimmed: node.pattern === 'content_filter' ? true : pkt.isTrimmed,
      historyCount: pkt.historyCount + 1,
    });
  }

  flushTelemetryWindow(windowMs) {
    const windowSec = Math.max(0.01, windowMs / 1000);

    for (const node of this.nodes.values()) {
      node.rps = node.windowProcessed / windowSec;
      node.windowProcessed = 0;

      const baseP99 = node.status === 'CRITICAL' ? 420 : node.status === 'WARNING' ? 145 : 22;
      node.p99Ms = Math.round(baseP99 + node.lag * 18 + this.prng.range(-3, 5));

      this.telemetry.recordMetric(node.id, 'cpu', node.cpuPct);
      this.telemetry.recordMetric(node.id, 'heap', node.heapPct);
      this.telemetry.recordMetric(node.id, 'lag', node.lag);
      this.telemetry.recordMetric(node.id, 'rps', node.rps);
      this.telemetry.recordMetric(node.id, 'p99', node.p99Ms);
      this.telemetry.recordMetric(node.id, 'dlq_count', node.dlqCount);
    }

    for (const ch of this.channels.values()) {
      ch.throughputPerSec = ch.windowDeliveries / windowSec;
      ch.windowDeliveries = 0;
    }

    this.telemetry.flush();
  }
}
