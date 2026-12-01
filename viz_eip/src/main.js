/**
 * @fileoverview Application Bootstrap & L0–L4 Runtime Orchestrator (`main.js`).
 */

import { Application } from 'pixi.js';
import { defaultLogger } from './core/logger.js';
import { resolveTheme } from './core/tokens.js';
import { VirtualClock } from './core/clock.js';
import { SimEngine } from './engine/simEngine.js';
import { ContextPool } from './pixi/contextPool.js';
import { ZLayerManager } from './pixi/zLayers.js';
import { ViewportRig } from './pixi/viewportRig.js';
import { ArchPrimitiveView } from './pixi/archPrimitiveView.js';
import { EipNodeView } from './pixi/eipNodeView.js';
import { ChannelView } from './pixi/channelView.js';
import { PacketActorManager } from './pixi/packetActorView.js';
import { buildNodePulseTimeline } from './motion/eipChoreography.js';
import { buildFaultJitterTimeline } from './motion/faultChoreography.js';
import { FilterEffectsManager } from './augmented/filterEffects.js';
import { HudOverlayManager } from './augmented/hudOverlay.js';
import { downloadFramePng } from './augmented/exporter.js';
import { SCENES, getSceneById } from './scenes/index.js';

class VizStudioApp {
  constructor() {
    this.canvasHost = document.getElementById('canvas-host');
    this.inspectorEl = document.getElementById('hud-inspector');
    this.lodPillEl = document.getElementById('lod-pill');
    this.logDrawerEl = document.getElementById('log-drawer');
    this.seekSliderEl = /** @type {HTMLInputElement} */ (document.getElementById('seek-slider'));
    this.timeReadoutEl = document.getElementById('time-readout');
    this.sceneSelectEl = /** @type {HTMLSelectElement} */ (document.getElementById('scene-select'));

    this.themeName = /** @type {'dark-hud' | 'light-print'} */ ('dark-hud');
    this.theme = resolveTheme(this.themeName);
    this.currentScene = SCENES[0];
    this.isScrubbing = false;

    this.nodeViews = new Map();
    this.channelViews = new Map();

    this.bindLoggerToDrawer();
  }

  async init() {
    try {
      const dpr = Math.max(2, window.devicePixelRatio || 1);
      this.app = new Application();
      await this.app.init({
        resizeTo: this.canvasHost,
        backgroundColor: this.theme.bgColor,
        resolution: dpr,
        autoDensity: true,
        antialias: true,
        preference: 'webgl',
      });
      this.canvasHost.prepend(this.app.canvas);

      this.pool = new ContextPool(this.theme);
      this.viewportRig = new ViewportRig(this.app, {
        interactionTarget: this.app.canvas,
        onLodChange: (tier, scale) => this.handleLodChange(tier, scale),
        logger: defaultLogger,
      });
      this.zLayers = new ZLayerManager(this.viewportRig.viewport, this.theme);
      this.packetActors = new PacketActorManager(this.zLayers.planes.ACTIVE_ACTORS, this.pool, this.theme);
      this.filters = new FilterEffectsManager(defaultLogger);
      this.hud = new HudOverlayManager(this.zLayers.planes.AUGMENTED_HUD, this.theme, this.inspectorEl);

      this.clock = new VirtualClock({
        onFixedTick: (dtMs) => {
          this.simEngine?.step(dtMs);
        },
        onReset: () => {
          this.simEngine?.reset();
          this.packetActors.clear();
        },
        onRenderSync: (simTimeMs) => this.renderFrame(simTimeMs),
        logger: defaultLogger,
      });

      this.populateSceneSelector();
      this.bindUiControls();
      this.loadScene(this.currentScene.id);

      // Drive both deterministic clock and smooth camera transitions inside Pixi ticker
      this.app.ticker.add((ticker) => {
        this.viewportRig.update(ticker.deltaMS);
        this.clock.advanceFrame(ticker.deltaMS);
      });

      window.addEventListener('resize', () => {
        this.viewportRig?.fitBounds(this.getSceneBounds(), 40, true);
      });

      defaultLogger.info('L4:Bootstrap', `Studio ready (DPR=${dpr.toFixed(1)}).`);
    } catch (err) {
      defaultLogger.error('L4:Bootstrap', 'Fatal error initializing PixiJS studio.', err);
    }
  }

  populateSceneSelector() {
    for (const s of SCENES) {
      const opt = document.createElement('option');
      opt.value = s.id;
      opt.textContent = s.title;
      this.sceneSelectEl.appendChild(opt);
    }
  }

