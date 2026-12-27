import type { Level } from '../game/types';
import { chapter1 } from './chapter1';

/** Every level, in playing order. */
export const LEVELS: readonly Level[] = [...chapter1];
