import { BALL_RADIUS, BALLOON_RADIUS, BARREL, BASKET, CRATE, IRON_RADIUS, SHELF_THICKNESS } from './shapes';
import { BOARD, type Hit, type Point } from './types';

/**
 * The home screen's physics. One world for everything on it: the name of the game in wooden blocks, and whatever the day's
 * scene is made of. Everything has weight, pushes the rest, tips over, piles up and comes to rest. Nothing floats that has no
 * balloon, nobody puts anything back, and nothing appears or disappears. What stands where is in `src/levels/home.ts`.
 *
 * "Down" is where the phone says it is. A tilted phone tilts the whole world, and a phone upside down drops it on the ceiling.
 *
 * Nobody knows what the player will do, so it cannot be worked out ahead of time like a level. It runs on the thread that draws,
 * so every function here is a worklet that changes a plain object. Bodies are named by their number, because an object that is
 * used in two places becomes two objects on the way to that thread. What is made over there (`Pair`) may point straight at them.
 *
 * It works like the engine of the levels: find where things touch, then settle all the pushes between them a few times over.
 */
export const LETTERS = ['P', 'H', 'Y', 'S', 'I'] as const;
export const BLOCK = 56;
export const TILE = { width: 11, height: 52 } as const;
export const BEAD = 8;

export const STEP = 1 / 120;
/** Units a second, every second: one and a half times the real thing. The world is as wide as four metres, and would look slow without. */
export const GRAVITY = 1470;
const ROUNDS = 8; // how often the pushes are settled in one step
const FASTEST = 1800; // nothing may pass through a board in one step
const REACH = 34; // units next to a thing in which a finger still picks it up
const SLOP = 0.4; // things at rest overlap this much, so they keep touching
const NEAR = 1; // things this close are watched, so nothing at rest falls and lands over and over
const MARGIN = 24; // pairs closer than this are looked at in every step, until something has moved half of it
const SOFTEST = 60; // below this speed nothing bounces
const TAP = 0.25; // seconds
const ROLLING = 0.06; // a ball does not roll forever on a level floor
const EASY = 0.012; // the same once the phone is tilted
const SLOW = 30; // below this speed, what hangs on a rope or a balloon is held back more, so it does not swing forever
const STIR = 0.03 * GRAVITY; // the pull has to change this much to wake what lies still

export type Kind = 'letter' | 'ball' | 'iron' | 'bead' | 'tile' | 'crate' | 'deck' | 'balloon' | 'board';
export type ToyEvent =
  | { type: 'hit'; what: Kind; /** In m/s. */ speed: number; hit: Hit; /** Against the edge of the screen. */ edge: boolean }
  | { type: 'score' };

/** The room everything happens in. The middle is always at 195. */
export type Room = { left: number; right: number; top: number };

/** Fixed wood: a shelf or a slope around its middle. `angle` in degrees, down to the right when above 0. */
export type Plank = Point & { width: number; height?: number; angle?: number };
export type Thing = Point & {
  kind: Exclude<Kind, 'board'>;
  /** In degrees. */
  turn?: number;
  /** For a deck. */
  width?: number;
  /** Behind glass: no finger gets there. */
  sealed?: boolean;
  /** How lively it bounces, if not as usual. */
  bounce?: number;
  grip?: number;
  /** Which colour. */
  tint?: number;
};
/** A board on a pivot. It turns between two angles, in degrees. `parts` are around the pivot. */
export type Board = Point & {
  look: string;
  turn: number; low: number; high: number;
  parts: (Point & { w: number; h: number; weight: number; grip?: number; lean?: number })[];
};
/** From a thing to another one, or to a place on the wall. `at` and `to` are seen from the middle of each. */
export type Rope = { from: number; at: Point; body?: number; to: Point; long: number };
/** Holds a thing until `lets` seconds are over, or until something knocks it off. A `nail` can be used again. */
export type Pin = { body: number; lets: number; nail?: boolean; /** Where the bolt is that holds it, and which way it points, in degrees. Only for the eye. */ bolt?: Point & { turn: number } };
/** One scene, ready to be built. The five letters come first in `things`. Boards are numbered after all things. */
export type Plan = {
  wood: Plank[];
  /** Walls of glass. */
  glass?: Plank[];
  basket?: Point;
  things: Thing[];
  boards?: Board[];
  ropes?: Rope[];
  pins?: Pin[];
  /** Where the plumb bob hangs. */
  bob: number;
  /** Below this speed things count as still. Lower where things swing. */
  calm?: number;
};

export type Body = {
  x: number; y: number; turn: number;
  vx: number; vy: number; spin: number;
  /** One over the weight, and over how hard it is to turn. 0 means that nothing moves it. */
  im: number; ii: number;
  /** The same two, for when a pin lets go. */
  im0: number; ii0: number;
  /** How much it is pulled down. Less than 0 for a balloon. */
  falls: number;
  /** How much of its speed the air takes away in a second. */
  drag: number;
  /** In front of the shelves: the player holds it, or let go of it there. `over` is whether it still covers one. */
  front: boolean; over: boolean;
  /** Only for boards: where their weight is, how far they turn, and the push of the end stops. */
  cx: number; cy: number; weight: number; low: number; high: number; stop: number;
  /** How far it reaches from its middle. */
  reach: number;
};
/** What a hand passes in front of. */
const WOOD = 1;
/** A round part, or a board when `r` is 0. The first numbers are seen from the body, the last four say where it is now. */
type Part = { body: number; ox: number; oy: number; lean: number; hw: number; hh: number; r: number; far: number; bounce: number; grip: number; what: number; sealed: boolean; x: number; y: number; c: number; s: number };
/** A place where two parts touch. `push`, `rub` and `roll` are how hard, `back` is the speed of a bounce, `mn` and `mt` are how hard it is to move, the others the way there from both middles. */
type Touch = { x: number; y: number; deep: number; push: number; rub: number; roll: number; back: number; mn: number; mt: number; ax: number; ay: number; bx: number; by: number };
/** `on` when they really touch, `hit` is how fast they came together before that. */
type Pair = { A: Part; B: Part; a: Body; b: Body; n: number; on: boolean; hit: number; nx: number; ny: number; bounce: number; grip: number; t: Touch; o: Touch };
type Line = { from: number; to: number; ax: number; ay: number; bx: number; by: number; long: number; push: number; /** Where both ends are now. */ x1: number; y1: number; x2: number; y2: number; nx: number; ny: number; rax: number; ray: number; rbx: number; rby: number; mn: number; want: number; on: boolean };