  /**
   * Computes exact world bounding box across zones and nodes for zero-whitespace auto-framing.
   */
  getSceneBounds() {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (const z of this.currentScene.zones ?? []) {
      minX = Math.min(minX, z.x);
      minY = Math.min(minY, z.y - 16);
      maxX = Math.max(maxX, z.x + z.width);
      maxY = Math.max(maxY, z.y + z.height);
    }

    for (const view of this.nodeViews.values()) {
      minX = Math.min(minX, view.spec.position.x);
      minY = Math.min(minY, view.spec.position.y);
      maxX = Math.max(maxX, view.spec.position.x + view.width);
      maxY = Math.max(maxY, view.spec.position.y + view.height);
    }

    if (!Number.isFinite(minX)) {
      return { minX: 0, minY: 0, maxX: 1200, maxY: 600 };
    }
    return { minX, minY, maxX, maxY };
  }

  getSceneCenter() {
    const b = this.getSceneBounds();
    return { x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2 };
  }

  loadScene(sceneId) {
    this.currentScene = getSceneById(sceneId);
    this.seekSliderEl.max = String(this.currentScene.durationMs ?? 15000);

    this.clock.clearTimelines();
    this.packetActors.clear();
    this.zLayers.clearSceneLayers();
    this.nodeViews.clear();
    this.channelViews.clear();
    this.hud.reattach(this.theme);

    this.simEngine = new SimEngine(this.currentScene, { logger: defaultLogger });

    // 1. Draw z=10 Structural Zones
    this.zLayers.drawStructuralZones(this.currentScene.zones ?? []);

    // 2. Build Architectural Primitive Views (`@viz-arch`) on z=30
    for (const pSpec of this.currentScene.primitives ?? []) {
      const view = new ArchPrimitiveView(pSpec, this.pool, this.theme);
      this.nodeViews.set(pSpec.id, view);
      this.zLayers.planes.NODES_STATIC.addChild(view.container);
    }

    // 3. Build Standalone EIP Views (`@viz-eip`) on z=30
    for (const eSpec of this.currentScene.standaloneEip ?? []) {
      const view = new EipNodeView(eSpec, this.pool, this.theme);
      this.nodeViews.set(eSpec.id, view);
      this.zLayers.planes.NODES_STATIC.addChild(view.container);
    }

    // 4. Build Orthogonal Channel Conduits on z=20 / 21 / 22
    for (const chSpec of this.currentScene.channels ?? []) {
      const [fromId, fromPort = 'OUT'] = chSpec.from.split(':');
      const [toId, toPort = 'IN'] = chSpec.to.split(':');
      const fromView = this.nodeViews.get(fromId);
      const toView = this.nodeViews.get(toId);
      if (!fromView || !toView) continue;

      const chView = new ChannelView(
        chSpec,
        fromView.getPortWorldPosition(fromPort),
        toView.getPortWorldPosition(toPort),
        this.theme
      );

      const targetPlane =
        chSpec.channelType === 'control_bus'
          ? this.zLayers.planes.CONTROL_BUS
          : chSpec.channelType === 'return_reply'
            ? this.zLayers.planes.RETURN_PATHS
            : this.zLayers.planes.CHANNELS_PIPES;

      targetPlane.addChild(chView.container);
      this.channelViews.set(chSpec.id, chView);
    }

    // 5. Register Anime.js v4 Timelines
    const pulseEntries = Array.from(this.nodeViews.values()).map((v) => ({
      container: v.container,
      basePos: v.spec.position,
    }));
    this.clock.registerTimeline(buildNodePulseTimeline(pulseEntries));

    const jitterRegistry = new Map();
    for (const [id, view] of this.nodeViews.entries()) {
      jitterRegistry.set(id, {
        view,
        basePos: view.spec.position,
        getState: () => this.simEngine?.nodes.get(id),
      });
    }
    this.clock.registerTimeline(buildFaultJitterTimeline(jitterRegistry));

    this.clock.seek(0);
    this.viewportRig.fitBounds(this.getSceneBounds(), 40, true);
  }

