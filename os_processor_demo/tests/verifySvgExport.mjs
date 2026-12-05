import {
  ASSET_DEFINITIONS,
  SILICON_ASSET_CATALOG,
  buildJsExportBundle,
  exportCatalogAssetToSvg,
} from '../src/library/siliconAssets/index.js';

const errors = [];
let totalSvgShapes = 0;

if (SILICON_ASSET_CATALOG.length !== 45) {
  errors.push(`Expected 45 catalog assets, got ${SILICON_ASSET_CATALOG.length}`);
}

for (const item of SILICON_ASSET_CATALOG) {
  const def = ASSET_DEFINITIONS[item.id];
  if (!def) {
    errors.push(`Missing ASSET_DEFINITIONS entry for ${item.id}`);
    continue;
  }

  const jsBundle = buildJsExportBundle(item, def, item.demoState);
  if (!jsBundle.usageSnippet.includes(`create${item.id}`) || !jsBundle.svgApiSnippet.includes(item.id)) {
    errors.push(`Invalid JS export bundle for ${item.id}`);
  }

  for (const state of [item.demoState, {}]) {
    const svgRes = exportCatalogAssetToSvg(item.id, state, { background: '#070b12' });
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
    if (state === item.demoState) {
      totalSvgShapes += svgRes.flatShapes.length;
    }
  }
}

if (errors.length) {
  console.error('SVG & JS EXPORT VERIFICATION FAILED:\n' + errors.map((e) => '  - ' + e).join('\n'));
  process.exit(1);
}

console.log(`ALL SVG & JS EXPORT CHECKS PASSED: ${SILICON_ASSET_CATALOG.length} assets, ${totalSvgShapes} active shape/text layers verified across active + idle states.`);
