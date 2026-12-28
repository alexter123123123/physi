import { HOME } from '../levels/home';
import { BALL_RADIUS, BARREL, BASKET, IRON_RADIUS, SEESAW, seesawAngle, SHELF_THICKNESS } from './shapes';
import { BOARD, type Hit, type Point } from './types';

/**
 * The home screen's physics. One world for everything on it: the name of the game in wooden blocks, basketballs, a bowling ball,
 * a seesaw and a barrel. They all have weight, push each other, tip over, pile up and come to rest. Nothing floats, nobody puts
 * anything back, and nothing appears or disappears.
 *
 * Nobody knows what the player will do, so it cannot be worked out ahead of time like a level. It runs on the thread that draws,
 * so every function here is a worklet that changes a plain object. Bodies are named by their number, because an object that is
 * used in two places becomes two objects on the way to that thread.
 *
 * It works like the engine of the levels: find where things touch, then settle all the pushes between them a few times over.
 */
export const LETTERS = ['P', 'H', 'Y', 'S', 'I'] as const;
export const BLOCK = 56;
export const BALLS = 3;

const GAP = 4;
export const SHELF = 300;
const STEP = 1 / 120;
const ROUNDS = 8; // how often the pushes are settled in one step
const GRAVITY = 980; // units a second, every second
const FASTEST = 1800; // nothing may pass through a board in one step
const REACH = 34; // units next to a thing in which a finger still picks it up
const SLOP = 0.4; // things at rest overlap this much, so they keep touching
const NEAR = 1; // things this close are watched, so nothing at rest falls and lands over and over
const SOFTEST = 60; // below this speed nothing bounces
const TAP = 0.25; // seconds
const ROLLING = 1; // a ball does not roll forever, and lies still on the slightest slope

const FIRST_BALL = LETTERS.length;
const IRON = FIRST_BALL + BALLS;
const SEE = IRON + 1;
const GROUND = SEE + 1; // everything that never moves
const SHELF_PART = 0;

export type ToyEvent =
  | { type: 'hit'; what: 'letter' | 'ball' | 'iron'; /** In m/s. */ speed: number; hit: Hit; /** Against the edge of the screen. */ edge: boolean }
  | { type: 'score' };

export type Body = {
  x: number; y: number; turn: number;
  vx: number; vy: number; spin: number;
  /** One over the weight, and over how hard it is to turn. 0 means that nothing moves it. */
  im: number; ii: number;
  /** In front of the shelf: the player holds it, or let go of it there. */
  front: boolean;
};
/** A round part, or a board when `r` is 0. The first numbers are seen from the body, the last four say where it is now. */
type Part = { body: number; ox: number; oy: number; lean: number; hw: number; hh: number; r: number; far: number; bounce: number; grip: number; x: number; y: number; c: number; s: number };
/** A place where two parts touch. `push`, `rub` and `roll` are how hard, `back` is the speed of a bounce, `mn` and `mt` are how hard it is to move. */
type Touch = { x: number; y: number; deep: number; push: number; rub: number; roll: number; back: number; mn: number; mt: number };
/** `on` when they really touch, `hit` is how fast they came together before that. */
type Pair = { a: number; b: number; n: number; on: boolean; hit: number; nx: number; ny: number; bounce: number; grip: number; touches: [Touch, Touch] };

export type Toy = {
  bodies: Body[];
  parts: Part[];
  pairs: Pair[];
  sides: { left: number; right: number; top: number };
  shelf: number;
  /** What the finger has, where on it, where the finger is, and for how long. */
  held: { body: number; gx: number; gy: number; x: number; y: number; far: number; time: number } | null;
  /** The bowling ball hangs on its nail. */
  hangs: boolean;
  /** Seconds until the nail lets go by itself. */
  lets: number;
  /** Which balls are in the barrel. */
  inside: boolean[];
  /** How long nothing has moved. Then there is nothing to work out. */
  quiet: number;
  stop: number;
  lean: number;
  left: number;
};