export type Toy = {
  /** Loose things, then boards on a pivot, then one that never moves. */
  bodies: Body[];
  kinds: Kind[];
  loose: number;
  moving: number;
  parts: Part[];
  lines: Line[];
  pairs: Pair[];
  /** Those that are close, and how far things have moved since that was found out. */
  close: Pair[];
  moved: number;
  room: Room;
  basket: Point | null;
  /** What the finger has, where on it, where the finger is, and for how long. */
  held: { body: number; gx: number; gy: number; x: number; y: number; far: number; time: number } | null;
  pins: { body: number; x: number; y: number; lets: number; nail: boolean; on: boolean }[];
  /** Which things are in the barrel. */
  inside: boolean[];
  /** How long nothing has moved. Then there is nothing to work out. */
  quiet: number;
  still: number;
  gx: number; gy: number;
  left: number;
  /** Seconds since the start. */
  time: number;
};

const WEIGHT: Record<Exclude<Kind, 'board'>, number> = { letter: 0.6, ball: 1, iron: 2, bead: 1.4, tile: 0.5, crate: 0.5, deck: 0.5, balloon: 0.45 };
const BOUNCE: Record<Exclude<Kind, 'board'>, number> = { letter: 0.12, ball: 0.58, iron: 0.12, bead: 0.1, tile: 0.05, crate: 0.1, deck: 0.05, balloon: 0.45 };
const GRIP: Record<Exclude<Kind, 'board'>, number> = { letter: 0.35, ball: 0.6, iron: 0.4, bead: 0.2, tile: 0.3, crate: 0.45, deck: 0.12, balloon: 0.3 };
const RADIUS: Partial<Record<Kind, number>> = { ball: BALL_RADIUS, iron: IRON_RADIUS, bead: BEAD, balloon: BALLOON_RADIUS };
/** Shelves are smooth enough for the letters to slide when the phone is tilted by 8 degrees. */
const SHELF_GRIP = 0.05;
const RAD = Math.PI / 180;

/** How large a thing is. `r` is 0 for a block. */
export function sizeOf({ kind, width = 0 }: Thing): { w: number; h: number; r: number } {
  const r = RADIUS[kind] ?? 0;
  if (r) return { w: 2 * r, h: 2 * r, r };
  if (kind === 'tile') return { w: TILE.width, h: TILE.height, r };
  if (kind === 'crate') return { w: CRATE, h: CRATE, r };
  return kind === 'deck' ? { w: width, h: DECK, r } : { w: BLOCK, h: BLOCK, r };
}
export const DECK = 14;

