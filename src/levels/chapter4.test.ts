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

test('No Entry: the board never appears while the bowling ball lies there', () => {
  const level = named('No Entry');
  const sim = new Sim(level, put(level, level.solution));
  while (sim.result === 'running') sim.step();
  assert.ok(sim.pressed[0] > 0 && !sim.standing[0]);
});

test('Thin Ice: the glass holds, and breaks without help', () => {
  const level = named('Thin Ice');
  const whole = (spots: typeof level.solution) => {
    const sim = new Sim(level, put(level, spots));
    while (sim.result === 'running') sim.step();
    return sim.broken[0] === 0;
  };
  assert.ok(whole(level.solution) && !whole([]));
});

test('Locked Lid: one trampoline throws both balls', () => {
  const level = named('Locked Lid');
  const sim = new Sim(level, put(level, level.solution));
  const order: string[] = [];
  while (sim.result === 'running') for (const e of sim.step()) if (e.type === 'press' || (e.type === 'bounce' && e.surface === 'mat')) order.push(e.type);
  assert.deepEqual(order, ['bounce', 'press']);
});

test('Second Floor: the bowling ball breaks the glass on its way up', () => {
  const level = named('Second Floor');
  const sim = new Sim(level, put(level, level.solution));
  let before = 0;
  while (sim.result === 'running' && !sim.broken[0]) {
    before = sim.loose[0].y;
    sim.step();
  }
  assert.ok(before > level.panes![0].y && sim.broken[0] > 0, `${before}`);
});

test('Pass It On: the first bucket sinks, and later the second', () => {
  const level = named('Pass It On');
  const sim = new Sim(level, put(level, level.solution));
  const sunk = [0, 0];
  while (sim.result === 'running') {
    sim.step();
    sim.sunk.forEach((s, i) => (sunk[i] ||= s > 100 ? sim.time : 0));
  }
  assert.ok(sunk[0] > 0 && sunk[1] > sunk[0], `${sunk}`);
});

test('Long Way Home: the ball goes through the teleport after the bowling ball', () => {
  const level = named('Long Way Home');
  const sim = new Sim(level, put(level, level.solution));
  const warps: string[] = [];
  while (sim.result === 'running') {
    const before = sim.ball;
    for (const e of sim.step()) if (e.type === 'warp') warps.push(Math.hypot(sim.ball.x - before.x, sim.ball.y - before.y) > 50 ? 'ball' : 'bowling ball');
  }
  assert.equal(warps[0], 'bowling ball');
  assert.ok(warps.includes('ball'), `${warps}`);
});

test('Clockwork: three trips, and each one changes the machine', () => {
  const level = named('Clockwork');
  const sim = new Sim(level, put(level, level.solution));
  const order: string[] = [];
  while (sim.result === 'running') for (const e of sim.step()) if (e.type === 'press' || e.type === 'warp' || e.type === 'smash') order.push(e.type);
  assert.deepEqual(order, ['press', 'warp', 'smash', 'smash', 'smash', 'press', 'warp']);
});
