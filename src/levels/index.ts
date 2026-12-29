import type { Level, LevelPlan } from '../game/types';
import { chapter1 } from './chapter1';
import { chapter2 } from './chapter2';
import { chapter3 } from './chapter3';
import { chapter4 } from './chapter4';
import { chapter5 } from './chapter5';
import { chapter6 } from './chapter6';
import { chapter7 } from './chapter7';

const PLANS: { name: string; levels: readonly LevelPlan[] }[] = [
  { name: 'First machines', levels: chapter1 },
  { name: 'Chain reactions', levels: chapter2 },
  { name: 'Belts and teleports', levels: chapter3 },
  { name: 'Magnets and doubles', levels: chapter4 },
  { name: 'Upside down', levels: chapter5 },
  { name: 'Water and frost', levels: chapter6 },
  { name: 'Heat and size', levels: chapter7 },
];

export type Chapter = { number: number; name: string; levels: readonly Level[] };

let count = 0;
export const CHAPTERS: readonly Chapter[] = PLANS.map(({ name, levels }, i) => ({
  number: i + 1, name, levels: levels.map((l) => ({ ...l, number: ++count })),
}));

/** Every level, in playing order. */
export const LEVELS: readonly Level[] = CHAPTERS.flatMap((c) => c.levels);

export const chapterOf = (level: Level) => CHAPTERS.find((c) => c.levels.includes(level))!;
