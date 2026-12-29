import type { Level, LevelPlan } from '../game/types';
import { chapter1 } from './chapter1';
import { chapter2 } from './chapter2';
import { chapter3 } from './chapter3';
import { chapter4 } from './chapter4';
import { chapter5 } from './chapter5';
import { chapter6 } from './chapter6';
import { chapter7 } from './chapter7';
import { chapterX } from './chapterX';

/** `mark` is for a chapter that is not counted: it stays last, and keeps its name when more chapters come before it. */
const PLANS: { name: string; mark?: string; levels: readonly LevelPlan[] }[] = [
  { name: 'First machines', levels: chapter1 },
  { name: 'Chain reactions', levels: chapter2 },
  { name: 'Belts and teleports', levels: chapter3 },
  { name: 'Magnets and doubles', levels: chapter4 },
  { name: 'Upside down', levels: chapter5 },
  { name: 'Water and frost', levels: chapter6 },
  { name: 'Heat and size', levels: chapter7 },
  { name: 'The impossible ones', mark: 'X', levels: chapterX },
];

export type Chapter = { number: number; mark?: string; name: string; levels: readonly Level[] };

let count = 0;
export const CHAPTERS: readonly Chapter[] = PLANS.map(({ name, mark, levels }, i) => ({
  number: i + 1, name, mark, levels: levels.map((l, k) => ({ ...l, number: ++count, mark: mark && `${mark}${k + 1}` })),
}));

/** Every level, in playing order. */
export const LEVELS: readonly Level[] = CHAPTERS.flatMap((c) => c.levels);

/** What the player calls a level or a chapter: "12", "X1", "X". */
export const label = ({ number, mark }: { number: number; mark?: string }) => mark ?? String(number);

/** "Levels 1 to 6", or "Level X1" when there is only one. */
export const range = ({ levels }: Chapter) => (levels.length > 1 ? `Levels ${label(levels[0])} to ${label(levels[levels.length - 1])}` : `Level ${label(levels[0])}`);

export const chapterOf = (level: Level) => CHAPTERS.find((c) => c.levels.includes(level))!;