const LOW = SEESAW.rest * (Math.PI / 180);
const HIGH = -SEESAW.tip * (Math.PI / 180);
const PLANK_WEIGHT = SEESAW.arm * 2 * SEESAW.thickness * 0.6;
const LIP = { w: 6, h: SEESAW.cup.height, weight: 6 * SEESAW.cup.height * 0.3, y: -(SEESAW.thickness + SEESAW.cup.height) / 2 };
const LIPS = [SEESAW.arm - 3, SEESAW.arm - SEESAW.cup.width];
/** How hard the cup's two lips pull their side down, and how hard the whole seesaw is to turn. */
const PULL = { x: LIP.weight * (LIPS[0] + LIPS[1]), y: LIP.weight * 2 * LIP.y };
const SEE_TURN = (PLANK_WEIGHT * ((SEESAW.arm * 2) ** 2 + SEESAW.thickness ** 2)) / 12 + LIP.weight * (LIPS[0] ** 2 + LIPS[1] ** 2 + 2 * LIP.y ** 2);

/** Where each letter stands on the shelf. */
export function letterHome(i: number, shelf: number): Point {
  'worklet';
  return { x: BOARD.width / 2 + (i - (LETTERS.length - 1) / 2) * (BLOCK + GAP), y: shelf - SHELF_THICKNESS / 2 - BLOCK / 2 };
}
export const shelfOf = (y: number) => ({ x: BOARD.width / 2, y, width: SHELF });

/** `sides` are the edges of the screen, `top` its upper edge. `calm` starts with every letter in place, and the bowling ball waits for a finger. */
export function makeToy(shelf: number, sides: Toy['sides'], calm = false): Toy {
  const body = (x: number, y: number, weight: number, turning: number, turn = 0): Body =>
    ({ x, y, turn, vx: 0, vy: 0, spin: 0, im: weight ? 1 / weight : 0, ii: turning ? 1 / turning : 0, front: false });
  const round = (x: number, y: number, r: number, density: number) => body(x, y, Math.PI * r * r * density, (Math.PI * r ** 4 * density) / 2);
  const part = (of: number, x: number, y: number, w: number, h: number, bounce: number, grip: number, lean = 0, r = 0): Part =>
    ({ body: of, ox: x, oy: y, lean, hw: w / 2, hh: h / 2, r, far: r || Math.hypot(w, h) / 2, bounce, grip, x, y, c: Math.cos(lean), s: Math.sin(lean) });
  const { basket, seesaw, wood } = HOME;
  const see = seesaw!;
  const lean = Math.atan2(8, 64);
  const [floor, wide] = [BOARD.height, sides.right - sides.left];
  const weight = BLOCK * BLOCK * 0.6;
  return {
    bodies: [
      ...LETTERS.map((_, i) => {
        const at = letterHome(i, shelf);
        return body(at.x, calm ? at.y : sides.top - 50 - i * 34, weight, (weight * BLOCK * BLOCK) / 6, calm ? 0 : i % 2 ? 0.015 : -0.015);
      }),
      round(HOME.ball.x, HOME.ball.y, BALL_RADIUS, 1),
      round(sides.left + 20, floor - BALL_RADIUS, BALL_RADIUS, 1),
      round(sides.right - 18, floor - BALL_RADIUS, BALL_RADIUS, 1),
      round(HOME.irons![0].x, HOME.irons![0].y, IRON_RADIUS, 2),
      body(see.x, see.y, 0, SEE_TURN, (seesawAngle(see) * Math.PI) / 180),
      body(0, 0, 0, 0),
    ],
    parts: [
      part(GROUND, BOARD.width / 2, shelf, SHELF, SHELF_THICKNESS, 0.1, 0.5),
      part(GROUND, sides.left + wide / 2, floor + 100, wide + 800, 200, 0.1, 0.5),
      part(GROUND, sides.left - 100, floor - 2000, 200, 5000, 0.1, 0.2),
      part(GROUND, sides.right + 100, floor - 2000, 200, 5000, 0.1, 0.2),
      ...wood.map((w) => part(GROUND, w.x, w.y, w.width, SHELF_THICKNESS, 0.1, 0.5)),
      ...[-1, 1].map((k) => part(GROUND, basket.x + k * 36.5 * BARREL.size, basket.y + BARREL.bottom - 34 * BARREL.size, 8 * BARREL.size, 66 * BARREL.size, 0, 0.3, k * lean)),
      part(GROUND, basket.x, basket.y + BARREL.bottom - 3.5 * BARREL.size, 68 * BARREL.size, 7 * BARREL.size, -0.4, 0.5),
      // The seesaw's stand is wider at the bottom.
      ...[-1, 1].map((k) => part(GROUND, see.x + k * 9, see.y + 16, 8, 43, 0.1, 0.4, k * -Math.atan2(15, 40))),
      part(SEE, 0, 0, SEESAW.arm * 2, SEESAW.thickness, -0.5, 0.5),
      ...LIPS.map((x) => part(SEE, x, LIP.y, LIP.w, LIP.h, -0.5, 0.4)),
      ...LETTERS.map((_, i) => part(i, 0, 0, BLOCK, BLOCK, 0.12, 0.5)),
      ...Array.from({ length: BALLS }, (_, i) => part(FIRST_BALL + i, 0, 0, 0, 0, 0.58, 0.6, 0, BALL_RADIUS)),
      part(IRON, 0, 0, 0, 0, 0.12, 0.4, 0, IRON_RADIUS),
    ],
    pairs: [], sides, shelf, held: null, hangs: true, lets: calm ? Infinity : 2.2,
    inside: Array.from({ length: BALLS }, () => false), quiet: 0, stop: 0, lean: 0, left: 0,
  };
}

