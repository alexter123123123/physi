import assert from 'node:assert/strict';
import { test } from 'node:test';

import { CHAPTERS, LEVELS } from '.';
import { check } from './check';

const chapter2 = CHAPTERS[1].levels;

test('numbers run on from chapter 1, and no idea is used twice', () => {
  assert.deepEqual(LEVELS.map((l) => l.number), LEVELS.map((_, i) => i + 1));
  assert.equal(new Set(LEVELS.map((l) => l.idea)).size, LEVELS.length);
  assert.equal(new Set(LEVELS.map((l) => l.id)).size, LEVELS.length);
});

chapter2.forEach(check);
