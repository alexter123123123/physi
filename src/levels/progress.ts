import { LEVELS } from './index';

/** The most stars won in each level, by level number. A level that is missing has not been won. */
export type Best = Record<number, number>;

export const isWon = (best: Best, at: number) => best[LEVELS[at]?.number] !== undefined;

/** A level opens once the one before it is won, with any number of stars. */
export const isOpen = (best: Best, at: number) => at === 0 || isWon(best, at) || isWon(best, at - 1);

/** The level to go on with: the first one not won, then the first one with a star left. */
export function upNext(best: Best) {
  const fresh = LEVELS.findIndex((_, i) => !isWon(best, i));
  if (fresh >= 0) return fresh;
  const starry = LEVELS.findIndex((l) => best[l.number] < l.stars.length);
  return starry >= 0 ? starry : LEVELS.length - 1;
}
