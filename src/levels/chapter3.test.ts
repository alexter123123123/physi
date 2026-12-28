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

test('Crash Course: all the glass breaks', () => {
  const level = chapter3.find((l) => l.name === 'Crash Course')!;
  const sim = new Sim(level, put(level, level.solution));
  while (sim.result === 'running') sim.step();
  assert.ok(sim.broken.every((s) => s > 0));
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
