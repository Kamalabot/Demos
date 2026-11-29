import { PATTERNS } from './data/patterns.js';
import { DsSideVisualizer } from './core/dsSideVisualizer.js';
import { GuiManager } from './core/guiManager.js';
import { StageManager } from './core/stageManager.js';
import { createPipelineVisualizer } from './visualizers/archetype_pipeline.js';
import { createSequenceVisualizer } from './visualizers/archetype_sequence.js';
import { createGraphVisualizer } from './visualizers/archetype_graph.js';
import { createDpOptVisualizer } from './visualizers/archetype_dp_tree.js';
import { createFileIoVisualizer } from './visualizers/archetype_file_io.js';
import { createSystemVisualizer } from './visualizers/archetype_system.js';

const VISUALIZERS = {
  pipeline: createPipelineVisualizer,
  sequence: createSequenceVisualizer,
  graph: createGraphVisualizer,
  dp_opt: createDpOptVisualizer,
  file_io: createFileIoVisualizer,
  system: createSystemVisualizer,
};

const dsSandbox = new DsSideVisualizer(document.getElementById('pg-ds-stage'));
const linkedBox = document.getElementById('pg-linked-patterns');
const patSelect = document.getElementById('pg-pattern-select');
const openMainLink = document.getElementById('pg-open-main');

const stageManager = new StageManager({
  twoEl: document.getElementById('pg-two'),
  pixiEl: document.getElementById('pg-pixi'),
  statusEl: document.getElementById('pg-status'),
});
const guiManager = new GuiManager(document.getElementById('pg-gui-dock'));

let curDs = 'queue';
let counter = 1;

function seedDs(type) {
  curDs = type;
  dsSandbox.dsType = type;
  if (type === 'queue' || type === 'stack') dsSandbox.items = ['N1', 'N2', 'N3'];
  else if (type === 'll' || type === 'dll') dsSandbox.items = [{ val: 'A', tag: type === 'dll' ? 'MRU' : 'HEAD' }, { val: 'B', tag: '' }, { val: 'C', tag: type === 'dll' ? 'LRU' : 'TAIL' }];
  else if (type === 'dict') dsSandbox.items = [{ k: 'plan', v: '"pro"', hot: true }, { k: 'port', v: '5433', hot: false }];
  else dsSandbox.items = [{ id: 'BASE', role: 'v1', state: 'done' }, { id: 'PATCH', role: '+delta', state: 'active' }, { id: 'NODE', role: 'link', state: 'match' }, { id: 'OUT', role: 'v2', state: 'done' }];

  dsSandbox.opLabel = `INTERACTIVE ${type.toUpperCase()} READY`;
  dsSandbox.render();

  const matches = PATTERNS.filter((p) => p.dsType === type).slice(0, 6);
  linkedBox.innerHTML = '';
  for (const m of matches) {
    const a = document.createElement('a');
    a.className = 'ref-link';
    a.href = `./index.html#pattern=${encodeURIComponent(m.id)}`;
    a.innerHTML = `<span>${m.name}</span><span>↗</span>`;
    linkedBox.appendChild(a);
  }
}

document.querySelectorAll('#ds-tabs .pg-btn').forEach((btn) => {
  btn.addEventListener('click', () => seedDs(btn.dataset.ds));
});

document.getElementById('ds-add').addEventListener('click', () => {
  const lbl = `X${counter++}`;
  if (curDs === 'queue' || curDs === 'stack') {
    if (dsSandbox.items.length >= 5) dsSandbox.items.shift();
    dsSandbox.items.push(lbl);
    dsSandbox.opLabel = curDs === 'queue' ? `ENQUEUE(${lbl})` : `PUSH(${lbl})`;
  } else if (curDs === 'll' || curDs === 'dll') {
    if (dsSandbox.items.length >= 4) dsSandbox.items.pop();
    dsSandbox.items.unshift({ val: lbl, tag: curDs === 'dll' ? 'MRU' : 'HEAD' });
    dsSandbox.opLabel = `INSERT_HEAD(${lbl})`;
  } else if (curDs === 'dict') {
    dsSandbox.items.forEach((e) => (e.hot = false));
    if (dsSandbox.items.length >= 4) dsSandbox.items.shift();
    dsSandbox.items.push({ k: `k_${lbl}`, v: `${counter * 10}`, hot: true });
    dsSandbox.opLabel = `DICT[k_${lbl}] = ${counter * 10}`;
  } else {
    dsSandbox.items[1] = { id: lbl, role: '+new_node', state: 'active' };
    dsSandbox.opLabel = `DIFF_GRAPH ADD(${lbl})`;
  }
  dsSandbox.render();
});

document.getElementById('ds-rem').addEventListener('click', () => {
  if (curDs === 'queue') {
    const out = dsSandbox.items.shift();
    dsSandbox.opLabel = `DEQUEUE(${out || 'empty'})`;
  } else if (curDs === 'stack') {
    const out = dsSandbox.items.pop();
    dsSandbox.opLabel = `POP(${out || 'empty'})`;
  } else if (curDs === 'll' || curDs === 'dll') {
    const out = dsSandbox.items.pop();
    dsSandbox.opLabel = `EVICT_TAIL(${out?.val || 'empty'})`;
  } else if (curDs === 'dict') {
    const out = dsSandbox.items.pop();
    dsSandbox.opLabel = `DEL(${out?.k || 'empty'})`;
  } else {
    dsSandbox.items[3] = { id: 'PRUNED', role: '-removed', state: 'idle' };
    dsSandbox.opLabel = 'DIFF_GRAPH REMOVE_EDGE';
  }
  dsSandbox.render();
});

// Populate all 76 patterns in playground selector
PATTERNS.forEach((p) => {
  const opt = document.createElement('option');
  opt.value = p.id;
  opt.textContent = `[${p.tier.split(':')[0]}] ${p.name}`;
  patSelect.appendChild(opt);
});

async function mountSelected(id) {
  const p = PATTERNS.find((x) => x.id === id) || PATTERNS[0];
  patSelect.value = p.id;
  openMainLink.href = `./index.html#pattern=${encodeURIComponent(p.id)}`;
  const liveParams = { ...(p.defaultParams || { speed: 1.0 }) };
  const visFn = VISUALIZERS[p.archetype];
  guiManager.mount(p, liveParams, {
    togglePlay: () => stageManager.togglePlay(),
    stepForward: () => stageManager.stepForward(),
    reset: () => stageManager.reset(),
    onSpeedChange: (spd) => stageManager.setSpeed(spd),
    onParamChange: (updated) => stageManager.mountPattern(p, updated, visFn),
  });
  await stageManager.mountPattern(p, liveParams, visFn);
}

patSelect.addEventListener('change', (e) => mountSelected(e.target.value));
document.getElementById('pg-theme').addEventListener('change', (e) => {
  document.body.dataset.theme = e.target.value;
});

seedDs('queue');
mountSelected('observer-pubsub');