/** Everything that could ever touch. Made on the thread that uses it. */
function makePairs({ parts }: Toy): Pair[] {
  'worklet';
  const touch = (): Touch => ({ x: 0, y: 0, deep: 0, push: 0, rub: 0, roll: 0, back: 0, mn: 0, mt: 0 });
  const pairs: Pair[] = [];
  for (let i = 0; i < parts.length; i++) {
    for (let j = i + 1; j < parts.length; j++) {
      const [p, q] = [parts[i], parts[j]];
      // Parts are listed from fixed to loose and boards before balls, so `b` is always loose, and round if one of them is.
      if (q.body >= SEE || p.body === q.body) continue;
      // The livelier one decides about the bounce. A soft part (below 0) takes some of it away.
      const bounce = Math.max(0, Math.min(0.7, Math.max(p.bounce, q.bounce) + Math.min(0, p.bounce)));
      pairs.push({ a: i, b: j, n: 0, on: false, hit: 0, nx: 0, ny: 0, bounce, grip: Math.sqrt(p.grip * q.grip), touches: [touch(), touch()] });
    }
  }
  return pairs;
}

/** Two boards: finds the side on which they overlap least, and up to two corners that stick in. `n` stays 0 when they are apart. */
function boards(A: Part, B: Part, out: Pair, near: number) {
  'worklet';
  const dx = B.x - A.x;
  const dy = B.y - A.y;
  const ax = dx * A.c + dy * A.s;
  const ay = dy * A.c - dx * A.s;
  const bx = dx * B.c + dy * B.s;
  const by = dy * B.c - dx * B.s;
  const c = Math.abs(A.c * B.c + A.s * B.s);
  const s = Math.abs(A.c * B.s - A.s * B.c);
  const gaps = [
    Math.abs(ax) - A.hw - c * B.hw - s * B.hh, Math.abs(ay) - A.hh - s * B.hw - c * B.hh,
    Math.abs(bx) - B.hw - c * A.hw - s * A.hh, Math.abs(by) - B.hh - s * A.hw - c * A.hh,
  ];
  let side = 0;
  for (let i = 0; i < 4; i++) {
    if (gaps[i] > near) return;
    if (gaps[i] > gaps[side] + (i === 2 ? 0.3 : 0.05)) side = i;
  }
  // `P` has the flat side, `Q` brings the corners. The normal points from P to Q.
  const mine = side < 2;
  const P = mine ? A : B;
  const Q = mine ? B : A;
  const across = side % 2 === 0;
  const way = (mine ? 1 : -1) * ([ax, ay, bx, by][side] < 0 ? -1 : 1);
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
  const t2 = tx * wx2 + ty * wy2 - mid;
  const span = t2 - t1;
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
  for (const k of [from, to]) {
    const x = wx1 + (wx2 - wx1) * k;
    const y = wy1 + (wy2 - wy1) * k;
    const deep = front - nx * x - ny * y;
    if (deep < -near) continue;
    const t = out.touches[out.n++];
    t.x = x + nx * deep / 2;
    t.y = y + ny * deep / 2;
    t.deep = deep;
  }
}

