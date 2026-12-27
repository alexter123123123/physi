import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import { LEVELS } from './index';
import { isOpen, upNext, type Best } from './progress';

const all = (stars: number): Best => Object.fromEntries(LEVELS.map((l) => [l.number, stars]));

test('only level 1 is open at first', () => {
  assert.deepEqual(LEVELS.filter((_, i) => isOpen({}, i)).map((l) => l.number), [1]);
  assert.equal(upNext({}), 0);
});

test('any win opens the next level and no other', () => {
  for (const stars of [0, 1, 3]) {
    assert.deepEqual(LEVELS.filter((_, i) => isOpen({ 1: stars }, i)).map((l) => l.number), [1, 2]);
    assert.equal(upNext({ 1: stars }), 1);
  }
});

test('replaying an early level does not move the place to go on', () => {
  assert.equal(upNext({ 1: 1, 2: 3, 3: 2 }), 3);
});

test('after the last level the game goes on with the missing stars', () => {
  assert.equal(upNext({ ...all(3), 7: 2 }), 6);
  assert.equal(upNext(all(3)), LEVELS.length - 1);
});

test('the menu has an up-to-date picture of every level', () => {
  const file = (name: string) => `${import.meta.dirname}/../../${name}`;
  for (const l of LEVELS) assert.ok(existsSync(file(`assets/levels/${l.number}.jpg`)), `no picture of level ${l.number}`);
  const made: Record<string, string> = JSON.parse(readFileSync(file('assets/levels/made-from.json'), 'utf8'));
  for (const [name, hash] of Object.entries(made)) {
    const now = createHash('sha1').update(readFileSync(file(`src/levels/${name}`))).digest('hex');
    assert.equal(now, hash, `${name} has changed: run scripts/level-pictures.mjs`);
  }
});
