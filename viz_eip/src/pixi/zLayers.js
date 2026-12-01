/**
 * @fileoverview Strict Z-Index Plane Manager, Grid Backdrop & Structural Zone Swimlanes (`z=0..50`).
 *
 * Implements Section 2.2:
 * - `z=0` Infinite-feel blueprint grid covering `[-800, 3200] x [-600, 2000]`
 * - `z=10` Structural & Architectural Zones (`isRenderGroup: true`) framing multi-primitive tiers
 * - `z=20..50` Channels, Control Bus, Return Paths, Static Nodes, Packet Actors, Augmented HUD
 */

import { Container, Graphics, Text } from 'pixi.js';
import { GEOMETRY_SPECS, Z_PLANES, getCrispTextResolution } from '../core/tokens.js';

export class ZLayerManager {
  /**
   * @param {Container} worldRoot
   * @param {import('../core/tokens.js').THEMES['dark-hud']} theme
   */
  constructor(worldRoot, theme) {
    this.worldRoot = worldRoot;
    this.worldRoot.sortableChildren = true;
    this.theme = theme;

    /** @type {Record<keyof typeof Z_PLANES, Container>} */
    this.planes = {
      GRID_BACKDROP: new Container({ isRenderGroup: true, label: 'z0:grid' }),
      STRUCTURAL_BOUNDARIES: new Container({ label: 'z10:boundaries' }),
      CHANNELS_PIPES: new Container({ label: 'z20:channels' }),
      CONTROL_BUS: new Container({ label: 'z21:control_bus' }),
      RETURN_PATHS: new Container({ label: 'z22:return_paths' }),
      NODES_STATIC: new Container({ label: 'z30:nodes' }),
      ACTIVE_ACTORS: new Container({ label: 'z40:packets' }),
      PACKET_OVERLAYS: new Container({ label: 'z41:packet_overlays' }),
      AUGMENTED_HUD: new Container({ label: 'z50:hud' }),
    };

    for (const [key, container] of Object.entries(this.planes)) {
      container.zIndex = Z_PLANES[key];
      this.worldRoot.addChild(container);
    }

    this.gridGraphic = new Graphics();
    this.planes.GRID_BACKDROP.addChild(this.gridGraphic);
    this.redrawGrid(theme);
  }

  /**
   * Draws an expansive coordinate grid so panning in any direction stays framed.
   * @param {import('../core/tokens.js').THEMES['dark-hud']} theme
   */
  redrawGrid(theme) {
    this.theme = theme;
    const g = this.gridGraphic;
    g.clear();

    const step = GEOMETRY_SPECS.GRID_STEP;
    const minX = -640;
    const maxX = 2880;
    const minY = -480;
    const maxY = 1600;

    for (let x = minX; x <= maxX; x += step) {
      const isMajor = Math.abs(x) % (step * 4) === 0;
      g.moveTo(x, minY).lineTo(x, maxY).stroke({
        width: isMajor ? 1.1 : 0.6,
        color: isMajor ? theme.gridMajor : theme.gridMinor,
        alpha: isMajor ? 0.55 : 0.28,
      });
    }
    for (let y = minY; y <= maxY; y += step) {
      const isMajor = Math.abs(y) % (step * 4) === 0;
      g.moveTo(minX, y).lineTo(maxX, y).stroke({
        width: isMajor ? 1.1 : 0.6,
        color: isMajor ? theme.gridMajor : theme.gridMinor,
        alpha: isMajor ? 0.55 : 0.28,
      });
    }
  }

  /**
   * Renders `z=10` structural architectural zone containers behind primitive nodes.
   * @param {Array<{ id: string, label: string, x: number, y: number, width: number, height: number, color?: number }>} zones
   */
  drawStructuralZones(zones = []) {
    const res = getCrispTextResolution();
    for (const z of zones) {
      const accent = z.color ?? this.theme.boundaryStroke;
      const box = new Graphics();
      box
        .roundRect(z.x, z.y, z.width, z.height, 16)
        .fill({ color: accent, alpha: 0.045 })
        .stroke({ width: 1.5, color: accent, alpha: 0.45 });

      // Zone Header Pill
      const labelTxt = new Text({
        text: z.label.toUpperCase(),
        resolution: res,
        roundPixels: true,
        style: {
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: 10.5,
          fontWeight: '700',
          letterSpacing: 1,
          fill: accent,
        },
      });
      const pillW = Math.max(110, labelTxt.width + 20);
      box
        .roundRect(z.x + 12, z.y - 11, pillW, 22, 6)
        .fill(this.theme.bgColor)
        .stroke({ width: 1.5, color: accent, alpha: 0.7 });

      labelTxt.position.set(z.x + 22, z.y - 6);
      this.planes.STRUCTURAL_BOUNDARIES.addChild(box, labelTxt);
    }
  }

  clearSceneLayers() {
    const clearable = [
      'STRUCTURAL_BOUNDARIES',
      'CHANNELS_PIPES',
      'CONTROL_BUS',
      'RETURN_PATHS',
      'NODES_STATIC',
      'ACTIVE_ACTORS',
      'PACKET_OVERLAYS',
      'AUGMENTED_HUD',
    ];
    for (const key of clearable) {
      const removed = this.planes[key].removeChildren();
      for (const child of removed) {
        child.destroy({ children: true });
      }
    }
  }
}
