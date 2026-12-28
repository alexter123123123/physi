import assert from 'node:assert/strict';
import { test } from 'node:test';

import { Sim, simulate } from '../game/sim';
import { CHAPTERS } from '.';
import { check, put } from './check';

const chapter4 = CHAPTERS[3].levels;
const named = (name: string) => chapter4.find((l) => l.name === name)!;

chapter4.forEach(check);

test('no level gives all its stars for nothing', () => {
  for (const level of chapter4) assert.ok(simulate(level, []).stars < 3, level.name);
});

// The trick itself, so that a later change to a level cannot quietly take it out.

test('Foot in the Door: the board never appears while the bowling ball lies there', () => {
  const level = named('Foot in the Door');
  const sim = new Sim(level, put(level, level.solution));
  while (sim.result === 'running') sim.step();
  assert.ok(sim.pressed[0] > 0 && !sim.standing[0]);
});

test('Flip Side: the answer has the back of the trampoline facing up', () => {
  assert.ok(Math.cos((named('Flip Side').solution[0].angle * Math.PI) / 180) < -0.7);
});

test('Easy Does It: the glass holds, and breaks without help', () => {
  const level = named('Easy Does It');
  const whole = (spots: typeof level.solution) => {
    const sim = new Sim(level, put(level, spots));
    while (sim.result === 'running') sim.step();
    return sim.broken[0] === 0;
  };
  assert.ok(whole(level.solution) && !whole([]));
});

test('Two Birds: one trampoline throws both balls', () => {
  const level = named('Two Birds');
  const sim = new Sim(level, put(level, level.solution));
  const order: string[] = [];
  while (sim.result === 'running') for (const e of sim.step()) if (e.type === 'press' || (e.type === 'bounce' && e.surface === 'mat')) order.push(e.type);
  assert.deepEqual(order, ['bounce', 'press']);
});

test('Over the Top: the ball leaves the screen at the top and comes back', () => {
  const level = named('Over the Top');
  const sim = new Sim(level, put(level, level.solution));
  let highest = 0;
  while (sim.result === 'running') {
    sim.step();
    highest = Math.min(highest, sim.ball.y);
  }
  assert.ok(highest < -20);
});
