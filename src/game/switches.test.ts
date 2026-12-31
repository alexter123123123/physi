import assert from 'node:assert/strict';
import { test } from 'node:test';

import { Recorder } from './recorder';
import { Sim } from './sim';
import type { Level, Placed, SimEvent } from './types';

/** An empty board. The ball hangs out of the way unless a test needs it. */
const board = (more: Partial<Level>): Level => ({
  id: 0, number: 0, name: '', idea: '', ball: { x: 360, y: 40 }, basket: { x: 60, y: 490 }, wood: [], stars: [], tools: [], solution: [], ...more,
});
const run = (level: Level, placed: Placed[] = [], seconds = 6) => {
  const sim = new Sim(level, placed);
  const events: (SimEvent & { at: number })[] = [];
  while (sim.time < seconds && sim.result === 'running') for (const e of sim.step()) events.push({ ...e, at: sim.time });
  return { sim, events, count: (type: SimEvent['type']) => events.filter((e) => e.type === type).length };
};

test('a button works once: red boards go and green ones come', () => {
  const level = board({
    ball: { x: 200, y: 100 }, buttons: [{ x: 200, y: 300, angle: 0 }],
    doors: [{ x: 60, y: 200, width: 80, button: 0, color: 'red' }, { x: 60, y: 300, width: 80, button: 0, color: 'green' }],
  });
  assert.deepEqual(new Sim(level, []).standing, [true, false]);
  const { sim, count } = run(level, [], 3);
  assert.equal(count('press'), 1);
  assert.deepEqual(sim.standing, [false, true]);
});

test('a board does not appear on top of a ball', () => {
  // The bowling ball lies exactly where the board wants to be.
  const level = board({
    ball: { x: 200, y: 100 }, buttons: [{ x: 200, y: 300, angle: 0 }], irons: [{ x: 60, y: 300, resting: true }],
    wood: [{ x: 60, y: 330, width: 80 }], doors: [{ x: 60, y: 300, width: 60, button: 0, color: 'green' }],
  });
  const { sim, count } = run(level, [], 1.2);
  assert.equal(count('press'), 1);
  assert.deepEqual(sim.standing, [false]);
});

test('a belt carries things one way on top and the other way underneath', () => {
  const belts = [{ x: 200, y: 300, width: 200 }];
  const top = run(board({ ball: { x: 200, y: 270 }, belts }), [], 0.5).sim.ball.x;
  assert.ok(top > 230, `${top}`);
  assert.ok(run(board({ ball: { x: 200, y: 270 }, belts: [{ ...belts[0], left: true }] }), [], 0.5).sim.ball.x < 170);
  // The ball lies on a shelf, so that the run goes on.
  const under = run(board({ ball: { x: 360, y: 200 }, wood: [{ x: 360, y: 224, width: 40 }], balloons: [{ x: 200, y: 340 }], belts }), [], 1).sim.loose[0].x;
  assert.ok(under < 170, `${under}`);
});

test('a button turns a belt round', () => {
  const level = board({ ball: { x: 200, y: 262 }, belts: [{ x: 200, y: 300, width: 200, button: 0 }], buttons: [{ x: 286, y: 270, angle: -90 }] });
  const { sim, count } = run(level, [], 1.6);
  assert.equal(count('press'), 1);
  assert.ok(sim.ball.x < 200, `${sim.ball.x}`);
});

test('a teleport keeps the speed and lets things out straight ahead, both ways', () => {
  const rings = [{ x: 200, y: 300, angle: 0 }, { x: 40, y: 200, angle: 90 }];
  for (const pair of [rings, [...rings].reverse()]) {
    const sim = new Sim(board({ ball: { x: 210, y: 100 }, rings: pair }), []);
    let before = 0;
    let last = sim.ball;
    while (!sim.step().some((e) => e.type === 'warp')) {
      before = Math.hypot(sim.ball.x - last.x, sim.ball.y - last.y);
      last = sim.ball;
    }
    const out = sim.ball;
    sim.step();
    const after = Math.hypot(sim.ball.x - out.x, sim.ball.y - out.y);
    assert.ok(Math.abs(out.y - 200) < 1 && out.x < 80);
    assert.ok(Math.abs(after - before) < 0.1, `${before} ${after}`);
  }
});

test('nothing comes out of a teleport that stands against a wall, not even when the two touch', () => {
  // The teleport is 16 thick, so at x 30 it touches the wall and at x 22 it does not.
  const wood = [{ x: 43, y: 300, width: 10, height: 400 }];
  for (const x of [30, 22]) assert.equal(run(board({ ball: { x: 200, y: 100 }, wood, rings: [{ x: 200, y: 300, angle: 0 }, { x, y: 250, angle: 90 }] })).count('warp'), 0, `${x}`);
});

test('one teleport alone does nothing', () => {
  assert.equal(run(board({ ball: { x: 200, y: 100 }, rings: [{ x: 200, y: 300, angle: 0 }] })).count('warp'), 0);
});

test('glass carries the basketball and breaks under the bowling ball', () => {
  const panes = [{ x: 200, y: 300, width: 120 }];
  assert.equal(run(board({ ball: { x: 200, y: 150 }, panes })).count('smash'), 0);
  const { sim, count } = run(board({ ball: { x: 360, y: 40 }, irons: [{ x: 200, y: 150 }], wood: [{ x: 360, y: 64, width: 40 }], panes }), [], 1);
  assert.equal(count('smash'), 1);
  assert.ok(sim.loose[0].y > 300);
});

test('a recording knows what every button, board and pane looks like', () => {
  const level = board({
    ball: { x: 200, y: 100 }, buttons: [{ x: 200, y: 300, angle: 0 }], panes: [{ x: 300, y: 300, width: 50 }],
    doors: [{ x: 60, y: 200, width: 80, button: 0, color: 'red' }, { x: 60, y: 300, width: 80, button: 0, color: 'green' }],
  });
  const recorder = new Recorder(level, []);
  while (!recorder.done) recorder.work();
  const { pressed, standing, broken, size } = recorder.layout;
  const last = recorder.blocks.length * 30 - 1;
  const row = (r: number) => Array.from({ length: size - pressed }, (_, i) => recorder.at(r, pressed + i));
  assert.equal(broken - standing, 2);
  assert.deepEqual(row(0), [0, 1, 0, 0]);
  assert.deepEqual(row(last), [1, 0, 1, 0]);
});