/** Finds where a pair touches now, or will within one step: `near` is how far they can come together in that time. The pushes of the step before are kept, so a pile stands still from the start. */
function meet(pair: Pair, A: Part, B: Part, near: number) {
  'worklet';
  const t = pair.touches[0];
  const o = pair.touches[1];
  const had = pair.n;
  const x0 = t.x;
  const y0 = t.y;
  const p0 = t.push;
  const r0 = t.rub;
  const x1 = o.x;
  const y1 = o.y;
  const p1 = o.push;
  const r1 = o.rub;
  pair.n = 0;
  const dx = B.x - A.x;
  const dy = B.y - A.y;
  if (!B.r) boards(A, B, pair, near);
  else if (A.r) {
    const gap = Math.hypot(dx, dy) || 0.001;
    if (gap >= A.r + B.r + near) return;
    pair.n = 1;
    pair.nx = dx / gap;
    pair.ny = dy / gap;
    t.deep = A.r + B.r - gap;
  } else {
    const u = dx * A.c + dy * A.s;
    const v = dy * A.c - dx * A.s;
    let nu = u - Math.max(-A.hw, Math.min(A.hw, u));
    let nv = v - Math.max(-A.hh, Math.min(A.hh, v));
    let gap = Math.hypot(nu, nv);
    if (gap >= B.r + near) return;
    if (gap > 0.001) { nu /= gap; nv /= gap; } else {
      // Its middle is inside the board: out through the nearest side.
      const ou = A.hw - Math.abs(u);
      const ov = A.hh - Math.abs(v);
      nu = ou < ov ? (u < 0 ? -1 : 1) : 0;
      nv = ou < ov ? 0 : v < 0 ? -1 : 1;
      gap = -Math.min(ou, ov);
    }
    pair.n = 1;
    pair.nx = nu * A.c - nv * A.s;
    pair.ny = nu * A.s + nv * A.c;
    t.deep = B.r - gap;
  }
  if (pair.n && B.r) {
    t.x = B.x - pair.nx * (B.r - t.deep / 2);
    t.y = B.y - pair.ny * (B.r - t.deep / 2);
    t.push = had ? p0 : 0;
    t.rub = had ? r0 : 0;
    if (!had) t.roll = 0;
    return;
  }
  for (let i = 0; i < pair.n; i++) {
    const q = i ? o : t;
    const first = had > 0 && Math.abs(q.x - x0) + Math.abs(q.y - y0) < 5;
    const second = !first && had > 1 && Math.abs(q.x - x1) + Math.abs(q.y - y1) < 5;
    q.push = first ? p0 : second ? p1 : 0;
    q.rub = first ? r0 : second ? r1 : 0;
  }
}

