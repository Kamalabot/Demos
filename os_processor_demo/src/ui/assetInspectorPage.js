import * as PIXI from 'pixi.js';
import {
  ASSET_DEFINITIONS,
  SILICON_ASSET_CATALOG,
  SILICON_THEME,
  buildJsExportBundle,
  exportAssetToSvg,
} from '../library/siliconAssets/index.js';

async function copyText(text, btn) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    if (btn) {
      const orig = btn.dataset.origLabel || btn.textContent;
      btn.dataset.origLabel = orig;
      btn.textContent = '✓ Copied';
      btn.classList.add('copied');
      setTimeout(() => {
        btn.textContent = orig;
        btn.classList.remove('copied');
      }, 1400);
    }
  } catch (err) {
    console.error('[Inspector] Clipboard copy failed:', err);
  }
}

function downloadFile(filename, content, mime = 'text/plain;charset=utf-8') {
  try {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (err) {
    console.error('[Inspector] File download failed:', err);
  }
}

class AssetInspectorStudio {
  constructor() {
    this.selectorEl = document.getElementById('asset-selector');
    this.pixiWrapEl = document.getElementById('insp-pixi-stage');
    this.pixiDimsEl = document.getElementById('pixi-dims');
    this.svgStageEl = document.getElementById('insp-svg-stage');
    this.highlightInfoEl = document.getElementById('insp-highlight-info');
    this.stateEditorEl = document.getElementById('state-editor');
    this.stateErrorEl = document.getElementById('state-error');

    this.jsCodeEl = document.getElementById('js-code-output');
    this.entireSvgEl = document.getElementById('entire-svg-output');
    this.svgStatsEl = document.getElementById('svg-stats-badge');
    this.layerTreeEl = document.getElementById('layer-tree-list');
    this.layerFilterEl = document.getElementById('layer-filter-input');
    this.selShapeTitleEl = document.getElementById('selected-shape-title');
    this.selShapeCodeEl = document.getElementById('selected-shape-code');
    this.btnCopySelSvg = document.getElementById('btn-copy-sel-svg');
    this.btnCopySelTag = document.getElementById('btn-copy-sel-tag');

    this.chkBg = document.getElementById('chk-svg-bg');
    this.selPad = document.getElementById('sel-svg-pad');
    this.chkTight = document.getElementById('chk-tight-crop');

    this.pixiApp = null;
    this.liveAsset = null;
    this.currentItem = SILICON_ASSET_CATALOG[0];
    this.currentState = {};
    this.isActivePreset = true;
    this.isPlaying = true;
    this.elapsed = 1.2;
    this.svgZoom = 2;
    this.activeJsTab = 'usage';
    this.svgModel = null;
    this.jsBundle = null;
    this.selectedLayerId = null;
    this.hoveredLayerId = null;
    this.hiddenLayerIds = new Set();
    this.collapsedGroupIds = new Set();
  }

  async init() {
    this._populateAssetSelector();
    this._readInitialUrlParams();
    await this._initPixiApp();
    this._bindEvents();
    this.loadAsset(this.currentItem.id, this.isActivePreset);
  }

  _populateAssetSelector() {
    const groups = new Map();
    for (const item of SILICON_ASSET_CATALOG) {
      if (!groups.has(item.category)) groups.set(item.category, []);
      groups.get(item.category).push(item);
    }
    this.selectorEl.innerHTML = '';
    for (const [cat, items] of groups.entries()) {
      const og = document.createElement('optgroup');
      og.label = `${cat} (${items.length})`;
      for (const item of items) {
        const opt = document.createElement('option');
        opt.value = item.id;
        opt.textContent = item.id;
        og.appendChild(opt);
      }
      this.selectorEl.appendChild(og);
    }
  }

  _readInitialUrlParams() {
    const params = new URLSearchParams(window.location.search);
    const reqId = params.get('asset');
    const reqActive = params.get('active');
    const found = SILICON_ASSET_CATALOG.find((a) => a.id === reqId);
    if (found) this.currentItem = found;
    if (reqActive === '0' || reqActive === 'false') this.isActivePreset = false;
  }

  _syncUrl() {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('asset', this.currentItem.id);
      url.searchParams.set('active', this.isActivePreset ? '1' : '0');
      window.history.replaceState({}, '', url);
    } catch {
      // Ignore file:// history restrictions if any
    }
  }

  async _initPixiApp() {
    this.pixiApp = new PIXI.Application();
    const width = Math.max(360, this.pixiWrapEl.clientWidth || 460);
    const height = 168;
    await this.pixiApp.init({
      width,
      height,
      backgroundColor: SILICON_THEME.bgDeep,
      antialias: true,
      resolution: Math.max(window.devicePixelRatio || 1, 3),
      autoDensity: true,
      roundPixels: true,
    });
    this.pixiWrapEl.innerHTML = '';
    this.pixiWrapEl.appendChild(this.pixiApp.canvas);

    this.pixiApp.ticker.add((ticker) => {
      if (!this.isPlaying || !this.liveAsset) return;
      const dt = Math.min(0.05, ticker.deltaMS / 1000);
      this.elapsed += dt;
      this.liveAsset.tick?.(dt, this.elapsed);
    });
  }

  _bindEvents() {
    this.selectorEl.addEventListener('change', () => {
      this.loadAsset(this.selectorEl.value, this.isActivePreset);
    });

    document.getElementById('btn-prev-asset').addEventListener('click', () => {
      const idx = SILICON_ASSET_CATALOG.findIndex((a) => a.id === this.currentItem.id);
      const prev = SILICON_ASSET_CATALOG[(idx - 1 + SILICON_ASSET_CATALOG.length) % SILICON_ASSET_CATALOG.length];
      this.loadAsset(prev.id, this.isActivePreset);
    });

    document.getElementById('btn-next-asset').addEventListener('click', () => {
      const idx = SILICON_ASSET_CATALOG.findIndex((a) => a.id === this.currentItem.id);
      const next = SILICON_ASSET_CATALOG[(idx + 1) % SILICON_ASSET_CATALOG.length];
      this.loadAsset(next.id, this.isActivePreset);
    });

    const toggleActiveBtn = document.getElementById('btn-toggle-active');
    toggleActiveBtn.addEventListener('click', () => {
      this.isActivePreset = !this.isActivePreset;
      toggleActiveBtn.textContent = this.isActivePreset ? 'Active State' : 'Idle State';
      this.loadAsset(this.currentItem.id, this.isActivePreset);
    });

    const togglePlayBtn = document.getElementById('btn-toggle-play');
    togglePlayBtn.addEventListener('click', () => {
      this.isPlaying = !this.isPlaying;
      togglePlayBtn.textContent = this.isPlaying ? '⏸ Pause Ticker' : '▶ Resume Ticker';
    });

    document.getElementById('btn-capture-frame').addEventListener('click', () => {
      this.refreshSvgExport();
    });

    document.getElementById('btn-apply-state').addEventListener('click', () => {
      this._applyStateFromEditor();
    });

    document.getElementById('btn-reset-state').addEventListener('click', () => {
      this.isActivePreset = true;
      toggleActiveBtn.textContent = 'Active State';
      this.loadAsset(this.currentItem.id, true);
    });

    // Zoom buttons
    document.querySelectorAll('.zoom-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.zoom-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.svgZoom = Number(btn.dataset.zoom) || 2;
        this._renderSvgPreview();
      });
    });

    this.chkBg.addEventListener('change', () => this.refreshSvgExport());
    this.selPad.addEventListener('change', () => this.refreshSvgExport());
    this.chkTight.addEventListener('change', () => this._updateSelectedShapePanel());

    // JS export tabs
    document.querySelectorAll('.js-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.js-tab').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.activeJsTab = btn.dataset.jstab;
        this._renderJsCode();
      });
    });

    // SVG export view tabs (Shape Layers vs Entire SVG Markup)
    const layersPanel = document.getElementById('svg-layers-panel');
    const entirePanel = document.getElementById('svg-entire-panel');
    document.querySelectorAll('.svg-view-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.svg-view-tab').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const tab = btn.dataset.svgtab;
        layersPanel.classList.toggle('hidden', tab !== 'layers');
        entirePanel.classList.toggle('hidden', tab !== 'entire');
      });
    });

    // Layer toolbar
    this.layerFilterEl.addEventListener('input', () => this._renderLayerTree());
    document.getElementById('btn-expand-all').addEventListener('click', () => {
      this.collapsedGroupIds.clear();
      this._renderLayerTree();
    });
    document.getElementById('btn-collapse-all').addEventListener('click', () => {
      (this.svgModel?.layers || []).forEach((l) => {
        if (l.children?.length) this.collapsedGroupIds.add(l.id);
      });
      this._renderLayerTree();
    });
    document.getElementById('btn-show-all-layers').addEventListener('click', () => {
      this.hiddenLayerIds.clear();
      this._renderLayerTree();
      this._renderSvgPreview();
    });

    // Copy & Download buttons
    const copyJsHandler = (btn) => copyText(this.jsCodeEl.textContent, btn);
    document.getElementById('btn-copy-js').addEventListener('click', (e) => copyJsHandler(e.currentTarget));
    document.getElementById('btn-copy-js-quick').addEventListener('click', (e) => copyJsHandler(e.currentTarget));

    const copySvgHandler = (btn) => {
      if (this.svgModel?.svg) copyText(this.svgModel.svg, btn);
    };
    document.getElementById('btn-copy-entire-svg').addEventListener('click', (e) => copySvgHandler(e.currentTarget));
    document.getElementById('btn-copy-svg-quick').addEventListener('click', (e) => copySvgHandler(e.currentTarget));

    document.getElementById('btn-download-js').addEventListener('click', () => {
      downloadFile(`${this.currentItem.id}.js`, this.jsCodeEl.textContent, 'application/javascript;charset=utf-8');
    });
    document.getElementById('btn-download-svg').addEventListener('click', () => {
      if (this.svgModel?.svg) {
        downloadFile(`${this.currentItem.id}.svg`, this.svgModel.svg, 'image/svg+xml;charset=utf-8');
      }
    });

    this.btnCopySelSvg.addEventListener('click', (e) => {
      const layer = this._findLayerById(this.selectedLayerId);
      if (!layer) return;
      const code = this.chkTight.checked ? layer.tightSvg : layer.standaloneSvg;
      copyText(code, e.currentTarget);
    });
    this.btnCopySelTag.addEventListener('click', (e) => {
      const layer = this._findLayerById(this.selectedLayerId);
      if (!layer) return;
      copyText(layer.markup, e.currentTarget);
    });
  }

  loadAsset(assetId, useDemoState = true) {
    const item = SILICON_ASSET_CATALOG.find((a) => a.id === assetId) || SILICON_ASSET_CATALOG[0];
    this.currentItem = item;
    this.selectorEl.value = item.id;
    this.isActivePreset = useDemoState;
    this.selectedLayerId = null;
    this.hoveredLayerId = null;
    this.hiddenLayerIds.clear();
    this.collapsedGroupIds.clear();

    const def = ASSET_DEFINITIONS[item.id];
    const initialState = useDemoState ? { ...item.demoState } : {};
    this.currentState = initialState;
    this.stateEditorEl.value = JSON.stringify(initialState, null, 2);
    this.stateErrorEl.textContent = '';

    document.getElementById('btn-toggle-active').textContent = useDemoState ? 'Active State' : 'Idle State';
    document.getElementById('insp-subtitle').textContent = `${item.id} — ${item.desc}`;
    document.getElementById('meta-category').textContent = item.category.toUpperCase();
    document.getElementById('meta-domain').textContent = def?.domain || 'SILICON';
    const inPorts = def?.ports?.in?.length ? def.ports.in.join(', ') : 'none';
    const outPorts = def?.ports?.out?.length ? def.ports.out.join(', ') : 'none';
    document.getElementById('meta-ports').textContent = `IN:[${inPorts}] → OUT:[${outPorts}]`;
    document.getElementById('meta-significance').textContent = def?.significance || item.desc;
    document.title = `${item.id} — Silicon Asset Inspector (JS & SVG)`;

    this._syncUrl();
    this._mountPixiAsset();
    this.refreshJsExport();
    this.refreshSvgExport();
  }

  _applyStateFromEditor() {
    try {
      const parsed = JSON.parse(this.stateEditorEl.value || '{}');
      this.currentState = parsed;
      this.stateErrorEl.textContent = '';
      this._mountPixiAsset();
      this.refreshJsExport();
      this.refreshSvgExport();
    } catch (err) {
      this.stateErrorEl.textContent = `Invalid JSON: ${err.message}`;
    }
  }

  _mountPixiAsset() {
    if (!this.pixiApp) return;
    this.pixiApp.stage.removeChildren();
    const asset = this.currentItem.factory();
    asset.updateState?.(this.currentState);
    asset.tick?.(0.016, this.elapsed);

    const b = asset.getLocalBounds();
    const w = this.pixiApp.screen.width;
    const h = this.pixiApp.screen.height;
    const scale = Math.min((w - 40) / Math.max(b.width, 1), (h - 28) / Math.max(b.height, 1), 1.85);
    asset.scale.set(scale);
    asset.position.set(
      (w - b.width * scale) / 2 - b.x * scale,
      (h - b.height * scale) / 2 - b.y * scale,
    );
    this.pixiApp.stage.addChild(asset);
    this.liveAsset = asset;
    this.pixiDimsEl.textContent = `${Math.round(b.width)} × ${Math.round(b.height)} px (scale ${scale.toFixed(2)}x)`;
  }

  refreshJsExport() {
    const def = ASSET_DEFINITIONS[this.currentItem.id];
    this.jsBundle = buildJsExportBundle(this.currentItem, def, this.currentState);
    this._renderJsCode();
  }

  _renderJsCode() {
    if (!this.jsBundle) return;
    if (this.activeJsTab === 'svgapi') {
      this.jsCodeEl.textContent = this.jsBundle.svgApiSnippet;
    } else if (this.activeJsTab === 'contract') {
      this.jsCodeEl.textContent = this.jsBundle.contractSnippet;
    } else {
      this.jsCodeEl.textContent = this.jsBundle.usageSnippet;
    }
  }

  refreshSvgExport() {
    try {
      const target = this.liveAsset || this.currentItem.factory();
      if (!this.liveAsset) {
        target.updateState?.(this.currentState);
        target.tick?.(0.016, this.elapsed);
      }
      const padding = Number(this.selPad.value) || 0;
      const background = this.chkBg.checked ? '#070b12' : null;
      this.svgModel = exportAssetToSvg(target, {
        assetId: this.currentItem.id,
        padding,
        background,
      });

      this.entireSvgEl.textContent = this.svgModel.svg;
      this.svgStatsEl.textContent =
        `${this.svgModel.width}×${this.svgModel.height} | viewBox="${this.svgModel.viewBox}" | ${this.svgModel.stats.layerCount} layers · ${this.svgModel.stats.shapeCount} shapes · ${this.svgModel.stats.textCount} text`;

      this._renderSvgPreview();
      this._renderLayerTree();
      this._updateSelectedShapePanel();
    } catch (err) {
      console.error('[Inspector] SVG export failed:', err);
      this.entireSvgEl.textContent = `// SVG Export Error: ${err.message}`;
    }
  }

  _renderSvgPreview() {
    if (!this.svgModel) return;
    this.svgStageEl.innerHTML = this.svgModel.svg;
    const svgEl = this.svgStageEl.querySelector('svg');
    if (!svgEl) return;

    svgEl.style.width = `${Math.round(this.svgModel.width * this.svgZoom)}px`;
    svgEl.style.height = `${Math.round(this.svgModel.height * this.svgZoom)}px`;

    // Hide toggled-off layers in preview
    for (const hiddenId of this.hiddenLayerIds) {
      const el = svgEl.querySelector(`[id="${CSS.escape(hiddenId)}"]`);
      if (el) el.style.display = 'none';
    }

    // Draw interactive highlight bounding box if hovered or selected
    const focusId = this.hoveredLayerId || this.selectedLayerId;
    if (focusId) {
      const layer = this._findLayerById(focusId);
      if (layer?.bounds) {
        const { minX, minY, width, height } = layer.bounds;
        const pad = 1.5;
        const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        rect.setAttribute('x', String(minX - pad));
        rect.setAttribute('y', String(minY - pad));
        rect.setAttribute('width', String(width + pad * 2));
        rect.setAttribute('height', String(height + pad * 2));
        rect.setAttribute('fill', 'rgba(34, 211, 238, 0.10)');
        rect.setAttribute('stroke', '#22d3ee');
        rect.setAttribute('stroke-width', '1.2');
        rect.setAttribute('stroke-dasharray', '3 2');
        rect.setAttribute('pointer-events', 'none');
        svgEl.appendChild(rect);
      }
    }
  }

  _findLayerById(id, nodes = this.svgModel?.layers || []) {
    if (!id) return null;
    for (const node of nodes) {
      if (node.id === id) return node;
      if (node.children?.length) {
        const hit = this._findLayerById(id, node.children);
        if (hit) return hit;
      }
    }
    return null;
  }

  _renderLayerTree() {
    if (!this.svgModel) return;
    const query = (this.layerFilterEl.value || '').trim().toLowerCase();
    this.layerTreeEl.innerHTML = '';

    const matchesFilter = (node) => {
      if (!query) return true;
      const hay = `${node.name} ${node.tagName} ${node.id} ${node.summary}`.toLowerCase();
      if (hay.includes(query)) return true;
      return (node.children || []).some(matchesFilter);
    };

    const createRow = (node, isGroup) => {
      const row = document.createElement('div');
      row.className = 'layer-row';
      if (this.selectedLayerId === node.id) row.classList.add('selected');
      if (this.hiddenLayerIds.has(node.id)) row.classList.add('dimmed');

      const left = document.createElement('div');
      left.className = 'layer-row-left';

      if (isGroup && node.children?.length) {
        const caret = document.createElement('button');
        caret.className = 'layer-caret';
        caret.textContent = this.collapsedGroupIds.has(node.id) ? '▸' : '▾';
        caret.title = 'Expand / Collapse';
        caret.addEventListener('click', (e) => {
          e.stopPropagation();
          if (this.collapsedGroupIds.has(node.id)) this.collapsedGroupIds.delete(node.id);
          else this.collapsedGroupIds.add(node.id);
          this._renderLayerTree();
        });
        left.appendChild(caret);
      }

      const visBtn = document.createElement('button');
      visBtn.className = 'layer-vis-btn';
      const isHidden = this.hiddenLayerIds.has(node.id);
      visBtn.textContent = isHidden ? '◌' : '👁';
      visBtn.title = isHidden ? 'Show layer in preview' : 'Hide layer in preview';
      visBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.hiddenLayerIds.has(node.id)) this.hiddenLayerIds.delete(node.id);
        else this.hiddenLayerIds.add(node.id);
        this._renderLayerTree();
        this._renderSvgPreview();
      });
      left.appendChild(visBtn);

      if (!isGroup) {
        const swatch = document.createElement('span');
        swatch.className = 'layer-swatch';
        swatch.style.background = node.fill || 'transparent';
        if (node.stroke) swatch.style.border = `2px solid ${node.stroke}`;
        left.appendChild(swatch);
      }

      const tag = document.createElement('span');
      tag.className = `layer-tag ${node.kind}`;
      tag.textContent = `<${node.tagName}>`;

      const name = document.createElement('span');
      name.className = 'layer-name';
      name.textContent = node.name;
      name.title = `${node.id} (${node.summary})`;

      const sub = document.createElement('span');
      sub.className = 'layer-sub';
      sub.textContent = node.summary;

      left.append(tag, name, sub);

      const actions = document.createElement('div');
      actions.className = 'layer-row-actions';

      const copySvgBtn = document.createElement('button');
      copySvgBtn.className = 'mini-btn primary';
      copySvgBtn.textContent = 'Copy SVG';
      copySvgBtn.title = `Copy <svg> containing only ${node.name}`;
      copySvgBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const code = this.chkTight.checked ? node.tightSvg : node.standaloneSvg;
        copyText(code, copySvgBtn);
      });

      const copyTagBtn = document.createElement('button');
      copyTagBtn.className = 'mini-btn';
      copyTagBtn.textContent = isGroup ? '<g>' : 'Tag';
      copyTagBtn.title = `Copy raw <${node.tagName}> SVG element`;
      copyTagBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        copyText(node.markup, copyTagBtn);
      });

      actions.append(copySvgBtn, copyTagBtn);
      row.append(left, actions);

      row.addEventListener('mouseenter', () => {
        this.hoveredLayerId = node.id;
        this._renderSvgPreview();
        this._updateHighlightBanner(node);
      });
      row.addEventListener('mouseleave', () => {
        if (this.hoveredLayerId === node.id) {
          this.hoveredLayerId = null;
          this._renderSvgPreview();
          this._updateHighlightBanner(this._findLayerById(this.selectedLayerId));
        }
      });
      row.addEventListener('click', () => {
        this.selectedLayerId = node.id;
        this._renderLayerTree();
        this._renderSvgPreview();
        this._updateSelectedShapePanel();
        this._updateHighlightBanner(node);
      });

      return row;
    };

    for (const layer of this.svgModel.layers) {
      if (!matchesFilter(layer)) continue;

      if (layer.children?.length) {
        const block = document.createElement('div');
        block.className = 'layer-group-block';
        block.appendChild(createRow(layer, true));

        const childBox = document.createElement('div');
        childBox.className = `layer-children ${this.collapsedGroupIds.has(layer.id) && !query ? 'collapsed' : ''}`;
        for (const child of layer.children) {
          if (!matchesFilter(child)) continue;
          if (child.children?.length) {
            // Nested container group inside symbol-schematic
            const nestedBlock = document.createElement('div');
            nestedBlock.className = 'layer-group-block';
            nestedBlock.appendChild(createRow(child, true));
            const nestedChildren = document.createElement('div');
            nestedChildren.className = `layer-children ${this.collapsedGroupIds.has(child.id) && !query ? 'collapsed' : ''}`;
            for (const leaf of child.children) {
              if (!matchesFilter(leaf)) continue;
              nestedChildren.appendChild(createRow(leaf, false));
            }
            nestedBlock.appendChild(nestedChildren);
            childBox.appendChild(nestedBlock);
          } else {
            childBox.appendChild(createRow(child, false));
          }
        }
        block.appendChild(childBox);
        this.layerTreeEl.appendChild(block);
      } else {
        this.layerTreeEl.appendChild(createRow(layer, false));
      }
    }
  }

  _updateHighlightBanner(node) {
    if (!node) {
      this.highlightInfoEl.textContent = 'Hover or click any shape layer on the right to inspect its geometry and bounding box.';
      return;
    }
    const b = node.bounds;
    this.highlightInfoEl.textContent =
      `[${node.tagName}] ${node.name} | box: (${Math.round(b.minX)}, ${Math.round(b.minY)}) ${Math.round(b.width)}×${Math.round(b.height)} | fill: ${node.fill || 'none'} | stroke: ${node.stroke || 'none'}`;
  }

  _updateSelectedShapePanel() {
    const layer = this._findLayerById(this.selectedLayerId);
    if (!layer) {
      this.selShapeTitleEl.textContent = 'Selected Shape / Layer SVG';
      this.selShapeCodeEl.textContent = '// Click any layer group or shape row above to inspect its SVG snippet.';
      this.btnCopySelSvg.disabled = true;
      this.btnCopySelTag.disabled = true;
      return;
    }
    this.selShapeTitleEl.textContent = `Selected: ${layer.name} (<${layer.tagName}>)`;
    this.selShapeCodeEl.textContent = this.chkTight.checked ? layer.tightSvg : layer.standaloneSvg;
    this.btnCopySelSvg.disabled = false;
    this.btnCopySelTag.disabled = false;
  }
}

const studio = new AssetInspectorStudio();
studio.init().catch((err) => {
  console.error('[Silicon Asset Inspector] Init failed:', err);
  const el = document.getElementById('insp-subtitle');
  if (el) el.textContent = `Initialization error: ${err?.message || err}`;
});
