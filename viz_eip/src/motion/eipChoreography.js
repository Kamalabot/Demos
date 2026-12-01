/**
 * @fileoverview Anime.js v4 EIP Pattern Choreographies.
 *
 * Seasoned PixiJS v8 + Anime.js v4 Pattern:
 * In PixiJS v8, `container.scale` is an `ObservablePoint` (`{ x, y }`), NOT a scalar.
 * Animating `container.scale` directly with a number fails; instead we animate either
 * `container.scale` properties `{ x, y }` or lightweight proxy objects whose `onUpdate`
 * hook applies transforms cleanly. All timelines use `autoplay: false` so `VirtualClock`
 * drives every frame deterministically via `.seek(t, true)`.
 */

import { createTimeline, stagger } from 'animejs';

/**
 * Builds an idle-to-active breathing & pulse choreography for node views
 * synchronized deterministically to the simulation clock.
 *
 * @param {Array<{ container: import('pixi.js').Container, basePos: { x: number, y: number } }>} nodeEntries
 * @returns {import('animejs').Timeline}
 */
export function buildNodePulseTimeline(nodeEntries) {
  const tl = createTimeline({
    autoplay: false,
    loop: true,
    defaults: { ease: 'inOutSine', duration: 900 },
  });

  if (nodeEntries.length === 0) {
    return tl;
  }

  const scaleProxies = nodeEntries.map((entry) => ({
    s: 1.0,
    target: entry.container,
  }));

  tl.add(
    scaleProxies,
    {
      s: [1.0, 1.022, 1.0],
      onUpdate: (anim) => {
        for (const p of anim.targets) {
          p.target.scale.set(p.s, p.s);
        }
      },
    },
    stagger(140, { from: 'first' })
  );

  return tl;
}

/**
 * Builds a deterministic Splitter / Scatter-Gather burst choreography demonstrating
 * Anime.js v4 `svg.createMotionPath`-compatible staggered fan-out timing.
 *
 * @param {import('pixi.js').Container[]} childContainers
 * @param {{ x: number, y: number }} origin
 * @returns {import('animejs').Timeline}
 */
export function buildSplitterBurstTimeline(childContainers, origin) {
  const tl = createTimeline({
    autoplay: false,
    defaults: { ease: 'out(3)', duration: 480 },
  });

  if (childContainers.length === 0) {
    return tl;
  }

  const proxies = childContainers.map((c, idx) => ({
    x: origin.x,
    y: origin.y,
    alpha: 0,
    scale: 0.35,
    offsetY: (idx - (childContainers.length - 1) / 2) * 38,
    target: c,
  }));

  tl.add(
    proxies,
    {
      x: [origin.x, origin.x + 120],
      y: (p) => [origin.y, origin.y + p.offsetY],
      alpha: [0, 1],
      scale: [0.35, 1],
      onUpdate: (anim) => {
        for (const p of anim.targets) {
          p.target.position.set(p.x, p.y);
          p.target.alpha = p.alpha;
          p.target.scale.set(p.scale, p.scale);
        }
      },
    },
    stagger(80, { from: 'first' })
  );

  return tl;
}
