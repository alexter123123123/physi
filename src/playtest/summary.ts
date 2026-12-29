import type { Level } from '../game/types';
import { label } from '../levels';
import { apart, ideas } from './ideas';
import { FUN, HARD, MORE, type Notes, type Put, type Say } from './types';

/** The ball came this close to the basket's middle and still missed. */
const NEARLY = 70;

/** Everything known about one level. "Until the win" means until the first win that was noted. */
export type Summary = {
  level: Level;
  visits: number;
  won: boolean;
  /** It had been won before debug mode saw it, so the player may have known the answer. */
  known: boolean;
  /** Drops until the win. */
  tries: number;
  /** Different ideas among them. */
  ideas: number;
  /** The most tries spent on correcting one and the same idea. */
  corrections: number;
  /** Tries with exactly the setup of the one before: nothing can change, so the player was lost or enjoyed the show. */
  same: number;
  nearly: number;
  /** Seconds before the first drop, and seconds of play until the win. */
  looked: number;
  seconds: number;
  hints: number;
  /** Stars of the first win. */
  stars: number;
  /** The winning setup is another one than ours. */
  own: boolean;
  /** Drops after the win, which nobody has to do. */
  again: number;
  /** Times the player left without a win, and the reasons given. */
  left: number;
  why: string[];
  /** Went on to the next level right from the party, and after how many seconds. */
  wentOn: boolean;
  wait?: number;
  say?: Say;
};

export function summarize(level: Level, { visits: all, says }: Notes): Summary | null {
  const visits = all.filter((v) => v.level === level.id);
  const say = says[level.id];
  if (!visits.length && !say) return null;

  // One line of tries over all visits, with a clock that only runs while the level is open.
  let clock = 0;
  const line = visits.flatMap((v) => {
    const from = clock;
    clock += v.seconds;
    return v.tries.map((t) => ({ ...t, visit: v, clock: from + t.at + t.ran }));
  });
  const at = line.findIndex((t) => t.end === 'win');
  const until = at < 0 ? line : line.slice(0, at + 1);
  const tools = visits.at(-1)?.tools ?? [];
  const sorted = ideas(until.map((t) => t.put), tools);
  const sizes = sorted.reduce<number[]>((n, i) => { n[i] = (n[i] ?? 0) + 1; return n; }, []);
  const answer: Put[] = level.solution.map((s, i) => [i, s.x, s.y, s.angle]);
  const win = line[at];
  const last = visits.filter((v) => v.tries.some((t) => t.end === 'win')).at(-1);
  const hinted = win ? visits.slice(0, visits.indexOf(win.visit) + 1) : visits;
  return {
    level, visits: visits.length, won: !!win, known: visits[0]?.had !== undefined,
    tries: until.length, ideas: sizes.length, corrections: Math.max(0, ...sizes.map((n) => n - 1)),
    same: until.filter((t, i) => i > 0 && JSON.stringify(t.put) === JSON.stringify(until[i - 1].put)).length,
    nearly: until.filter((t) => t.end !== 'win' && t.near < NEARLY).length,
    looked: line[0]?.at ?? 0, seconds: win?.clock ?? clock,
    hints: hinted.reduce((n, v) => n + v.hints, 0), stars: win?.stars ?? 0, own: !!win && apart(win.put, answer, level.tools.map((t) => t.kind)) >= 1,
    again: at < 0 ? 0 : line.length - at - 1,
    left: visits.filter((v) => v.to && v.tries.length > 0 && !v.tries.some((t) => t.end === 'win')).length,
    why: visits.flatMap((v) => (v.why ? [v.why] : [])),
    wentOn: last?.to === 'next', wait: last?.wait, say,
  };
}

const some = (n: number, one: string, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
export const time = (seconds: number) => (seconds < 90 ? `${Math.round(seconds)} s` : `${Math.round(seconds / 60)} min`);

/** What was done in a level, in a few words. */
export function deeds(s: Summary): string {
  if (!s.tries) return 'Looked at it, no try yet';
  return [
    some(s.tries, 'try', 'tries'), some(s.ideas, 'idea'), time(s.seconds),
    ...(s.hints ? [some(s.hints, 'hint')] : []), s.won ? some(s.stars, 'star') : 'not solved', ...(s.again ? [`${s.again} more after the win`] : []),
  ].join(' · ');
}

/** What was said about it. */
export function words({ say, why }: Pick<Summary, 'say' | 'why'>): string {
  const pick = (list: readonly string[], i?: number) => (i === undefined ? [] : [list[i]]);
  return [
    ...pick(FUN, say?.fun), ...pick(HARD, say?.hard), ...(say?.more === undefined ? [] : [`More like this: ${MORE[say.more].toLowerCase()}`]),
    ...(say?.words ?? []), ...(say?.text ? [`“${say.text}”`] : []), ...(why.length ? [`Left: ${[...new Set(why)].join(', ').toLowerCase()}`] : []),
  ].join(' · ');
}

/** The whole report as text, for sending it by hand. */
export function asText(levels: readonly Level[], notes: Notes): string {
  return levels.flatMap((level) => {
    const s = summarize(level, notes);
    return s ? [`${label(level)}. ${level.name}: ${[deeds(s), words(s)].filter(Boolean).join(' | ')}`] : [];
  }).join('\n');
}