/** Builds a scene. With `calm` nothing starts by itself: what hangs on a pin waits for a finger. */
export function makeToy(plan: Plan, room: Room, calm = false): Toy {
  const { wood, glass = [], basket, things, boards = [], ropes = [], pins = [] } = plan;
  const body = (x: number, y: number, weight: number, turning: number, turn = 0): Body => {
    const im = weight ? 1 / weight : 0;
    const ii = turning ? 1 / turning : 0;
    return { x, y, turn, vx: 0, vy: 0, spin: 0, im, ii, im0: im, ii0: ii, falls: 1, drag: 0, front: false, over: false, cx: 0, cy: 0, weight: 0, low: 0, high: 0, stop: 0, reach: 0 };
  };
  const part = (of: number, x: number, y: number, w: number, h: number, bounce: number, grip: number, lean = 0, r = 0, what = 0): Part =>
    ({ body: of, ox: x, oy: y, lean, hw: w / 2, hh: h / 2, r, far: r || Math.hypot(w, h) / 2, bounce, grip, what, sealed: false, x, y, c: Math.cos(lean), s: Math.sin(lean) });
  const ground = things.length + boards.length;
  const floor = BOARD.height;
  const wide = room.right - room.left;
  const tall = floor - room.top;
  const loose = things.map((t) => {
    const { w, h, r } = sizeOf(t);
    const weight = (r ? Math.PI * r * r : w * h) * WEIGHT[t.kind];
    const b = body(t.x, t.y, weight, r ? (weight * r * r) / 2 : (weight * (w * w + h * h)) / 12, (t.turn ?? 0) * RAD);
    b.reach = r || Math.hypot(w, h) / 2;
    if (t.kind === 'balloon') { b.falls = -1.1; b.drag = 3; }
    return b;
  });
  for (const rope of ropes) loose[rope.from].drag = Math.max(loose[rope.from].drag, 0.65); // ropes rub where they are tied
  const turning = boards.map((b) => {
    const weight = b.parts.reduce((sum, p) => sum + p.weight, 0);
    const out = body(b.x, b.y, 0, b.parts.reduce((sum, p) => sum + p.weight * ((p.w ** 2 + p.h ** 2) / 12 + p.x ** 2 + p.y ** 2), 0), b.turn * RAD);
    out.weight = weight;
    out.cx = b.parts.reduce((sum, p) => sum + p.weight * p.x, 0) / weight;
    out.cy = b.parts.reduce((sum, p) => sum + p.weight * p.y, 0) / weight;
    out.low = b.low * RAD;
    out.high = b.high * RAD;
    out.reach = Math.max(...b.parts.map((p) => Math.hypot(p.x, p.y) + Math.hypot(p.w, p.h) / 2));
    return out;
  });
  const bodies = [...loose, ...turning, body(0, 0, 0, 0)];
  const parts = [
    // The floor, the ceiling and the walls: thick, and as long as the room, so nothing finds a way around them.
    part(ground, BOARD.width / 2, floor + 100, wide + 400, 200, 0.1, 0.07),
    part(ground, BOARD.width / 2, room.top - 100, wide + 400, 200, 0.1, 0.07),
    part(ground, room.left - 100, floor - tall / 2, 200, tall + 400, 0.1, 0.02),
    part(ground, room.right + 100, floor - tall / 2, 200, tall + 400, 0.1, 0.02),
    ...wood.map((w) => part(ground, w.x, w.y, w.width, w.height ?? SHELF_THICKNESS, 0.1, SHELF_GRIP, (w.angle ?? 0) * RAD, 0, WOOD)),
    ...glass.map((w) => part(ground, w.x, w.y, w.width, w.height ?? 8, 0.1, 0.05, (w.angle ?? 0) * RAD)),
    ...(basket ? [
      ...[-1, 1].map((k) => part(ground, basket.x + k * 36.5 * BARREL.size, basket.y + BARREL.bottom - 34 * BARREL.size, 8 * BARREL.size, 66 * BARREL.size, 0, 0.3, k * Math.atan2(8, 64))),
      part(ground, basket.x, basket.y + BARREL.bottom - 3.5 * BARREL.size, 68 * BARREL.size, 7 * BARREL.size, -0.4, 0.5),
    ] : []),
    ...boards.flatMap((b, i) => b.parts.map((p) => part(things.length + i, p.x, p.y, p.w, p.h, -0.5, p.grip ?? 0.5, (p.lean ?? 0) * RAD))),
    // Blocks before round things: see makePairs.
    ...things.map((t, i) => ({ t, i, ...sizeOf(t) })).sort((a, b) => Number(!!a.r) - Number(!!b.r) || a.i - b.i)
      .map(({ t, i, w, h, r }) => ({ ...part(i, 0, 0, r ? 0 : w, r ? 0 : h, t.bounce ?? BOUNCE[t.kind], t.grip ?? GRIP[t.kind], 0, r), sealed: !!t.sealed })),
  ];
  return {
    bodies, kinds: [...things.map((t) => t.kind), ...boards.map((): Kind => 'board')], loose: things.length, moving: ground, parts,
    lines: ropes.map((l) => ({
      from: l.from, to: l.body ?? ground, ax: l.at.x, ay: l.at.y, bx: l.to.x, by: l.to.y, long: l.long, push: 0,
      x1: 0, y1: 0, x2: 0, y2: 0, nx: 0, ny: 1, rax: 0, ray: 0, rbx: 0, rby: 0, mn: 0, want: 0, on: false,
    })),
    pairs: [], close: [], moved: 0, room, basket: basket ?? null, held: null,
    pins: pins.map((p) => {
      const b = bodies[p.body];
      b.im = b.ii = 0;
      return { body: p.body, x: b.x, y: b.y, lets: calm ? Infinity : p.lets, nail: !!p.nail, on: true };
    }),
    inside: things.map(() => false), quiet: 0, still: plan.calm ?? 20, gx: 0, gy: GRAVITY, left: 0, time: 0,
  };
}

/** Everything that could ever touch. Made on the thread that uses it. */
function makePairs(toy: Toy) {
  'worklet';
  const { parts, bodies, loose } = toy;
  const touch = (): Touch => ({ x: 0, y: 0, deep: 0, push: 0, rub: 0, roll: 0, back: 0, mn: 0, mt: 0, ax: 0, ay: 0, bx: 0, by: 0 });
  const pairs: Pair[] = [];
  for (let i = 0; i < parts.length; i++) {
    const A = parts[i];
    for (let j = i + 1; j < parts.length; j++) {
      const B = parts[j];
      // Parts are listed from fixed to loose and blocks before round things, so `b` is always loose, and round if one of them is.
      if (B.body >= loose || A.body === B.body) continue;
      if (A.body < loose && A.sealed !== B.sealed) continue;
      // The livelier one decides about the bounce. A soft part (below 0) takes some of it away.
      const bounce = Math.max(0, Math.min(0.8, Math.max(A.bounce, B.bounce) + Math.min(0, A.bounce)));
      pairs.push({ A, B, a: bodies[A.body], b: bodies[B.body], n: 0, on: false, hit: 0, nx: 0, ny: 0, bounce, grip: Math.sqrt(A.grip * B.grip), t: touch(), o: touch() });
    }
  }
  toy.pairs = pairs;
  toy.moved = Infinity;
}

/** The corner of two boards between `from` and `to`, if it is close enough to count. */
function corner(out: Pair, x: number, y: number, nx: number, ny: number, front: number, near: number) {
  'worklet';
  const deep = front - nx * x - ny * y;
  if (deep < -near) return;
  const t = out.n ? out.o : out.t;
  out.n++;
  t.x = x + nx * deep / 2;
  t.y = y + ny * deep / 2;
  t.deep = deep;
}

