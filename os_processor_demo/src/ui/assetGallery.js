import * as PIXI from 'pixi.js';
import { SILICON_ASSET_CATALOG, SILICON_THEME } from '../library/siliconAssets/index.js';

/**
 * Interactive 45-Asset Showcase Gallery.
 * Features a Live Animated Inspector powered by `app.ticker` at the top,
 * plus crisp 4x supersampled thumbnails across all 45 reusable assets.
 */
export class AssetGallery {
  constructor(modalEl, gridEl, filterEl, codeEl) {
    this.modalEl = modalEl;
    this.gridEl = gridEl;
    this.filterEl = filterEl;
    this.codeEl = codeEl;
    this.liveWrapEl = document.getElementById('gallery-live-stage');
    this.liveTitleEl = document.getElementById('gallery-live-title');
    this.liveToggleBtn = document.getElementById('gallery-live-toggle');
    this.liveOpenPageLink = document.getElementById('gallery-live-open-page');
    this._sharedApp = null;
    this._liveApp = null;
    this._liveInstance = null;
    this._liveItem = SILICON_ASSET_CATALOG[0];
    this._liveActive = true;
    this._elapsed = 0;
    this.rendered = false;
  }

  async open() {
    this.modalEl.classList.add('open');
    if (!this.rendered) {
      await this._ensureRenderers();
      this._renderCategoryFilters();
      this._renderGrid('All');
      this._mountLiveAsset(SILICON_ASSET_CATALOG[0]);
      this.rendered = true;
    }
  }

  close() {
    this.modalEl.classList.remove('open');
  }

  async _ensureRenderers() {
    if (!this._sharedApp) {
      this._sharedApp = new PIXI.Application();
      await this._sharedApp.init({
        width: 240,
        height: 112,
        backgroundColor: SILICON_THEME.bgDeep,
        antialias: true,
        resolution: 4,
        autoDensity: true,
        roundPixels: true,
      });
    }
    if (!this._liveApp && this.liveWrapEl) {
      this._liveApp = new PIXI.Application();
      await this._liveApp.init({
        width: 300,
        height: 118,
        backgroundColor: SILICON_THEME.bgDeep,
        antialias: true,
        resolution: Math.max(window.devicePixelRatio || 1, 3),
        autoDensity: true,
        roundPixels: true,
      });
      this.liveWrapEl.appendChild(this._liveApp.canvas);
      this._liveApp.ticker.add((ticker) => {
        this._elapsed += Math.min(0.05, ticker.deltaMS / 1000);
        this._liveInstance?.tick?.(ticker.deltaMS / 1000, this._elapsed);
      });

      this.liveToggleBtn?.addEventListener('click', () => {
        this._liveActive = !this._liveActive;
        this._liveInstance?.updateState?.(this._liveActive ? this._liveItem.demoState : {});
        if (this.liveOpenPageLink) {
          this.liveOpenPageLink.href = `./inspector.html?asset=${encodeURIComponent(this._liveItem.id)}&active=${this._liveActive ? '1' : '0'}`;
        }
      });
    }
  }

  _mountLiveAsset(item) {
    this._liveItem = item;
    this._liveActive = true;
    if (this.liveTitleEl) {
      this.liveTitleEl.textContent = `${item.id} (${item.category}) — Live Preview`;
    }
    if (this.liveOpenPageLink) {
      this.liveOpenPageLink.href = `./inspector.html?asset=${encodeURIComponent(item.id)}&active=1`;
    }
    if (this.codeEl) {
      this.codeEl.textContent =
`import { Application } from 'pixi.js';
import { create${item.id}, exportCatalogAssetToSvg } from './library/siliconAssets/index.js';

const asset = create${item.id}();
asset.updateState(${JSON.stringify(item.demoState)});
app.stage.addChild(asset);
const { svg } = exportCatalogAssetToSvg('${item.id}', ${JSON.stringify(item.demoState)});`;
    }
    if (!this._liveApp) return;

    this._liveApp.stage.removeChildren();
    const asset = item.factory();
    asset.updateState?.(item.demoState);
    const b = asset.getLocalBounds();
    const scale = Math.min(268 / Math.max(b.width, 1), 98 / Math.max(b.height, 1), 1.35);
    asset.scale.set(scale);
    asset.position.set(
      (300 - b.width * scale) / 2 - b.x * scale,
      (118 - b.height * scale) / 2 - b.y * scale,
    );
    this._liveApp.stage.addChild(asset);
    this._liveInstance = asset;
  }

