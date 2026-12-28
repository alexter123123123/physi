import { HOME } from '../levels/home';
import { BALL_RADIUS, BASKET, SEESAW, SHELF_THICKNESS } from './shapes';
import { BOARD, type Hit, type Point } from './types';

/**
 * The part of the home screen the player can touch: the name of the game in wooden blocks, and balls to throw.
 * Nobody knows what the player will do, so it cannot be worked out ahead of time like a level. Instead it is kept so small
 * that the thread that draws can do it by itself, a fraction of a millisecond in each frame. That is why every function here is
 * a worklet that changes a plain object, and why a block meets the world as if it were round.
 */
export const LETTERS = ['P', 'H', 'Y', 'S', 'I'] as const;
export const BLOCK = 62;
export const GUESTS = 6; // balls the player can have around at once

const BLOCK_GAP = 5;
const SHELF = 356;
const STEP = 1 / 120;
const GRAVITY = 980; // units a second, every second
const FASTEST = 1400;
const REACH = 43; // units around the middle of a block in which a finger picks it up instead of a new ball
const AWAY = 1.5; // seconds a block may lie around before it goes home
const R = BALL_RADIUS;
const LR = 33; // how large a block is when it meets something

export type ToyEvent = { type: 'hit'; what: 'letter' | 'ball'; /** In m/s. */ speed: number; hit: Hit } | { type: 'score' };

type Moving = { x: number; y: number; vx: number; vy: number; turn: number; spin: number; age: number };
/** `home` letters hang on a spring at their place, `falls` come from above and `free` ones were thrown or knocked off. */
export type Letter = Moving & { state: 'falls' | 'home' | 'free'; wait: number };
export type Guest = Moving & { there: boolean; scale: number; size: number; caught: number };
type Slab = { x: number; y: number; hw: number; hh: number; turn: number; bounce: number };

export type Toy = {
  letters: Letter[];
  guests: Guest[];
  still: Slab[];
  sides: { left: number; right: number; top: number };
  shelf: number;
  next: number;
  /** Which letter or ball the finger has, and where the finger is. */
  held: { letter: number; guest: number; x: number; y: number } | null;
  left: number;
};

/** Where each letter stands on the shelf. */
export function letterHome(i: number, shelf: number): Point {
  'worklet';
  return { x: BOARD.width / 2 + (i - (LETTERS.length - 1) / 2) * (BLOCK + BLOCK_GAP), y: shelf - SHELF_THICKNESS / 2 - BLOCK / 2 };
}
export const shelfOf = (y: number) => ({ x: BOARD.width / 2, y, width: SHELF });

/** `sides` are the edges of the screen, `top` its upper edge. `calm` starts with everything in place. */
export function makeToy(shelf: number, sides: Toy['sides'], calm = false): Toy {
  const slab = (x: number, y: number, w: number, h: number, bounce = 0.35, turn = 0): Slab => ({ x, y, hw: w / 2, hh: h / 2, turn, bounce });
  const { x, y } = HOME.basket;
  const lean = Math.atan2(8, 64);
  return {
    letters: LETTERS.map((_, i) => {
      const at = letterHome(i, shelf);
      return { x: at.x, y: calm ? at.y : sides.top - 60, vx: 0, vy: 0, turn: calm ? 0 : [-0.5, 0.4, -0.3, 0.6, -0.7][i], spin: 0, age: 0, state: calm ? 'home' : 'falls', wait: calm ? 0 : 0.25 + i * 0.11 };
    }),
    guests: Array.from({ length: GUESTS }, () => ({ x: 0, y: -900, vx: 0, vy: 0, turn: 0, spin: 0, age: 0, there: false, scale: 0, size: 0, caught: 0 })),
    still: [
      slab(BOARD.width / 2, shelf, SHELF, SHELF_THICKNESS),
      ...HOME.wood.map((w) => slab(w.x, w.y, w.width, SHELF_THICKNESS)),
      slab(x - 36.5, y, 7, 66, 0.2, -lean),
      slab(x + 36.5, y, 7, 66, 0.2, lean),
      slab(x, y + (BASKET.bottom + 27) / 2, 68, 7, 0.05),
      slab(HOME.seesaw!.x, HOME.seesaw!.y, SEESAW.arm * 2, SEESAW.thickness, 0.3), // it swings, so its angle is set in every step
    ],
    sides, shelf, next: 0, held: null, left: 0,
  };
}

