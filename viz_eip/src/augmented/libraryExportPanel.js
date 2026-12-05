/**
 * @fileoverview Interactive JS & Layered SVG Export Workbench for `viz_eip/library.html`.
 * Renders live vector SVG previews, interactive bounding-box highlights,
 * JS-level usage/API exports, and SVG-level (Entire + Shape Layer) copy controls.
 */

import { buildVizJsExportBundle, exportVizAssetToSvg } from './svgExporter.js';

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
    console.error('[viz_eip Exporter] Clipboard copy failed:', err);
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
    console.error('[viz_eip Exporter] File download failed:', err);
  }
}

export class LibraryExportPanel {
  /**
   * @param {HTMLElement} containerEl
   * @param {() => { tab: string, id: string, label: string, container: any, specNode: any, packetMeta: any, themeName: string, themeBgHex: string, fullSceneContainer: any }} getContext
   */
  constructor(containerEl, getContext) {
    this.containerEl = containerEl;
    this.getContext = getContext;

    this.scope = 'asset'; // 'asset' | 'scene'
    this.svgZoom = 1.4;
    this.includeBg = true;
    this.padding = 8;
    this.tightCrop = false;
    this.activeJsTab = 'usage';
    this.activeSvgTab = 'layers';
    this.selectedLayerId = null;
    this.hoveredLayerId = null;
    this.hiddenLayerIds = new Set();
    this.collapsedGroupIds = new Set();
    this.layerFilter = '';

    this.svgModel = null;
    this.jsBundle = null;
  }

