import assert from 'node:assert/strict';
import { test } from 'node:test';

import { HOME } from '../levels/home';
import { asleep, BALLS, BLOCK, BODIES, drag, grab, letGo, letterHome, LETTERS, makeToy, runToy, type Toy, type ToyEvent } from './toy';
import type { Point } from './types';

const SHELF = 130;
const SIDES = { left: -1, right: 391, top: -90 };
const { balls: BALL, iron: IRON, seesaw: SEESAW } = BODIES;

const play = (toy: Toy, seconds: number, lean = 0) => Array.from({ length: Math.round(seconds * 60) }, () => runToy(toy, 1 / 60, lean)).flat();
const degrees = (toy: Toy, i: number) => (toy.bodies[i].turn * 180) / Math.PI;
const scores = (events: ToyEvent[]) => events.filter((e) => e.type === 'score').length;
const calm = (shelf = SHELF) => makeToy(shelf, SIDES, true);

/** Takes a thing by its middle and moves it along some points, like a finger does. */
function carry(toy: Toy, body: number, path: Point[], speed = 500) {
  let at: Point = { x: toy.bodies[body].x, y: toy.bodies[body].y };
  assert.equal(grab(toy, at), body);
  const events: ToyEvent[] = [];
  for (const to of path) {
    const steps = Math.ceil(Math.hypot(to.x - at.x, to.y - at.y) / (speed / 60));
    for (let i = 1; i <= steps; i++) {
      drag(toy, { x: at.x + ((to.x - at.x) * i) / steps, y: at.y + ((to.y - at.y) * i) / steps });
      events.push(...runToy(toy, 1 / 60, 0));
    }
    at = to;
  }
  return events;
}

for (const shelf of [70, 90, 110, 130, 150, 170, 190]) test(`the letters fall and stand in a row, shelf at ${shelf}`, () => {
  const toy = makeToy(shelf, SIDES);
  assert.ok(play(toy, 2).length >= LETTERS.length, 'and can be heard');
  LETTERS.forEach((l, i) => {
    const home = letterHome(i, shelf);
    const { x, y } = toy.bodies[i];
    assert.ok(Math.abs(x - home.x) < 5 && Math.abs(y - home.y) < 1 && Math.abs(degrees(toy, i)) < 0.5, `${l} is at ${x}, ${y}, ${degrees(toy, i)}`);
  });
});

test('the machine works by itself once: the bowling ball falls and the basketball lands in the barrel', () => {
  const toy = makeToy(SHELF, SIDES);
  assert.equal(scores(play(toy, 2)), 0);
  assert.equal(scores(play(toy, 8)), 1);
  assert.ok(toy.inside[0] && !toy.hangs);
  assert.ok(asleep(toy), 'then everything lies still');
  const { x, y } = toy.bodies[BALL];
  assert.equal(play(toy, 20).length, 0);
  assert.deepEqual([toy.bodies[BALL].x, toy.bodies[BALL].y], [x, y], 'and nothing disappears');
});

test('the throw also works when the bowling ball hangs a little to the side', () => {
  for (const off of [-2, -1, 1, 2]) {
    const toy = calm();
    toy.bodies[IRON].x += off;
    toy.hangs = false;
    assert.equal(scores(play(toy, 4)), 1, `${off} to the side`);
  }
});

test('the player can build it all up again and let it go with a tap', () => {
  const toy = calm();
  toy.hangs = false;
  play(toy, 8);
  const nail = HOME.irons![0];
  carry(toy, IRON, [{ x: 200, y: 300 }, nail]);
  play(toy, 0.4);
  letGo(toy);
  assert.ok(toy.hangs, 'the bowling ball hangs on its nail again');
  play(toy, 3);
  assert.ok(degrees(toy, SEESAW) > 19.5, 'the cup went down by its own weight');
  carry(toy, BALL, [{ x: HOME.basket.x, y: 380 }, { x: 317, y: 420 }, { x: 317, y: 510 }], 300);
  play(toy, 0.3);
  letGo(toy);
  play(toy, 2);
  assert.ok(!toy.inside[0]);
  grab(toy, nail);
  play(toy, 0.05);
  letGo(toy);
  assert.equal(scores(play(toy, 4)), 1);
});

