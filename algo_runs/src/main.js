import { PATTERNS, TIERS } from './data/patterns.js';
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

const THEME_LABELS = {
  'sci-fi': { eyebrow: 'ALGO_RUNS // PATTERN MATRIX', title: '76 Visual Patterns' },
  fantasy: { eyebrow: 'ARCANE CODEX // REALM OF PATTERNS', title: '76 Guild Spells' },
  fun: { eyebrow: 'PATTERN ARCADE // PLAY & LEARN', title: '76 Power-Ups' },
};

const els = {
  themeSelect: document.getElementById('theme-select'),
  brandEyebrow: document.getElementById('brand-eyebrow'),
  brandTitle: document.getElementById('brand-title'),
  search: document.getElementById('pattern-search'),
  quizMode: document.getElementById('quiz-mode'),
  tierPills: document.getElementById('tier-pills'),
  patternCount: document.getElementById('pattern-count'),
  patternList: document.getElementById('pattern-list'),
  hudTier: document.getElementById('hud-tier'),
  hudDs: document.getElementById('hud-ds'),
  hudEngine: document.getElementById('hud-engine'),
  hudTitle: document.getElementById('hud-title'),
  hudMental: document.getElementById('hud-mental'),
  hudIO: document.getElementById('hud-io'),
  hudFullExplain: document.getElementById('hud-full-explain'),
  hudTriggers: document.getElementById('hud-triggers'),
  bridgeFile: document.getElementById('bridge-file'),
  bridgeDb: document.getElementById('bridge-db'),
  bridgeWeb: document.getElementById('bridge-web'),
  bridgeAi: document.getElementById('bridge-ai'),
  hudUseCases: document.getElementById('hud-usecases'),
  hudAssociated: document.getElementById('hud-associated'),
  hudRefs: document.getElementById('hud-refs'),
};

const dsVisualizer = new DsSideVisualizer(document.getElementById('ds-side-panel'));
const stageManager = new StageManager({
  twoEl: document.getElementById('two-stage'),
  pixiEl: document.getElementById('pixi-stage'),
  statusEl: document.getElementById('stage-status'),
  dsVisualizer,
});
const guiManager = new GuiManager(document.getElementById('gui-dock'));

let selectedTier = 'All';
let searchQuery = '';
let quizMode = false;

function patternFromHash() {
  const m = window.location.hash.match(/pattern=([^&]+)/);
  if (m) {
    const found = PATTERNS.find((p) => p.id === decodeURIComponent(m[1]));
    if (found) return found;
  }
  return PATTERNS.find((p) => p.id === 'observer-pubsub') || PATTERNS[0];
}

let activePattern = patternFromHash();

document.querySelectorAll('.deck-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.deck-tab').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.deck-body').forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    const target = document.getElementById(`tab-${btn.dataset.tab}`);
    if (target) target.classList.add('active');
  });
});

els.themeSelect.addEventListener('change', (e) => {
  const theme = e.target.value;
  document.body.dataset.theme = theme;
  const meta = THEME_LABELS[theme] || THEME_LABELS['sci-fi'];
  els.brandEyebrow.textContent = meta.eyebrow;
  els.brandTitle.textContent = meta.title;
});

function renderTierPills() {
  els.tierPills.innerHTML = '';
  for (const tier of TIERS) {
    const count = tier === 'All' ? PATTERNS.length : PATTERNS.filter((p) => p.tier === tier).length;
    const btn = document.createElement('button');
    btn.className = `tier-pill${tier === selectedTier ? ' active' : ''}`;
    btn.textContent = tier === 'All' ? `All (${count})` : `${tier.split(':')[0]} (${count})`;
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
    const bridgeTxt = `${p.domainBridge.file} ${p.domainBridge.database} ${p.domainBridge.web} ${p.domainBridge.ai}`.toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      p.tier.toLowerCase().includes(q) ||
      p.dataStructure.toLowerCase().includes(q) ||
      p.fullExplanation.toLowerCase().includes(q) ||
      bridgeTxt.includes(q) ||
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
    const displayName = quizMode ? `Pattern #${PATTERNS.indexOf(p) + 1}` : p.name;
    card.innerHTML = `
      <div class="pattern-item-top">
        <span class="pattern-item-name">${displayName}</span>
        <span class="pattern-item-tier">${p.tier.split(':')[0]}</span>
      </div>
      <div class="pattern-item-trigger">${p.dataStructure} &bull; ${p.triggers[0] || ''}</div>
    `;
    card.addEventListener('click', () => selectPattern(p));
    els.patternList.appendChild(card);
  }
}

function updateHud(pattern) {
  els.hudTier.textContent = pattern.tier.toUpperCase();
  els.hudDs.textContent = `DS: ${pattern.dataStructure.toUpperCase()}`;
  els.hudEngine.textContent = pattern.engine === 'two' ? 'TWO.JS + ANIME.JS' : 'PIXI.JS + ANIME.JS';
  els.hudTitle.textContent = quizMode ? 'Quiz Mode Active — Identify Pattern from Animation & Triggers!' : pattern.name;
  els.hudMental.textContent = pattern.mentalModel;
  els.hudIO.textContent = `${pattern.exampleInput}  →  ${pattern.exampleOutput}`;

  els.hudFullExplain.textContent = pattern.fullExplanation;
  els.bridgeFile.textContent = pattern.domainBridge.file;
  els.bridgeDb.textContent = pattern.domainBridge.database;
  els.bridgeWeb.textContent = pattern.domainBridge.web;
  els.bridgeAi.textContent = pattern.domainBridge.ai;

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

  // Clickable associated pattern backlinks
  els.hudAssociated.innerHTML = '';
  for (const assoc of pattern.associatedPatterns || []) {
    const btn = document.createElement('button');
    btn.className = 'assoc-btn';
    btn.textContent = `⇄ ${assoc.name}`;
    btn.title = `Jump to ${assoc.name} (#pattern=${assoc.id})`;
    btn.addEventListener('click', () => {
      const target = PATTERNS.find((x) => x.id === assoc.id);
      if (target) {
        selectedTier = 'All';
        renderTierPills();
        selectPattern(target);
      }
    });
    els.hudAssociated.appendChild(btn);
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

async function selectPattern(pattern, updateHash = true) {
  activePattern = pattern;
  if (updateHash) {
    window.location.hash = `pattern=${encodeURIComponent(pattern.id)}`;
  }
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

window.addEventListener('hashchange', () => {
  const next = patternFromHash();
  if (next.id !== activePattern.id) selectPattern(next, false);
});

window.addEventListener('resize', () => {
  selectPattern(activePattern, false);
});

renderTierPills();
selectPattern(activePattern, false);
