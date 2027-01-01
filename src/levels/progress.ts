import { LEVELS, type Chapter } from './index';

/** The most stars won in each level, by level id. A level that is missing has not been won. */
export type Best = Record<number, number>;

/** What is kept between launches: the stars, and the levels in which the lamp has shown a tool and that were not won since. */
export type Progress = { best: Best; helped: number[] };

/** The words of the lamp are free. Once it has shown where a tool goes, the next win in that level is worth one star less, no matter how many it showed. */
export const starsFor = (caught: number, helped: boolean) => Math.max(0, caught - (helped ? 1 : 0));

export const withHelp = (p: Progress, id: number): Progress => (p.helped.includes(id) ? p : { ...p, helped: [...p.helped, id] });
/** A win pays for the help. Stars from before are never lost. */
export const withWin = ({ best, helped }: Progress, id: number, stars: number): Progress => ({ best: { ...best, [id]: Math.max(stars, best[id] ?? 0) }, helped: helped.filter((h) => h !== id) });

export const isWon = (best: Best, at: number) => best[LEVELS[at]?.id] !== undefined;

/** A level opens once the one before it is won, with any number of stars. `all` opens everything, for trying things out. */
export const isOpen = (best: Best, at: number, all = false) => all || at === 0 || isWon(best, at) || isWon(best, at - 1);

/** The level to go on with: the first one not won, then the first one with a star left. */
export function upNext(best: Best) {
  const fresh = LEVELS.findIndex((_, i) => !isWon(best, i));
  if (fresh >= 0) return fresh;
  const starry = LEVELS.findIndex((l) => best[l.id] < l.stars.length);
  return starry >= 0 ? starry : LEVELS.length - 1;
}

/** What a chapter's page and card show. */
export function tally(best: Best, chapter: Chapter, all = false) {
  const { levels } = chapter;
  return {
    won: levels.filter((l) => best[l.id] !== undefined).length,
    stars: levels.reduce((n, l) => n + (best[l.id] ?? 0), 0),
    of: levels.reduce((n, l) => n + l.stars.length, 0),
    open: isOpen(best, LEVELS.indexOf(levels[0]), all),
  };
}
