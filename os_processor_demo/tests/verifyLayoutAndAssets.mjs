import { BOARD_NODES, BOARD_TRACES, BOARD_ZONES } from '../src/canvas/boardLayout.js';
import { BASE_TIMELINE, HARDWARE_EVENTS } from '../src/core/simulationTimeline.js';
import {
  SILICON_ASSET_CATALOG,
  ASSET_DEFINITIONS,
  exportCatalogAssetToSvg,
  buildJsExportBundle,
} from '../src/library/siliconAssets/index.js';

const errors = [];

// 1. Verify all 45 assets exist in both SILICON_ASSET_CATALOG and ASSET_DEFINITIONS
if (SILICON_ASSET_CATALOG.length !== 45) {
  errors.push(`Expected 45 catalog assets, got ${SILICON_ASSET_CATALOG.length}`);
}
for (const item of SILICON_ASSET_CATALOG) {
  if (!ASSET_DEFINITIONS[item.id]) {
    errors.push(`Missing ASSET_DEFINITIONS entry for ${item.id}`);
  }
}

// 2. Verify zero bounding-box overlaps among placed BOARD_NODES
const nodeEntries = Object.entries(BOARD_NODES);
for (let i = 0; i < nodeEntries.length; i++) {
  const [k1, a] = nodeEntries[i];
  for (let j = i + 1; j < nodeEntries.length; j++) {
    const [k2, b] = nodeEntries[j];
    const overlapX = a.x < b.x + b.w && a.x + a.w > b.x;
    const overlapY = a.y < b.y + b.h && a.y + a.h > b.y;
    if (overlapX && overlapY) {
      errors.push(`Node overlap between ${k1} and ${k2}`);
    }
  }
}

// Helper: check point lies on exact boundary of node box
function onBoxBorder(pt, box) {
  const onX = (pt.x === box.x || pt.x === box.x + box.w) && pt.y >= box.y && pt.y <= box.y + box.h;
  const onY = (pt.y === box.y || pt.y === box.y + box.h) && pt.x >= box.x && pt.x <= box.x + box.w;
  return onX || onY;
}

// Helper: orthogonal segment intersection (strict interior crossing)
function segCrosses(p1, p2, q1, q2) {
  const pHoriz = p1.y === p2.y;
  const qHoriz = q1.y === q2.y;
  if (pHoriz === qHoriz) return false;
  const [h1, h2, v1, v2] = pHoriz ? [p1, p2, q1, q2] : [q1, q2, p1, p2];
  const hxMin = Math.min(h1.x, h2.x);
  const hxMax = Math.max(h1.x, h2.x);
  const vyMin = Math.min(v1.y, v2.y);
  const vyMax = Math.max(v1.y, v2.y);
  return v1.x > hxMin && v1.x < hxMax && h1.y > vyMin && h1.y < vyMax;
}

// Helper: segment passes through strict interior of a module box
function segHitsBoxInterior(p1, p2, box) {
  const minX = Math.min(p1.x, p2.x);
  const maxX = Math.max(p1.x, p2.x);
  const minY = Math.min(p1.y, p2.y);
  const maxY = Math.max(p1.y, p2.y);
  if (p1.y === p2.y) {
    return p1.y > box.y && p1.y < box.y + box.h && maxX > box.x && minX < box.x + box.w;
  }
  if (p1.x === p2.x) {
    return p1.x > box.x && p1.x < box.x + box.w && maxY > box.y && minY < box.y + box.h;
  }
  return false;
}

// 3. Verify all traces are strictly orthogonal, anchored at exact ports, non-crossing, and obstacle-free
const allSegs = [];
BOARD_TRACES.forEach((tr, tIdx) => {
  const fromBox = BOARD_NODES[tr.from];
  const toBox = BOARD_NODES[tr.to];
  if (!fromBox || !toBox) {
    errors.push(`Trace #${tIdx} references unknown node ${tr.from} -> ${tr.to}`);
    return;
  }
  const start = tr.pts[0];
  const end = tr.pts[tr.pts.length - 1];
  if (!onBoxBorder(start, fromBox)) {
    errors.push(`Loose start endpoint on trace ${tr.from}->${tr.to}: (${start.x},${start.y})`);
  }
  if (!onBoxBorder(end, toBox)) {
    errors.push(`Loose end endpoint on trace ${tr.from}->${tr.to}: (${end.x},${end.y})`);
  }
  for (let i = 0; i < tr.pts.length - 1; i++) {
    const a = tr.pts[i];
    const b = tr.pts[i + 1];
    if (a.x !== b.x && a.y !== b.y) {
      errors.push(`Non-orthogonal segment in trace ${tr.from}->${tr.to}: (${a.x},${a.y})->(${b.x},${b.y})`);
    }
    for (const [k, box] of nodeEntries) {
      if (segHitsBoxInterior(a, b, box)) {
        errors.push(`Trace ${tr.from}->${tr.to} segment (${a.x},${a.y})->(${b.x},${b.y}) cuts through module ${k}`);
      }
    }
    allSegs.push({ label: `${tr.from}->${tr.to}`, a, b, traceIdx: tIdx });
  }
});

