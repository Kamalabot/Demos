import GUI from 'lil-gui';

/**
 * Rebuilds the lil-gui panel for the currently selected pattern.
 * Defaults to collapsed (`gui.close()`) with a clear hover/click cue so the canvas stays unobstructed.
 */
export class GuiManager {
  constructor(dockElement) {
    this.dock = dockElement;
    this.gui = null;
  }

  mount(pattern, state, handlers) {
    this.destroy();
    this.gui = new GUI({ container: this.dock, title: '⚙ Controls (Hover / Click)' });
    this.dock.title = 'Click to open Live Pattern Parameters';

    const playbackFolder = this.gui.addFolder('Playback');
    playbackFolder.add(handlers, 'togglePlay').name('Play / Pause');
    playbackFolder.add(handlers, 'stepForward').name('Step (+1)');
    playbackFolder.add(handlers, 'reset').name('Reset Simulation');
    playbackFolder
      .add(state, 'speed', 0.3, 2.5, 0.1)
      .name('Speed (x)')
      .onChange(() => handlers.onSpeedChange?.(state.speed));

    const schema = pattern.guiSchema || [];
    if (schema.length > 0) {
      const paramFolder = this.gui.addFolder('Pattern Variables');
      for (const field of schema) {
        paramFolder
          .add(state, field.key, field.min, field.max, field.step ?? 1)
          .name(field.label)
          .onFinishChange(() => handlers.onParamChange(state));
      }
      paramFolder.open();
    }
    playbackFolder.open();
    this.gui.close();
  }

  destroy() {
    if (this.gui) {
      this.gui.destroy();
      this.gui = null;
    }
  }
}
