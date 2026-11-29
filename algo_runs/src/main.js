import { PATTERNS, TIERS } from './data/patterns.js';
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

const els = {
  search: document.getElementById('pattern-search'),
  quizMode: document.getElementById('quiz-mode'),
  tierPills: document.getElementById('tier-pills'),
  patternCount: document.getElementById('pattern-count'),
  patternList: document.getElementById('pattern-list'),
  hudTier: document.getElementById('hud-tier'),
  hudEngine: document.getElementById('hud-engine'),
  hudArchetype: document.getElementById('hud-archetype'),
  hudTitle: document.getElementById('hud-title'),
  hudMental: document.getElementById('hud-mental'),
  hudIO: document.getElementById('hud-io'),
  hudTriggers: document.getElementById('hud-triggers'),
  hudUseCases: document.getElementById('hud-usecases'),
  hudRefs: document.getElementById('hud-refs'),
};

const stageManager = new StageManager({
  twoEl: document.getElementById('two-stage'),
  pixiEl: document.getElementById('pixi-stage'),
  statusEl: document.getElementById('stage-status'),
});
const guiManager = new GuiManager(document.getElementById('gui-dock'));

let selectedTier = 'All';
let searchQuery = '';
let quizMode = false;
let activePattern = PATTERNS.find((p) => p.id === 'file-json-patch') || PATTERNS[0];

function renderTierPills() {
  els.tierPills.innerHTML = '';
  for (const tier of TIERS) {
    const count = tier === 'All' ? PATTERNS.length : PATTERNS.filter((p) => p.tier === tier).length;
    const btn = document.createElement('button');
    btn.className = `tier-pill${tier === selectedTier ? ' active' : ''}`;
    const shortName = tier === 'All' ? `All (${count})` : `${tier.split(':')[0]} (${count})`;
    btn.textContent = shortName;
    btn.title = tier;
    btn.addEventListener('click', () => {
      selectedTier = tier;
      renderTierPills();
      renderPatternList();
    });
    els.tierPills.appendChild(btn);
  }
}

function getFilteredPatterns() {
  const q = searchQuery.trim().toLowerCase();
  return PATTERNS.filter((p) => {
    if (selectedTier !== 'All' && p.tier !== selectedTier) return false;
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.tier.toLowerCase().includes(q) ||
      p.triggers.some((t) => t.toLowerCase().includes(q)) ||
      p.useCases.some((u) => u.toLowerCase().includes(q))
    );
  });
}

function renderPatternList() {
  const filtered = getFilteredPatterns();
  els.patternCount.textContent = `Showing ${filtered.length} of ${PATTERNS.length} patterns`;
  els.patternList.innerHTML = '';

  for (const p of filtered) {
    const card = document.createElement('div');
    card.className = `pattern-item${p.id === activePattern.id ? ' active' : ''}`;

    const displayName = quizMode && p.id === activePattern.id ? '??? (Guess from triggers!)' : p.name;
    card.innerHTML = `
      <div class="pattern-item-top">
        <span class="pattern-item-name">${quizMode ? `Pattern #${PATTERNS.indexOf(p) + 1}` : displayName}</span>
        <span class="pattern-item-tier">${p.tier.split(':')[0]}</span>
      </div>
      <div class="pattern-item-trigger">${p.triggers.join(' • ')}</div>
    `;
    card.addEventListener('click', () => selectPattern(p));
    els.patternList.appendChild(card);
  }
}

function updateHud(pattern) {
  els.hudTier.textContent = pattern.tier.toUpperCase();
  els.hudEngine.textContent = pattern.engine === 'two' ? 'TWO.JS + ANIME.JS' : 'PIXI.JS + ANIME.JS';
  els.hudArchetype.textContent = pattern.archetype.toUpperCase();
  els.hudTitle.textContent = quizMode ? 'Quiz Mode Active — Guess Pattern from Triggers & Animation!' : pattern.name;
  els.hudMental.textContent = pattern.mentalModel;
  els.hudIO.textContent = `${pattern.exampleInput}  →  ${pattern.exampleOutput}`;

  els.hudTriggers.innerHTML = '';
  for (const trig of pattern.triggers) {
    const chip = document.createElement('span');
    chip.className = 'trigger-chip';
    chip.textContent = trig;
    els.hudTriggers.appendChild(chip);
  }

  els.hudUseCases.innerHTML = '';
  for (const uc of pattern.useCases) {
    const li = document.createElement('li');
    li.textContent = uc;
    els.hudUseCases.appendChild(li);
  }

  els.hudRefs.innerHTML = '';
  for (const ref of pattern.references) {
    const a = document.createElement('a');
    a.className = 'ref-link';
    a.href = ref.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.innerHTML = `<span>${ref.label}</span><span>↗</span>`;
    els.hudRefs.appendChild(a);
  }
}

async function selectPattern(pattern) {
  activePattern = pattern;
  renderPatternList();
  updateHud(pattern);

  const liveParams = { ...(pattern.defaultParams || { speed: 1.0 }) };
  const visFn = VISUALIZERS[pattern.archetype];

  guiManager.mount(pattern, liveParams, {
    togglePlay: () => stageManager.togglePlay(),
    stepForward: () => stageManager.stepForward(),
    reset: () => stageManager.reset(),
    onSpeedChange: (spd) => stageManager.setSpeed(spd),
    onParamChange: (updated) => stageManager.mountPattern(pattern, updated, visFn),
  });

  await stageManager.mountPattern(pattern, liveParams, visFn);
}

els.search.addEventListener('input', (e) => {
  searchQuery = e.target.value;
  renderPatternList();
});

els.quizMode.addEventListener('change', (e) => {
  quizMode = e.target.checked;
  renderPatternList();
  updateHud(activePattern);
});

window.addEventListener('resize', () => {
  selectPattern(activePattern);
});

renderTierPills();
selectPattern(activePattern);
