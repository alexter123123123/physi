import assert from 'node:assert/strict';
import { test } from 'node:test';

import { waterTrial } from '../levels/trials';
import { Recorder } from './recorder';
import type { Placed } from './types';

const plank = (x: number, y: number, angle: number): Placed[] => [{ id: 'tool-0', kind: 'plank', x, y, angle }];
const run = (placed: Placed[]) => {
  const r = new Recorder(waterTrial, placed);
  while (!r.done) r.work();
  return r;
};
const [{ x, y, angle }] = waterTrial.solution;
const good = run(plank(x, y, angle));

test('water lifts the basketball out of the well and leaves the bowling ball on the floor', () => {
  assert.equal(good.result, 'win');
  assert.deepEqual(good.stars, [true, true, true]);
  const iron = good.layout.loose;
  for (let row = 0; row < good.decided; row += 6) assert.ok(good.at(row, iron + 1) > 400, 'the bowling ball rose');
});

test('without a plank the water misses the well', () => {
  assert.equal(run([]).result, 'miss');
});

test('the same water runs the same way twice', () => {
  const again = run(plank(x, y, angle));
  assert.equal(again.decided, good.decided);
  assert.deepEqual(again.blocks.at(-1), good.blocks.at(-1));
});

test('no water gets through the floor or the walls of the well', () => {
  const { drops } = good.layout;
  const row = good.decided;
  let below = 0;
  for (let i = 0; i < good.at(row, drops); i++) if (good.at(row, drops + 2 + i * 2) > 552) below++;
  assert.equal(below, 0);
});

test('a rough placing is enough', () => {
  const wins = [80, 90, 100].flatMap((px) => [160, 170, 180].map((py) => run(plank(px, py, angle)).result === 'win')).filter(Boolean).length;
  assert.ok(wins >= 6, `${wins} of 9`);
});
