import { SimulationEngine } from './core/simulationEngine.js';
import { HardwareStage } from './canvas/hardwareStage.js';
import { InspectorHud } from './ui/inspectorHud.js';
import { AssetGallery } from './ui/assetGallery.js';

const SPEEDS = [0.5, 1, 2, 4];

async function bootstrap() {
  const engine = new SimulationEngine();
  const hud = new InspectorHud();
  const stage = new HardwareStage(document.getElementById('hardware-stage'), {
    onModuleSelect: (info) => hud.showModuleInfo(info),
  });
  const gallery = new AssetGallery(
    document.getElementById('asset-gallery-modal'),
    document.getElementById('gallery-grid'),
    document.getElementById('gallery-filters'),
    document.getElementById('gallery-code'),
  );

  await stage.init();

  hud.renderTimelineDots(engine.timeline, (idx) => engine.jumpToStep(idx));

  const autoZoomEl = document.getElementById('toggle-auto-zoom');
  const lensBtns = [...document.querySelectorAll('[data-lens]')];
  function setActiveLensButton(lens) {
    lensBtns.forEach((b) => b.classList.toggle('active', b.dataset.lens === lens));
  }

  autoZoomEl?.addEventListener('change', () => {
    const enabled = autoZoomEl.checked;
    stage.followPackets = enabled;
    if (!enabled) {
      setActiveLensButton('system');
      stage.setLens('system', true);
    }
  });

  engine.subscribe((payload) => {
    hud.update(payload);
    stage.applyFrame(payload.frame);
    if (autoZoomEl?.checked && payload.frame.focusLens) {
      setActiveLensButton(payload.frame.focusLens);
      stage.setLens(payload.frame.focusLens, true);
    }
  });

  // Transport controls
  document.getElementById('btn-prev').addEventListener('click', () => engine.stepBackward());
  document.getElementById('btn-play').addEventListener('click', () => engine.togglePlay());
  document.getElementById('btn-next').addEventListener('click', () => engine.stepForward());
  document.getElementById('btn-reset').addEventListener('click', () => engine.reset());

  const speedBtn = document.getElementById('btn-speed');
  speedBtn.addEventListener('click', () => {
    const nextIdx = (SPEEDS.indexOf(engine.speed) + 1) % SPEEDS.length;
    const nextSpeed = SPEEDS[nextIdx];
    engine.setSpeed(nextSpeed);
    speedBtn.textContent = `${nextSpeed}x`;
  });

  // Depth lens buttons
  lensBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      setActiveLensButton(btn.dataset.lens);
      stage.setLens(btn.dataset.lens, true);
    });
  });

  // Hardware event injectors
  document.querySelectorAll('[data-event]').forEach((btn) => {
    btn.addEventListener('click', () => engine.injectHardwareEvent(btn.dataset.event));
  });

  // 45-Asset Showcase Gallery
  document.getElementById('btn-gallery').addEventListener('click', () => gallery.open());
  document.getElementById('btn-close-gallery').addEventListener('click', () => gallery.close());

  // Initial render
  engine.emit('init');
}

bootstrap().catch((err) => {
  console.error('[Silicon-to-OS] Bootstrap failed:', err);
  const titleEl = document.getElementById('hud-title');
  const descEl = document.getElementById('hud-narration');
  if (titleEl) titleEl.textContent = 'Initialization Error';
  if (descEl) descEl.textContent = err?.message || String(err);
});
