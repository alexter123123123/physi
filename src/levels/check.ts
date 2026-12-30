import assert from 'node:assert/strict';
import { test } from 'node:test';

import { canPlace, GRID, slipIn, snapInside, TURN } from '../game/placement';
import { Sim, simulate } from '../game/sim';
import type { Level, Placed, Spot } from '../game/types';
import { label } from '.';

export const put = (level: Level, spots: readonly Spot[]): Placed[] => spots.map((s, i) => ({ ...s, id: `t${i}`, kind: level.tools[i].kind }));
/** Whether a finger could put the tools there: nothing overlaps, and no tool is further out than it can be dragged. */
export const legal = (level: Level, placed: Placed[]) =>
  placed.every((p) => {
    const at = snapInside(p, p.kind, p.angle, level.height);
    return canPlace(level, placed, p) && at.x === p.x && at.y === p.y;
  });

/** What every level has to pass. */
export function check(level: Level) {
  test(`${label(level)}. ${level.name}`, async (t) => {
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

    // A star that comes for free tells the player nothing.
    await t.test('the ball does not get all stars by itself', () => assert.ok(simulate(level, []).stars < 3));

    if (level.demo) await t.test('the demo shows the move without giving the answer', () => {
      const shown = put(level, [level.demo!]);
      assert.ok(legal(level, shown));
      assert.equal(simulate(level, shown).result, 'miss');
    });

    if (level.bait) await t.test('the obvious first try misses', () => {
      const bait = put(level, level.bait!);
      assert.ok(legal(level, bait));
      assert.equal(simulate(level, bait).result, 'miss');
    });

    // A finger is not a ruler: next to the answer there must be more answers.
    await t.test('it still wins with any tool one square further', () => {
      answer.forEach((tool, i) => {
        const near = [[-GRID, 0], [GRID, 0], [0, -GRID], [0, GRID]].map(([dx, dy]) => answer.map((p, j) => (j === i ? { ...p, x: tool.x + dx, y: tool.y + dy } : p)));
        // Where something is in the way, the tool goes where the game would slip it in.
        const wins = near.filter((placed) => simulate(level, placed.map((p, j) => (j === i ? slipIn(level, placed, p) : p))).result === 'win').length;
        assert.ok(wins >= 3, `tool ${i}: ${wins} of 4`);
      });
    });

    // Otherwise the view would run to the ball at once, and a miss would not know which link broke.
    const { ball } = level;
    const riding = level.belts?.some((b) => Math.abs(b.x - ball.x) < b.width / 2 && b.y > ball.y && b.y - ball.y < 40);
    const floating = level.pools?.some((p) => Math.abs(p.x - ball.x) < p.width / 2 && p.y > ball.y);
    if (level.resting && !riding && !floating) await t.test('the ball lies still until the chain reaches it', () => {
      // In the mouth of a teleport it is off as soon as there is a second one.
      const inMouth = level.rings?.some((r) => Math.hypot(r.x - level.ball.x, r.y - level.ball.y) < 40);
      const sim = new Sim(level, answer.filter((p) => !inMouth || p.kind !== 'ring'));
      while (sim.time < 0.35) sim.step();
      assert.ok(Math.hypot(sim.ball.x - level.ball.x, sim.ball.y - level.ball.y) < 1.5);
    });

    if (level.marbles) await t.test('the marbles lie still until something lets them go', () => {
      const sim = new Sim(level, []);
      const from = sim.marbles;
      while (sim.result === 'running' && sim.sunk.every((s) => s < 1) && sim.pressed.every((p) => !p)) sim.step();
      sim.marbles.forEach((m, i) => assert.ok(Math.hypot(m.x - from[i].x, m.y - from[i].y) < 2));
    });

    // Phones round numbers a little differently, and marbles make small differences grow.
    if (level.marbles) await t.test('it still wins when the marbles start slightly differently', () => {
      for (let i = 1; i <= 12; i++) {
        const nudged = { ...level, marbles: level.marbles!.map((m, j) => ({ x: m.x + Math.sin(i * 7 + j) * 0.05, y: m.y })) };
        assert.equal(simulate(nudged, answer).result, 'win', `nudge ${i}`);
      }
    });

    // The same for crates that fly, and for twins that make twins.
    if (level.irons && (level.crates || level.copiers || level.tools.some((t) => t.kind === 'copier'))) await t.test('it still wins when the first ball falls slightly differently', () => {
      for (let i = 1; i <= 12; i++) {
        const nudged = { ...level, irons: level.irons!.map((m) => ({ ...m, x: m.x + Math.sin(i * 7) * 0.05 })) };
        assert.equal(simulate(nudged, answer).result, 'win', `nudge ${i}`);
      }
    });

    // And for hundreds of drops, and for popcorn.
    if (level.taps || level.pools || level.corn) await t.test('it still wins when the water or the grains start slightly differently', () => {
      for (let i = 1; i <= 8; i++) {
        const off = Math.sin(i * 7) * 0.05;
        const nudged = { ...level, taps: level.taps?.map((p) => ({ ...p, x: p.x + off })), pools: level.pools?.map((p) => ({ ...p, x: p.x + off })), corn: level.corn?.map((p, j) => ({ x: p.x + Math.sin(i * 7 + j) * 0.05, y: p.y })) };
        assert.equal(simulate(nudged, answer).result, 'win', `nudge ${i}`);
      }
    });
  });
}
