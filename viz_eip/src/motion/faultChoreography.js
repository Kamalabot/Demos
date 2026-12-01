/**
 * @fileoverview Anime.js v4 Fault-Injection & Failure-Mode Choreographies.
 *
 * Implements Section 6 of `library_a_eip_visual_design.md`:
 * - CPU saturation / Poison-pill micro-vibration (`x: [-3, 3, -2, 2, 0]`)
 * - Scheduled fault timeline cues synchronized via `VirtualClock.seek(t)`
 */

import { createTimeline } from 'animejs';

/**
 * Builds a deterministic vibration/jitter timeline for nodes experiencing
 * `cpu_saturation`, `poison_pill`, or `retry_storm` faults.
 *
 * @param {Map<string, { view: any, basePos: { x: number, y: number }, getState: () => any }>} nodeRegistry
 * @returns {import('animejs').Timeline}
 */
export function buildFaultJitterTimeline(nodeRegistry) {
  const tl = createTimeline({
    autoplay: false,
    loop: true,
    defaults: { ease: 'linear', duration: 240 },
  });

  const proxies = [];
  for (const [id, entry] of nodeRegistry.entries()) {
    proxies.push({
      id,
      dx: 0,
      entry,
    });
  }

  if (proxies.length === 0) {
    return tl;
  }

  tl.add(proxies, {
    dx: [0, -3, 3, -2, 2, 0],
    onUpdate: (anim) => {
      for (const p of anim.targets) {
        const state = p.entry.getState();
        const isShaking =
          state &&
          (state.activeFaults.has('cpu_saturation') ||
            state.activeFaults.has('poison_pill') ||
            state.activeFaults.has('lock_contention') ||
            state.status === 'CRITICAL');

        const base = p.entry.basePos;
        p.entry.view.container.position.set(isShaking ? base.x + p.dx : base.x, base.y);
      }
    },
  });

  return tl;
}
