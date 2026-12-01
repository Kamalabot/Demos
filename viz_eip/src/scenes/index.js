/**
 * @fileoverview Unified Scene Blueprint Registry.
 */

import { blueprint1WorkdayKafka } from './blueprint1WorkdayKafka.js';
import { blueprint2ServerlessEdge } from './blueprint2ServerlessEdge.js';
import { blueprint3IndustrialOt } from './blueprint3IndustrialOt.js';
import { standaloneEipPlayground } from './standaloneEipPlayground.js';

export const SCENES = [
  blueprint1WorkdayKafka,
  blueprint2ServerlessEdge,
  blueprint3IndustrialOt,
  standaloneEipPlayground,
];

/**
 * Retrieves a scene spec by ID, defaulting to Blueprint 1.
 * @param {string} id
 */
export function getSceneById(id) {
  return SCENES.find((s) => s.id === id) ?? SCENES[0];
}
