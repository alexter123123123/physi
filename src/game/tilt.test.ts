import assert from 'node:assert/strict';
import { test } from 'node:test';

import { counted, feel, makeTilt, swingBob } from './tilt';
import { GRAVITY } from './toy';

/** Holds the phone turned by some degrees to the right, and laid back by `back`. */
function hold(t: ReturnType<typeof makeTilt>, seconds: number, turn: number, back = 0) {
  const a = (turn * Math.PI) / 180;
  const g = 9.81 * Math.cos((back * Math.PI) / 180);
  for (let i = 0; i < seconds * 60; i++) { feel(t, g * Math.sin(a), -g * Math.cos(a), 1 / 60); swingBob(t, 1 / 60); }
  return t;
}
const straight = () => hold(makeTilt(), 2, 0);

test('small angles count most, large ones are what they are, and nothing jumps', () => {
  assert.equal(counted(2.9), 0);
  assert.ok(counted(10) > 10 && counted(20) > 25 && counted(-20) === -counted(20));
  for (let a = -180; a < 180; a += 0.5) assert.ok(counted(a + 0.5) >= counted(a) && counted(a + 0.5) - counted(a) < 1, `${a}`);
});

test('without a sensor down is down', () => {
  const t = makeTilt();
  for (let i = 0; i < 300; i++) feel(t, 0, 0, 1 / 60);
  assert.ok(t.gx === 0 && Math.abs(t.gy - GRAVITY) < 1);
});

test('the pull follows the phone within a tenth of a second, and always has its full strength', () => {
  const t = hold(straight(), 0.1, 20);
  assert.ok(t.gx > 0.9 * GRAVITY * Math.sin((counted(20) * Math.PI) / 180));
  for (const turn of [0, 30, 90, 180, -120]) { hold(t, 1, turn); assert.ok(Math.abs(Math.hypot(t.gx, t.gy) - GRAVITY) < 1); }
  hold(t, 1, 180);
  assert.ok(t.gy < -0.99 * GRAVITY, 'upside down everything falls to the ceiling');
});

test('how far the phone leans back makes no difference, until it lies on the table', () => {
  const [a, b] = [0, 55].map((back) => hold(straight(), 1, 20, back).gx);
  assert.ok(Math.abs(a - b) < 20);
  const flat = makeTilt();
  for (let i = 0; i < 200; i++) feel(flat, 0.3 * Math.sin(i), 0.3 * Math.cos(i * 1.7), 1 / 60);
  assert.ok(Math.abs(flat.gx) < 0.12 * GRAVITY && flat.gy > 0.9 * GRAVITY, 'a flat phone does not stir it');
});

test('a hand that is a little crooked at the start counts as straight, and the name can be read before it tilts', () => {
  assert.equal(Math.abs(hold(makeTilt(), 1.1, 30).gx), 0);
  assert.ok(Math.abs(hold(makeTilt(), 4, 5).gx) < 1);
  assert.ok(hold(makeTilt(), 4, 15).gx > 0.1 * GRAVITY);
});

test('the plumb bob shows one degree, and comes to rest', () => {
  const t = hold(straight(), 3, 1);
  assert.ok(Math.abs(t.bob * 57.3 - 1) < 0.3);
  assert.equal(swingBob(t, 1 / 60), false);
  hold(t, 0.25, 20);
  assert.ok(t.bob * 57.3 > 15, 'it is quick');
  hold(t, 4, 180);
  assert.ok(Math.abs(t.bob) < 1.45 && !swingBob(t, 1 / 60));
});
