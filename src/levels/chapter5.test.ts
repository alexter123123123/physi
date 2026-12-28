import assert from 'node:assert/strict';
import { test } from 'node:test';

import { Sim, simulate } from '../game/sim';
import type { Level } from '../game/types';
import { CHAPTERS } from '.';
import { check, put } from './check';

const chapter5 = CHAPTERS[4].levels;
const named = (name: string) => chapter5.find((l) => l.name === name)!;
/** Plays the answer and lists what happened, in order. */
const events = (level: Level, spots = level.solution) => {
  const sim = new Sim(level, put(level, spots));
  const all: string[] = [];
  while (sim.result === 'running') for (const e of sim.step()) all.push('index' in e ? `${e.type} ${e.index}` : e.type);
  return { sim, all };
};

chapter5.forEach(check);

test('no level gives all its stars for nothing', () => {
  for (const level of chapter5) assert.ok(simulate(level, []).stars < 3, level.name);
});

// The trick itself, so that a later change to a level cannot quietly take it out.

test('Big Brother: the magnet holds the bowling ball and the glass stays whole', () => {
  const { sim } = events(named('Big Brother'));
  assert.ok(!sim.broken[0] && sim.loose[0].y < 200);
});

test('Double Shift: one twin sinks the bucket, the other presses the button', () => {
  const { sim, all } = events(named('Double Shift'));
  assert.ok(sim.sunk[0] > 70 && all.includes('press 0'));
  assert.deepEqual(sim.copies.map((c) => c.kind), ['iron']);
});

test('Too Light: one marble becomes many', () => {
  const { sim } = events(named('Too Light'));
  assert.ok(sim.copies.length > 8 && sim.sunk[0] > 80, `${sim.copies.length}`);
});

test('New Rules: everything ends up at the top', () => {
  const { sim } = events(named('New Rules'));
  assert.ok(sim.loose[0].y < 200 && sim.dominoes.filter((p) => p.y < 200).length >= 2);
});

test('There and Back: gravity turns over, and back before the catch', () => {
  assert.equal(events(named('There and Back')).all.filter((e) => e === 'flip').length, 2);
});

test('Short Fuse: the bowling ball sets off one box, and that one the other', () => {
  const level = named('Short Fuse');
  assert.equal(events(level).all.filter((e) => e === 'boom').length, 2);
  assert.ok(!events(level, []).all.includes('boom'));
});

test('Hang On: a push from below does not get the bowling ball off the magnet', () => {
  const level = named('Hang On');
  const below = events(level, [{ x: 80, y: 180, angle: 0 }, level.solution[1]]);
  assert.ok(below.all.includes('boom') && below.sim.sunk[0] < 1);
  assert.ok(events(level).sim.sunk[0] > 70);
});

test('Better Half: your own ball presses the button, and its twin gets home', () => {
  const level = named('Better Half');
  const { sim, all } = events(level);
  assert.equal(sim.copies.filter((c) => c.kind === 'ball').length, 1);
  assert.deepEqual(all.filter((e) => e.startsWith('press')), ['press 0', 'press 1']);
  // Alone, the ball turns the world over and then sits in the wrong shaft.
  assert.equal(events(level, [level.solution[0]]).sim.result, 'miss');
});