/** Pushes something round out of a board and lets it bounce. Gives back how hard it hit, in units a second. */
function meet(p: Moving, r: number, s: Slab, out: { nx: number; ny: number }) {
  'worklet';
  const dx = p.x - s.x;
  const dy = p.y - s.y;
  const far = s.hw + s.hh + r;
  if (dx > far || dx < -far || dy > far || dy < -far) return 0;
  const c = Math.cos(s.turn);
  const d = Math.sin(s.turn);
  const u = dx * c + dy * d;
  const v = dy * c - dx * d;
  const qu = Math.max(-s.hw, Math.min(s.hw, u));
  const qv = Math.max(-s.hh, Math.min(s.hh, v));
  let nu = u - qu;
  let nv = v - qv;
  let gap = Math.hypot(nu, nv);
  if (gap >= r) return 0;
  if (gap < 0.001) { nu = 0; nv = v < 0 ? -1 : 1; gap = Math.abs(v) - s.hh; } else { nu /= gap; nv /= gap; }
  const nx = nu * c - nv * d;
  const ny = nu * d + nv * c;
  p.x += nx * (r - gap);
  p.y += ny * (r - gap);
  const into = p.vx * nx + p.vy * ny;
  if (into >= 0) return 0;
  const bounce = into < -45 ? s.bounce : 0;
  p.vx -= (1 + bounce) * into * nx;
  p.vy -= (1 + bounce) * into * ny;
  // Along the board it starts to roll.
  const along = p.vx * -ny + p.vy * nx;
  const slip = along - p.spin * r;
  p.vx -= slip * 0.02 * -ny;
  p.vy -= slip * 0.02 * nx;
  p.spin += (slip * 0.2) / r;
  out.nx = nx;
  out.ny = ny;
  return -into;
}

/** Two round things. `share` is how much of the push the first one takes. */
function bump(a: Moving, b: Moving, r: number, share: number, bounce: number, out: { nx: number; ny: number }) {
  'worklet';
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  if (dx > r || dx < -r || dy > r || dy < -r) return 0;
  const gap = Math.hypot(dx, dy) || 0.001;
  if (gap >= r) return 0;
  const nx = dx / gap;
  const ny = dy / gap;
  a.x += nx * (r - gap) * share;
  a.y += ny * (r - gap) * share;
  b.x -= nx * (r - gap) * (1 - share);
  b.y -= ny * (r - gap) * (1 - share);
  const into = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (into >= 0) return 0;
  const push = -(1 + bounce) * into;
  a.vx += push * share * nx;
  a.vy += push * share * ny;
  b.vx -= push * (1 - share) * nx;
  b.vy -= push * (1 - share) * ny;
  out.nx = nx;
  out.ny = ny;
  return -into;
}

function limit(p: Moving) {
  'worklet';
  const v = Math.hypot(p.vx, p.vy);
  if (v > FASTEST) { p.vx *= FASTEST / v; p.vy *= FASTEST / v; }
}

/** Follows the finger. */
function follow(p: Moving, at: Point) {
  'worklet';
  p.vx = (at.x - p.x) * 28;
  p.vy = (at.y - p.y) * 28;
  limit(p);
  p.spin *= 0.9;
  p.age = 0;
}

