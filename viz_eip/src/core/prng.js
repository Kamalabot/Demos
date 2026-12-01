/**
 * @fileoverview Deterministic Seeded PRNG (`mulberry32`).
 *
 * Architectural Invariant (Section 2.3):
 * `Math.random()` is strictly prohibited inside L1–L3. All latency jitter,
 * partition routing variance, poison-pill injection rolls, and cache hit/miss
 * probabilities draw from this seeded generator so `seek(t)` and replay runs
 * remain bit-for-bit reproducible across browsers and headless FFmpeg exports.
 */

export class SeededRandom {
  /**
   * @param {number} [seed=42] - 32-bit unsigned integer seed.
   */
  constructor(seed = 42) {
    this.initialSeed = seed >>> 0;
    this.state = this.initialSeed;
  }

  /**
   * Resets the generator back to its initial seed for deterministic rewind/seek.
   * @param {number} [newSeed] - Optional replacement seed.
   */
  reset(newSeed) {
    if (typeof newSeed === 'number') {
      this.initialSeed = newSeed >>> 0;
    }
    this.state = this.initialSeed;
  }

  /**
   * Generates the next uniform pseudo-random float in `[0, 1)`.
   * Implements Tommy Ettinger's `mulberry32` 32-bit mixer.
   * @returns {number} Float in `[0, 1)`.
   */
  next() {
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /**
   * Returns a float uniformly distributed in `[min, max)`.
   * @param {number} min
   * @param {number} max
   * @returns {number}
   */
  range(min, max) {
    return min + this.next() * (max - min);
  }

  /**
   * Returns an integer uniformly distributed in `[min, max]` inclusive.
   * @param {number} min
   * @param {number} max
   * @returns {number}
   */
  int(min, max) {
    return Math.floor(this.range(min, max + 1));
  }

  /**
   * Picks a deterministic element from a non-empty array.
   * @template T
   * @param {T[]} items
   * @returns {T}
   */
  pick(items) {
    if (!Array.isArray(items) || items.length === 0) {
      throw new Error('SeededRandom.pick requires a non-empty array.');
    }
    return items[Math.floor(this.next() * items.length)];
  }

  /**
   * Selects an index according to unnormalized positive weights.
   * Used heavily to simulate Kafka/DynamoDB partition skew deterministically.
   * @param {number[]} weights
   * @returns {number} Chosen index.
   */
  weightedIndex(weights) {
    let total = 0;
    for (let i = 0; i < weights.length; i += 1) {
      total += Math.max(0, weights[i]);
    }
    if (total <= 0) {
      return 0;
    }
    let roll = this.next() * total;
    for (let i = 0; i < weights.length; i += 1) {
      roll -= Math.max(0, weights[i]);
      if (roll <= 0) {
        return i;
      }
    }
    return weights.length - 1;
  }
}