  render() {
    this.containerEl.innerHTML = `
      <div class="exp-workbench">
        <div class="exp-row">
          <select id="exp-scope" class="exp-select" title="Extraction Target">
            <option value="asset" ${this.scope === 'asset' ? 'selected' : ''}>Selected Component Only</option>
            <option value="scene" ${this.scope === 'scene' ? 'selected' : ''}>Full Sandbox Topology</option>
          </select>
          <button id="exp-sync-frame" class="exp-btn primary" title="Capture live animated state">⟳ Sync Frame</button>
        </div>

        <div class="exp-row exp-options-row">
          <label class="exp-check"><input id="exp-bg" type="checkbox" ${this.includeBg ? 'checked' : ''} /><span>Backdrop</span></label>
          <select id="exp-pad" class="exp-mini-select">
            <option value="0" ${this.padding === 0 ? 'selected' : ''}>Pad 0</option>
            <option value="8" ${this.padding === 8 ? 'selected' : ''}>Pad 8</option>
            <option value="16" ${this.padding === 16 ? 'selected' : ''}>Pad 16</option>
          </select>
          <div class="exp-zoom-group">
            <button class="exp-btn zoom-btn ${this.svgZoom === 1 ? 'active' : ''}" data-zoom="1">1x</button>
            <button class="exp-btn zoom-btn ${this.svgZoom === 1.4 ? 'active' : ''}" data-zoom="1.4">1.4x</button>
            <button class="exp-btn zoom-btn ${this.svgZoom === 2 ? 'active' : ''}" data-zoom="2">2x</button>
          </div>
        </div>

        <div class="exp-card">
          <div class="exp-card-head">
            <span class="meta-label">LIVE VECTOR SVG PREVIEW</span>
            <span id="exp-svg-stats" class="exp-mono-meta">--</span>
          </div>
          <div id="exp-svg-viewport" class="exp-svg-viewport">
            <div id="exp-svg-stage" class="exp-svg-stage"></div>
          </div>
          <div id="exp-highlight-bar" class="exp-highlight-bar">Hover or click any shape layer below to highlight its bounds.</div>
        </div>

        <div class="exp-card">
          <div class="exp-card-head">
            <span class="meta-label">JS LEVEL EXPORT</span>
            <div class="exp-btn-row">
              <button id="exp-copy-js" class="exp-btn primary">Copy JS</button>
              <button id="exp-dl-js" class="exp-btn">.js</button>
            </div>
          </div>
          <div class="exp-btn-row">
            <button class="exp-btn js-tab ${this.activeJsTab === 'usage' ? 'active' : ''}" data-jstab="usage">PixiJS Usage</button>
            <button class="exp-btn js-tab ${this.activeJsTab === 'svgapi' ? 'active' : ''}" data-jstab="svgapi">SVG API (JS)</button>
            <button class="exp-btn js-tab ${this.activeJsTab === 'spec' ? 'active' : ''}" data-jstab="spec">Spec JSON</button>
          </div>
          <pre id="exp-js-code" class="json-box exp-code-box"></pre>
        </div>

        <div class="exp-card">
          <div class="exp-card-head">
            <span class="meta-label">SVG LEVEL EXPORT (ELEMENT &amp; SHAPE LAYERS)</span>
            <div class="exp-btn-row">
              <button id="exp-copy-svg" class="exp-btn primary">Copy Entire SVG</button>
              <button id="exp-dl-svg" class="exp-btn">.svg</button>
            </div>
          </div>
          <div class="exp-row exp-options-row">
            <div class="exp-btn-row">
              <button class="exp-btn svg-tab ${this.activeSvgTab === 'layers' ? 'active' : ''}" data-svgtab="layers">Shape Layers</button>
              <button class="exp-btn svg-tab ${this.activeSvgTab === 'entire' ? 'active' : ''}" data-svgtab="entire">Entire SVG</button>
            </div>
            <label class="exp-check" title="Crop layer SVG tightly around that shape instead of keeping asset-aligned viewBox">
              <input id="exp-tight-crop" type="checkbox" ${this.tightCrop ? 'checked' : ''} />
              <span>Tight-crop layer</span>
            </label>
          </div>

          <div id="exp-layers-panel" class="${this.activeSvgTab === 'layers' ? '' : 'hidden'}">
            <div class="exp-row" style="margin-bottom:6px">
              <input id="exp-layer-filter" class="exp-search" type="search" placeholder="Filter layers/tags (rect, circle, text...)" value="${this.layerFilter}" />
              <button id="exp-expand-all" class="exp-btn" title="Expand all groups">+</button>
              <button id="exp-collapse-all" class="exp-btn" title="Collapse all groups">-</button>
              <button id="exp-show-all" class="exp-btn" title="Show all hidden layers">All</button>
            </div>
            <div id="exp-layer-tree" class="exp-layer-tree"></div>
            <div class="exp-selected-box">
              <div class="exp-card-head">
                <span id="exp-sel-title" class="meta-label">SELECTED LAYER / SHAPE</span>
                <div class="exp-btn-row">
                  <button id="exp-copy-sel-svg" class="exp-btn primary" disabled>Copy SVG</button>
                  <button id="exp-copy-sel-tag" class="exp-btn" disabled>Copy Tag</button>
                </div>
              </div>
              <pre id="exp-sel-code" class="json-box exp-mini-code">// Click any layer group or shape row above.</pre>
            </div>
          </div>

          <div id="exp-entire-panel" class="${this.activeSvgTab === 'entire' ? '' : 'hidden'}">
            <pre id="exp-entire-svg-code" class="json-box exp-full-code"></pre>
          </div>
        </div>
      </div>
    `;

    this._bindEvents();
    this.refresh(true);
  }

