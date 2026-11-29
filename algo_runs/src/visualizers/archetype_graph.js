import * as PIXI from 'pixi.js';
import { PALETTE, createCard, createText, drawConnector, restyleCard } from './pixiHelpers.js';

const GRAPH_NODES = [
  { id: 'A', rx: 0.18, ry: 0.52 },
  { id: 'B', rx: 0.39, ry: 0.28 },
  { id: 'C', rx: 0.39, ry: 0.76 },
  { id: 'D', rx: 0.61, ry: 0.28 },
  { id: 'E', rx: 0.61, ry: 0.76 },
  { id: 'F', rx: 0.82, ry: 0.52 },
];

const GRAPH_EDGES = [
  ['A', 'B', 2],
  ['A', 'C', 4],
  ['B', 'D', 3],
  ['B', 'E', 5],
  ['C', 'E', 1],
  ['D', 'F', 2],
  ['E', 'F', 3],
];

function renderFreqHistogram(stage, width, height) {
  const word = 'banana';
  const cx = width * 0.5;
  const charRowY = height * 0.24;
  createText(stage, 'SCENARIO: Count character frequencies in "banana" -> {b:1, a:3, n:2}', 24, 20, { anchor: 0, size: 11.5, color: PALETTE.amber });

  const startX = cx - (word.length * 60) / 2;
  const inputCards = [...word].map((ch, i) => {
    const c = createCard(stage, { x: startX + i * 60, y: charRowY, w: 50, h: 48 });
    createText(c, ch, 25, 24, { size: 17 });
    return c;
  });

  const keys = ['b', 'a', 'n'];
  const bucketCards = {};
  const bucketBars = {};
  const bucketCounts = {};
  const bStartX = cx - (keys.length * 140) / 2;
  const baseY = height * 0.80;

  keys.forEach((k, i) => {
    const bx = bStartX + i * 140;
    const c = createCard(stage, { x: bx, y: baseY, w: 110, h: 44, fill: 0x09101a, stroke: PALETTE.cyan });
    createText(c, `key '${k}'`, 55, 14, { size: 11, color: PALETTE.cyan });
    bucketCounts[k] = createText(c, '0', 55, 31, { size: 14, color: PALETTE.emerald });
    bucketCards[k] = c;
    const bar = new PIXI.Graphics();
    stage.addChild(bar);
    bucketBars[k] = { bar, bx };
  });

  const counts = { b: 0, a: 0, n: 0 };
  const steps = [...word].map((ch, i) => {
    counts[ch]++;
    return {
      idx: i,
      ch,
      snap: { ...counts },
      status: `Read '${ch}' -> dict['${ch}'] = ${counts[ch]}`,
    };
  });

  const render = (step) => {
    inputCards.forEach((c, i) => {
      restyleCard(c, {
        fill: i === step.idx ? 0x2e1f05 : i < step.idx ? 0x064e3b : PALETTE.bgCard,
        stroke: i === step.idx ? PALETTE.amber : i < step.idx ? PALETTE.emerald : PALETTE.border,
      });
    });
    keys.forEach((k) => {
      const val = step.snap[k];
      bucketCounts[k].text = String(val);
      const { bar, bx } = bucketBars[k];
      bar.clear();
      if (val > 0) {
        const bh = val * 42;
        bar.roundRect(bx + 15, baseY - bh - 6, 80, bh, 5).fill({ color: k === step.ch ? PALETTE.amber : PALETTE.emerald, alpha: 0.75 });
      }
    });
  };
  return { steps, render };
}