test('the bowling ball hangs only on its nail', () => {
  const toy = calm();
  carry(toy, IRON, [{ x: 60, y: 300 }]);
  play(toy, 0.4);
  letGo(toy);
  play(toy, 3);
  assert.ok(!toy.hangs && toy.bodies[IRON].y > 400);
});

test('a ball that is dropped bounces a few times, lower each time, and comes to rest on the floor', () => {
  const toy = calm();
  carry(toy, BALL + 1, [{ x: 20, y: 300 }]);
  play(toy, 0.5);
  letGo(toy);
  const tops: number[] = [];
  for (let i = 0, up = false; i < 300; i++) {
    runToy(toy, 1 / 60, 0);
    const v = toy.bodies[BALL + 1].vy;
    if (v < -40) up = true;
    if (up && v >= 0) { tops.push(550 - 15 - toy.bodies[BALL + 1].y); up = false; }
  }
  assert.ok(tops.length >= 3, `${tops}`);
  // Real bounces follow the square of the bounciness.
  assert.ok(Math.abs(tops[0] / 235 - 0.58 ** 2) < 0.05, `it came back to ${tops[0]} of 235`);
  tops.slice(1).forEach((t, i) => assert.ok(t < tops[i]));
  assert.ok(Math.abs(toy.bodies[BALL + 1].y - 535) < 1);
});

test('everything falls as fast as in the real world, heavy or light', () => {
  const toy = calm();
  for (const i of [0, IRON]) Object.assign(toy.bodies[i], { x: i ? 370 : 60, y: 0 });
  toy.shelf = 9999;
  toy.parts[0].x = -9999; // no shelf
  toy.hangs = false;
  play(toy, 0.5);
  for (const i of [0, IRON]) assert.ok(Math.abs(toy.bodies[i].y - 0.5 * 980 * 0.25) < 5, `${toy.bodies[i].y}`);
});

test('a letter can be pulled down past the shelf, falls to the floor and lies flat on one of its sides', () => {
  const toy = calm();
  carry(toy, 1, [{ x: 200, y: 330 }]);
  letGo(toy);
  play(toy, 6);
  const quarter = Math.abs(degrees(toy, 1) % 90);
  assert.ok(toy.bodies[1].y > 400);
  assert.ok(asleep(toy), 'it stays where it fell');
  assert.ok(Math.min(quarter, 90 - quarter) < 25, `it lies at ${degrees(toy, 1)}`);
  assert.ok(Math.abs(toy.bodies[0].x - letterHome(0, SHELF).x) < 8, 'its neighbours stay');
});

test('letters can be stacked', () => {
  const toy = makeToy(SHELF, { left: -300, right: 690, top: -90 }, true);
  [0, 1, 2].forEach((i) => {
    carry(toy, i, [{ x: -150, y: 200 }, { x: -150, y: 550 - BLOCK / 2 - i * BLOCK - 3 }]);
    play(toy, 0.6);
    letGo(toy);
    play(toy, 1);
  });
  play(toy, 5);
  [0, 1, 2].forEach((i) => assert.ok(Math.abs(toy.bodies[i].y - (550 - BLOCK / 2 - i * BLOCK)) < 2, `number ${i} is at ${toy.bodies[i].y}`));
  assert.ok(asleep(toy));
});

test('a letter put back on the shelf stands there', () => {
  const toy = calm();
  const home = letterHome(4, SHELF);
  carry(toy, 4, [{ x: 330, y: 300 }]);
  play(toy, 0.3);
  drag(toy, home);
  play(toy, 0.6);
  letGo(toy);
  play(toy, 3);
  assert.ok(Math.abs(toy.bodies[4].y - home.y) < 1 && Math.abs(toy.bodies[4].x - home.x) < 10, `${toy.bodies[4].x}, ${toy.bodies[4].y}`);
});

test('a ball in the hand pushes the letters', () => {
  const toy = calm();
  carry(toy, BALL + 1, [{ x: 12, y: 200 }, { x: 12, y: 94 }, { x: 120, y: 94 }]);
  assert.ok(toy.bodies[0].x > letterHome(0, SHELF).x + 30 && toy.bodies[4].x > letterHome(4, SHELF).x + 15, 'the row moved');
});

