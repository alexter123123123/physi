import assert from 'node:assert/strict';
import { test } from 'node:test';

import { canPlace, GRID, snapInside, TURN } from '../game/placement';
import { simulate } from '../game/sim';
import { BOARD, type Placed } from '../game/types';
import { level1 as level } from './level1';

const at = (x: number, y: number, angle: number): Placed => ({ id: 't', kind: 'trampoline', x, y, angle });

test('the ball misses with no tool, so the tool is needed', () => {
  assert.equal(simulate(level, []).result, 'miss');
});

test('the opening demo shows the move without giving away the answer', () => {
  assert.ok(level.demo);
  const shown = at(level.demo.x, level.demo.y, level.demo.angle);
  assert.ok(canPlace(level, [], shown));
  assert.equal(simulate(level, [shown]).result, 'miss');
});

test('same setup, same result', () => {
  assert.deepEqual(simulate(level, [at(80, 290, 10)]), simulate(level, [at(80, 290, 10)]));
});

const heights = Array.from({ length: 42 }, (_, i) => 100 + i * GRID);
const winsAt = (angle: number) => heights.filter((y) => simulate(level, [at(80, y, angle)]).result === 'win').length;

test('the tool has to be turned: flat never wins, and nor does turning it the wrong way', () => {
  for (let a = -60; a <= 0; a += TURN) assert.equal(winsAt(a), 0, `wins at ${a} degrees`);
});

test('turning changes the result, and there is room for error', () => {
  assert.equal(simulate(level, [at(80, 290, 10)]).stars, 3);
  assert.equal(simulate(level, [at(80, 290, 20)]).result, 'miss');
  assert.ok(winsAt(10) >= 8, `only ${winsAt(10)} winning heights at 10 degrees`);
});

test('a flat trampoline is called a miss quickly, not after endless bouncing', () => {
  assert.ok(simulate(level, [at(80, 290, 0)]).time < 4);
});

test('tools stay on the board and off the basket', () => {
  const p = snapInside({ x: -100, y: BOARD.height + 100 }, 10);
  assert.ok(p.x > 0 && p.y < BOARD.height);
  assert.equal(canPlace(level, [], at(level.basket.x, level.basket.y, 0)), false);
});