function renderExplicitTree(stage, width, height, pattern, params) {
  const mode = pattern.mode;
  const cx = width * 0.5;
  const isTrie = mode === 'trie';
  const isBst = mode === 'bst_lca';

  const banner = isTrie
    ? 'SCENARIO: Autocomplete prefix "ca" in Trie ["cat", "car", "dog"] (Green = Word End)'
    : isBst
    ? 'SCENARIO: Find Lowest Common Ancestor of nodes (0, 4) in BST -> split occurs at node 2'
    : `SCENARIO: Maintain Top-${params.k || 3} Min-Heap tree (Root always holds smallest of Top-K)`;
  createText(stage, banner, 24, 20, { anchor: 0, size: 11.5, color: PALETTE.amber });

  const treeNodes = isTrie
    ? [
        { id: 0, lbl: 'ROOT', x: cx, y: 95, p: -1 },
        { id: 1, lbl: 'c', x: cx - 140, y: 185, p: 0 },
        { id: 2, lbl: 'd', x: cx + 140, y: 185, p: 0 },
        { id: 3, lbl: 'ca', x: cx - 140, y: 275, p: 1 },
        { id: 4, lbl: 'do', x: cx + 140, y: 275, p: 2 },
        { id: 5, lbl: 'cat ✓', x: cx - 210, y: 365, p: 3 },
        { id: 6, lbl: 'car ✓', x: cx - 70, y: 365, p: 3 },
        { id: 7, lbl: 'dog ✓', x: cx + 140, y: 365, p: 4 },
      ]
    : [
        { id: 0, lbl: isBst ? '6' : '5 (min)', x: cx, y: 105, p: -1 },
        { id: 1, lbl: isBst ? '2' : '9', x: cx - 150, y: 215, p: 0 },
        { id: 2, lbl: isBst ? '8' : '12', x: cx + 150, y: 215, p: 0 },
        { id: 3, lbl: isBst ? '0' : '15', x: cx - 230, y: 330, p: 1 },
        { id: 4, lbl: isBst ? '4' : '18', x: cx - 70, y: 330, p: 1 },
        { id: 5, lbl: isBst ? '7' : '21', x: cx + 70, y: 330, p: 2 },
        { id: 6, lbl: isBst ? '9' : '24', x: cx + 230, y: 330, p: 2 },
      ];

  const gfx = new PIXI.Graphics();
  stage.addChild(gfx);
  const cards = treeNodes.map((n) => {
    const c = createCard(stage, { x: n.x - 36, y: n.y - 24, w: 72, h: 48, radius: 14 });
    createText(c, n.lbl, 36, 24, { size: 13 });
    return c;
  });

  const steps = isTrie
    ? [
        { active: [0], done: [], status: 'Start at Trie ROOT' },
        { active: [1], done: [0], status: 'Follow edge "c"' },
        { active: [3], done: [0, 1], status: 'Reach prefix node "ca"' },
        { active: [5, 6], done: [0, 1, 3], status: 'Collect all terminal words under "ca": ["cat", "car"]' },
      ]
    : isBst
    ? [
        { active: [0], done: [], status: 'Compare targets (0, 4) vs root 6 -> both < 6, go LEFT' },
        { active: [1], done: [0], status: 'At node 2: 0 < 2 < 4 -> split point found! LCA = 2' },
        { active: [3, 4], done: [0, 1], status: 'Verified descendants 0 (left) and 4 (right) under LCA 2' },
      ]
    : [
        { active: [0], done: [], status: 'Heap root holds Kth largest = 5 (all children >= parent)' },
        { active: [1, 2], done: [0], status: 'Children 9 & 12 satisfy min-heap invariant (> 5)' },
        { active: [3, 4, 5, 6], done: [0, 1, 2], status: 'Every subtree preserves parent <= children in O(log K)' },
      ];

  const render = (step) => {
    gfx.clear();
    treeNodes.forEach((n) => {
      if (n.p >= 0) {
        const hi = step.active.includes(n.id) || step.done.includes(n.id);
        drawConnector(gfx, treeNodes[n.p].x, treeNodes[n.p].y + 24, n.x, n.y - 24, hi ? PALETTE.emerald : PALETTE.border, hi ? 2.6 : 1.5);
      }
    });
    treeNodes.forEach((n, i) => {
      const isAct = step.active.includes(i);
      const isDone = step.done.includes(i);
      restyleCard(cards[i], {
        fill: isAct ? 0x2e1f05 : isDone ? 0x064e3b : PALETTE.bgCard,
        stroke: isAct ? PALETTE.amber : isDone ? PALETTE.emerald : PALETTE.border,
      });
    });
  };
  return { steps, render };
}

