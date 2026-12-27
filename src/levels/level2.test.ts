import assert from 'node:assert/strict';
import { test } from 'node:test';

import { canPlace, GRID, TURN } from '../game/placement';
import { simulate } from '../game/sim';
import type { Placed } from '../game/types';
import { level2 as level } from './level2';

const at = (y: number, angle: number): Placed => ({ id: 't', kind: 'trampoline', x: level.ball.x, y, angle });
const run = (y: number, angle: number) => simulate(level, [at(y, angle)]);

test('the ball misses with no tool, so the tool is needed', () => {
  assert.equal(simulate(level, []).result, 'miss');
});

test('a short drop never reaches the basket, however the tool is turned', () => {
  for (let y = 100; y < 250; y += GRID) {
    for (let a = -60; a <= 60; a += TURN) {
      if (canPlace(level, [], at(y, a))) assert.equal(run(y, a).result, 'miss', `wins at ${y}, ${a} degrees`);
    }
  }
});

test('the same turn wins once the drop is long enough, with room for error', () => {
  assert.equal(run(200, 20).result, 'miss');
  for (let y = 250; y <= 390; y += GRID) assert.equal(run(y, 20).result, 'win', `misses at ${y}`);
});

test('3 stars has a run of good spots, and other wins earn fewer', () => {
  for (const y of [320, 330, 340, 350]) assert.equal(run(y, 15).stars, 3, `at ${y}`);
  assert.ok(run(390, 20).stars < 3);
});

test('turning still matters: flat, or the wrong way, never wins', () => {
  for (let y = 100; y <= 520; y += 20) for (let a = -60; a <= 0; a += 10) assert.equal(run(y, a).result, 'miss');
});
