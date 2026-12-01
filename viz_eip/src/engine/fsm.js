/**
 * @fileoverview Declarative Finite State Machine (FSM) Primitives.
 *
 * Architectural Rule (Section 2.3 & Operational Rule 6):
 * Multi-phase behaviors (>2 phases) MUST NOT use cascading `if/elif` time ladders.
 * Every multi-phase lifecycle (Circuit Breakers, Lambda Cold-Starts, PLC Scan Cycles,
 * Poison-Pill Retry Loops) is modeled as an explicit FSM with `onEnter`, `onTick`,
 * and `onExit` hooks.
 */

import { defaultLogger } from '../core/logger.js';

/**
 * Generic deterministic Finite State Machine.
 * @template TContext
 */
export class StateMachine {
  /**
   * @param {object} config
   * @param {string} config.name - Diagnostic name for logs.
   * @param {string} config.initialState - Starting state key.
   * @param {Record<string, {
   *   onEnter?: (ctx: TContext, prevState: string | null) => void,
   *   onTick?: (dtMs: number, stateElapsedMs: number, ctx: TContext) => string | void,
   *   onExit?: (ctx: TContext, nextState: string) => void
   * }>} config.states
   * @param {TContext} config.context
   * @param {import('../core/logger.js').SimLogger} [config.logger]
   */
  constructor(config) {
    this.name = config.name;
    this.initialState = config.initialState;
    this.states = config.states;
    this.context = config.context;
    this.logger = config.logger ?? defaultLogger;

    this.currentState = config.initialState;
    this.stateElapsedMs = 0;
    this.transitionCount = 0;

    // Invoke initial onEnter hook cleanly.
    const initialHandler = this.states[this.currentState];
    if (initialHandler?.onEnter) {
      initialHandler.onEnter(this.context, null);
    }
  }

  /**
   * Resets FSM deterministically back to `initialState`.
   */
  reset() {
    this.currentState = this.initialState;
    this.stateElapsedMs = 0;
    this.transitionCount = 0;
    const handler = this.states[this.currentState];
    if (handler?.onEnter) {
      handler.onEnter(this.context, null);
    }
  }

  /**
   * Forces an explicit transition into `nextState`, invoking exit/enter hooks.
   * @param {string} nextState
   */
  transition(nextState) {
    if (!nextState || nextState === this.currentState) {
      return;
    }
    if (!this.states[nextState]) {
      this.logger.error('L1:FSM', `Invalid target state "${nextState}" in FSM "${this.name}".`);
      return;
    }

    const prevState = this.currentState;
    const prevHandler = this.states[prevState];
    const nextHandler = this.states[nextState];

    if (prevHandler?.onExit) {
      prevHandler.onExit(this.context, nextState);
    }

    this.currentState = nextState;
    this.stateElapsedMs = 0;
    this.transitionCount += 1;

    this.logger.info('L1:FSM', `${this.name}: ${prevState} -> ${nextState}`);

    if (nextHandler?.onEnter) {
      nextHandler.onEnter(this.context, prevState);
    }
  }

  /**
   * Advances current state by `dtMs` and transitions if `onTick` returns a new state key.
   * @param {number} dtMs
   */
  tick(dtMs) {
    this.stateElapsedMs += dtMs;
    const handler = this.states[this.currentState];
    if (handler?.onTick) {
      const next = handler.onTick(dtMs, this.stateElapsedMs, this.context);
      if (typeof next === 'string' && next !== this.currentState) {
        this.transition(next);
      }
    }
  }
}

/**
 * Factory creating a canonical 3-state Circuit Breaker FSM (`CLOSED -> OPEN -> HALF_OPEN`).
 * Used by Primitive 5 (Envoy / API Gateway) and Primitive 11 (Service Mesh Sidecar).
 *
 * @param {string} nodeId
 * @param {object} [thresholds]
 * @param {number} [thresholds.errorRateThreshold=0.5]
 * @param {number} [thresholds.cooldownMs=3000]
 * @param {import('../core/logger.js').SimLogger} [logger]
 */
export function createCircuitBreakerFSM(nodeId, thresholds = {}, logger = defaultLogger) {
  const errorThreshold = thresholds.errorRateThreshold ?? 0.5;
  const cooldownMs = thresholds.cooldownMs ?? 3000;

  return new StateMachine({
    name: `Breaker(${nodeId})`,
    initialState: 'CLOSED',
    logger,
    context: {
      errorRate: 0,
      probeSent: false,
      probeSucceeded: false,
      consecutiveSuccesses: 0,
      tripsTotal: 0,
    },
    states: {
      CLOSED: {
        onEnter(ctx) {
          ctx.probeSent = false;
          ctx.probeSucceeded = false;
        },
        onTick(_dt, _elapsed, ctx) {
          if (ctx.errorRate >= errorThreshold) {
            return 'OPEN';
          }
        },
      },
      OPEN: {
        onEnter(ctx) {
          ctx.tripsTotal += 1;
          ctx.probeSent = false;
          ctx.probeSucceeded = false;
        },
        onTick(_dt, elapsed) {
          // Wait deterministically for cooldown before probing downstream health.
          if (elapsed >= cooldownMs) {
            return 'HALF_OPEN';
          }
        },
      },
      HALF_OPEN: {
        onEnter(ctx) {
          ctx.probeSent = false;
          ctx.probeSucceeded = false;
        },
        onTick(_dt, elapsed, ctx) {
          if (ctx.probeSucceeded) {
            return 'CLOSED';
          }
          if (ctx.errorRate >= errorThreshold && elapsed > 650) {
            return 'OPEN';
          }
        },
      },
    },
  });
}

/**
 * Factory creating an AWS Lambda execution lifecycle FSM (`IDLE -> COLD_START -> WARM`).
 * Matches the 400ms amber cold-start ring -> 80ms warm execution flash spec (Section 5.2).
 *
 * @param {string} nodeId
 * @param {import('../core/logger.js').SimLogger} [logger]
 */
export function createLambdaLifecycleFSM(nodeId, logger = defaultLogger) {
  return new StateMachine({
    name: `Lambda(${nodeId})`,
    initialState: 'IDLE',
    logger,
    context: {
      pendingInvocation: false,
      idleTimeoutMs: 2800,
      coldStartMs: 400,
    },
    states: {
      IDLE: {
        onTick(_dt, _elapsed, ctx) {
          if (ctx.pendingInvocation) {
            return 'COLD_START';
          }
        },
      },
      COLD_START: {
        onTick(_dt, elapsed, ctx) {
          if (elapsed >= ctx.coldStartMs) {
            ctx.pendingInvocation = false;
            return 'WARM';
          }
        },
      },
      WARM: {
        onTick(_dt, elapsed, ctx) {
          if (ctx.pendingInvocation) {
            ctx.pendingInvocation = false;
            // Reset warm idle timer on fresh invocation by transitioning cleanly if desired,
            // or let elapsed decay naturally after burst stops.
          }
          if (elapsed >= ctx.idleTimeoutMs) {
            return 'IDLE';
          }
        },
      },
    },
  });
}