function buildGraphSteps(mode) {
  if (mode === 'bfs' || mode === 'multi_bfs' || mode === 'astar' || mode === 'dijkstra' || mode === 'bellman_ford') {
    const start = mode === 'multi_bfs' ? ['A', 'D'] : ['A'];
    return [
      { active: start, visited: [], edges: [], queue: `Queue/Frontier: [${start.join(', ')}]`, status: `Seed start node(s): ${start.join(', ')}` },
      { active: ['B', 'C'], visited: ['A'], edges: ['A-B', 'A-C'], queue: 'Queue: [B(2), C(4)]', status: 'Explore distance-1 neighbors B and C' },
      { active: ['D', 'E'], visited: ['A', 'B', 'C'], edges: ['B-D', 'C-E'], queue: 'Queue: [D(5), E(5)]', status: 'Relax / expand wave to D and E' },
      { active: ['F'], visited: ['A', 'B', 'C', 'D', 'E'], edges: ['D-F', 'E-F'], queue: 'Target F Reached!', status: 'Goal F settled with optimal path cost 7' },
    ];
  }
  if (mode === 'dfs' || mode === 'cycle_detect') {
    return [
      { active: ['A'], visited: [], edges: [], queue: 'Call Stack: [A]', status: 'Enter A (active on recursion stack)' },
      { active: ['B'], visited: ['A'], edges: ['A-B'], queue: 'Call Stack: [A -> B]', status: 'Dive deeper A -> B' },
      { active: ['D'], visited: ['A', 'B'], edges: ['B-D'], queue: 'Call Stack: [A -> B -> D]', status: 'Dive deeper B -> D' },
      { active: ['F'], visited: ['A', 'B', 'D'], edges: ['D-F'], queue: 'Call Stack: [A -> B -> D -> F]', status: 'Hit leaf F -> backtrack / check cycle back-edges' },
      { active: ['C', 'E'], visited: ['A', 'B', 'D', 'F'], edges: ['A-C', 'C-E'], queue: 'Call Stack: [A -> C -> E]', status: 'Backtrack and traverse alternate branch C -> E' },
    ];
  }
  if (mode === 'topo_sort') {
    return [
      { active: ['A'], visited: [], edges: [], queue: 'InDeg=0: [A]', status: 'Only task A has 0 prerequisites -> run A first' },
      { active: ['B', 'C'], visited: ['A'], edges: ['A-B', 'A-C'], queue: 'Order: [A, B, C]', status: 'A done -> B & C drop to InDeg 0' },
      { active: ['D', 'E'], visited: ['A', 'B', 'C'], edges: ['B-D', 'C-E'], queue: 'Order: [A, B, C, D, E]', status: 'B & C done -> unlock D & E' },
      { active: ['F'], visited: ['A', 'B', 'C', 'D', 'E'], edges: ['D-F', 'E-F'], queue: 'Build Order: A->B->C->D->E->F', status: 'All prerequisite dependencies satisfied!' },
    ];
  }
  return [
    { active: ['C', 'E'], visited: [], edges: ['C-E'], queue: 'Clusters: 5', status: 'Union(C, E) — lightest edge weight 1' },
    { active: ['A', 'B', 'D', 'F'], visited: ['C', 'E'], edges: ['C-E', 'A-B', 'D-F'], queue: 'Clusters: 3', status: 'Union(A,B) & Union(D,F) — weight 2 edges' },
    { active: ['B', 'D', 'E', 'F'], visited: ['A', 'C'], edges: ['C-E', 'A-B', 'D-F', 'B-D'], queue: 'Clusters: 2', status: 'Union(B, D) merges components without cycles' },
    { active: [], visited: ['A', 'B', 'C', 'D', 'E', 'F'], edges: ['C-E', 'A-B', 'D-F', 'B-D', 'E-F'], queue: '1 Connected Component (MST=11)', status: 'All nodes connected in 1 spanning set!' },
  ];
}

/**
 * Tier 3 PixiJS Visualizer with explicit visualizers for Histograms, Trees (Trie/BST/Heap), and Graphs.
 */
export function createGraphVisualizer({ stage, width, height, pattern, params }) {
  const mode = pattern.mode;
  if (mode === 'freq_map') return renderFreqHistogram(stage, width, height);
  if (mode === 'trie' || mode === 'bst_lca' || mode === 'heap_topk' || mode === 'two_heaps') {
    return renderExplicitTree(stage, width, height, pattern, params);
  }

  const steps = buildGraphSteps(mode);
  createText(stage, `SCENARIO: ${pattern.exampleInput} -> ${pattern.exampleOutput}  |  Gold = Active Frontier, Green = Visited/Done`, 24, 20, { anchor: 0, size: 11, color: PALETTE.amber });

  const edgeLayer = new PIXI.Graphics();
  stage.addChild(edgeLayer);

  const nodePos = {};
  const nodeCards = {};
  GRAPH_NODES.forEach((n) => {
    const x = n.rx * width;
    const y = n.ry * height;
    nodePos[n.id] = { x, y };
    const card = createCard(stage, { x: x - 28, y: y - 28, w: 56, h: 56, radius: 28 });
    createText(card, n.id, 28, 28, { size: 16 });
    nodeCards[n.id] = card;
  });

  GRAPH_EDGES.forEach(([u, v, w]) => {
    const p1 = nodePos[u];
    const p2 = nodePos[v];
    createText(stage, `w=${w}`, (p1.x + p2.x) / 2, (p1.y + p2.y) / 2 - 11, { size: 10.5, color: PALETTE.amber });
  });

  const frontierCard = createCard(stage, { x: 24, y: 48, w: 300, h: 36, fill: 0x09101a, stroke: PALETTE.cyan });
  const frontierText = createText(frontierCard, '', 12, 18, { anchor: 0, size: 11.5, color: PALETTE.cyan });

  const render = (step) => {
    frontierText.text = step.queue;
    edgeLayer.clear();
    GRAPH_EDGES.forEach(([u, v]) => {
      const hi = step.edges.includes(`${u}-${v}`);
      drawConnector(edgeLayer, nodePos[u].x, nodePos[u].y, nodePos[v].x, nodePos[v].y, hi ? PALETTE.emerald : PALETTE.border, hi ? 3 : 1.5, mode === 'topo_sort' || mode === 'cycle_detect');
    });
    GRAPH_NODES.forEach((n) => {
      const isAct = step.active.includes(n.id);
      const isVis = step.visited.includes(n.id);
      restyleCard(nodeCards[n.id], {
        fill: isAct ? 0x2e1f05 : isVis ? 0x064e3b : PALETTE.bgCard,
        stroke: isAct ? PALETTE.amber : isVis ? PALETTE.emerald : PALETTE.border,
        strokeWidth: isAct ? 2.6 : 1.6,
      });
    });
  };

  return { steps, render };
}
