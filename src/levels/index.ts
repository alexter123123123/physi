import type { Level } from '../game/types';
import { level1 } from './level1';
import { level2 } from './level2';

/** Every level, in playing order. */
export const LEVELS: readonly Level[] = [level1, level2];
