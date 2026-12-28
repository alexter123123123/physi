import assert from 'node:assert/strict';
import { test } from 'node:test';

import { Sim, simulate } from '../game/sim';
import { CHAPTERS } from '.';
import { check, put } from './check';

const chapter3 = CHAPTERS[2].levels;

chapter3.forEach(check);

// A star that comes for free tells the player nothing.
for (const level of chapter3) {
  test(`${level.name}: not all stars are on the way the ball takes by itself`, () => {
    assert.ok(simulate(level, []).stars < 2);
  });
}

test('Road Works: the ball presses the buttons one after the other', () => {
  const level = chapter3.find((l) => l.name === 'Road Works')!;
  const sim = new Sim(level, put(level, level.solution));
  const pressed: number[] = [];
  while (sim.result === 'running') for (const e of sim.step()) if (e.type === 'press') pressed.push(e.index);
  assert.deepEqual(pressed, [0, 1, 2, 3]);
});

test('Hot Pursuit: all the glass breaks, and the ball gets to the teleport before the bowling ball', () => {
  const level = chapter3.find((l) => l.name === 'Hot Pursuit')!;
  const sim = new Sim(level, put(level, level.solution));
  let first = '';
  while (sim.result === 'running') {
    const before = sim.ball.y;
    for (const e of sim.step()) if (e.type === 'warp') first ||= Math.abs(sim.ball.y - before) > 50 ? 'ball' : 'bowling ball';
  }
  assert.ok(sim.broken.every((s) => s > 0));
  assert.equal(first, 'ball');
});

test('Wrong Side: the marbles go through the teleport', () => {
  const level = chapter3.find((l) => l.name === 'Wrong Side')!;
  const sim = new Sim(level, put(level, level.solution));
  let through = 0;
  while (sim.result === 'running') for (const e of sim.step()) if (e.type === 'warp') through++;
  assert.ok(through >= 8, `${through}`);
});

test('Tug of War: the balloon presses both buttons, the near one first', () => {
  const level = chapter3.find((l) => l.name === 'Tug of War')!;
  const sim = new Sim(level, put(level, level.solution));
  const pressed: number[] = [];
  while (sim.result === 'running') for (const e of sim.step()) if (e.type === 'press') pressed.push(e.index);
  assert.deepEqual(pressed, [0, 1]);
});

test('After You: the bowling ball breaks every window and stays in the hole', () => {
  const level = chapter3.find((l) => l.name === 'After You')!;
  const sim = new Sim(level, put(level, level.solution));
  while (sim.result === 'running') sim.step();
  assert.ok(sim.broken.every((s) => s > 0));
  assert.ok(sim.loose[0].x > 270 && sim.loose[0].x < 340 && sim.loose[0].y > 320 && sim.loose[0].y < 370);
});
