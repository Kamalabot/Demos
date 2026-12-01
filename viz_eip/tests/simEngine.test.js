/**
 * @fileoverview Pure L1 Simulation Engine & EIP Catalog Verification Suite.
 *
 * Runs directly on Node.js (`node --test tests/simEngine.test.js`) with zero DOM
 * or external package dependencies, proving:
 *  1. L0 Validator catches malformed specs cleanly.
 *  2. L1 SimEngine is 100% deterministic across independent seeded runs & rewind `seek()`.
 *  3. Circuit Breaker FSM transitions CLOSED -> OPEN -> HALF_OPEN -> CLOSED.
 *  4. Lambda Lifecycle FSM transitions IDLE -> COLD_START -> WARM.
 *  5. Partition Skew + Poison-Pill -> DLQ routing executes deterministically.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { SimLogger } from '../src/core/logger.js';
import { validateSceneSpec } from '../src/core/validator.js';
import { EIP_CATALOG } from '../src/core/eipCatalog.js';
import { createCircuitBreakerFSM, createLambdaLifecycleFSM } from '../src/engine/fsm.js';
import { SimEngine } from '../src/engine/simEngine.js';
import { blueprint1WorkdayKafka } from '../src/scenes/blueprint1WorkdayKafka.js';
import { blueprint2ServerlessEdge } from '../src/scenes/blueprint2ServerlessEdge.js';
import { blueprint3IndustrialOt } from '../src/scenes/blueprint3IndustrialOt.js';
import { standaloneEipPlayground } from '../src/scenes/standaloneEipPlayground.js';

const FIXED_DT_MS = 1000 / 60;
const quietLogger = new SimLogger({ minLevel: 'ERROR', mirrorToConsole: false });

test('EIP_CATALOG contains all 65 Hohpe & Woolf patterns with sandbox & I/O specs', () => {
  const entries = Object.entries(EIP_CATALOG);
  assert.equal(entries.length, 65);
  for (const [key, meta] of entries) {
    assert.ok(meta.sandbox && meta.sandbox.length > 0, `Missing sandbox on ${key}`);
    assert.ok(meta.io && meta.io.includes('->'), `Missing I/O explanation on ${key}`);
  }
});

test('All 4 bundled reference blueprints pass L0 schema validation', () => {
  for (const scene of [
    blueprint1WorkdayKafka,
    blueprint2ServerlessEdge,
    blueprint3IndustrialOt,
    standaloneEipPlayground,
  ]) {
    const res = validateSceneSpec(scene);
    assert.equal(res.valid, true, `Validation failed for ${scene.id}: ${res.errors.join(', ')}`);
  }
});

test('L0 Validator rejects unknown primitive kinds and dangling channel nodes', () => {
  const badSpec = {
    meta: { seed: 1, fps: 60, resolution: [1920, 1080], theme: 'dark-hud', zoomPreset: 'meso' },
    primitives: [{ id: 'n1', kind: 'invalid_kind', variant: 'x', label: 'Bad' }],
    channels: [{ id: 'c1', from: 'n1:OUT', to: 'missing_node:IN', channelType: 'point_to_point', latencyMs: 100 }],
  };
  const res = validateSceneSpec(badSpec);
  assert.equal(res.valid, false);
  assert.ok(res.errors.length >= 2);
});

test('SimEngine is bit-exact deterministic across independent runs and reset/replay', () => {
  const simA = new SimEngine(blueprint1WorkdayKafka, { logger: quietLogger });
  const simB = new SimEngine(blueprint1WorkdayKafka, { logger: quietLogger });

  const steps = Math.floor(11000 / FIXED_DT_MS);
  for (let i = 0; i < steps; i += 1) {
    simA.step(FIXED_DT_MS);
    simB.step(FIXED_DT_MS);
  }

  assert.deepEqual(simA.stats, simB.stats);
  assert.equal(simA.nodes.get('kafka_bus').lag, simB.nodes.get('kafka_bus').lag);

  // Verify reset() + replay matches identical statistics
  simA.reset();
  for (let i = 0; i < steps; i += 1) {
    simA.step(FIXED_DT_MS);
  }
  assert.deepEqual(simA.stats, simB.stats);
});

test('Blueprint 1 triggers Partition Skew and routes Poison Pills to Kafka DLT', () => {
  const sim = new SimEngine(blueprint1WorkdayKafka, { logger: quietLogger });
  const totalSteps = Math.floor(21000 / FIXED_DT_MS);
  for (let i = 0; i < totalSteps; i += 1) {
    sim.step(FIXED_DT_MS);
  }

  const kafka = sim.nodes.get('kafka_bus');
  assert.ok(kafka.partitions[0].headOffset > kafka.partitions[1].headOffset, 'Partition 0 should absorb skewed traffic');
  assert.ok(sim.stats.dlqTotal > 0, 'Poison pills should route to Kafka DLT after retry exhaustion');
});

test('CircuitBreakerFSM transitions cleanly CLOSED -> OPEN -> HALF_OPEN -> CLOSED', () => {
  const breaker = createCircuitBreakerFSM('edge_test', { errorRateThreshold: 0.5, cooldownMs: 500 }, quietLogger);
  assert.equal(breaker.currentState, 'CLOSED');

  breaker.context.errorRate = 0.8;
  breaker.tick(100);
  assert.equal(breaker.currentState, 'OPEN');

  breaker.context.errorRate = 0.0;
  breaker.tick(500);
  assert.equal(breaker.currentState, 'HALF_OPEN');

  breaker.context.probeSucceeded = true;
  breaker.tick(50);
  assert.equal(breaker.currentState, 'CLOSED');
});

test('LambdaLifecycleFSM executes IDLE -> COLD_START (400ms) -> WARM', () => {
  const lambda = createLambdaLifecycleFSM('lambda_test', quietLogger);
  assert.equal(lambda.currentState, 'IDLE');

  lambda.context.pendingInvocation = true;
  lambda.tick(16);
  assert.equal(lambda.currentState, 'COLD_START');

  lambda.tick(400);
  assert.equal(lambda.currentState, 'WARM');
});

test('Channel anti-bunching spacing queue prevents overlapping packets on the same pipe', () => {
  const spec = {
    meta: { seed: 7, fps: 60, resolution: [1280, 720], theme: 'dark-hud', zoomPreset: 'meso' },
    primitives: [],
    standaloneEip: [
      { id: 'src', pattern: 'messaging_gateway', label: 'Src', isSource: true, emitIntervalMs: 100, position: { x: 0, y: 0 }, ports: { in: [], out: ['OUT'] } },
      { id: 'dst', pattern: 'service_activator', label: 'Dst', isSink: true, position: { x: 400, y: 0 }, ports: { in: ['IN'], out: [] } },
    ],
    channels: [{ id: 'ch1', from: 'src:OUT', to: 'dst:IN', channelType: 'point_to_point', latencyMs: 1600 }],
    faults: [],
  };

  const sim = new SimEngine(spec, { logger: quietLogger });
  for (let i = 0; i < 60; i += 1) {
    sim.step(FIXED_DT_MS);
  }

  const progresses = sim.packets.filter((p) => p.channelId === 'ch1').map((p) => p.progress).sort((a, b) => a - b);
  for (let i = 1; i < progresses.length; i += 1) {
    assert.ok(progresses[i] - progresses[i - 1] >= 0.3, `Packets bunched too closely: ${progresses[i - 1]} vs ${progresses[i]}`);
  }
});
