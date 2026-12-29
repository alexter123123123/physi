import assert from 'node:assert/strict';
import { test } from 'node:test';

import { Sim, simulate } from '../game/sim';
import type { Level, Spot } from '../game/types';
import { CHAPTERS } from '.';
import { check, legal, put } from './check';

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
  assert.ok(all.filter((e) => e === 'corn').length > 25);
  assert.ok(sim.loose[0].y > 430, `${sim.loose[0].y}`);
});

test('Movie Night: a plate that lies flat never reaches both pots', () => {
  const level = named('Movie Night');
  for (const x of [90, 220, 260]) for (const y of [430, 460, 490]) {
    const spots = [{ x, y, angle: 0 }, level.solution[1]];
    if (legal(level, put(level, spots))) assert.equal(simulate(level, put(level, spots)).result, 'miss', `${x}, ${y}`);
  }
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

test('Second Helping: a teleport over the pot, or one that lies flat, is not enough', () => {
  const level = named('Second Helping');
  for (const spot of [{ x: 190, y: 310, angle: 180 }, { x: 170, y: 320, angle: 180 }, { x: 70, y: 50, angle: 0 }, { x: 210, y: 110, angle: 0 }]) {
    assert.equal(simulate(level, put(level, [spot, level.solution[1]])).result, 'miss', `${spot.x}, ${spot.y}, ${spot.angle}`);
  }
});

test('a run with water or grains that is lost does not go on for long', () => {
  // The first three are what the player tried, and waited 25 seconds for.
  const tries: [string, Spot[]][] = [
    ['Half Full', []], ['Small Beginnings', []], ['Fair Share', [{ x: 180, y: 440, angle: -20 }, { x: 220, y: 160, angle: 0 }]],
    ['Movie Night', [{ x: 220, y: 440, angle: 0 }]], ['Second Helping', []],
  ];
  for (const [name, spots] of tries) assert.ok(events(named(name), spots).sim.time < 16, name);
});

test('Small Beginnings: the marble grows, breaks through, and the dynamite breaks the dam', () => {
  const { all } = events(named('Small Beginnings'));
  assert.deepEqual(all.filter((e) => /size|smash|boom/.test(e)).slice(0, 5), ['size up', 'smash 0', 'smash 1', 'boom', 'smash 2']);
});
