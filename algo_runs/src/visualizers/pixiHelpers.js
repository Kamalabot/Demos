import * as PIXI from 'pixi.js';

export const PALETTE = {
  bgCard: 0x111b2c,
  bgDim: 0x0b121f,
  border: 0x264166,
  cyan: 0x22d3ee,
  emerald: 0x34d399,
  amber: 0xfbbf24,
  violet: 0xa78bfa,
  rose: 0xfb7185,
  slate: 0x64748b,
  white: 0xf1f5f9,
};

/** Create a PixiJS v8 rounded rectangle container with centered or custom text. */
export function createCard(parent, { x, y, w, h, fill = PALETTE.bgCard, stroke = PALETTE.border, radius = 8, strokeWidth = 1.5 }) {
  const container = new PIXI.Container();
  container.position.set(x, y);

  const bg = new PIXI.Graphics();
  bg.roundRect(0, 0, w, h, radius).fill({ color: fill }).stroke({ color: stroke, width: strokeWidth });
  container.addChild(bg);
  container._bg = bg;
  container._dims = { w, h, radius };

  if (parent) parent.addChild(container);
  return container;
}

export function restyleCard(card, { fill, stroke, strokeWidth = 2 }) {
  const { w, h, radius } = card._dims;
  card._bg.clear();
  card._bg.roundRect(0, 0, w, h, radius).fill({ color: fill }).stroke({ color: stroke, width: strokeWidth });
}

export function createText(parent, text, x, y, { size = 13, color = PALETTE.white, anchor = 0.5, weight = '600', mono = true } = {}) {
  const t = new PIXI.Text({
    text: String(text),
    style: {
      fontFamily: mono ? 'JetBrains Mono, Consolas, monospace' : 'Inter, Segoe UI, sans-serif',
      fontSize: size,
      fontWeight: weight,
      fill: color,
    },
  });
  t.anchor.set(anchor);
  t.position.set(x, y);
  if (parent) parent.addChild(t);
  return t;
}

export function drawConnector(gfx, x1, y1, x2, y2, color = PALETTE.border, width = 2, arrow = true) {
  gfx.moveTo(x1, y1).lineTo(x2, y2).stroke({ color, width });
  if (arrow) {
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const head = 8;
    gfx.moveTo(x2, y2)
      .lineTo(x2 - head * Math.cos(angle - Math.PI / 6), y2 - head * Math.sin(angle - Math.PI / 6))
      .moveTo(x2, y2)
      .lineTo(x2 - head * Math.cos(angle + Math.PI / 6), y2 - head * Math.sin(angle + Math.PI / 6))
      .stroke({ color, width });
  }
}