/** Two boards: finds the side on which they overlap least, and up to two corners that stick in. `n` stays 0 when they are apart. */
function boards(A: Part, B: Part, out: Pair, near: number) {
  'worklet';
  const dx = B.x - A.x;
  const dy = B.y - A.y;
  const ax = dx * A.c + dy * A.s;
  const ay = dy * A.c - dx * A.s;
  const c = Math.abs(A.c * B.c + A.s * B.s);
  const s = Math.abs(A.c * B.s - A.s * B.c);
  const g0 = Math.abs(ax) - A.hw - c * B.hw - s * B.hh;
  if (g0 > near) return;
  const g1 = Math.abs(ay) - A.hh - s * B.hw - c * B.hh;
  if (g1 > near) return;
  const bx = dx * B.c + dy * B.s;
  const by = dy * B.c - dx * B.s;
  const g2 = Math.abs(bx) - B.hw - c * A.hw - s * A.hh;
  if (g2 > near) return;
  const g3 = Math.abs(by) - B.hh - s * A.hw - c * A.hh;
  if (g3 > near) return;
  let side = 0;
  let gap = g0;
  let along = ax;
  if (g1 > gap + 0.05) { side = 1; gap = g1; along = ay; }
  if (g2 > gap + 0.3) { side = 2; gap = g2; along = bx; }
  if (g3 > gap + 0.05) { side = 3; along = by; }
  // `P` has the flat side, `Q` brings the corners. The normal points from P to Q.
  const mine = side < 2;
  const P = mine ? A : B;
  const Q = mine ? B : A;
  const across = side % 2 === 0;
  const way = (mine ? 1 : -1) * (along < 0 ? -1 : 1);
  const nx = way * (across ? P.c : -P.s);
  const ny = way * (across ? P.s : P.c);
  const front = nx * P.x + ny * P.y + (across ? P.hw : P.hh);
  const half = across ? P.hh : P.hw;
  // The side of Q that faces P most.
  const u = nx * Q.c + ny * Q.s;
  const w = ny * Q.c - nx * Q.s;
  let x1 = 0;
  let y1 = 0;
  let x2 = 0;
  let y2 = 0;
  if (Math.abs(u) > Math.abs(w)) { x1 = x2 = u > 0 ? -Q.hw : Q.hw; y1 = -Q.hh; y2 = Q.hh; } else { y1 = y2 = w > 0 ? -Q.hh : Q.hh; x1 = -Q.hw; x2 = Q.hw; }
  const wx1 = Q.x + x1 * Q.c - y1 * Q.s;
  const wy1 = Q.y + x1 * Q.s + y1 * Q.c;
  const wx2 = Q.x + x2 * Q.c - y2 * Q.s;
  const wy2 = Q.y + x2 * Q.s + y2 * Q.c;
  // Cut off what hangs over the ends of P's side.
  const tx = -ny;
  const ty = nx;
  const mid = tx * P.x + ty * P.y;
  const t1 = tx * wx1 + ty * wy1 - mid;
  const span = tx * wx2 + ty * wy2 - mid - t1;
  let from = 0;
  let to = 1;
  if (Math.abs(span) > 1e-6) {
    const k1 = (-half - t1) / span;
    const k2 = (half - t1) / span;
    from = Math.max(0, Math.min(k1, k2));
    to = Math.min(1, Math.max(k1, k2));
    if (from > to) return;
  }
  out.nx = mine ? nx : -nx;
  out.ny = mine ? ny : -ny;
  corner(out, wx1 + (wx2 - wx1) * from, wy1 + (wy2 - wy1) * from, nx, ny, front, near);
  corner(out, wx1 + (wx2 - wx1) * to, wy1 + (wy2 - wy1) * to, nx, ny, front, near);
}

/** Finds where a pair touches now, or will within one step: `near` is how far they can come together in that time. The pushes of the step before are kept, so a pile stands still from the start. */
function meet(pair: Pair, near: number) {
  'worklet';
  const { A, B, t } = pair;
  const had = pair.n;
  pair.n = 0;
  const dx = B.x - A.x;
  const dy = B.y - A.y;
  const r = B.r;
  if (r) {
    if (A.r) {
      const far = A.r + r;
      const gap = Math.sqrt(dx * dx + dy * dy) || 0.001;
      if (gap >= far + near) return;
      pair.nx = dx / gap;
      pair.ny = dy / gap;
      t.deep = far - gap;
    } else {
      const u = dx * A.c + dy * A.s;
      const v = dy * A.c - dx * A.s;
      let nu = u > A.hw ? u - A.hw : u < -A.hw ? u + A.hw : 0;
      let nv = v > A.hh ? v - A.hh : v < -A.hh ? v + A.hh : 0;
      let gap = Math.sqrt(nu * nu + nv * nv);
      if (gap >= r + near) return;
      if (gap > 0.001) { nu /= gap; nv /= gap; } else {
        // Its middle is inside the board: out through the nearest side.
        const ou = A.hw - Math.abs(u);
        const ov = A.hh - Math.abs(v);
        nu = ou < ov ? (u < 0 ? -1 : 1) : 0;
        nv = ou < ov ? 0 : v < 0 ? -1 : 1;
        gap = -Math.min(ou, ov);
      }
      pair.nx = nu * A.c - nv * A.s;
      pair.ny = nu * A.s + nv * A.c;
      t.deep = r - gap;
    }
    pair.n = 1;
    t.x = B.x - pair.nx * (r - t.deep / 2);
    t.y = B.y - pair.ny * (r - t.deep / 2);
    if (!had) t.push = t.rub = t.roll = 0;
    return;
  }
  const o = pair.o;
  const x0 = t.x;
  const y0 = t.y;
  const p0 = t.push;
  const r0 = t.rub;
  const x1 = o.x;
  const y1 = o.y;
  const p1 = o.push;
  const r1 = o.rub;
  boards(A, B, pair, near);
  for (let i = 0; i < pair.n; i++) {
    const q = i ? o : t;
    const first = had > 0 && Math.abs(q.x - x0) + Math.abs(q.y - y0) < 5;
    const second = !first && had > 1 && Math.abs(q.x - x1) + Math.abs(q.y - y1) < 5;
    q.push = first ? p0 : second ? p1 : 0;
    q.rub = first ? r0 : second ? r1 : 0;
  }
}

