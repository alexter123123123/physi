import assert from 'node:assert/strict';
import { test } from 'node:test';

import { canPlace, GRID, TURN } from '../game/placement';
import { Sim, simulate } from '../game/sim';
import type { Level, Placed, Spot } from '../game/types';
import { CHAPTERS } from '.';

const chapter1 = CHAPTERS[0].levels;

const put = (level: Level, spots: readonly Spot[]): Placed[] =>
  spots.map((s, i) => ({ ...s, id: `t${i}`, kind: level.tools[i].kind }));
const legal = (level: Level, placed: Placed[]) => placed.every((p) => canPlace(level, placed, p));

test('levels are numbered in order and every idea is its own', () => {
  assert.deepEqual(chapter1.map((l) => l.number), chapter1.map((_, i) => i + 1));
  assert.equal(new Set(chapter1.map((l) => l.idea)).size, chapter1.length);
});

for (const level of chapter1) {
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

    if (level.bait) await t.test('the obvious first try misses', () => {
      const bait = put(level, level.bait!);
      assert.ok(legal(level, bait));
      assert.equal(simulate(level, bait).result, 'miss');
    });

    if (level.demo) await t.test('the demo shows the move without giving the answer', () => {
      const shown = put(level, [level.demo!]);
      assert.ok(legal(level, shown));
      assert.equal(simulate(level, shown).result, 'miss');
    });
  });
}

const named = (name: string) => chapter1.find((l) => l.name === name)!;

test('Wake-Up Call: most bounces win, but only through the whole machine', () => {
  const level = named('Wake-Up Call');
  let tried = 0;
  let won = 0;
  for (const x of [10, 40, 70]) for (const y of [240, 300]) for (const angle of [0, 10, 20, 30]) {
    const placed = put(level, [{ x, y, angle }]);
    if (!legal(level, placed)) continue;
    const sim = new Sim(level, placed);
    while (sim.result === 'running') sim.step();
    tried++;
    if (sim.result !== 'win') continue;
    won++;
    assert.ok(sim.sunk.every((s) => s > 50), `a shortcut at ${x}, ${y}, ${angle}`);
  }
  assert.ok(won > tried / 2, `${won} of ${tried}`);
});

test('China Shop: the glass is whole when the ball needs it', () => {
  const level = named('China Shop');
  const broken = (spots: readonly Spot[]) => {
    const sim = new Sim(level, put(level, spots));
    while (sim.result === 'running') sim.step();
    return sim.broken[0] > 0;
  };
  assert.ok(broken([]) && !broken(level.solution));
});