function step(toy: Toy, events: ToyEvent[]) {
  'worklet';
  const { bodies, parts, pairs, held, lean } = toy;
  const see = bodies[SEE];

  // Gravity, and the finger.
  for (let i = 0; i < SEE; i++) {
    const b = bodies[i];
    if (i === IRON && toy.hangs) continue;
    b.vx += lean * STEP;
    b.vy += GRAVITY * STEP;
  }
  const sc = Math.cos(see.turn);
  const ss = Math.sin(see.turn);
  see.spin += ((PULL.x * sc - PULL.y * ss) * GRAVITY - (PULL.x * ss + PULL.y * sc) * lean) * see.ii * STEP;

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
  if (held) {
    // A stiff spring from the finger to the place where it took hold.
    const b = bodies[held.body];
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
    [m11, m12, m22] = [k22 * det, -k12 * det, k11 * det];
    most = (35000 * STEP) / b.im;
    // The hand steadies it, and turns a block the right way up.
    const off = held.body < FIRST_BALL ? Math.atan2(Math.sin(b.turn), Math.cos(b.turn)) : 0;
    b.spin += (-off * 90 - b.spin * 12) * STEP;
  }

  // Where everything is, and what touches.
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    if (p.body === GROUND) continue;
    const b = bodies[p.body];
    const c = Math.cos(b.turn);
    const s = Math.sin(b.turn);
    p.c = c;
    p.s = s;
    p.x = b.x + p.ox * c - p.oy * s;
    p.y = b.y + p.ox * s + p.oy * c;
  }
  for (let i = 0; i < pairs.length; i++) {
    const pair = pairs[i];
    const A = parts[pair.a];
    const B = parts[pair.b];
    const dx = B.x - A.x;
    const dy = B.y - A.y;
    const far = A.far + B.far + NEAR;
    if (dx > far + 15 || dx < -far - 15 || dy > far + 15 || dy < -far - 15) {
      pair.n = pair.hit = 0;
      pair.on = false;
      if (pair.a === SHELF_PART && !(held && held.body === B.body)) bodies[B.body].front = false;
      continue;
    }
    const a = bodies[A.body];
    const b = bodies[B.body];
    // Fast things are stopped right at the surface, not a little inside it.
    const near = NEAR + Math.min(15, (Math.abs(b.vx - a.vx) + Math.abs(b.vy - a.vy) + Math.abs(a.spin) * A.far + Math.abs(b.spin) * B.far) * STEP);
    meet(pair, A, B, near);
    if (pair.a === SHELF_PART && b.front) {
      if (!pair.n && !(held && held.body === B.body)) b.front = false;
      pair.n = 0;
    }
    if (!pair.n) { pair.on = false; pair.hit = 0; continue; }
    const nx = pair.nx;
    const ny = pair.ny;
    const hung = toy.hangs && B.body === IRON;
    const imb = hung ? 0 : b.im;
    const iib = hung ? 0 : b.ii;
    if (!(a.im + a.ii + imb + iib)) { pair.n = 0; continue; } // neither can move
    let deepest = -99;
    let now = 0;
    for (let k = 0; k < pair.n; k++) {
      const t = pair.touches[k];
      const rax = t.x - a.x;
      const ray = t.y - a.y;
      const rbx = t.x - b.x;
      const rby = t.y - b.y;
      const an = rax * ny - ray * nx;
      const bn = rbx * ny - rby * nx;
      const at = rax * nx + ray * ny;
      const bt = rbx * nx + rby * ny;
      t.mn = 1 / (a.im + imb + a.ii * an * an + iib * bn * bn);
      t.mt = 1 / (a.im + imb + a.ii * at * at + iib * bt * bt);
      const vn = (b.vx - b.spin * rby - a.vx + a.spin * ray) * nx + (b.vy + b.spin * rbx - a.vy - a.spin * rax) * ny;
      t.back = Math.min(0, t.deep / STEP); // what is still apart may close the gap
      now = Math.max(now, -vn);
      deepest = Math.max(deepest, t.deep);
    }
    if (deepest < -0.3) { pair.hit = now; if (deepest < -NEAR) pair.on = false; continue; }
    const hit = Math.max(pair.hit, now);
    pair.hit = 0;
    if (hit > SOFTEST) for (let k = 0; k < pair.n; k++) if (pair.touches[k].deep > -0.3) pair.touches[k].back = pair.bounce * hit;
    if (!pair.on && hit > 70) {
      if (toy.hangs && hit > 260 && B.body === IRON) toy.hangs = false; // knocked off its nail
      const t = pair.touches[0];
      const what = B.body < FIRST_BALL ? 'letter' : B.body < IRON ? 'ball' : 'iron';
      events.push({ type: 'hit', what, speed: hit / 100, edge: pair.a === 2 || pair.a === 3, hit: { x: t.x, y: t.y, nx, ny } });
    }
    pair.on = true;
  }

  // The pushes. `share` is a push on both sides of a touch.
  const stuck = toy.hangs ? IRON : -1;
  const share = (pair: Pair, t: Touch, jx: number, jy: number) => {
    const ai = parts[pair.a].body;
    const bi = parts[pair.b].body;
    const a = bodies[ai];
    const b = bodies[bi];
    if (ai !== stuck) { a.vx -= jx * a.im; a.vy -= jy * a.im; a.spin -= a.ii * ((t.x - a.x) * jy - (t.y - a.y) * jx); }
    if (bi !== stuck) { b.vx += jx * b.im; b.vy += jy * b.im; b.spin += b.ii * ((t.x - b.x) * jy - (t.y - b.y) * jx); }
  };
  const twist = (pair: Pair, j: number) => {
    const ai = parts[pair.a].body;
    const bi = parts[pair.b].body;
    if (ai !== stuck) bodies[ai].spin -= bodies[ai].ii * j;
    if (bi !== stuck) bodies[bi].spin += bodies[bi].ii * j;
  };
  const live: Pair[] = [];
  for (let k = 0; k < pairs.length; k++) {
    const pair = pairs[k];
    if (!pair.n) continue;
    live.push(pair);
    for (let i = 0; i < pair.n; i++) {
      const t = pair.touches[i];
      share(pair, t, pair.nx * t.push - pair.ny * t.rub, pair.ny * t.push + pair.nx * t.rub);
      if (parts[pair.b].r) twist(pair, t.roll);
    }
  }
  let stop = toy.stop; // the push of the seesaw's own end stops, also kept from the step before
  see.spin += stop;
  for (let round = 0; round < ROUNDS; round++) {
    if (held) {
      const b = bodies[held.body];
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
    for (let k = 0; k < live.length; k++) {
      const pair = live[k];
      const nx = pair.nx;
      const ny = pair.ny;
      const a = bodies[parts[pair.a].body];
      const b = bodies[parts[pair.b].body];
      for (let i = 0; i < pair.n; i++) {
        const t = pair.touches[i];
        const vx = b.vx - b.spin * (t.y - b.y) - a.vx + a.spin * (t.y - a.y);
        const vy = b.vy + b.spin * (t.x - b.x) - a.vy - a.spin * (t.x - a.x);
        const push = Math.max(0, t.push + (t.back - vx * nx - vy * ny) * t.mn);
        const top = pair.grip * push;
        const rub = Math.max(-top, Math.min(top, t.rub - (vy * nx - vx * ny) * t.mt));
        const dn = push - t.push;
        const dt = rub - t.rub;
        t.push = push;
        t.rub = rub;
        share(pair, t, nx * dn - ny * dt, ny * dn + nx * dt);
        if (!parts[pair.b].r) continue;
        const roll = Math.max(-ROLLING * push, Math.min(ROLLING * push, t.roll - (b.spin - a.spin) / (a.ii + b.ii)));
        twist(pair, roll - t.roll);
        t.roll = roll;
      }
    }
    // Down to the ground on the side of the cup, and a little way up.
    const was = stop;
    if (see.turn > (LOW + HIGH) / 2) stop = Math.min(0, stop + (LOW - see.turn) / STEP - see.spin); else stop = Math.max(0, stop + (HIGH - see.turn) / STEP - see.spin);
    see.spin += stop - was;
  }

  toy.stop = stop;

  // On to the next place.
  const before: number[] = [];
  for (let i = 0; i <= SEE; i++) {
    const b = bodies[i];
    if (i === IRON && toy.hangs) b.vx = b.vy = b.spin = 0;
    const speed = Math.hypot(b.vx, b.vy);
    if (speed > FASTEST) { b.vx *= FASTEST / speed; b.vy *= FASTEST / speed; }
    before.push(b.x, b.y, b.turn);
    b.x += b.vx * STEP;
    b.y += b.vy * STEP;
    b.turn += b.spin * STEP;
  }
  for (let k = 0; k < live.length; k++) {
    const pair = live[k];
    // What still overlaps moves apart, without gaining speed.
    const A = parts[pair.a];
    const B = parts[pair.b];
    const a = bodies[A.body];
    const b = bodies[B.body];
    for (let i = 0; i < pair.n; i++) {
      const t = pair.touches[i];
      const over = Math.min(4, t.deep - SLOP) * (pair.n > 1 ? 0.15 : 0.3);
      if (over <= 0) continue;
      const j = over * t.mn;
      const jx = pair.nx * j;
      const jy = pair.ny * j;
      if (A.body !== stuck) { a.x -= jx * a.im; a.y -= jy * a.im; a.turn -= a.ii * ((t.x - a.x) * jy - (t.y - a.y) * jx); }
      if (B.body !== stuck) { b.x += jx * b.im; b.y += jy * b.im; b.turn += b.ii * ((t.x - b.x) * jy - (t.y - b.y) * jx); }
    }
  }
  see.turn = Math.max(HIGH, Math.min(LOW, see.turn));
  let moved = 0;
  for (let i = 0; i <= SEE; i++) {
    const b = bodies[i];
    moved = Math.max(moved, Math.abs(b.x - before[3 * i]) + Math.abs(b.y - before[3 * i + 1]) + Math.abs(b.turn - before[3 * i + 2]) * (i === SEE ? SEESAW.arm : 20));
  }
  // What only shivers a little, too little to see, may take longer to fall asleep.
  toy.quiet = held || moved > 20 * STEP ? 0 : toy.quiet + (moved > 3 * STEP ? STEP / 8 : STEP);

  // A ball in the barrel counts once, until it is taken out.
  const { halfWidth, top, bottom } = BASKET.inside;
  for (let i = 0; i < BALLS; i++) {
    const b = bodies[FIRST_BALL + i];
    const x = Math.abs(b.x - HOME.basket.x);
    const y = b.y - HOME.basket.y;
    if (toy.inside[i]) { if (x > halfWidth + 6 || y < top - 20) toy.inside[i] = false; continue; }
    if (x > halfWidth || y < top + 16 || y > bottom || (held && held.body === FIRST_BALL + i)) continue;
    toy.inside[i] = true;
    events.push({ type: 'score' });
  }
}