for (let i = 0; i < allSegs.length; i++) {
  for (let j = i + 1; j < allSegs.length; j++) {
    if (allSegs[i].traceIdx === allSegs[j].traceIdx) continue;
    if (segCrosses(allSegs[i].a, allSegs[i].b, allSegs[j].a, allSegs[j].b)) {
      errors.push(`Crossing paths between [${allSegs[i].label}] and [${allSegs[j].label}]`);
    }
  }
}

// 4. Verify every timeline & fault packet has a valid BOARD_TRACE route & SYSCALL ABI registers
const traceSet = new Set(BOARD_TRACES.map((t) => `${t.from}->${t.to}`));
for (const frame of [...BASE_TIMELINE, ...Object.values(HARDWARE_EVENTS)]) {
  for (const m of frame.activeModules || []) {
    if (!BOARD_NODES[m]) errors.push(`Frame ${frame.id} references unplaced module ${m}`);
  }
  for (const p of frame.packets || []) {
    if (!traceSet.has(`${p.from}->${p.to}`)) {
      errors.push(`Frame ${frame.id} packet ${p.from}->${p.to} has no defined PCB trace`);
    }
  }
}

const sysStep = BASE_TIMELINE.find((s) => s.id === 'syscall-prep');
if (!sysStep || sysStep.rax !== 1 || sysStep.rdi !== 1 || sysStep.rsi !== '0x7FFD0010' || sysStep.rdx !== 2) {
  errors.push('Step 7 syscall-prep missing expected ABI register state (RAX=1, RDI=1, RSI=0x7FFD0010, RDX=2)');
}

// 5. Verify JS & SVG export (entire element + layer + per-shape) across all 45 assets
let totalSvgShapes = 0;
for (const item of SILICON_ASSET_CATALOG) {
  const def = ASSET_DEFINITIONS[item.id];
  const jsBundle = buildJsExportBundle(item, def, item.demoState);
  if (!jsBundle.usageSnippet.includes(`create${item.id}`) || !jsBundle.svgApiSnippet.includes(item.id)) {
    errors.push(`Invalid JS export bundle for ${item.id}`);
  }
  const svgRes = exportCatalogAssetToSvg(item.id, item.demoState, { background: '#070b12' });
  if (!svgRes.svg.startsWith('<svg') || !svgRes.svg.endsWith('</svg>')) {
    errors.push(`Invalid entire SVG output for ${item.id}`);
  }
  if (!svgRes.layers.length || !svgRes.flatShapes.length) {
    errors.push(`Missing SVG layers/shapes for ${item.id}`);
  }
  for (const s of svgRes.flatShapes) {
    if (!s.markup || !s.standaloneSvg.startsWith('<svg') || !s.tightSvg.startsWith('<svg')) {
      errors.push(`Missing shape-level SVG snippets in ${item.id} (${s.id})`);
    }
    if (s.markup.includes('NaN') || s.markup.includes('d=""') || s.markup.includes('d="M 0 0"')) {
      errors.push(`Malformed SVG geometry in ${item.id} (${s.id}): ${s.markup}`);
    }
  }
  totalSvgShapes += svgRes.flatShapes.length;
}

if (errors.length) {
  console.error('LAYOUT & CONFORMANCE TEST FAILED:\n' + errors.map((e) => '  - ' + e).join('\n'));
  process.exit(1);
}
console.log(`ALL CHECKS PASSED: 45 assets, ${totalSvgShapes} SVG shape/text layers verified, ${BOARD_ZONES.length} zones, ${nodeEntries.length} placed modules, ${BOARD_TRACES.length} non-crossing port-anchored PCB traces, 0 loose ends, 0 box collisions.`);
