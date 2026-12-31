import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { levelHeight, BOARD } from '../game/types';
import { CHAPTERS, LEVELS } from '.';
import { fingerprint, objects, type Curve } from './curve';

// The plan for all chapters, from docs/14-difficulty.md, kept by the machine: no random jumps.

const curve: Curve = JSON.parse(readFileSync(`${import.meta.dirname}/curve.json`, 'utf8'));
/** Two measurements of the same level can differ by this much. */
const NOISE = 1;
/** Levels from before the rule about new pairs. Do not add to this list. */
const OLD = ['Hot Pursuit'];

/** Chapters that count towards the plan, and the one that stands apart after them. */
const COUNTED = CHAPTERS.filter((c) => !c.mark);
const APART = CHAPTERS.filter((c) => c.mark);

const bits = COUNTED.map((c) => c.levels.map((l) => curve[l.id]?.bits ?? NaN));
const peaks = bits.map((b) => Math.max(...b));
const average = (list: number[]) => list.reduce((n, b) => n + b, 0) / list.length;

test('every level was measured as it is now', () => {
  for (const l of LEVELS) assert.equal(curve[l.id]?.of, fingerprint(l), `${l.name} has changed: run npm run measure-levels`);
});

test('every chapter is harder than the one before it, at its peak and on average', () => {
  for (let i = 1; i < bits.length; i++) {
    assert.ok(peaks[i] > peaks[i - 1] - NOISE, `chapter ${i + 1} peaks at ${peaks[i]}, after ${peaks[i - 1]}`);
    assert.ok(average(bits[i]) > average(bits[i - 1]) - NOISE, `chapter ${i + 1} is ${average(bits[i])} on average, after ${average(bits[i - 1])}`);
  }
  assert.ok(peaks[peaks.length - 1] > peaks[0] + 8);
});

test('every chapter starts easier than the last one ended, and ends with its hardest level', () => {
  bits.forEach((b, i) => {
    if (i) assert.ok(b[0] < peaks[i - 1] - 3, `chapter ${i + 1} starts at ${b[0]}`);
    assert.ok(b[b.length - 1] > peaks[i] - NOISE, `chapter ${i + 1} does not end with its peak`);
    assert.ok(average(b.slice(b.length / 2)) > average(b.slice(0, b.length / 2)), `chapter ${i + 1} does not get harder`);
  });
});

test('no level is much harder than everything before it', () => {
  let most = 0;
  bits.flat().forEach((b, i) => {
    if (i) assert.ok(b < most + 6, `${LEVELS[i].name} jumps from ${most} to ${b}`);
    most = Math.max(most, b);
  });
});

test('new objects come a few at a time, never in the last level of a chapter, and come back later', () => {
  const met = new Map<string, number>();
  COUNTED.forEach((c, i) => {
    let fresh = 0;
    c.levels.forEach((l, k) => {
      for (const o of objects(l)) {
        if (!met.has(o)) {
          fresh++;
          if (i > 2) assert.ok(k < c.levels.length - 2, `${l.name} is too late in its chapter to show the ${o}`);
        }
        met.set(o, (met.get(o) ?? 0) + 1);
      }
    });
    if (i) assert.ok(fresh > 0 && fresh <= 3, `chapter ${c.number} shows ${fresh} new objects`);
  });
  for (const [name, times] of met) if (!['flap', 'frost'].includes(name)) assert.ok(times >= 3, `the ${name} is only used ${times} times`);
});

test('from chapter 4 on, every level brings two things together that never met before, and in chapter X no two levels have the same cast', () => {
  const pairs = new Set<string>();
  const casts = new Set<string>();
  CHAPTERS.forEach((c) => c.levels.forEach((l) => {
    const all = [...objects(l)].sort();
    const now = all.flatMap((a, i) => all.slice(i + 1).map((b) => `${a} and ${b}`));
    // In chapter X the new thing is the thought, which no test can see: docs/14-difficulty.md.
    if (c.mark) assert.ok(!casts.has(all.join()), `${l.name} has the same cast as another level`);
    else if (c.number > 3 && !OLD.includes(l.name)) assert.ok(now.some((p) => !pairs.has(p)), `${l.name} shows nothing new together`);
    now.forEach((p) => pairs.add(p));
    casts.add(all.join());
  }));
});

test('every chapter from the second on has a board taller than the screen, and two are three screens tall', () => {
  CHAPTERS.slice(1).forEach((c) => assert.ok(c.levels.some((l) => levelHeight(l) > BOARD.height * 1.4), c.name));
  assert.ok(LEVELS.filter((l) => levelHeight(l) > BOARD.height * 2.7).length >= 2);
});

test('chapter X comes last, is harder than the rest of the game, and every level in it is big', () => {
  assert.deepEqual(CHAPTERS, [...COUNTED, ...APART]);
  const known = new Set(COUNTED.flatMap((c) => c.levels.flatMap((l) => [...objects(l)])));
  const apart = APART.flatMap((c) => c.levels);
  assert.ok(average(apart.map((l) => curve[l.id].bits)) > Math.max(...peaks), 'chapter X is not harder than the rest of the game');
  for (const l of apart) {
    // One hard thought with forgiving places measures low, so a single level only has to hold its own.
    assert.ok(curve[l.id].bits > average(bits[bits.length - 1]) - NOISE, `${l.name} is too easy for chapter X`);
    assert.ok(levelHeight(l) >= BOARD.height * 2, `${l.name} is not large`);
    assert.ok(l.tools.length >= 4, `${l.name} needs more tools`);
    assert.ok([...objects(l)].every((o) => known.has(o)), `${l.name} shows something new`);
  }
});