test('a ball falls into the barrel and can be taken out again', () => {
  const toy = calm();
  const { x, y } = HOME.basket;
  carry(toy, BALL + 1, [{ x: 20, y: 400 }, { x, y: 400 }]);
  play(toy, 0.2);
  letGo(toy);
  assert.equal(scores(play(toy, 3)), 1);
  assert.ok(asleep(toy) && Math.abs(toy.bodies[BALL + 1].y - (y + 12)) < 3, `it lies at ${toy.bodies[BALL + 1].y}`);
  carry(toy, BALL + 1, [{ x, y: 400 }, { x: 60, y: 400 }]);
  play(toy, 0.2);
  assert.ok(!toy.inside[1] && toy.bodies[BALL + 1].x < 70);
});

test('a ball does not go through the side of the barrel', () => {
  const toy = calm();
  carry(toy, BALL + 1, [{ x: 200, y: 535 }]);
  play(toy, 1);
  assert.ok(toy.bodies[BALL + 1].x < HOME.basket.x - 40, `${toy.bodies[BALL + 1].x}`);
});

test('all three balls fit into the barrel, the last one on top', () => {
  const toy = calm();
  for (let i = 0; i < BALLS; i++) {
    carry(toy, BALL + i, [{ x: toy.bodies[BALL + i].x, y: 400 }, { x: HOME.basket.x, y: 400 }]);
    play(toy, 0.3);
    letGo(toy);
    play(toy, 3);
  }
  for (let i = 0; i < BALLS; i++) assert.ok(Math.abs(toy.bodies[BALL + i].x - HOME.basket.x) < 40, `ball ${i} is at ${toy.bodies[BALL + i].x}`);
});

test('the seesaw tips under a heavy thing and goes back when it is gone', () => {
  const toy = calm();
  toy.hangs = false;
  play(toy, 3);
  assert.ok(degrees(toy, SEESAW) < -4.5);
  carry(toy, IRON, [{ x: 200, y: 330 }, { x: 360, y: 330 }]);
  letGo(toy);
  play(toy, 4);
  assert.ok(degrees(toy, SEESAW) > 4.5);
});

test('the bowling ball may hang right against the shelf', () => {
  const toy = makeToy(196, SIDES);
  play(toy, 6);
  toy.bodies.forEach(({ x, y, turn }, i) => assert.ok(Number.isFinite(x + y + turn), `number ${i}`));
});

test('a touch on empty paper takes nothing', () => {
  const toy = calm();
  assert.equal(grab(toy, { x: 60, y: 300 }), -1);
  drag(toy, { x: 60, y: 200 });
  letGo(toy);
  assert.equal(play(toy, 1).length, 0);
});

test('a tilted phone makes the balls roll, and a steep one makes the letters slide', () => {
  const toy = calm();
  play(toy, 1);
  play(toy, 3, 200);
  assert.ok(toy.bodies[BALL + 1].x > 30, `the ball is at ${toy.bodies[BALL + 1].x}`);
  assert.ok(Math.abs(toy.bodies[4].x - letterHome(4, SHELF).x) < 3, 'the letters hold');
  play(toy, 3, 600);
  assert.ok(toy.bodies[4].x > letterHome(4, SHELF).x + 5, `the last letter is at ${toy.bodies[4].x}`);
});

test('however wildly it is played, nothing leaves the screen, sinks in or keeps trembling', () => {
  let seed = 7;
  const random = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  for (let game = 0; game < 60; game++) {
    const toy = makeToy(70 + random() * 110, SIDES, random() < 0.5);
    play(toy, 1);
    for (let turn = 0; turn < 5; turn++) {
      const from = { ...toy.bodies[Math.floor(random() * 9)] };
      const to = { x: random() * 400 - 5, y: random() * 640 - 90 };
      const n = 4 + Math.floor(random() * 20);
      grab(toy, from);
      for (let i = 1; i <= n; i++) {
        drag(toy, { x: from.x + ((to.x - from.x) * i) / n, y: from.y + ((to.y - from.y) * i) / n });
        runToy(toy, 1 / 60, 0);
      }
      letGo(toy);
      play(toy, random());
    }
    play(toy, 20);
    assert.ok(asleep(toy), `game ${game} does not come to rest`);
    toy.bodies.slice(0, SEESAW).forEach(({ x, y }, i) => assert.ok(x > 10 && x < 380 && y < 540 && y > -200, `game ${game}: ${i} is at ${x}, ${y}`));
    for (const { n, touches } of toy.pairs) for (const { deep } of touches.slice(0, n)) assert.ok(deep < 1.5, `game ${game}: something is ${deep} deep in something else`);
  }
});
