import assert from 'node:assert/strict';
import { test } from 'node:test';

import { canPlace, GRID, TURN } from '../game/placement';
import { simulate } from '../game/sim';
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

const byName = (name: string) => chapter1.find((l) => l.name === name)!;
const winsWith = (name: string, spots: Spot[]) =>
  spots.map((s) => put(byName(name), [s])).filter((p) => legal(byName(name), p) && simulate(byName(name), p).result === 'win').length;
const heights = (x: number, angle = 0) => Array.from({ length: 40 }, (_, i) => ({ x, y: 100 + i * GRID, angle }));

test('First Bounce: a flat trampoline never wins', () => assert.equal(winsWith('First Bounce', heights(80)), 0));
test('Flat Out: flat beats turned, the opposite of First Bounce', () => {
  assert.ok(winsWith('Flat Out', heights(190)) > 2 * winsWith('Flat Out', heights(190, 15)));
});
test('Updraft: many spots and turns win, because the next level opens only after it', () => {
  const near = [150, 160, 170, 180, 190].flatMap((x) => [-90, -80, -70].flatMap((a) => heights(x, a).filter((s) => s.y >= 300 && s.y <= 460)));
  assert.ok(winsWith('Updraft', near) > near.length * 0.4);
});