/** Lets go of what a pin holds. */
function free(toy: Toy, pin: Toy['pins'][number]) {
  'worklet';
  const b = toy.bodies[pin.body];
  pin.on = false;
  pin.lets = Infinity;
  b.im = b.im0;
  b.ii = b.ii0;
  toy.quiet = 0;
}

/** Which pairs are close enough to be watched. */
function look(toy: Toy) {
  'worklet';
  const { pairs } = toy;
  const close: Pair[] = [];
  for (let i = 0; i < pairs.length; i++) {
    const pair = pairs[i];
    const { A, B } = pair;
    const dx = B.x - A.x;
    const dy = B.y - A.y;
    const far = B.far + NEAR + 15 + MARGIN;
    let is = false;
    if (A.r) { const all = far + A.r; is = dx < all && dx > -all && dy < all && dy > -all && dx * dx + dy * dy < all * all; } else {
      const u = dx * A.c + dy * A.s;
      const v = dy * A.c - dx * A.s;
      is = u < A.hw + far && u > -A.hw - far && v < A.hh + far && v > -A.hh - far;
    }
    if (is) close.push(pair); else { pair.n = pair.hit = 0; pair.on = false; }
  }
  toy.close = close;
  toy.moved = 0;
}

function step(toy: Toy, events: ToyEvent[]) {
  'worklet';
  const { bodies, parts, lines, held, gx, gy, loose, moving, kinds } = toy;

  // Gravity, the air and the finger.
  for (let i = 0; i < loose; i++) {
    const b = bodies[i];
    if (!b.im) continue;
    if (b.drag) { const keep = 1 - (Math.abs(b.vx) + Math.abs(b.vy) < SLOW ? b.drag + 1.5 : b.drag) * STEP; b.vx *= keep; b.vy *= keep; b.spin *= keep; }
    b.vx += gx * b.falls * STEP;
    b.vy += gy * b.falls * STEP;
    b.over = false;
  }
  for (let i = loose; i < moving; i++) {
    const b = bodies[i];
    const c = Math.cos(b.turn);
    const s = Math.sin(b.turn);
    b.spin += b.weight * ((b.cx * c - b.cy * s) * gy - (b.cx * s + b.cy * c) * gx) * b.ii * STEP;
  }

  let hx = 0;
  let hy = 0;
  let m11 = 0;
  let m12 = 0;
  let m22 = 0;
  let bx = 0;
  let by = 0;
  let px = 0;
  let py = 0;
  let soft = 0;
  let most = 0;
  const hand = held ? bodies[held.body] : null;
  if (held && hand) {
    // A stiff spring from the finger to the place where it took hold.
    const b = hand;
    held.time += STEP;
    held.far = Math.max(held.far, Math.hypot(b.x - held.x, b.y - held.y));
    const c = Math.cos(b.turn);
    const s = Math.sin(b.turn);
    hx = held.gx * c - held.gy * s;
    hy = held.gx * s + held.gy * c;
    const w = 2 * Math.PI * 11;
    const k = (w * w) / b.im;
    const d = (2 * w) / b.im;
    soft = 1 / (STEP * (d + STEP * k));
    const pull = STEP * k * soft;
    bx = (b.x + hx - held.x) * pull;
    by = (b.y + hy - held.y) * pull;
    const k11 = b.im + b.ii * hy * hy + soft;
    const k12 = -b.ii * hx * hy;
    const k22 = b.im + b.ii * hx * hx + soft;
    const det = 1 / (k11 * k22 - k12 * k12);
    m11 = k22 * det;
    m12 = -k12 * det;
    m22 = k11 * det;
    most = (35000 * STEP) / b.im;
    // The hand steadies it, and turns a block the right way up.
    const off = kinds[held.body] === 'letter' ? Math.atan2(Math.sin(b.turn), Math.cos(b.turn)) : 0;
    b.spin += (-off * 90 - b.spin * 12) * STEP;
  }

  // Where everything is, and what touches.
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    if (p.body >= moving) continue;
    const b = bodies[p.body];
    if (p.r) { p.x = b.x; p.y = b.y; continue; }
    const c = Math.cos(b.turn);
    const s = Math.sin(b.turn);
    p.x = b.x + p.ox * c - p.oy * s;
    p.y = b.y + p.ox * s + p.oy * c;
    if (p.lean) { p.c = Math.cos(b.turn + p.lean); p.s = Math.sin(b.turn + p.lean); } else { p.c = c; p.s = s; }
  }
  if (toy.moved > MARGIN / 2) look(toy);
  const close = toy.close;
  const live: Pair[] = [];
  for (let i = 0; i < close.length; i++) {
    const pair = close[i];
    const { A, B, a, b } = pair;
    // Fast things are stopped right at the surface, not a little inside it.
    const near = NEAR + Math.min(15, (Math.abs(b.vx - a.vx) + Math.abs(b.vy - a.vy) + (A.r ? 0 : Math.abs(a.spin) * A.far) + (B.r ? 0 : Math.abs(b.spin) * B.far)) * STEP);
    const dx = B.x - A.x;
    const dy = B.y - A.y;
    const all = A.far + B.far + near;
    if (dx * dx + dy * dy > all * all) pair.n = 0; else meet(pair, near);
    if (!pair.n) { pair.on = false; pair.hit = 0; continue; }
    if (A.what === WOOD && b.front) { b.over = true; pair.n = 0; pair.on = false; pair.hit = 0; continue; }
    if (!(a.im + a.ii + b.im + b.ii)) { pair.n = 0; continue; } // neither can move
    const nx = pair.nx;
    const ny = pair.ny;
    let deepest = -99;
    let now = 0;
    for (let k = 0; k < pair.n; k++) {
      const t = k ? pair.o : pair.t;
      const ax = t.x - a.x;
      const ay = t.y - a.y;
      const qx = t.x - b.x;
      const qy = t.y - b.y;
      t.ax = ax;
      t.ay = ay;
      t.bx = qx;
      t.by = qy;
      const an = ax * ny - ay * nx;
      const bn = qx * ny - qy * nx;
      const at = ax * nx + ay * ny;
      const bt = qx * nx + qy * ny;
      t.mn = 1 / (a.im + b.im + a.ii * an * an + b.ii * bn * bn);
      t.mt = 1 / (a.im + b.im + a.ii * at * at + b.ii * bt * bt);
      const vn = (b.vx - b.spin * qy - a.vx + a.spin * ay) * nx + (b.vy + b.spin * qx - a.vy - a.spin * ax) * ny;
      t.back = t.deep < 0 ? t.deep / STEP : 0; // what is still apart may close the gap
      if (-vn > now) now = -vn;
      if (t.deep > deepest) deepest = t.deep;
    }
    live.push(pair);
    if (deepest < -0.3) { pair.hit = now; if (deepest < -NEAR) pair.on = false; continue; }
    const hit = Math.max(pair.hit, now);
    pair.hit = 0;
    if (hit > SOFTEST) {
      if (pair.t.deep > -0.3) pair.t.back = pair.bounce * hit;
      if (pair.n > 1 && pair.o.deep > -0.3) pair.o.back = pair.bounce * hit;
    }
    if (!pair.on && hit > 70) {
      if (hit > 260) for (let k = 0; k < toy.pins.length; k++) { const pin = toy.pins[k]; if (pin.on && pin.nail && pin.body === B.body) free(toy, pin); } // knocked off its nail
      events.push({ type: 'hit', what: kinds[B.body], speed: hit / 100, edge: pair.A === parts[2] || pair.A === parts[3], hit: { x: pair.t.x, y: pair.t.y, nx, ny } });
    }
    pair.on = true;
  }

  // Ropes: they pull, but never push.
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    const a = bodies[l.from];
    const b = bodies[l.to];
    const c = Math.cos(a.turn);
    const s = Math.sin(a.turn);
    const d = Math.cos(b.turn);
    const e = Math.sin(b.turn);
    l.rax = l.ax * c - l.ay * s;
    l.ray = l.ax * s + l.ay * c;
    l.rbx = l.bx * d - l.by * e;
    l.rby = l.bx * e + l.by * d;
    l.x1 = a.x + l.rax;
    l.y1 = a.y + l.ray;
    l.x2 = b.x + l.rbx;
    l.y2 = b.y + l.rby;
    const dx = l.x1 - l.x2;
    const dy = l.y1 - l.y2;
    const far = Math.sqrt(dx * dx + dy * dy) || 0.001;
    const over = far - l.long;
    l.on = over > -15;
    if (!l.on) { l.push = 0; continue; }
    l.nx = dx / far;
    l.ny = dy / far;
    const an = l.rax * l.ny - l.ray * l.nx;
    const bn = l.rbx * l.ny - l.rby * l.nx;
    l.mn = 1 / (a.im + b.im + a.ii * an * an + b.ii * bn * bn || 1);
    l.want = over > 0 ? Math.min(over, 4) * 0.15 / STEP : over / STEP;
    const j = l.push;
    a.vx -= l.nx * j * a.im;
    a.vy -= l.ny * j * a.im;
    a.spin -= a.ii * an * j;
    b.vx += l.nx * j * b.im;
    b.vy += l.ny * j * b.im;
    b.spin += b.ii * bn * j;
  }

  // The pushes of the step before, to start with.
  for (let k = 0; k < live.length; k++) {
    const pair = live[k];
    const { a, b, nx, ny } = pair;
    for (let i = 0; i < pair.n; i++) {
      const t = i ? pair.o : pair.t;
      const jx = nx * t.push - ny * t.rub;
      const jy = ny * t.push + nx * t.rub;
      a.vx -= jx * a.im;
      a.vy -= jy * a.im;
      a.spin -= a.ii * (t.ax * jy - t.ay * jx + t.roll);
      b.vx += jx * b.im;
      b.vy += jy * b.im;
      b.spin += b.ii * (t.bx * jy - t.by * jx + t.roll);
    }
  }
  const rolling = ROLLING + (EASY - ROLLING) * Math.min(1, Math.abs(gx) / (0.05 * GRAVITY));
  for (let i = loose; i < moving; i++) bodies[i].spin += bodies[i].stop;
  for (let round = 0; round < ROUNDS; round++) {
    if (hand) {
      const b = hand;
      const cx = -(b.vx - b.spin * hy + bx + soft * px);
      const cy = -(b.vy + b.spin * hx + by + soft * py);
      const ox = px;
      const oy = py;
      px += m11 * cx + m12 * cy;
      py += m12 * cx + m22 * cy;
      const size = Math.hypot(px, py);
      if (size > most) { px *= most / size; py *= most / size; }
      const jx = px - ox;
      const jy = py - oy;
      b.vx += jx * b.im;
      b.vy += jy * b.im;
      b.spin += b.ii * (hx * jy - hy * jx);
    }
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i];
      if (!l.on) continue;
      const a = bodies[l.from];
      const b = bodies[l.to];
      const vx = a.vx - a.spin * l.ray - b.vx + b.spin * l.rby;
      const vy = a.vy + a.spin * l.rax - b.vy - b.spin * l.rbx;
      const push = Math.max(0, l.push + (vx * l.nx + vy * l.ny + l.want) * l.mn);
      const j = push - l.push;
      l.push = push;
      const jx = l.nx * j;
      const jy = l.ny * j;
      a.vx -= jx * a.im;
      a.vy -= jy * a.im;
      a.spin -= a.ii * (l.rax * jy - l.ray * jx);
      b.vx += jx * b.im;
      b.vy += jy * b.im;
      b.spin += b.ii * (l.rbx * jy - l.rby * jx);
    }
    for (let k = 0; k < live.length; k++) {
      const pair = live[k];
      const { a, b, nx, ny, grip, n } = pair;
      const { im, ii } = b;
      const fixed = !(a.im + a.ii);
      for (let i = 0; i < n; i++) {
        const t = i ? pair.o : pair.t;
        const tbx = t.bx;
        const tby = t.by;
        let vx = b.vx - b.spin * tby;
        let vy = b.vy + b.spin * tbx;
        if (!fixed) { vx += a.spin * t.ay - a.vx; vy -= a.spin * t.ax + a.vy; }
        const was = t.push;
        const old = t.rub;
        let push = was + (t.back - vx * nx - vy * ny) * t.mn;
        if (push < 0) push = 0;
        const top = grip * push;
        let rub = old - (vy * nx - vx * ny) * t.mt;
        if (rub > top) rub = top; else if (rub < -top) rub = -top;
        const dn = push - was;
        const dt = rub - old;
        t.push = push;
        t.rub = rub;
        const jx = nx * dn - ny * dt;
        const jy = ny * dn + nx * dt;
        let turn = 0;
        if (pair.B.r) {
          const limit = rolling * pair.B.r * push;
          turn = t.roll - (b.spin - a.spin) / (a.ii + ii);
          if (turn > limit) turn = limit; else if (turn < -limit) turn = -limit;
          const more = turn - t.roll;
          t.roll = turn;
          turn = more;
        }
        b.vx += jx * im;
        b.vy += jy * im;
        b.spin += ii * (tbx * jy - tby * jx + turn);
        if (fixed) continue;
        a.vx -= jx * a.im;
        a.vy -= jy * a.im;
        a.spin -= a.ii * (t.ax * jy - t.ay * jx + turn);
      }
    }
    // A board on a pivot goes as far as its end stops.
    for (let i = loose; i < moving; i++) {
      const b = bodies[i];
      if (!b.ii) continue;
      const was = b.stop;
      if (b.turn > (b.low + b.high) / 2) b.stop = Math.min(0, was + (b.high - b.turn) / STEP - b.spin); else b.stop = Math.max(0, was + (b.low - b.turn) / STEP - b.spin);
      b.spin += b.stop - was;
    }
  }

  // On to the next place.
  let moved = 0; // the most any thing moves, in units
  for (let i = 0; i < moving; i++) {
    const b = bodies[i];
    const speed = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
    if (speed > FASTEST) { b.vx *= FASTEST / speed; b.vy *= FASTEST / speed; }
    b.x += b.vx * STEP;
    b.y += b.vy * STEP;
    b.turn += b.spin * STEP;
    const way = (Math.min(speed, FASTEST) + Math.abs(b.spin) * (i < loose ? 20 : b.reach)) * STEP;
    if (way > moved) moved = way;
  }
  toy.moved += moved;
  for (let k = 0; k < live.length; k++) {
    const pair = live[k];
    // What still overlaps moves apart, without gaining speed.
    const { a, b, n } = pair;
    for (let i = 0; i < n; i++) {
      const t = i ? pair.o : pair.t;
      const over = Math.min(4, t.deep - SLOP) * (n > 1 ? 0.15 : 0.3);
      if (over <= 0) continue;
      const j = over * t.mn;
      const jx = pair.nx * j;
      const jy = pair.ny * j;
      a.x -= jx * a.im;
      a.y -= jy * a.im;
      a.turn -= a.ii * (t.ax * jy - t.ay * jx);
      b.x += jx * b.im;
      b.y += jy * b.im;
      b.turn += b.ii * (t.bx * jy - t.by * jx);
    }
  }
  for (let i = 0; i < loose; i++) { const b = bodies[i]; if (b.front && !b.over && b !== hand) b.front = false; }
  for (let i = loose; i < moving; i++) { const b = bodies[i]; b.turn = Math.max(b.low, Math.min(b.high, b.turn)); }
  // What only shivers a little, too little to see, may take longer to fall asleep.
  toy.quiet = held || moved > toy.still * STEP ? 0 : toy.quiet + (moved > toy.still * 0.15 * STEP ? STEP / 8 : STEP);

  // A ball in the barrel counts once, until it is taken out.
  const basket = toy.basket;
  if (!basket) return;
  const { halfWidth, top, bottom } = BASKET.inside;
  for (let i = 0; i < loose; i++) {
    if (kinds[i] !== 'ball') continue;
    const b = bodies[i];
    const x = Math.abs(b.x - basket.x);
    const y = b.y - basket.y;
    if (toy.inside[i]) { if (x > halfWidth + 6 || y < top - 20) toy.inside[i] = false; continue; }
    if (x > halfWidth || y < top + 16 || y > bottom || b === hand) continue;
    toy.inside[i] = true;
    events.push({ type: 'score' });
  }
}

