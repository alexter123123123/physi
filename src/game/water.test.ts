import assert from 'node:assert/strict';
import { test } from 'node:test';

import { LEVELS } from '../levels';
import { Recorder } from './recorder';
import type { Level, Placed } from './types';

const play = (level: Level, placed: Placed[] = []) => {
  const r = new Recorder(level, placed);
  while (!r.done) r.work();
  return r;
};
const answer = (level: Level) => play(level, level.solution.map((s, i) => ({ ...s, id: `tool-${i}`, kind: level.tools[i].kind })));

/** A shaft under a tap, with a basketball and a bowling ball on its floor. */
const well: Level = {
  id: 0, number: 0, name: 'Well', clue: '', idea: '', ball: { x: 130, y: 489 }, resting: true, basket: { x: 341, y: 490 },
  irons: [{ x: 178, y: 482, resting: true }], taps: [{ x: 150, y: 90, drops: 560 }],
  wood: [{ x: 150, y: 510, width: 134, height: 12 }, { x: 89, y: 400, width: 12, height: 220 }, { x: 211, y: 400, width: 12, height: 220 }],
  stars: [], tools: [], solution: [],
};

test('water lifts the basketball and leaves the bowling ball on the floor', () => {
  const r = play(well);
  const last = Math.min(r.decided, r.blocks.length * 30 - 1);
  assert.ok(r.at(last, 1) < 420, `the basketball only came to ${r.at(last, 1)}`);
  for (let row = 0; row <= last; row += 6) assert.ok(r.at(row, r.layout.loose + 1) > 465, 'the bowling ball rose');
});

test('no water gets through the floor or the walls', () => {
  const r = play(well);
  const { drops } = r.layout;
  const row = Math.min(r.decided, r.blocks.length * 30 - 1);
  const n = r.at(row, drops);
  assert.ok(n > 530, `${n} drops left`); // a few splash over the rim
  for (let i = 0; i < n; i++) {
    const [x, y] = [r.at(row, drops + 2 + i * 2), r.at(row, drops + 3 + i * 2)];
    if (y > 300 && x > 80 && x < 220) assert.ok(y < 512 && x > 85 && x < 215, `a drop at ${x}, ${y}`);
  }
});

test('the same water runs the same way twice', () => {
  const level = LEVELS.find((l) => l.name === 'Half Full')!;
  const [one, two] = [answer(level), answer(level)];
  assert.equal(one.decided, two.decided);
  assert.deepEqual(one.blocks.at(-1), two.blocks.at(-1));
});
