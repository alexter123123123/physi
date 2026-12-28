import assert from 'node:assert/strict';
import { test } from 'node:test';

import { letterHome, LETTERS, Toy } from './toy';

const SHELF = 130;
const SIDES = { left: -5, right: 395, top: -90 };
const play = (toy: Toy, seconds: number) => Array.from({ length: Math.round(seconds * 60) }, () => toy.run(1 / 60)).flat();
const letter = (toy: Toy, i: number) => {
  const [x, y, angle] = toy.write().slice(i * 4, i * 4 + 3);
  return { x, y, angle };
};
const inPlace = (toy: Toy, i: number) => {
  const { x, y, angle } = letter(toy, i);
  const home = letterHome(i, SHELF);
  return Math.abs(x - home.x) < 9 && Math.abs(y - home.y) < 6 && Math.abs(Math.sin(angle)) < 0.2;
};

for (const shelf of [70, 130, 190]) test(`the letters land in their places and the machine scores, shelf at ${shelf}`, () => {
  const toy = new Toy(shelf, SIDES);
  const events = play(toy, 12);
  LETTERS.forEach((_, i) => assert.ok(Math.abs(letter(toy, i).y - letterHome(i, shelf).y) < 6, `${LETTERS[i]} is not on the shelf`));
  assert.ok(events.filter((e) => e.type === 'score').length >= 2);
});

test('a ball that is let go over the basket scores', () => {
  const toy = new Toy(SHELF, SIDES, true);
  toy.grab({ x: 110, y: 300 });
  toy.release(0, 0);
  assert.ok(play(toy, 2).some((e) => e.type === 'score' && e.byHand));
});

test('a letter that was thrown away comes back', () => {
  const toy = new Toy(SHELF, SIDES, true);
  assert.equal(toy.grab(letterHome(2, SHELF)), 'letter');
  toy.drag({ x: 195, y: 0 });
  play(toy, 0.4);
  toy.release(900, -600);
  play(toy, 1);
  assert.ok(!inPlace(toy, 2));
  play(toy, 9);
  LETTERS.forEach((_, i) => assert.ok(inPlace(toy, i), `${LETTERS[i]} is not back`));
});

test('nothing leaves the screen, however hard it is thrown', () => {
  const toy = new Toy(SHELF, SIDES);
  play(toy, 2);
  for (let i = 0; i < 12; i++) {
    toy.grab({ x: 200, y: 300 });
    toy.release(i % 2 ? 5000 : -5000, -1000);
    play(toy, 0.4);
    const all = toy.write();
    for (let k = 0; k + 4 < all.length; k += 4) assert.ok(!all[k + 3] || (all[k] > SIDES.left - 5 && all[k] < SIDES.right + 5 && all[k + 1] < 560), `piece ${k / 4} is at ${all[k]}, ${all[k + 1]}`);
  }
});