/** Nothing moves and nothing is about to. */
export function asleep(toy: Toy) {
  'worklet';
  if (toy.quiet <= 0.5 || toy.held) return false;
  for (let i = 0; i < toy.pins.length; i++) if (toy.pins[i].on && toy.pins[i].lets < Infinity) return false;
  return true;
}

/** Moves everything on by some seconds and tells what happened. `gx` and `gy` are which way down is, and how hard. */
export function runToy(toy: Toy, seconds: number, gx = 0, gy = GRAVITY): ToyEvent[] {
  'worklet';
  const events: ToyEvent[] = [];
  if (!toy.pairs.length) makePairs(toy);
  if (toy.quiet <= 0.5) { toy.gx = gx; toy.gy = gy; } else if (Math.abs(gx - toy.gx) + Math.abs(gy - toy.gy) > STIR) { toy.gx = gx; toy.gy = gy; toy.quiet = 0; }
  if (asleep(toy)) return events;
  toy.left = Math.min(toy.left + seconds, 0.05);
  while (toy.left >= STEP - 1e-6) {
    toy.left -= STEP;
    toy.time += STEP;
    for (let i = 0; i < toy.pins.length; i++) {
      const pin = toy.pins[i];
      if (!pin.on || pin.lets === Infinity) continue;
      pin.lets -= STEP;
      if (pin.lets <= 0) free(toy, pin);
    }
    step(toy, events);
  }
  return events;
}

