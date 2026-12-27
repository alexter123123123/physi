import assert from 'node:assert/strict';
import { test } from 'node:test';

import { canPlace, GRID, TURN } from '../game/placement';
import { Sim, simulate } from '../game/sim';
import type { Level, Placed, Spot } from '../game/types';
import { LEVELS } from '.';
import { chapter2 } from './chapter2';

const put = (level: Level, spots: readonly Spot[]): Placed[] => spots.map((s, i) => ({ ...s, id: `t${i}`, kind: level.tools[i].kind }));
const legal = (level: Level, placed: Placed[]) => placed.every((p) => canPlace(level, placed, p));

test('numbers run on from chapter 1, and no idea is used twice', () => {
  assert.deepEqual(LEVELS.map((l) => l.number), LEVELS.map((_, i) => i + 1));
  assert.equal(new Set(LEVELS.map((l) => l.idea)).size, LEVELS.length);
});

for (const level of chapter2) {
  test(`${level.number}. ${level.name}`, async (t) => {
    const answer = put(level, level.solution);

    await t.test('the answer uses every tool, can be placed, and wins 3 stars every time', () => {
      assert.equal(answer.length, level.tools.length);
      assert.ok(legal(level, answer));
      for (const s of level.solution) assert.deepEqual([s.x % GRID, s.y % GRID, Math.abs(s.angle % TURN)], [0, 0, 0]);
      const first = simulate(level, answer);
      assert.deepEqual([first.result, first.stars], ['win', 3]);
      assert.deepEqual(simulate(level, answer), first);
    });

    await t.test('it misses with any tool left out', () => {
      assert.equal(simulate(level, []).result, 'miss');
      answer.forEach((_, i) => assert.equal(simulate(level, answer.filter((_, j) => j !== i)).result, 'miss'));
    });

    if (level.marbles) await t.test('the marbles lie still until something lets them go', () => {
      const sim = new Sim(level, []);
      const from = sim.marbles;
      while (sim.result === 'running') sim.step();
      sim.marbles.forEach((m, i) => assert.ok(Math.hypot(m.x - from[i].x, m.y - from[i].y) < 2));
    });

    // Phones round numbers a little differently, and marbles make small differences grow.
    if (level.marbles) await t.test('it still wins when the marbles start slightly differently', () => {
      for (let i = 1; i <= 12; i++) {
        const nudged = { ...level, marbles: level.marbles!.map((m, j) => ({ x: m.x + Math.sin(i * 7 + j) * 0.05, y: m.y })) };
        assert.equal(simulate(nudged, answer).result, 'win', `nudge ${i}`);
      }
    });
  });
}

test('level 13: the two middle tools may swap jobs', () => {
  const level = chapter2[0];
  assert.equal(simulate(level, put(level, [{ x: 60, y: 180, angle: 30 }, { x: 330, y: 440, angle: -40 }, { x: 350, y: 920, angle: -30 }])).result, 'win');
});

test('level 13: after a miss the view goes to the link that broke', () => {
  const level = chapter2[0];
  const stop = (spots: Spot[]) => {
    const sim = new Sim(level, put(level, spots));
    while (sim.result === 'running') sim.step();
    return sim.stoppedAt;
  };
  const [first, last] = level.solution;
  assert.ok(stop([])!.y < 250); // the dominoes
  assert.ok(Math.abs(stop([first])!.y - level.hoists![0].bucket.y) < 40); // the first bucket
  assert.equal(stop([first, last]) === null, false);
});
