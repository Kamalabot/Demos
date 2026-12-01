/**
 * @fileoverview Deterministic Polyline & Curve Path Sampler.
 *
 * Evaluates normalized arc-length `t` in `[0, 1]` along any orthogonal
 * or multi-segment channel path so moving Packet Actors and directional
 * chevrons traverse smoothly at constant linear velocity.
 */

/**
 * Samples world coordinates and tangent angle along a polyline at progress `t`.
 * @param {Array<{ x: number, y: number }>} points
 * @param {number} t - Normalized progress in `[0, 1]`.
 * @returns {{ x: number, y: number, angle: number }}
 */
export function samplePolyline(points, t) {
  if (!Array.isArray(points) || points.length === 0) {
    return { x: 0, y: 0, angle: 0 };
  }
  if (points.length === 1) {
    return { x: points[0].x, y: points[0].y, angle: 0 };
  }

  const clampedT = Math.max(0, Math.min(1, t));
  const segLengths = [];
  let totalLength = 0;

  for (let i = 0; i < points.length - 1; i += 1) {
    const len = Math.hypot(points[i + 1].x - points[i].x, points[i + 1].y - points[i].y);
    segLengths.push(len);
    totalLength += len;
  }

  if (totalLength <= 0.0001) {
    return { x: points[0].x, y: points[0].y, angle: 0 };
  }

  const targetDist = clampedT * totalLength;
  let walked = 0;

  for (let i = 0; i < segLengths.length; i += 1) {
    const segLen = segLengths[i];
    if (walked + segLen >= targetDist || i === segLengths.length - 1) {
      const localT = segLen > 0 ? (targetDist - walked) / segLen : 0;
      const p0 = points[i];
      const p1 = points[i + 1];
      return {
        x: p0.x + (p1.x - p0.x) * localT,
        y: p0.y + (p1.y - p0.y) * localT,
        angle: Math.atan2(p1.y - p0.y, p1.x - p0.x),
      };
    }
    walked += segLen;
  }

  const last = points[points.length - 1];
  return { x: last.x, y: last.y, angle: 0 };
}