/** How far a place is from the edge of a thing. 0 inside. */
function gapTo(toy: Toy, body: number, at: Point) {
  'worklet';
  const b = toy.bodies[body];
  let best = Infinity;
  for (let i = 0; i < toy.parts.length; i++) {
    const p = toy.parts[i];
    if (p.body !== body) continue;
    const c = Math.cos(b.turn);
    const s = Math.sin(b.turn);
    const dx = at.x - b.x - (p.ox * c - p.oy * s);
    const dy = at.y - b.y - (p.ox * s + p.oy * c);
    const gap = p.r ? Math.hypot(dx, dy) - p.r : Math.hypot(Math.max(0, Math.abs(dx * c + dy * s) - p.hw), Math.max(0, Math.abs(dy * c - dx * s) - p.hh));
    if (gap < best) best = gap;
  }
  return Math.max(0, best);
}

/** A finger goes down: it takes the nearest thing, or opens a board that is held shut. Gives back what, or -1 when there is nothing. */
export function grab(toy: Toy, at: Point): number {
  'worklet';
  const { bodies, loose, moving } = toy;
  let best = -1;
  let near = REACH;
  let middle = Infinity;
  for (let i = 0; i < moving; i++) {
    const b = bodies[i];
    if (i >= loose && b.ii) continue; // a board that turns already
    if (i < loose && toy.kinds[i] === 'bead') continue;
    const far = Math.hypot(at.x - b.x, at.y - b.y);
    const gap = gapTo(toy, i, at);
    if (gap > near || (gap === near && far >= middle)) continue;
    best = i;
    near = gap;
    middle = far;
  }
  if (best < 0) return best;
  for (let i = 0; i < toy.pins.length; i++) { const pin = toy.pins[i]; if (pin.on && (pin.body === best || (best >= loose && pin.body >= loose))) free(toy, pin); }
  toy.quiet = 0;
  if (best >= loose) return best;
  const b = bodies[best];
  b.front = true;
  // A finger next to a thing takes it by its middle. On a block it matters where it is taken: it swings from there.
  const c = Math.cos(b.turn);
  const s = Math.sin(b.turn);
  const by = near > 0 || toy.kinds[best] === 'ball' || toy.kinds[best] === 'iron' || toy.kinds[best] === 'balloon' ? 0 : 0.6;
  const dx = (at.x - b.x) * by;
  const dy = (at.y - b.y) * by;
  toy.held = { body: best, gx: dx * c + dy * s, gy: dy * c - dx * s, x: at.x, y: at.y, far: 0, time: 0 };
  return best;
}

