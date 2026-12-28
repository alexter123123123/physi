import assert from 'node:assert/strict';
import { test } from 'node:test';

import { Sim, simulate } from '../game/sim';
import type { Spot } from '../game/types';
import { CHAPTERS, LEVELS } from '.';
import { check, put } from './check';

const chapter2 = CHAPTERS[1].levels;

test('numbers run on from chapter 1, and no idea is used twice', () => {
  assert.deepEqual(LEVELS.map((l) => l.number), LEVELS.map((_, i) => i + 1));
  assert.equal(new Set(LEVELS.map((l) => l.idea)).size, LEVELS.length);
  assert.equal(new Set(LEVELS.map((l) => l.id)).size, LEVELS.length);
});

chapter2.forEach(check);

test('Top Shelf: the two middle tools may swap jobs', () => {
  const level = chapter2.find((l) => l.name === 'Top Shelf')!;
  assert.equal(simulate(level, put(level, [{ x: 60, y: 180, angle: 30 }, { x: 330, y: 440, angle: -40 }, { x: 350, y: 920, angle: -30 }])).result, 'win');
});

test('Top Shelf: after a miss the view goes to the link that broke', () => {
  const level = chapter2.find((l) => l.name === 'Top Shelf')!;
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
