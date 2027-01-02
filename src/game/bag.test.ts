import assert from 'node:assert/strict';
import { test } from 'node:test';

import { takeScene, type Bag } from './bag';

const draw = (times: number, count: number, bag: Bag | null = null) => Array.from({ length: times }, () => {
  const next = takeScene(bag, count);
  bag = JSON.parse(JSON.stringify(next.bag)); // it is kept as text
  return next.scene;
});

test('the very first start has the first scene', () => assert.equal(draw(1, 10)[0], 0));

test('no scene comes back within three others, and every one is seen soon', () => {
  for (let run = 0; run < 200; run++) {
    const seen = draw(60, 10);
    seen.forEach((s, i) => assert.ok(!seen.slice(Math.max(0, i - 3), i).includes(s), `${seen}`));
    assert.equal(new Set(seen.slice(0, 10)).size, 10, 'all ten in the first ten starts');
    for (let i = 10; i + 20 <= 60; i += 10) assert.equal(new Set(seen.slice(i, i + 20)).size, 10);
  }
});

test('a bag from another version of the game still works', () => {
  assert.ok(draw(20, 4, { left: [9, 7], last: [8, 9, 1] }).every((s) => s >= 0 && s < 4));
  assert.ok(draw(20, 12, { left: [], last: [0, 1, 2] }).includes(11));
});
