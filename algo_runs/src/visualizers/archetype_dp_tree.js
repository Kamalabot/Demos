import * as PIXI from 'pixi.js';
import { PALETTE, createCard, createText, drawConnector, restyleCard } from './pixiHelpers.js';

/**
 * Tier 4 PixiJS Visualizer covering all 11 Combinatorial, DP, Greedy, Bitmask & Divide/Conquer patterns.
 */
export function createDpOptVisualizer({ stage, width, height, pattern, params }) {
  const mode = pattern.mode;
  const cx = width * 0.5;
  const cy = height * 0.5;
  createText(stage, `SCENARIO: ${pattern.exampleInput} -> ${pattern.exampleOutput}`, 24, 18, { anchor: 0, size: 11.5, color: PALETTE.amber });

  // Matrix / Table modes: 2D Grid DP, 0/1 Knapsack, LCS/Edit Distance
  if (mode === 'dp_2d' || mode === 'knapsack' || mode === 'lcs') {
    const rows = 4;
    const cols = mode === 'knapsack' ? Math.min(7, (params.capacity || 6) + 1) : 5;
    const cellW = 64;
    const cellH = 44;
    const startX = cx - (cols * cellW) / 2;
    const startY = cy - (rows * cellH) / 2;

    createText(stage, `${pattern.name.toUpperCase()} — STATE TABLE`, cx, startY - 26, { size: 12, color: PALETTE.cyan });

    const cells = [];
    const valTexts = [];
    for (let r = 0; r < rows; r++) {
      cells[r] = [];
      valTexts[r] = [];
      for (let c = 0; c < cols; c++) {
        const card = createCard(stage, { x: startX + c * cellW, y: startY + r * cellH, w: cellW - 6, h: cellH - 6, radius: 5 });
        const initVal = r === 0 || c === 0 ? (mode === 'lcs' ? r + c : 0) : '·';
        const txt = createText(card, initVal, (cellW - 6) / 2, (cellH - 6) / 2, { size: 14 });
        cells[r][c] = card;
        valTexts[r][c] = txt;
      }
    }

    const steps = [];
    for (let r = 1; r < rows; r++) {
      for (let c = 1; c < cols; c++) {
        const computed = mode === 'lcs' ? (r === c ? r : Math.min(r, c) + 1) : r * 3 + c * 2;
        steps.push({
          r,
          c,
          computed,
          status: `dp[${r}][${c}] = ${computed} (depends on dp[${r - 1}][${c}] & dp[${r}][${c - 1}])`,
        });
      }
    }

    const render = (step, stepIdx) => {
      for (let r = 1; r < rows; r++) {
        for (let c = 1; c < cols; c++) {
          const isCur = r === step.r && c === step.c;
          const isDep = (r === step.r - 1 && c === step.c) || (r === step.r && c === step.c - 1);
          const isDone = r < step.r || (r === step.r && c < step.c);
          if (stepIdx === 0 && !isCur) valTexts[r][c].text = '·';
          if (isCur) valTexts[r][c].text = String(step.computed);

          restyleCard(cells[r][c], {
            fill: isCur ? 0x2e1f05 : isDep ? 0x1e1b4b : isDone ? 0x064e3b : PALETTE.bgCard,
            stroke: isCur ? PALETTE.amber : isDep ? PALETTE.violet : isDone ? PALETTE.emerald : PALETTE.border,
          });
        }
      }
    };
    return { steps, render };
  }

  // Backtracking / Constraint Pruning / Divide & Conquer Tree
  if (mode === 'backtracking' || mode === 'pruning' || mode === 'divide_conquer') {
    const nodes = [
      { id: 0, label: '[]', x: cx, y: 74, p: -1 },
      { id: 1, label: '[1]', x: cx - 180, y: 174, p: 0 },
      { id: 2, label: '[skip 1]', x: cx + 180, y: 174, p: 0 },
      { id: 3, label: '[1,2]', x: cx - 260, y: 284, p: 1 },
      { id: 4, label: '[1]', x: cx - 100, y: 284, p: 1 },
      { id: 5, label: '[2]', x: cx + 100, y: 284, p: 2 },
      { id: 6, label: '[]', x: cx + 260, y: 284, p: 2 },
    ];
    const gfx = new PIXI.Graphics();
    stage.addChild(gfx);
    nodes.forEach((n) => {
      if (n.p >= 0) drawConnector(gfx, nodes[n.p].x, nodes[n.p].y + 22, n.x, n.y - 22, PALETTE.border);
    });
    const cards = nodes.map((n) => {
      const c = createCard(stage, { x: n.x - 42, y: n.y - 22, w: 84, h: 44 });
      createText(c, n.label, 42, 22, { size: 12 });
      return c;
    });

    const order = [0, 1, 3, 4, 2, 5, 6];
    const steps = order.map((nid, i) => ({
      active: nid,
      visited: order.slice(0, i),
      pruned: mode === 'pruning' && nid === 5,
      status:
        mode === 'pruning' && nid === 5
          ? `Pruned invalid branch ${nodes[nid].label} early!`
          : `Explore state ${nodes[nid].label} -> recurse / undo`,
    }));

    const render = (step) => {
      cards.forEach((c, i) => {
        const isAct = i === step.active;
        const isVis = step.visited.includes(i);
        restyleCard(c, {
          fill: isAct && step.pruned ? 0x4c0519 : isAct ? 0x2e1f05 : isVis ? 0x064e3b : PALETTE.bgCard,
          stroke: isAct && step.pruned ? PALETTE.rose : isAct ? PALETTE.amber : isVis ? PALETTE.emerald : PALETTE.border,
        });
      });
    };
    return { steps, render };
  }

  // 1D DP / Coin DP / Greedy / Bitmask Strip
  const n = mode === 'bitmask' ? (params.bits || 4) : Math.min(8, params.steps || 7);
  const cellW = 72;
  const startX = cx - (n * (cellW + 8)) / 2;
  const cards = [];
  const txts = [];
  const fib = [1, 1, 2, 3, 5, 8, 13, 21];

  for (let i = 0; i < n; i++) {
    const c = createCard(stage, { x: startX + i * (cellW + 8), y: cy - 34, w: cellW, h: 68 });
    const lbl = mode === 'bitmask' ? `bit ${n - 1 - i}` : `dp[${i}]`;
    createText(c, lbl, cellW / 2, 16, { size: 10, color: PALETTE.slate });
    const vt = createText(c, mode === 'bitmask' ? '0' : '?', cellW / 2, 42, { size: 16 });
    cards.push(c);
    txts.push(vt);
  }

  const steps = Array.from({ length: n }, (_, i) => ({
    idx: i,
    val: mode === 'bitmask' ? (i % 2 === 0 ? '1' : '0') : fib[i] ?? i * 2 + 1,
    status:
      mode === 'bitmask'
        ? `Toggle bit ${n - 1 - i} in compressed mask state`
        : `Compute state[${i}] = ${fib[i] ?? i * 2 + 1} from prior states`,
  }));

  const render = (step, stepIdx) => {
    cards.forEach((c, i) => {
      if (stepIdx === 0 && i > 0) txts[i].text = mode === 'bitmask' ? '0' : '?';
      if (i === step.idx) txts[i].text = String(step.val);
      restyleCard(c, {
        fill: i === step.idx ? 0x2e1f05 : i < step.idx ? 0x064e3b : PALETTE.bgCard,
        stroke: i === step.idx ? PALETTE.amber : i < step.idx ? PALETTE.emerald : PALETTE.border,
      });
    });
  };
  return { steps, render };
}
