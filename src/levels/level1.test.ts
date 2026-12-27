import assert from 'node:assert/strict';
import { test } from 'node:test';

import { canPlace, GRID, snapInside } from '../game/placement';
import { simulate } from '../game/sim';
import { BOARD, type Placed } from '../game/types';
import { level1 as level } from './level1';

const at = (x: number, y: number): Placed => ({ id: 't', kind: 'trampoline', angle: level.tools[0].angle, x, y });

test('the ball misses with no tool, so the tool is needed', () => {
  assert.equal(simulate(level, []).result, 'miss');
});

test('the opening demo shows the move without giving away the answer', () => {
  assert.ok(canPlace(level, [], at(level.demo.x, level.demo.y)));
  assert.equal(simulate(level, [at(level.demo.x, level.demo.y)]).result, 'miss');
});

test('same setup, same result', () => {
  assert.deepEqual(simulate(level, [at(80, 290)]), simulate(level, [at(80, 290)]));
});

test('straight under the ball there is a wide winning zone with a 3-star band inside', () => {
  let wins = 0;
  let perfect = 0;
  for (let y = 100; y <= 510; y += GRID) {
    const r = simulate(level, [at(80, y)]);
    if (r.result === 'win') { wins++; if (r.stars === 3) perfect++; }
  }
  assert.ok(wins >= 8, `only ${wins} winning heights`);
  assert.ok(perfect >= 2 && perfect <= wins / 2, `${perfect} of ${wins} heights are perfect`);
});

test('tools stay on the board and off the basket', () => {
  const p = snapInside({ x: -100, y: BOARD.height + 100 }, 10);
  assert.ok(p.x > 0 && p.y < BOARD.height);
  assert.equal(canPlace(level, [], at(level.basket.x, level.basket.y)), false);
});