/** Nothing moves and nothing is about to. */
export function asleep(toy: Toy) {
  'worklet';
  return toy.quiet > 0.5 && !toy.held && !(toy.hangs && toy.lets < Infinity);
}

/** Moves everything on by some seconds and tells what happened. `lean` is how hard the tilted phone pulls to the side. */
export function runToy(toy: Toy, seconds: number, lean: number): ToyEvent[] {
  'worklet';
  const events: ToyEvent[] = [];
  if (!toy.pairs.length) toy.pairs = makePairs(toy);
  if (lean !== toy.lean) { toy.lean = lean; toy.quiet = 0; }
  if (toy.hangs && toy.lets < Infinity) {
    toy.lets -= seconds;
    if (toy.lets <= 0) { toy.hangs = false; toy.lets = Infinity; toy.quiet = 0; }
  }
  if (asleep(toy)) return events;
  toy.left = Math.min(toy.left + seconds, 0.05);
  while (toy.left >= STEP) {
    toy.left -= STEP;
    step(toy, events);
  }
  return events;
}

/** A finger goes down: it takes the nearest thing. Gives back what, or -1 when there is nothing. */
export function grab(toy: Toy, at: Point): number {
  'worklet';
  let best = -1;
  let near = REACH;
  let middle = Infinity;
  for (let i = 0; i < SEE; i++) {
    const b = toy.bodies[i];
    const [dx, dy] = [at.x - b.x, at.y - b.y];
    const far = Math.hypot(dx, dy);
    let gap = far - (i === IRON ? IRON_RADIUS : BALL_RADIUS);
    if (i < FIRST_BALL) {
      const [c, s] = [Math.cos(b.turn), Math.sin(b.turn)];
      gap = Math.hypot(Math.max(0, Math.abs(dx * c + dy * s) - BLOCK / 2), Math.max(0, Math.abs(dy * c - dx * s) - BLOCK / 2));
    }
    gap = Math.max(0, gap);
    if (gap > near || (gap === near && far >= middle)) continue;
    [best, near, middle] = [i, gap, far];
  }
  toy.lets = Infinity; // the player has taken over
  if (best < 0) return best;
  const b = toy.bodies[best];
  if (best === IRON) toy.hangs = false;
  b.front = true;
  toy.quiet = 0;
  // A finger next to a thing takes it by its middle. On a block it matters where it is taken: it swings from there.
  const [c, s] = [Math.cos(b.turn), Math.sin(b.turn)];
  const [dx, dy] = near > 0 || best >= FIRST_BALL ? [0, 0] : [at.x - b.x, at.y - b.y];
  toy.held = { body: best, gx: (dx * c + dy * s) * 0.6, gy: (dy * c - dx * s) * 0.6, x: at.x, y: at.y, far: 0, time: 0 };
  return best;
}

