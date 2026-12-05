/**
 * @fileoverview Deterministic Canvas Snapshot & Headless Frame Sequence Exporter.
 *
 * Implements Section 10.1 of `library_a_eip_visual_design.md`:
 * Allows users to capture crisp frame-accurate PNG snapshots from the PixiJS v8
 * WebGL/WebGPU renderer or step through deterministic timestamps for FFmpeg encoding.
 */

import { defaultLogger } from '../core/logger.js';

export * from './svgExporter.js';

/**
 * Captures the current PixiJS canvas frame as a PNG download in browser environments.
 * @param {import('pixi.js').Application} app
 * @param {string} filenamePrefix
 * @param {number} simTimeMs
 */
export async function downloadFramePng(app, filenamePrefix, simTimeMs) {
  try {
    app.render();
    const canvas = app.canvas;
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) {
      throw new Error('Canvas toBlob returned null.');
    }

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filenamePrefix}_${Math.round(simTimeMs)}ms.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    defaultLogger.info('L4:Exporter', `Exported deterministic frame PNG (${link.download}).`);
  } catch (err) {
    defaultLogger.error('L4:Exporter', 'PNG export failed.', err);
  }
}
