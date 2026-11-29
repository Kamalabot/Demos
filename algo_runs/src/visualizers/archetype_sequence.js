import * as PIXI from 'pixi.js';
import { animate } from 'animejs';
import { PALETTE, createCard, createText, drawConnector, restyleCard } from './pixiHelpers.js';

function makePointer(parent, label, color, yPos) {
  const g = new PIXI.Container();
  g.position.set(0, yPos);
  const box = createCard(g, { x: -34, y: -13, w: 68, h: 26, fill: 0x09101a, stroke: color, radius: 5 });
  createText(box, label, 34, 13, { size: 11, color });
  parent.addChild(g);
  return g;
}

function buildSequenceSteps(mode, params) {
  const n = params.arraySize || 8;
  if (mode === 'two_pointers') {
    const arr = Array.from({ length: n }, (_, i) => (i + 1) * 2 + (i > 3 ? 1 : 0));
    const target = params.target || 11;
    let l = 0, r = n - 1;
    const steps = [];
    while (l < r) {
      const s = arr[l] + arr[r];
      const hit = s === target;
      steps.push({ arr, l, r, hit, status: `arr[${l}]+arr[${r}] = ${arr[l]}+${arr[r]} = ${s} (target ${target})` });
      if (hit) break;
      if (s < target) l++;
      else r--;
    }
    if (l >= r) steps.push({ arr, l, r, hit: false, status: `Pointers met; no exact pair for ${target}` });
    return { kind: 'array', steps };
  }

  if (mode === 'window_fixed' || mode === 'window_var' || mode === 'mono_deque') {
    const arr = [2, 1, 5, 1, 3, 2, 4, 6, 1, 3, 2, 5].slice(0, n);
    const k = Math.min(params.windowSize || 3, n);
    const steps = [];
    if (mode === 'window_var') {
      const target = params.target || 9;
      let l = 0, sum = 0;
      for (let r = 0; r < n; r++) {
        sum += arr[r];
        steps.push({ arr, l, r, status: `Expand R=${r} (+${arr[r]}), window sum = ${sum}` });
        while (sum >= target && l <= r) {
          steps.push({ arr, l, r, hit: true, status: `Valid [${l}..${r}] len=${r - l + 1} (sum=${sum} >= ${target}) -> shrink L` });
          sum -= arr[l++];
        }
      }
    } else {
      for (let l = 0; l <= n - k; l++) {
        const r = l + k - 1;
        const win = arr.slice(l, r + 1);
        const metric = mode === 'mono_deque' ? `max=${Math.max(...win)}` : `sum=${win.reduce((a, b) => a + b, 0)}`;
        steps.push({ arr, l, r, hit: false, status: `Window [${l}..${r}] -> ${metric}` });
      }
    }
    return { kind: 'array', steps };
  }

  if (mode === 'binary_search' || mode === 'binary_bounds' || mode === 'binary_answer') {
    const arr = Array.from({ length: n }, (_, i) => (mode === 'binary_bounds' && i >= 2 && i <= 4 ? 4 : (i + 1) * 7));
    if (mode === 'binary_bounds') arr.sort((a, b) => a - b);
    const target = mode === 'binary_bounds' ? 4 : (params.target || arr[Math.floor(n * 0.65)]);
    let l = 0, r = n - 1;
    const steps = [];
    while (l <= r) {
      const mid = (l + r) >> 1;
      const hit = arr[mid] === target;
      steps.push({ arr, l, r, mid, hit, status: `L=${l}, R=${r}, MID=${mid} (val=${arr[mid]} vs ${target})` });
      if (hit && mode === 'binary_search') break;
      if (arr[mid] < target) l = mid + 1;
      else r = mid - 1;
    }
    return { kind: 'array', steps };
  }

  if (mode === 'intervals' || mode === 'insert_interval' || mode === 'sweep_line') {
    const raw = [[1, 3], [2, 6], [5, 8], [10, 12], [11, 14], [15, 17]].slice(0, Math.min(6, n));
    raw.sort((a, b) => a[0] - b[0]);
    const merged = [];
    const steps = [];
    for (const iv of raw) {
      if (!merged.length || merged[merged.length - 1][1] < iv[0]) {
        merged.push([...iv]);
        steps.push({ raw, merged: merged.map((x) => [...x]), active: iv, status: `Start interval [${iv[0]}, ${iv[1]}]` });
      } else {
        merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], iv[1]);
        steps.push({ raw, merged: merged.map((x) => [...x]), active: iv, hit: true, status: `Overlap [${iv[0]}, ${iv[1]}] -> merged into [${merged[merged.length - 1]}]` });
      }
    }
    return { kind: 'intervals', steps };
  }

  if (mode === 'fast_slow') {
    const cycleStart = Math.min(params.cycleEntry || 3, n - 2);
    let slow = 0, fast = 0;
    const steps = [];
    const nextIdx = (idx) => (idx + 1 < n ? idx + 1 : cycleStart);
    for (let step = 0; step < 12; step++) {
      slow = nextIdx(slow);
      fast = nextIdx(nextIdx(fast));
      const hit = slow === fast;
      steps.push({ n, cycleStart, slow, fast, hit, status: hit ? `Collision at node ${slow}! Cycle confirmed.` : `Slow=${slow}, Fast=${fast}` });
      if (hit) break;
    }
    return { kind: 'cycle', steps };
  }

  // Generic linear scan covers prefix_sum, diff_array, in_place_write, mono_stack, kadane, cyclic_sort
  const baseArr =
    mode === 'cyclic_sort'
      ? [3, 1, 5, 4, 2, 7, 6].slice(0, Math.min(7, n))
      : mode === 'kadane'
      ? [-2, 1, -3, 4, -1, 2, 1, -5, 4].slice(0, n)
      : mode === 'in_place_write'
      ? [0, 3, 0, 7, 2, 0, 9, 4, 0].slice(0, n)
      : [3, 1, 4, 2, 5, 1, 6, 3].slice(0, n);
  const steps = baseArr.map((v, i) => ({
    arr: baseArr,
    l: Math.max(0, i - 1),
    r: i,
    mid: i,
    hit: mode === 'kadane' ? v > 0 : i === baseArr.length - 1,
    status: `${mode.toUpperCase()} scanning idx ${i} (val=${v})`,
  }));
  return { kind: 'array', steps };
}