  _bindEvents() {
    this.containerEl.querySelector('#exp-scope')?.addEventListener('change', (e) => {
      this.scope = e.target.value;
      this.refresh(true);
    });
    this.containerEl.querySelector('#exp-sync-frame')?.addEventListener('click', () => this.refresh(false));
    this.containerEl.querySelector('#exp-bg')?.addEventListener('change', (e) => {
      this.includeBg = e.target.checked;
      this.refresh(false);
    });
    this.containerEl.querySelector('#exp-pad')?.addEventListener('change', (e) => {
      this.padding = Number(e.target.value) || 0;
      this.refresh(false);
    });
    this.containerEl.querySelector('#exp-tight-crop')?.addEventListener('change', (e) => {
      this.tightCrop = e.target.checked;
      this._updateSelectedPanel();
    });

    this.containerEl.querySelectorAll('.zoom-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.containerEl.querySelectorAll('.zoom-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.svgZoom = Number(btn.dataset.zoom) || 1.4;
        this._renderSvgPreview();
      });
    });

    this.containerEl.querySelectorAll('.js-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.containerEl.querySelectorAll('.js-tab').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.activeJsTab = btn.dataset.jstab;
        this._renderJsCode();
      });
    });

    this.containerEl.querySelectorAll('.svg-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.containerEl.querySelectorAll('.svg-tab').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.activeSvgTab = btn.dataset.svgtab;
        this.containerEl.querySelector('#exp-layers-panel')?.classList.toggle('hidden', this.activeSvgTab !== 'layers');
        this.containerEl.querySelector('#exp-entire-panel')?.classList.toggle('hidden', this.activeSvgTab !== 'entire');
      });
    });

    this.containerEl.querySelector('#exp-layer-filter')?.addEventListener('input', (e) => {
      this.layerFilter = e.target.value;
      this._renderLayerTree();
    });
    this.containerEl.querySelector('#exp-expand-all')?.addEventListener('click', () => {
      this.collapsedGroupIds.clear();
      this._renderLayerTree();
    });
    this.containerEl.querySelector('#exp-collapse-all')?.addEventListener('click', () => {
      (this.svgModel?.layers || []).forEach((l) => {
        if (l.children?.length) this.collapsedGroupIds.add(l.id);
      });
      this._renderLayerTree();
    });
    this.containerEl.querySelector('#exp-show-all')?.addEventListener('click', () => {
      this.hiddenLayerIds.clear();
      this._renderLayerTree();
      this._renderSvgPreview();
    });

    this.containerEl.querySelector('#exp-copy-js')?.addEventListener('click', (e) => {
      const code = this.containerEl.querySelector('#exp-js-code')?.textContent || '';
      copyText(code, e.currentTarget);
    });
    this.containerEl.querySelector('#exp-dl-js')?.addEventListener('click', () => {
      const ctx = this.getContext();
      const code = this.containerEl.querySelector('#exp-js-code')?.textContent || '';
      downloadFile(`${ctx.id}.js`, code, 'application/javascript;charset=utf-8');
    });

    this.containerEl.querySelector('#exp-copy-svg')?.addEventListener('click', (e) => {
      if (this.svgModel?.svg) copyText(this.svgModel.svg, e.currentTarget);
    });
    this.containerEl.querySelector('#exp-dl-svg')?.addEventListener('click', () => {
      const ctx = this.getContext();
      if (this.svgModel?.svg) downloadFile(`${ctx.id}.svg`, this.svgModel.svg, 'image/svg+xml;charset=utf-8');
    });

    this.containerEl.querySelector('#exp-copy-sel-svg')?.addEventListener('click', (e) => {
      const layer = this._findLayerById(this.selectedLayerId);
      if (!layer) return;
      copyText(this.tightCrop ? layer.tightSvg : layer.standaloneSvg, e.currentTarget);
    });
    this.containerEl.querySelector('#exp-copy-sel-tag')?.addEventListener('click', (e) => {
      const layer = this._findLayerById(this.selectedLayerId);
      if (!layer) return;
      copyText(layer.markup, e.currentTarget);
    });
  }

  refresh(resetSelection = false) {
    try {
      const ctx = this.getContext();
      if (resetSelection) {
        this.selectedLayerId = null;
        this.hoveredLayerId = null;
        this.hiddenLayerIds.clear();
        this.collapsedGroupIds.clear();
      }

      this.jsBundle = buildVizJsExportBundle(ctx);
      this._renderJsCode();

      const targetContainer = this.scope === 'scene' && ctx.fullSceneContainer
        ? ctx.fullSceneContainer
        : ctx.container;

      if (!targetContainer) {
        this.svgModel = null;
        return;
      }

      this.svgModel = exportVizAssetToSvg(targetContainer, {
        assetId: this.scope === 'scene' ? `${ctx.id}-topology` : ctx.id,
        padding: this.padding,
        background: this.includeBg ? ctx.themeBgHex : null,
      });

      const statsEl = this.containerEl.querySelector('#exp-svg-stats');
      if (statsEl) {
        statsEl.textContent =
          `${this.svgModel.width}×${this.svgModel.height} · ${this.svgModel.stats.layerCount} layers · ${this.svgModel.stats.shapeCount} shapes · ${this.svgModel.stats.textCount} text`;
      }
      const entireEl = this.containerEl.querySelector('#exp-entire-svg-code');
      if (entireEl) entireEl.textContent = this.svgModel.svg;

      this._renderSvgPreview();
      this._renderLayerTree();
      this._updateSelectedPanel();
    } catch (err) {
      console.error('[viz_eip LibraryExportPanel] Refresh failed:', err);
    }
  }

  _renderJsCode() {
    const el = this.containerEl.querySelector('#exp-js-code');
    if (!el || !this.jsBundle) return;
    if (this.activeJsTab === 'svgapi') el.textContent = this.jsBundle.svgApiSnippet;
    else if (this.activeJsTab === 'spec') el.textContent = this.jsBundle.specJson;
    else el.textContent = this.jsBundle.usageSnippet;
  }

  _renderSvgPreview() {
    const stageEl = this.containerEl.querySelector('#exp-svg-stage');
    if (!stageEl || !this.svgModel) return;
    stageEl.innerHTML = this.svgModel.svg;
    const svgEl = stageEl.querySelector('svg');
    if (!svgEl) return;

    svgEl.style.width = `${Math.round(this.svgModel.width * this.svgZoom)}px`;
    svgEl.style.height = `${Math.round(this.svgModel.height * this.svgZoom)}px`;

    for (const hiddenId of this.hiddenLayerIds) {
      const el = svgEl.querySelector(`[id="${CSS.escape(hiddenId)}"]`);
      if (el) el.style.display = 'none';
    }

    const focusId = this.hoveredLayerId || this.selectedLayerId;
    if (focusId) {
      const layer = this._findLayerById(focusId);
      if (layer?.bounds) {
        const { minX, minY, width, height } = layer.bounds;
        const pad = 2;
        const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        rect.setAttribute('x', String(minX - pad));
        rect.setAttribute('y', String(minY - pad));
        rect.setAttribute('width', String(width + pad * 2));
        rect.setAttribute('height', String(height + pad * 2));
        rect.setAttribute('fill', 'rgba(56, 189, 248, 0.12)');
        rect.setAttribute('stroke', '#38bdf8');
        rect.setAttribute('stroke-width', '1.4');
        rect.setAttribute('stroke-dasharray', '3 2');
        rect.setAttribute('pointer-events', 'none');
        svgEl.appendChild(rect);
      }
    }
  }

  _findLayerById(id, nodes = this.svgModel?.layers || []) {
    if (!id) return null;
    for (const n of nodes) {
      if (n.id === id) return n;
      if (n.children?.length) {
        const hit = this._findLayerById(id, n.children);
        if (hit) return hit;
      }
    }
    return null;
  }

  _renderLayerTree() {
    const treeEl = this.containerEl.querySelector('#exp-layer-tree');
    if (!treeEl || !this.svgModel) return;
    treeEl.innerHTML = '';

    const q = (this.layerFilter || '').trim().toLowerCase();
    const matches = (node) => {
      if (!q) return true;
      const hay = `${node.name} ${node.tagName} ${node.id} ${node.summary}`.toLowerCase();
      if (hay.includes(q)) return true;
      return (node.children || []).some(matches);
    };

    const makeRow = (node, isGroup) => {
      const row = document.createElement('div');
      row.className = 'exp-layer-row';
      if (this.selectedLayerId === node.id) row.classList.add('selected');
      if (this.hiddenLayerIds.has(node.id)) row.classList.add('dimmed');

      const left = document.createElement('div');
      left.className = 'exp-layer-left';

      if (isGroup && node.children?.length) {
        const caret = document.createElement('button');
        caret.className = 'exp-caret';
        caret.textContent = this.collapsedGroupIds.has(node.id) ? '▸' : '▾';
        caret.addEventListener('click', (e) => {
          e.stopPropagation();
          if (this.collapsedGroupIds.has(node.id)) this.collapsedGroupIds.delete(node.id);
          else this.collapsedGroupIds.add(node.id);
          this._renderLayerTree();
        });
        left.appendChild(caret);
      }

      const vis = document.createElement('button');
      vis.className = 'exp-vis';
      vis.textContent = this.hiddenLayerIds.has(node.id) ? '◌' : '👁';
      vis.title = 'Toggle layer visibility in preview';
      vis.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.hiddenLayerIds.has(node.id)) this.hiddenLayerIds.delete(node.id);
        else this.hiddenLayerIds.add(node.id);
        this._renderLayerTree();
        this._renderSvgPreview();
      });
      left.appendChild(vis);

      if (!isGroup) {
        const swatch = document.createElement('span');
        swatch.className = 'exp-swatch';
        swatch.style.background = node.fill || 'transparent';
        if (node.stroke) swatch.style.border = `2px solid ${node.stroke}`;
        left.appendChild(swatch);
      }

      const tag = document.createElement('span');
      tag.className = `exp-tag ${node.kind}`;
      tag.textContent = `<${node.tagName}>`;

      const name = document.createElement('span');
      name.className = 'exp-layer-name';
      name.textContent = node.name;
      name.title = `${node.id} (${node.summary})`;

      left.append(tag, name);

      const actions = document.createElement('div');
      actions.className = 'exp-layer-actions';

      const btnSvg = document.createElement('button');
      btnSvg.className = 'exp-btn primary';
      btnSvg.textContent = 'Copy SVG';
      btnSvg.addEventListener('click', (e) => {
        e.stopPropagation();
        copyText(this.tightCrop ? node.tightSvg : node.standaloneSvg, btnSvg);
      });

      const btnTag = document.createElement('button');
      btnTag.className = 'exp-btn';
      btnTag.textContent = isGroup ? '<g>' : 'Tag';
      btnTag.addEventListener('click', (e) => {
        e.stopPropagation();
        copyText(node.markup, btnTag);
      });

      actions.append(btnSvg, btnTag);
      row.append(left, actions);

      row.addEventListener('mouseenter', () => {
        this.hoveredLayerId = node.id;
        this._renderSvgPreview();
        this._updateHighlightBar(node);
      });
      row.addEventListener('mouseleave', () => {
        if (this.hoveredLayerId === node.id) {
          this.hoveredLayerId = null;
          this._renderSvgPreview();
          this._updateHighlightBar(this._findLayerById(this.selectedLayerId));
        }
      });
      row.addEventListener('click', () => {
        this.selectedLayerId = node.id;
        this._renderLayerTree();
        this._renderSvgPreview();
        this._updateSelectedPanel();
        this._updateHighlightBar(node);
      });

      return row;
    };

    const renderBranch = (nodes, parentDom) => {
      for (const node of nodes) {
        if (!matches(node)) continue;
        if (node.children?.length) {
          const wrap = document.createElement('div');
          wrap.className = 'exp-group-block';
          wrap.appendChild(makeRow(node, true));
          const childDom = document.createElement('div');
          childDom.className = `exp-group-children ${this.collapsedGroupIds.has(node.id) && !q ? 'collapsed' : ''}`;
          renderBranch(node.children, childDom);
          wrap.appendChild(childDom);
          parentDom.appendChild(wrap);
        } else {
          parentDom.appendChild(makeRow(node, false));
        }
      }
    };

    renderBranch(this.svgModel.layers, treeEl);
  }

  _updateHighlightBar(node) {
    const bar = this.containerEl.querySelector('#exp-highlight-bar');
    if (!bar) return;
    if (!node) {
      bar.textContent = 'Hover or click any shape layer below to highlight its bounds.';
      return;
    }
    const b = node.bounds;
    bar.textContent = `[${node.tagName}] ${node.name} | (${Math.round(b.minX)},${Math.round(b.minY)}) ${Math.round(b.width)}×${Math.round(b.height)} | fill:${node.fill || 'none'} stroke:${node.stroke || 'none'}`;
  }

  _updateSelectedPanel() {
    const titleEl = this.containerEl.querySelector('#exp-sel-title');
    const codeEl = this.containerEl.querySelector('#exp-sel-code');
    const btnSvg = this.containerEl.querySelector('#exp-copy-sel-svg');
    const btnTag = this.containerEl.querySelector('#exp-copy-sel-tag');
    const layer = this._findLayerById(this.selectedLayerId);
    if (!layer) {
      if (titleEl) titleEl.textContent = 'SELECTED LAYER / SHAPE';
      if (codeEl) codeEl.textContent = '// Click any layer group or shape row above.';
      if (btnSvg) btnSvg.disabled = true;
      if (btnTag) btnTag.disabled = true;
      return;
    }
    if (titleEl) titleEl.textContent = `SELECTED: ${layer.name} (<${layer.tagName}>)`;
    if (codeEl) codeEl.textContent = this.tightCrop ? layer.tightSvg : layer.standaloneSvg;
    if (btnSvg) btnSvg.disabled = false;
    if (btnTag) btnTag.disabled = false;
  }
}