  renderFrame(simTimeMs) {
    if (!this.simEngine) return;

    const duration = this.currentScene.durationMs ?? 15000;
    if (!this.isScrubbing) {
      this.seekSliderEl.value = String(Math.round(simTimeMs % duration));
    }
    this.timeReadoutEl.textContent = `${(simTimeMs / 1000).toFixed(1)}s / ${(duration / 1000).toFixed(1)}s`;

    const spotlightId = this.hud.updateCallouts(this.currentScene, this.nodeViews, simTimeMs);

    for (const [id, view] of this.nodeViews.entries()) {
      const state = this.simEngine.nodes.get(id);
      view.update(state);
      this.filters.applyToNode(view.container, state, spotlightId, simTimeMs);
    }

    for (const [id, chView] of this.channelViews.entries()) {
      chView.update(simTimeMs, this.simEngine.channels.get(id));
    }

    this.packetActors.sync(this.simEngine.packets, this.channelViews, simTimeMs);
    this.hud.renderDomTelemetry(this.simEngine, this.viewportRig.currentTier);
  }

  handleLodChange(tier, scale) {
    if (this.lodPillEl) {
      this.lodPillEl.textContent = `LOD: ${tier.toUpperCase()} · ${scale.toFixed(2)}x`;
    }
    for (const view of this.nodeViews.values()) {
      view.setLod(tier);
    }
    this.packetActors.setLod(tier);
    this.clock.setTimeScale(tier === 'micro' ? 0.2 : 0.5);

    document.getElementById('btn-zoom-macro')?.classList.toggle('active', tier === 'macro');
    document.getElementById('btn-zoom-meso')?.classList.toggle('active', tier === 'meso');
    document.getElementById('btn-zoom-micro')?.classList.toggle('active', tier === 'micro');
  }

  bindUiControls() {
    const playBtn = document.getElementById('btn-play');
    const resetBtn = document.getElementById('btn-reset');
    const fitBtn = document.getElementById('btn-fit');
    const macroBtn = document.getElementById('btn-zoom-macro');
    const mesoBtn = document.getElementById('btn-zoom-meso');
    const microBtn = document.getElementById('btn-zoom-micro');
    const themeBtn = document.getElementById('btn-theme');
    const exportBtn = document.getElementById('btn-export-png');

    this.sceneSelectEl.addEventListener('change', (e) => {
      this.loadScene(/** @type {HTMLSelectElement} */ (e.target).value);
    });

    playBtn.addEventListener('click', () => {
      const nextPaused = !this.clock.paused;
      this.clock.setPaused(nextPaused);
      playBtn.textContent = nextPaused ? '▶ Play' : '⏸ Pause';
      playBtn.classList.toggle('is-paused', nextPaused);
    });

    resetBtn.addEventListener('click', () => {
      this.clock.seek(0);
    });

    fitBtn.addEventListener('click', () => {
      this.viewportRig.fitBounds(this.getSceneBounds(), 40, false);
    });

    macroBtn.addEventListener('click', () => this.viewportRig.applyPreset('macro', this.getSceneCenter()));
    mesoBtn.addEventListener('click', () => this.viewportRig.applyPreset('meso', this.getSceneCenter()));
    microBtn.addEventListener('click', () => this.viewportRig.applyPreset('micro', this.getSceneCenter()));

    themeBtn.addEventListener('click', () => {
      this.themeName = this.themeName === 'dark-hud' ? 'light-print' : 'dark-hud';
      this.theme = resolveTheme(this.themeName);
      this.app.renderer.background.color = this.theme.bgColor;
      this.pool.buildContexts(this.theme);
      this.zLayers.redrawGrid(this.theme);
      themeBtn.textContent = this.themeName === 'dark-hud' ? 'Theme: Dark HUD' : 'Theme: Light Print';
      this.loadScene(this.currentScene.id);
    });

    exportBtn.addEventListener('click', () => {
      downloadFramePng(this.app, this.currentScene.id, this.clock.elapsedMs);
    });

    this.seekSliderEl.addEventListener('input', (e) => {
      this.isScrubbing = true;
      const ms = Number(/** @type {HTMLInputElement} */ (e.target).value);
      this.clock.seek(ms);
    });

    this.seekSliderEl.addEventListener('change', () => {
      this.isScrubbing = false;
    });
  }

  bindLoggerToDrawer() {
    defaultLogger.subscribe((entry) => {
      if (!this.logDrawerEl) return;
      const row = document.createElement('div');
      row.textContent = `[t=${entry.simTimeMs.toFixed(0)}ms] [${entry.level}] [${entry.scope}] ${entry.message}`;
      if (entry.level === 'ERROR') row.style.color = '#f87171';
      if (entry.level === 'WARN') row.style.color = '#fbbf24';
      this.logDrawerEl.appendChild(row);
      while (this.logDrawerEl.children.length > 40) {
        this.logDrawerEl.firstChild?.remove();
      }
      this.logDrawerEl.scrollTop = this.logDrawerEl.scrollHeight;
    });
  }
}

const studio = new VizStudioApp();
studio.init();
