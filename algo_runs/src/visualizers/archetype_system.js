import * as PIXI from 'pixi.js';
import { animate } from 'animejs';
import { PALETTE, createCard, createText, drawConnector, restyleCard } from './pixiHelpers.js';

/**
 * Tier 6 PixiJS + Anime.js Visualizer covering all 6 Control & System Architecture patterns:
 *   FSM, Multi-Stage Pipeline, Queue & Backpressure, Pub-Sub Event Bus, LRU Cache, Token Bucket
 */
export function createSystemVisualizer({ stage, width, height, pattern, params }) {
  const mode = pattern.mode;
  const cx = width * 0.5;
  const cy = height * 0.5;
  createText(stage, `SCENARIO: ${pattern.exampleInput} -> ${pattern.exampleOutput}`, 24, 18, { anchor: 0, size: 11.5, color: PALETTE.amber });

  if (mode === 'fsm') {
    const states = [
      { id: 'IDLE', x: cx - 220, y: cy },
      { id: 'RUNNING', x: cx, y: cy - 85 },
      { id: 'PAUSED', x: cx, y: cy + 85 },
      { id: 'ALARM', x: cx + 220, y: cy },
    ];
    const gfx = new PIXI.Graphics();
    stage.addChild(gfx);
    drawConnector(gfx, states[0].x + 56, states[0].y - 12, states[1].x - 56, states[1].y, PALETTE.cyan);
    drawConnector(gfx, states[1].x, states[1].y + 28, states[2].x, states[2].y - 28, PALETTE.violet);
    drawConnector(gfx, states[1].x + 56, states[1].y, states[3].x - 56, states[3].y - 12, PALETTE.rose);
    drawConnector(gfx, states[3].x - 56, states[3].y + 12, states[0].x + 56, states[0].y + 12, PALETTE.emerald);

    const cards = {};
    states.forEach((s) => {
      const c = createCard(stage, { x: s.x - 56, y: s.y - 26, w: 112, h: 52 });
      createText(c, s.id, 56, 26, { size: 13 });
      cards[s.id] = c;
    });

    const steps = [
      { active: 'IDLE', status: 'State: IDLE — waiting for START_BTN event' },
      { active: 'RUNNING', status: 'Event START_BTN -> Transition IDLE -> RUNNING' },
      { active: 'PAUSED', status: 'Event PAUSE -> Transition RUNNING -> PAUSED' },
      { active: 'ALARM', status: 'Event FAULT -> Transition -> ALARM (interlock locked)' },
      { active: 'IDLE', status: 'Event RESET -> Safe transition back to IDLE' },
    ];
    const render = (step) => {
      states.forEach((s) => {
        const isAct = s.id === step.active;
        restyleCard(cards[s.id], {
          fill: isAct ? (s.id === 'ALARM' ? 0x4c0519 : 0x064e3b) : PALETTE.bgCard,
          stroke: isAct ? (s.id === 'ALARM' ? PALETTE.rose : PALETTE.emerald) : PALETTE.border,
          strokeWidth: isAct ? 2.6 : 1.5,
        });
      });
    };
    return { steps, render };
  }

  if (mode === 'lru_cache') {
    const cap = params.capacity || 3;
    const seq = ['A', 'B', 'C', 'A', 'D', 'B'];
    const cache = [];
    const steps = [];
    for (const k of seq) {
      const hitIdx = cache.indexOf(k);
      let msg;
      if (hitIdx >= 0) {
        cache.splice(hitIdx, 1);
        cache.unshift(k);
        msg = `HIT '${k}' -> promoted to MRU front`;
      } else {
        let evicted = null;
        if (cache.length >= cap) evicted = cache.pop();
        cache.unshift(k);
        msg = evicted ? `MISS '${k}' -> evicted LRU '${evicted}'` : `MISS '${k}' -> inserted into slot`;
      }
      steps.push({ key: k, hit: hitIdx >= 0, snapshot: [...cache], status: msg });
    }

    const slotW = 92;
    const startX = cx - (cap * (slotW + 14)) / 2;
    createText(stage, `LRU CACHE SLOTS (CAPACITY = ${cap}, MRU -> LRU)`, cx, cy - 70, { size: 12, color: PALETTE.cyan });
    const slotCards = Array.from({ length: cap }, (_, i) => {
      const c = createCard(stage, { x: startX + i * (slotW + 14), y: cy - 34, w: slotW, h: 68 });
      c._val = createText(c, 'empty', slotW / 2, 34, { size: 16 });
      return c;
    });

    const render = (step) => {
      slotCards.forEach((c, i) => {
        const val = step.snapshot[i];
        c._val.text = val || '—';
        restyleCard(c, {
          fill: i === 0 && val ? (step.hit ? 0x064e3b : 0x2e1f05) : PALETTE.bgCard,
          stroke: i === 0 && val ? (step.hit ? PALETTE.emerald : PALETTE.amber) : PALETTE.border,
        });
      });
    };
    return { steps, render };
  }

  // Covers sys_pipeline, queue_bp, pubsub, rate_limiter cleanly with 4-node architecture + moving packet
  const labels =
    mode === 'pubsub'
      ? ['Publisher', 'Event Bus', 'Sub: UI + Log + Fan', 'Reacted']
      : mode === 'queue_bp'
      ? ['Fast Producer', `Queue (Cap ${params.capacity || 5})`, 'Backpressure Gate', 'Workers']
      : mode === 'rate_limiter'
      ? ['API Requests', `Bucket (Cap ${params.capacity || 5})`, 'Token Check', '200 OK / 429']
      : ['Raw Input', 'Parse Stage', 'Validate Stage', 'Persist DB'];

  const gfx = new PIXI.Graphics();
  stage.addChild(gfx);
  const xs = [cx - 270, cx - 90, cx + 90, cx + 270];
  for (let i = 0; i < 3; i++) drawConnector(gfx, xs[i] + 64, cy, xs[i + 1] - 64, cy, PALETTE.border);

  const stageCards = xs.map((x, i) => {
    const c = createCard(stage, { x: x - 64, y: cy - 34, w: 128, h: 68 });
    createText(c, labels[i], 64, 34, { size: 11.5 });
    return c;
  });

  const pkt = createCard(stage, { x: xs[0] - 20, y: cy - 78, w: 40, h: 24, fill: 0x2e1f05, stroke: PALETTE.amber, radius: 5 });
  createText(pkt, 'MSG', 20, 12, { size: 10, color: PALETTE.amber });

  const steps = xs.map((_, i) => ({
    stageIdx: i,
    status: `${labels[i]} processing event/packet (${i + 1}/4)`,
  }));

  const render = (step) => {
    stageCards.forEach((c, i) => {
      restyleCard(c, {
        fill: i === step.stageIdx ? 0x16243a : i < step.stageIdx ? 0x064e3b : PALETTE.bgCard,
        stroke: i === step.stageIdx ? PALETTE.amber : i < step.stageIdx ? PALETTE.emerald : PALETTE.border,
      });
    });
    animate(pkt, { x: xs[step.stageIdx] - 20, duration: 460, ease: 'out(3)' });
  };
  return { steps, render };
}