/**
 * Tier 2 PixiJS + Anime.js Visualizer covering all 17 Sequence, Array, Interval & Cycle patterns.
 */
export function createSequenceVisualizer({ stage, width, height, pattern, params }) {
  const { kind, steps } = buildSequenceSteps(pattern.mode, params);
  const cy = height * 0.5;
  createText(stage, `SCENARIO: ${pattern.exampleInput} -> ${pattern.exampleOutput}`, 24, 18, { anchor: 0, size: 11.5, color: PALETTE.amber });

  if (kind === 'intervals') {
    const barScale = Math.max(24, (width - 160) / 19);
    const leftPad = 80;
    const rawBars = steps[0].raw;
    createText(stage, 'INPUT TIMELINE INTERVALS', leftPad, 44, { anchor: 0, size: 12, color: PALETTE.cyan });
    rawBars.forEach((iv, i) => {
      const card = createCard(stage, {
        x: leftPad + iv[0] * barScale,
        y: 74 + i * 36,
        w: (iv[1] - iv[0]) * barScale,
        h: 26,
        fill: 0x16243a,
        stroke: PALETTE.cyan,
      });
      createText(card, `[${iv[0]}, ${iv[1]}]`, ((iv[1] - iv[0]) * barScale) / 2, 13, { size: 11 });
    });

    createText(stage, 'MERGED / COALESCED OUTPUT', leftPad, height * 0.62, { anchor: 0, size: 12, color: PALETTE.emerald });
    const outLayer = new PIXI.Container();
    stage.addChild(outLayer);

    const render = (step) => {
      outLayer.removeChildren();
      step.merged.forEach((m, i) => {
        const card = createCard(outLayer, {
          x: leftPad + m[0] * barScale,
          y: height * 0.68 + i * 34,
          w: (m[1] - m[0]) * barScale,
          h: 26,
          fill: 0x064e3b,
          stroke: PALETTE.emerald,
        });
        createText(card, `[${m[0]}, ${m[1]}]`, ((m[1] - m[0]) * barScale) / 2, 13, { size: 11 });
      });
    };
    return { steps, render };
  }

  if (kind === 'cycle') {
    const n = steps[0].n;
    const gfx = new PIXI.Graphics();
    stage.addChild(gfx);
    const startX = Math.max(70, (width - (n - 1) * 76) / 2);
    const coords = Array.from({ length: n }, (_, i) => ({ x: startX + i * 76, y: cy - (i >= steps[0].cycleStart ? 30 : 0) }));
    for (let i = 0; i < n - 1; i++) {
      drawConnector(gfx, coords[i].x + 22, coords[i].y, coords[i + 1].x - 22, coords[i + 1].y, PALETTE.border);
    }
    const cStart = steps[0].cycleStart;
    gfx.moveTo(coords[n - 1].x, coords[n - 1].y + 22)
      .quadraticCurveTo((coords[n - 1].x + coords[cStart].x) / 2, cy + 120, coords[cStart].x, coords[cStart].y + 22)
      .stroke({ color: PALETTE.amber, width: 2 });

    const nodes = coords.map((pt, i) => {
      const card = createCard(stage, { x: pt.x - 22, y: pt.y - 22, w: 44, h: 44, radius: 22 });
      createText(card, i, 22, 22, { size: 14 });
      return card;
    });
    const slowPtr = makePointer(stage, 'SLOW', PALETTE.cyan, cy - 82);
    const fastPtr = makePointer(stage, 'FAST', PALETTE.rose, cy + 72);

    const render = (step) => {
      nodes.forEach((c, i) => {
        const hit = step.hit && i === step.slow;
        restyleCard(c, { fill: hit ? 0x064e3b : PALETTE.bgCard, stroke: hit ? PALETTE.emerald : PALETTE.border });
      });
      animate(slowPtr, { x: coords[step.slow].x, y: coords[step.slow].y - 42, duration: 420, ease: 'out(3)' });
      animate(fastPtr, { x: coords[step.fast].x, y: coords[step.fast].y + 42, duration: 420, ease: 'out(3)' });
    };
    return { steps, render };
  }

  // Standard Array + Sliding Window + Pointers renderer
  const arr = steps[0].arr;
  const cellW = Math.min(64, (width - 120) / arr.length - 8);
  const gap = 8;
  const startX = (width - arr.length * (cellW + gap) + gap) / 2;

  const winHighlight = new PIXI.Graphics();
  stage.addChild(winHighlight);

  const cells = arr.map((val, i) => {
    const cx = startX + i * (cellW + gap);
    const card = createCard(stage, { x: cx, y: cy - 30, w: cellW, h: 60 });
    createText(card, val, cellW / 2, 26, { size: 16 });
    createText(card, `[${i}]`, cellW / 2, 48, { size: 10, color: PALETTE.slate });
    return card;
  });

  const ptrL = makePointer(stage, 'L', PALETTE.cyan, cy + 62);
  const ptrR = makePointer(stage, 'R', PALETTE.violet, cy + 92);
  const ptrM = makePointer(stage, 'MID', PALETTE.amber, cy - 62);
  ptrM.visible = steps[0].mid !== undefined;

  const render = (step) => {
    const lx = startX + step.l * (cellW + gap);
    const rx = startX + step.r * (cellW + gap);
    winHighlight.clear();
    if (step.r >= step.l) {
      winHighlight
        .roundRect(lx - 5, cy - 38, rx - lx + cellW + 10, 76, 10)
        .fill({ color: step.hit ? PALETTE.emerald : PALETTE.cyan, alpha: 0.14 })
        .stroke({ color: step.hit ? PALETTE.emerald : PALETTE.cyan, width: 2 });
    }

    cells.forEach((c, i) => {
      const inRange = i >= step.l && i <= step.r;
      const isMid = step.mid === i;
      restyleCard(c, {
        fill: isMid && step.hit ? 0x064e3b : isMid ? 0x2e1f05 : inRange ? 0x16243a : PALETTE.bgDim,
        stroke: isMid ? PALETTE.amber : inRange ? PALETTE.cyan : PALETTE.border,
      });
    });

    animate(ptrL, { x: lx + cellW / 2, duration: 380, ease: 'out(3)' });
    animate(ptrR, { x: rx + cellW / 2, duration: 380, ease: 'out(3)' });
    if (step.mid !== undefined) {
      ptrM.visible = true;
      animate(ptrM, { x: startX + step.mid * (cellW + gap) + cellW / 2, duration: 380, ease: 'out(3)' });
    }
  };

  return { steps, render };
}
