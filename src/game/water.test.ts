import assert from 'node:assert/strict';
import { test } from 'node:test';

import { LEVELS } from '../levels';
import { Recorder } from './recorder';
import { Sim } from './sim';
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

/** A tub with a lake that is there from the start. */
const lake: Level = {
  id: 0, number: 0, name: 'Lake', clue: '', idea: '', ball: { x: 40, y: 200 }, basket: { x: 341, y: 490 }, pools: [{ x: 200, y: 394, width: 188, drops: 260 }],
  wood: [{ x: 200, y: 400, width: 212, height: 12 }, { x: 100, y: 330, width: 12, height: 150 }, { x: 300, y: 330, width: 12, height: 150 }], stars: [], tools: [], solution: [],
};

test('a lake stands still until something falls in, and does not cross a times two line', () => {
  const sim = new Sim({ ...lake, copiers: [{ x: 200, y: 370, width: 100, angle: 0 }] }, []);
  const n = sim.drops!.count;
  const from = [...sim.drops!.y.slice(0, n)];
  while (sim.time < 1) sim.step();
  assert.equal(n, 260);
  assert.equal(sim.drops!.count, n);
  const moved = from.reduce((m, y, i) => m + Math.abs(sim.drops!.y[i] - y), 0) / n;
  assert.ok(moved < 3, `the drops moved ${moved} on average`);
});

test('a barrel leaks, but one that stands on the floor of a lake stays full', () => {
  const left = (basket: Level['basket']) => {
    const sim = new Sim({ ...lake, basket }, []);
    while (sim.time < 1.5) sim.step();
    return sim.drops!.count;
  };
  assert.equal(left({ x: 200, y: 360 }), 260);
  assert.ok(left({ x: 200, y: 340 }) < 230, 'a barrel above the floor kept its water');
});

test('steel sinks and lifts the water, and so do steel balls that the times two line made', () => {
  const surface = (sim: Sim) => [...sim.drops!.y.slice(0, sim.drops!.count)].sort((a, b) => a - b)[12];
  const run = (level: Level) => {
    const sim = new Sim(level, []);
    while (sim.time < 2.4 && sim.result === 'running') sim.step();
    return sim;
  };
  const marbles = [150, 175, 200, 225, 250].map((x) => ({ x, y: 260 }));
  const still = surface(run(lake));
  const one = run({ ...lake, marbles });
  const two = run({ ...lake, marbles, copiers: [{ x: 200, y: 290, width: 180, angle: 0 }] });
  assert.ok(surface(one) < still - 1, `${surface(one)} after ${still}`);
  for (const m of [...one.marbles, ...two.marbles, ...two.copies]) if (m.x > 110 && m.x < 290) assert.ok(m.y > 350, `steel at ${m.x}, ${m.y}`);
});