/** The finger moves. It cannot leave the screen. */
export function drag(toy: Toy, at: Point) {
  'worklet';
  const { held, sides } = toy;
  if (!held) return;
  held.x = Math.max(sides.left + 4, Math.min(sides.right - 4, at.x));
  held.y = Math.max(sides.top + 4, Math.min(BOARD.height - 10, at.y));
}

/** Lets go. A thing keeps the speed it has. The bowling ball stays on its nail when it is held there. */
export function letGo(toy: Toy) {
  'worklet';
  const { held } = toy;
  if (!held) return;
  toy.held = null;
  toy.quiet = 0;
  // What the hand pressed together must not fly apart.
  for (const { touches } of toy.pairs) for (const t of touches) t.push = t.rub = t.roll = 0;
  const b = toy.bodies[held.body];
  const nail = HOME.irons![0];
  if (held.body === IRON && held.time > TAP && Math.hypot(b.x - nail.x, b.y - nail.y) < 20 && Math.hypot(b.vx, b.vy) < 160) {
    b.x = nail.x;
    b.y = nail.y;
    b.vx = b.vy = b.spin = 0;
    toy.hangs = true;
  }
  if (b.y < toy.shelf - SHELF_THICKNESS / 2 && b.vy < 250) b.front = false; // over the shelf it lands on it, unless it is thrown down
}

/** Which body is what. */
export const BODIES = { letters: 0, balls: FIRST_BALL, iron: IRON, seesaw: SEE } as const;
