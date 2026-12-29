import assert from 'node:assert/strict';
import { test } from 'node:test';

import { Sim, simulate } from '../game/sim';
import type { Level } from '../game/types';
import { CHAPTERS } from '.';
import { check, put } from './check';

const chapter6 = CHAPTERS[5].levels;
const named = (name: string) => chapter6.find((l) => l.name === name)!;
/** Plays the answer and lists what happened, in order. */
const events = (level: Level, spots = level.solution) => {
  const sim = new Sim(level, put(level, spots));
  const all: string[] = [];
  while (sim.result === 'running') for (const e of sim.step()) all.push('index' in e ? `${e.type} ${e.index}` : e.type === 'size' ? `${e.type} ${e.big ? 'up' : 'down'}` : e.type);
  return { sim, all };
};
/** The same level without water and without frost. */
const dry = (level: Level): Level => ({ ...level, taps: undefined, buttons: level.buttons?.map((b) => ({ ...b, cold: undefined })) });

chapter6.forEach(check);

test('no level gives all its stars for nothing', () => {
  for (const level of chapter6) assert.ok(simulate(level, []).stars < 3, level.name);
});

// The trick itself, so that a later change to a level cannot quietly take it out.

test('the answers need the water', () => {
  for (const level of chapter6) if (level.taps) assert.equal(simulate(dry(level), put(level, level.solution)).result, 'miss', level.name);
});

test('Fitting Room: the bowling ball shrinks and the basketball grows', () => {
  const { all } = events(named('Fitting Room'));
  assert.deepEqual(all.filter((e) => e.startsWith('size')), ['size down', 'size up']);
  assert.equal(all.filter((e) => e.startsWith('smash')).length, 2);
});

test('Movie Night: both pots pop, and the bowling ball comes out as well', () => {
  const { sim, all } = events(named('Movie Night'));
  assert.ok(all.filter((e) => e === 'corn').length > 30);
  assert.ok(sim.loose[0].x < 100, `${sim.loose[0].x}`);
});

test('Fair Share: the water sinks the bucket', () => {
  assert.ok(events(named('Fair Share')).sim.sunk[0] > 70);
});

test('Cold Feet: the frost comes before the catch', () => {
  const { all } = events(named('Cold Feet'));
  assert.ok(all.includes('freeze') && all.indexOf('freeze') < all.indexOf('win'));
});

test('Second Helping: five grains become dozens, and they press the button', () => {
  const { sim, all } = events(named('Second Helping'));
  assert.ok(sim.kernels.length > 36, `${sim.kernels.length}`);
  assert.ok(all.includes('press 0'));
});

test('Small Beginnings: the marble grows, breaks through, and the dynamite breaks the dam', () => {
  const { all } = events(named('Small Beginnings'));
  assert.deepEqual(all.filter((e) => /size|smash|boom/.test(e)).slice(0, 5), ['size up', 'smash 0', 'smash 1', 'boom', 'smash 2']);
});