function step(toy: Toy, lean: number, tilt: number, events: ToyEvent[]) {
  'worklet';
  const { letters, guests, still, sides, shelf, held } = toy;
  still[still.length - 1].turn = tilt;
  const n = { nx: 0, ny: -1 };
  const tell = (what: 'letter' | 'ball', p: Moving, r: number, speed: number) => {
    if (speed > 70) events.push({ type: 'hit', what, speed: speed / 100, hit: { x: p.x - n.nx * r, y: p.y - n.ny * r, nx: n.nx, ny: n.ny } });
  };
  /** Moves it on and keeps it on the screen. */
  const fly = (p: Moving, r: number, what: 'letter' | 'ball', loose: boolean) => {
    if (loose) { p.vx += lean * STEP; p.vy += GRAVITY * STEP; }
    p.x += p.vx * STEP;
    p.y += p.vy * STEP;
    p.turn += p.spin * STEP;
    p.age += STEP;
    for (const [over, nx] of [[sides.left + r - p.x, 1], [p.x + r - sides.right, -1]]) {
      if (over <= 0) continue;
      p.x += over * nx;
      if (p.vx * nx < 0) { n.nx = nx; n.ny = 0; tell(what, p, r, Math.abs(p.vx)); p.vx *= -0.45; }
    }
    if (p.y + r > BOARD.height) {
      p.y = BOARD.height - r;
      if (p.vy > 0) { n.nx = 0; n.ny = -1; tell(what, p, r, p.vy); p.vy = p.vy > 60 ? -p.vy * 0.5 : 0; }
      const slip = p.vx - p.spin * r;
      p.vx -= slip * 0.02;
      p.spin += (slip * 0.2) / r;
      p.vx *= 0.996;
    }
    for (const s of still) tell(what, p, r, meet(p, r, s, n));
  };

  letters.forEach((l, i) => {
    const home = letterHome(i, shelf);
    if (held && held.letter === i) {
      follow(l, held);
      fly(l, LR, 'letter', false);
    } else if (l.state === 'falls') {
      l.wait -= STEP;
      if (l.wait > 0) return;
      l.vy += 2.2 * GRAVITY * STEP;
      l.y += l.vy * STEP;
      l.turn *= 0.985;
      if (l.y < home.y) return;
      l.y = home.y;
      n.nx = 0; n.ny = -1;
      if (l.vy > 150) tell('letter', l, BLOCK / 2, l.vy);
      l.vy *= -0.28;
      if (l.vy > -60) l.state = 'home';
    } else if (l.state === 'home') {
      // A spring, soft from far away and firm nearby.
      const [dx, dy] = [home.x - l.x, home.y - l.y];
      const far = Math.hypot(dx, dy);
      const k = far > 60 ? 70 : 240;
      const drag = 1.55 * Math.sqrt(k);
      l.vx += (dx * k - l.vx * drag) * STEP;
      l.vy += (dy * k - l.vy * drag) * STEP;
      const turn = Math.atan2(Math.sin(l.turn), Math.cos(l.turn));
      l.turn = turn;
      l.spin += (-turn * 190 - l.spin * 13) * STEP;
      l.x += l.vx * STEP;
      l.y += l.vy * STEP;
      l.turn += l.spin * STEP;
      if (far > 34 && l.age === 0) { l.state = 'free'; return; } // knocked off its place
      l.age = far > 34 ? 1 : 0; // on its way back nothing knocks it off again
    } else {
      fly(l, LR, 'letter', true);
      if (l.y + LR > BOARD.height - 1) { // on the floor it comes to rest on one of its sides
        const flat = Math.round(l.turn / (Math.PI / 2)) * (Math.PI / 2);
        l.spin += ((flat - l.turn) * 160 - l.spin * 10) * STEP;
        l.vx *= 0.985;
      }
      if (l.age > AWAY) { l.state = 'home'; l.age = 1; }
    }
    // Only what flies around bumps into the others. Those on their way home pass by.
    if (l.state === 'free' || (held && held.letter === i)) letters.forEach((o, j) => {
      if (j === i || o.state !== 'home' || o.age > 0) return;
      const speed = bump(l, o, BLOCK * 0.95, 0.6, 0.2, n);
      if (speed > 0) o.spin += n.nx * speed * 0.01;
      tell('letter', l, BLOCK / 2, speed);
    });
  });

  guests.forEach((g, i) => {
    if (!g.there) return;
    g.scale += (g.size - g.scale) * 0.12;
    const mine = !!held && held.guest === i;
    if (mine) follow(g, held!);
    fly(g, R, 'ball', !mine);
    for (const l of letters) {
      if (l.state === 'falls') continue;
      const block: Slab = { x: l.x, y: l.y, hw: BLOCK / 2, hh: BLOCK / 2, turn: l.turn, bounce: 0.4 };
      const speed = meet(g, R, block, n);
      if (!speed) continue;
      l.vx -= n.nx * speed * 0.3;
      l.vy -= n.ny * speed * 0.3;
      l.spin += ((g.x - l.x) * -n.ny + (g.y - l.y) * n.nx) * speed * -0.0002;
      tell('ball', g, R, speed);
    }
    for (let j = i + 1; j < guests.length; j++) if (guests[j].there) tell('ball', g, R, bump(g, guests[j], 2 * R, 0.5, 0.6, n));
    limit(g);
    if (mine) return;
    const [x, y] = [g.x - HOME.basket.x, g.y - HOME.basket.y];
    const { halfWidth, top, bottom } = BASKET.inside;
    if (g.caught >= 0) g.caught = Math.abs(x) < halfWidth && y > top && y < bottom ? g.caught + STEP : 0;
    if (g.caught > 0.25) { events.push({ type: 'score' }); g.size = 0; g.caught = -1; }
    if (g.age > 8) g.size = 0;
    if (g.size === 0 && g.scale < 0.04) g.there = false;
  });
}

/** Moves everything on by some seconds and tells what happened. `lean` is how far the phone is tilted, `tilt` how the seesaw stands, in radians. */
export function runToy(toy: Toy, seconds: number, lean: number, tilt: number): ToyEvent[] {
  'worklet';
  const events: ToyEvent[] = [];
  toy.left = Math.min(toy.left + seconds, 0.05);
  while (toy.left >= STEP) {
    toy.left -= STEP;
    step(toy, lean, tilt, events);
  }
  return events;
}

/** A finger goes down: it takes the block under it, or brings a new ball. Gives back which ball, or -1 for a block. */
export function grab(toy: Toy, at: Point): number {
  'worklet';
  let letter = -1;
  let near = REACH;
  toy.letters.forEach((l, i) => {
    const far = Math.hypot(l.x - at.x, l.y - at.y);
    if (far < near) { near = far; letter = i; }
  });
  let guest = -1;
  if (letter >= 0) toy.letters[letter].state = 'free';
  else {
    guest = toy.next;
    toy.next = (toy.next + 1) % GUESTS;
    toy.guests[guest] = { x: at.x, y: at.y, vx: 0, vy: 0, turn: 0, spin: 0, age: 0, there: true, scale: 0.3, size: 1, caught: 0 };
  }
  toy.held = { letter, guest, x: at.x, y: at.y };
  return guest;
}

/** Lets go with the speed of the finger, in units a second. */
export function letGo(toy: Toy, vx: number, vy: number) {
  'worklet';
  const { held } = toy;
  if (!held) return;
  const p = held.letter >= 0 ? toy.letters[held.letter] : toy.guests[held.guest];
  p.vx = vx;
  p.vy = vy;
  limit(p);
  if (held.letter >= 0) p.spin = p.vx * 0.008;
  p.age = 0;
  toy.held = null;
}