/** The finger moves. It cannot leave the room. */
export function drag(toy: Toy, at: Point) {
  'worklet';
  const { held, room } = toy;
  if (!held) return;
  held.x = Math.max(room.left + 4, Math.min(room.right - 4, at.x));
  held.y = Math.max(room.top + 4, Math.min(BOARD.height - 10, at.y));
}

/** Lets go. A thing keeps the speed it has. What hung on a nail stays there when it is held to it. */
export function letGo(toy: Toy) {
  'worklet';
  const { held, bodies, pairs, pins } = toy;
  if (!held) return;
  toy.held = null;
  toy.quiet = 0;
  const b = bodies[held.body];
  // What the hand pressed together must not fly apart. Over a shelf a thing lands on it, unless it is thrown.
  let above = Math.hypot(b.vx, b.vy) < 250;
  for (let i = 0; i < pairs.length; i++) {
    const pair = pairs[i];
    const { A, B } = pair;
    if (A.body === held.body || B.body === held.body) pair.t.push = pair.t.rub = pair.t.roll = pair.o.push = pair.o.rub = pair.o.roll = 0;
    if (A.what !== WOOD || B.body !== held.body || pair.a.im) continue;
    const u = Math.abs((B.x - A.x) * A.c + (B.y - A.y) * A.s);
    const v = (B.y - A.y) * A.c - (B.x - A.x) * A.s;
    if (u < A.hw + B.far && Math.abs(v) < A.hh + B.far && (u > A.hw || v * (toy.gy < 0 ? -1 : 1) > -A.hh - (B.r || B.hh) * 0.5)) above = false;
  }
  if (above) b.front = false;
  for (let i = 0; i < pins.length; i++) {
    const pin = pins[i];
    if (pin.on || !pin.nail || pin.body !== held.body || held.time <= TAP || Math.hypot(b.x - pin.x, b.y - pin.y) > 20 || Math.hypot(b.vx, b.vy) > 160) continue;
    b.x = pin.x;
    b.y = pin.y;
    b.vx = b.vy = b.spin = b.im = b.ii = 0;
    pin.on = true;
  }
}
