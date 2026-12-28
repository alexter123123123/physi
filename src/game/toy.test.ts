import assert from 'node:assert/strict';
import { test } from 'node:test';

import { grab, letGo, letterHome, LETTERS, makeToy, runToy, type Toy } from './toy';

const SHELF = 130;
const SIDES = { left: -5, right: 395, top: -90 };
const TILT = 0.35;
const play = (toy: Toy, seconds: number, lean = 0) => Array.from({ length: Math.round(seconds * 60) }, () => runToy(toy, 1 / 60, lean, TILT)).flat();
const inPlace = (toy: Toy, i: number) => {
  const { x, y, turn } = toy.letters[i];
  const home = letterHome(i, toy.shelf);
  return Math.abs(x - home.x) < 2 && Math.abs(y - home.y) < 2 && Math.abs(turn) < 0.03;
};
const allInPlace = (toy: Toy) => LETTERS.forEach((l, i) => assert.ok(inPlace(toy, i), `${l} is not in its place`));

for (const shelf of [70, 130, 190]) test(`the letters fall into their places, shelf at ${shelf}`, () => {
  const toy = makeToy(shelf, SIDES);
  const events = play(toy, 2.5);
  allInPlace(toy);
  assert.ok(events.length >= LETTERS.length, 'and can be heard');
  assert.ok(play(toy, 3).length === 0, 'after that nothing moves');
});

test('a ball that is let go over the basket scores', () => {
  const toy = makeToy(SHELF, SIDES, true);
  grab(toy, { x: 110, y: 300 });
  letGo(toy, 0, 0);
  assert.ok(play(toy, 2).some((e) => e.type === 'score'));
  assert.ok(!toy.guests[0].there, 'and goes away');
});

test('a letter that was thrown comes back, and so do the ones it hit', () => {
  const toy = makeToy(SHELF, SIDES, true);
  assert.equal(grab(toy, letterHome(2, SHELF)), -1);
  Object.assign(toy.held!, { x: 195, y: 0 });
  play(toy, 0.4);
  letGo(toy, 900, 300);
  play(toy, 0.8);
  assert.ok(!inPlace(toy, 2));
  play(toy, 5);
  allInPlace(toy);
});

test('a ball thrown at the letters shakes them, and they settle again', () => {
  const toy = makeToy(SHELF, SIDES, true);
  grab(toy, { x: 60, y: -20 });
  letGo(toy, 300, 1300);
  let far = 0;
  for (let i = 0; i < 60; i++) {
    play(toy, 1 / 60);
    toy.letters.forEach((l, k) => { far = Math.max(far, Math.abs(l.x - letterHome(k, SHELF).x) + Math.abs(l.y - letterHome(k, SHELF).y)); });
  }
  assert.ok(far > 8, `the furthest one moved ${far}`);
  play(toy, 6);
  allInPlace(toy);
});

test('a tilted phone makes a ball roll', () => {
  const toy = makeToy(SHELF, SIDES, true);
  grab(toy, { x: 200, y: 400 });
  letGo(toy, 0, 0);
  play(toy, 2, 400);
  assert.ok(toy.guests[0].x > 300, `it is at ${toy.guests[0].x}`);
});

test('nothing leaves the screen, however hard it is thrown', () => {
  const toy = makeToy(SHELF, SIDES);
  play(toy, 2);
  for (let i = 0; i < 16; i++) {
    grab(toy, i % 4 === 3 ? toy.letters[i % 5] : { x: 200, y: 300 });
    letGo(toy, i % 2 ? 5000 : -5000, i % 3 ? -1000 : 4000);
    for (let f = 0; f < 24; f++) {
      play(toy, 1 / 60);
      for (const p of [...toy.letters, ...toy.guests.filter((g) => g.there)]) {
        assert.ok(Number.isFinite(p.x + p.y + p.turn) && p.x > SIDES.left - 5 && p.x < SIDES.right + 5 && p.y < 560, `something is at ${p.x}, ${p.y}`);
      }
    }
  }
});
