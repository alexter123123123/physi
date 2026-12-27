import type { Level } from '../game/types';
import { chapter1 } from './chapter1';
import { chapter2 } from './chapter2';

export const CHAPTERS: readonly { name: string; levels: readonly Level[] }[] = [
  { name: 'Falling and bouncing', levels: chapter1 },
  { name: 'Chain reactions', levels: chapter2 },
];

/** Every level, in playing order. */
export const LEVELS: readonly Level[] = CHAPTERS.flatMap((c) => c.levels);
