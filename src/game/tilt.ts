import { GRAVITY } from './toy';

/**
 * From the phone's feeling for "down" to the pull in the home screen's world. Everything here runs on the thread that draws.
 *
 * Only the direction counts, not how far the phone leans back: a phone in the hand is always half lying, and things should fall
 * just as hard. People tilt a phone by 5 to 20 degrees, so that is where most of the strength is. Nothing starts with a jerk.
 */
const EARTH = 9.81;
const LAG = 0.03; // seconds: takes the trembling out of the sensor
const DEAD = 3; // degrees to both sides in which a phone counts as straight
const HAND = 6; // degrees: how crooked a hand may hold it at the start, and still be taken for straight
const LEARN = 0.3; // seconds in which that is found out
const MORE = 0.6; // small angles count this much more
const WAIT = 1.2; // seconds before the world starts to tilt, so the name can be read
const EASE = 0.5;
const RAD = Math.PI / 180;

export type Tilt = {
  /** Smoothed "down", in g. */
  ux: number; uy: number;
  /** Seconds since the start, and how crooked the hand holds it. */
  time: number; crooked: number;
  /** How far the phone is turned, in degrees to the left or right of upright, as it is and as it counts. */
  raw: number; counts: number;
  gx: number; gy: number;
  /** The plumb bob on the wall: its angle in radians and how fast it swings. */
  bob: number; swing: number;
};

export const makeTilt = (): Tilt => ({ ux: 0, uy: 1, time: 0, crooked: 0, raw: 0, counts: 0, gx: 0, gy: GRAVITY, bob: 0, swing: 0 });

/** How much an angle counts: nothing up to 3 degrees, then 10 as 11, 20 as 26, 30 as 39, and 90 as 90. */
export function counted(degrees: number) {
  'worklet';
  const far = Math.abs(degrees);
  if (far >= 90) return degrees;
  const a = Math.max(0, far - DEAD) * (90 / (90 - DEAD));
  return Math.sign(degrees) * a * (1 + MORE * (1 - a / 90));
}

/** Takes one reading, in m/s²: `x` to the right of the phone and `y` to its top. Without a sensor both are 0, which means straight. */
export function feel(t: Tilt, x: number, y: number, seconds: number) {
  'worklet';
  const k = t.time ? 1 - Math.exp(-seconds / LAG) : 1;
  t.ux += (x / EARTH - t.ux) * k;
  t.uy += (-y / EARTH - t.uy) * k;
  t.time += seconds;
  // A phone that lies nearly flat has no direction. Then down is down.
  const m = Math.min(1, Math.max(0, (Math.hypot(t.ux, t.uy) - 0.25) / 0.35));
  const seen = Math.atan2(t.ux, t.uy + 0.25 * (1 - m * m * (3 - 2 * m))) / RAD;
  if (t.time < LEARN) t.crooked += (Math.max(-HAND, Math.min(HAND, seen)) - t.crooked) * Math.min(1, seconds / t.time);
  t.raw = seen - t.crooked * Math.max(0, 1 - Math.abs(seen) / 90);
  t.counts = counted(t.raw) * Math.min(1, Math.max(0, (t.time - WAIT) / EASE));
  t.gx = GRAVITY * Math.sin(t.counts * RAD);
  t.gy = GRAVITY * Math.cos(t.counts * RAD);
}

const SPEED = 2 * Math.PI * 1.9; // how quickly the bob swings
const DAMP = 0.3;

/** The plumb bob hangs the way the phone is turned, from the first degree on, and swings a little past it. Gives back whether it has moved. */
export function swingBob(t: Tilt, seconds: number) {
  'worklet';
  const to = Math.max(-80, Math.min(80, t.raw)) * RAD;
  const off = to - t.bob;
  if (Math.abs(off) < 0.003 && Math.abs(t.swing) < 0.01) return false;
  for (let i = 0; i < 2; i++) {
    t.swing += (SPEED * SPEED * (to - t.bob) - 2 * DAMP * SPEED * t.swing) * (seconds / 2);
    t.bob += t.swing * (seconds / 2);
  }
  return true;
}