  _snapshotAsset(item, active) {
    const app = this._sharedApp;
    app.stage.removeChildren();
    const asset = item.factory();
    asset.updateState?.(active ? item.demoState : {});
    asset.tick?.(0.016, 1.2);

    const b = asset.getLocalBounds();
    const scale = Math.min(216 / Math.max(b.width, 1), 92 / Math.max(b.height, 1), 1.4);
    asset.scale.set(scale);
    asset.position.set(
      (240 - b.width * scale) / 2 - b.x * scale,
      (112 - b.height * scale) / 2 - b.y * scale,
    );
    app.stage.addChild(asset);
    app.render();

    const extracted = app.renderer.extract.canvas({
      target: app.stage,
      frame: new PIXI.Rectangle(0, 0, 240, 112),
      resolution: 4,
      clearColor: SILICON_THEME.bgDeep,
      antialias: true,
    });
    const img = document.createElement('img');
    img.src = extracted.toDataURL();
    img.alt = item.id;
    img.style.width = '240px';
    img.style.height = '112px';
    img.style.display = 'block';
    return img;
  }

  _renderCategoryFilters() {
    const cats = ['All', ...new Set(SILICON_ASSET_CATALOG.map((a) => a.category))];
    this.filterEl.innerHTML = '';
    cats.forEach((cat, idx) => {
      const btn = document.createElement('button');
      btn.className = `cat-pill ${idx === 0 ? 'active' : ''}`;
      btn.textContent = cat;
      btn.addEventListener('click', () => {
        this.filterEl.querySelectorAll('.cat-pill').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this._renderGrid(cat);
      });
      this.filterEl.appendChild(btn);
    });
  }

  _renderGrid(category) {
    this.gridEl.innerHTML = '';
    const items = category === 'All'
      ? SILICON_ASSET_CATALOG
      : SILICON_ASSET_CATALOG.filter((a) => a.category === category);

    for (const item of items) {
      const card = document.createElement('div');
      card.className = 'asset-card';
      card.setAttribute('data-augmented-ui', 'tl-clip br-clip border');

      const preview = document.createElement('div');
      preview.className = 'asset-preview';
      let isDemo = true;
      preview.appendChild(this._snapshotAsset(item, isDemo));

      const meta = document.createElement('div');
      meta.className = 'asset-meta';
      meta.innerHTML = `
        <div class="asset-cat">${item.category}</div>
        <div class="asset-name">${item.id}</div>
        <div class="asset-desc">${item.desc}</div>
      `;

      const actions = document.createElement('div');
      actions.className = 'asset-actions';
      const toggleBtn = document.createElement('button');
      toggleBtn.className = 'mini-btn';
      toggleBtn.textContent = 'Toggle Active';

      const inspectLink = document.createElement('a');
      inspectLink.className = 'mini-btn primary';
      inspectLink.textContent = 'Inspect ↗';
      inspectLink.title = `Open ${item.id} in JS & SVG Export Inspector`;
      inspectLink.href = `./inspector.html?asset=${encodeURIComponent(item.id)}&active=1`;
      inspectLink.target = '_blank';
      inspectLink.rel = 'noopener noreferrer';
      actions.append(toggleBtn, inspectLink);

      card.append(preview, meta, actions);
      this.gridEl.appendChild(card);

      preview.title = 'Click to preview in top live banner';
      preview.addEventListener('click', () => {
        this._mountLiveAsset(item);
      });

      toggleBtn.addEventListener('click', () => {
        isDemo = !isDemo;
        preview.replaceChildren(this._snapshotAsset(item, isDemo));
        inspectLink.href = `./inspector.html?asset=${encodeURIComponent(item.id)}&active=${isDemo ? '1' : '0'}`;
      });

      inspectLink.addEventListener('click', () => {
        this._mountLiveAsset(item);
      });
    }
  }
}
