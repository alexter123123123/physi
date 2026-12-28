import type { Put } from './types';

/** Tools closer together than this, and turned less than this, are the same idea with a small correction. */
const MOVED = 60;
const TURNED = 30;
/** Leaning the other way sends the ball the other way, so there a smaller turn is already another idea. */
const TIPPED = 15;

const ROUND = ['iron', 'balloon']; // no direction
const lean = (angle: number, kind: string) => {
  const full = kind === 'plank' ? 180 : 360; // a plank looks the same upside down
  return ((((angle + full / 2) % full) + full) % full) - full / 2;
};

function between(a: Put, b: Put, kind: string) {
  const moved = Math.hypot(a[1] - b[1], a[2] - b[2]) / MOVED;
  if (ROUND.includes(kind)) return moved;
  const [p, q] = [lean(a[3], kind), lean(b[3], kind)];
  const full = kind === 'plank' ? 180 : 360;
  const turn = Math.min(Math.abs(p - q), full - Math.abs(p - q));
  return Math.max(moved, turn / (p * q < 0 && turn < 90 ? TIPPED : TURNED));
}

/** How different two setups are. From 1 on it is another idea. Two tools of one kind may swap places. */
export function apart(a: readonly Put[], b: readonly Put[], tools: readonly string[]): number {
  if (a.length !== b.length) return Infinity;
  if (!a.length) return 0;
  const [first, ...rest] = a;
  const kind = tools[first[0]];
  return Math.min(Infinity, ...b.flatMap((other, i) => (tools[other[0]] === kind
    ? [Math.max(between(first, other, kind), apart(rest, b.filter((_, j) => j !== i), tools))]
    : [])));
}

/**
 * Sorts tries into ideas: for each try the number of its idea, counted from 0. A try belongs to the idea whose latest
 * try it is closest to, so an idea may wander a little with every correction.
 */
export function ideas(tries: readonly (readonly Put[])[], tools: readonly string[]): number[] {
  const latest: (readonly Put[])[] = [];
  return tries.map((put) => {
    let best = -1;
    let near = 1;
    latest.forEach((seen, i) => {
      const d = apart(put, seen, tools);
      if (d < near) [best, near] = [i, d];
    });
    if (best < 0) best = latest.length;
    latest[best] = put;
    return best;
  });
}
