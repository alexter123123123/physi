import assert from 'node:assert/strict';
import { test } from 'node:test';

import { Sim } from '../game/sim';
import { CHAPTERS, LEVELS } from '.';
import { check, put } from './check';

const chapter2 = CHAPTERS[1].levels;

test('numbers run on from chapter 1, and no idea is used twice', () => {
  assert.deepEqual(LEVELS.map((l) => l.number), LEVELS.map((_, i) => i + 1));
  assert.equal(new Set(LEVELS.map((l) => l.idea)).size, LEVELS.length);
  assert.equal(new Set(LEVELS.map((l) => l.id)).size, LEVELS.length);
});

chapter2.forEach(check);

// The trick itself, so that a later change to a level cannot quietly take it out.

const played = (name: string, see: (sim: Sim) => void) => {
  const level = chapter2.find((l) => l.name === name)!;
  const sim = new Sim(level, put(level, level.solution));
  while (sim.result === 'running') {
    sim.step();
    see(sim);
  }
};

test('Deep End: the gate throws the ball from the bottom of the shaft to above it', () => {
  let top = Infinity;
  played('Deep End', (sim) => (top = Math.min(top, sim.ball.y)));
  assert.ok(top < 100, `${top}`);
});

test('Mind the Gap: the ball crosses on the fallen giant', () => {
  let crossed = false;
  played('Mind the Gap', (sim) => {
    const giant = sim.dominoes.at(-1)!;
    if (sim.ball.x > 225 && sim.ball.x < 285 && sim.ball.y > 300) crossed ||= Math.abs(giant.angle) > 1.3 && sim.ball.y < giant.y;
  });
  assert.ok(crossed);
});
