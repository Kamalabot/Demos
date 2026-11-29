import { PATTERNS_T1_T3 } from './patterns_t1_t3.js';
import { PATTERNS_T4_T6 } from './patterns_t4_t6.js';
import { enrichPatternsList } from './domainKnowledge.js';

export const PATTERNS = enrichPatternsList([...PATTERNS_T1_T3, ...PATTERNS_T4_T6]);

export const TIERS = [
  'All',
  'Tier 1: Data Transform',
  'Tier 2: Sequence & Array',
  'Tier 3: Graph & Structure',
  'Tier 4: DP & Optimization',
  'Tier 5: File I/O & Patching',
  'Tier 6: Control & Systems',
];
