import assert from 'node:assert/strict';
import { test } from 'node:test';

import { planOf, SCENES } from '../levels/home';
import { asleep, BLOCK, drag, grab, GRAVITY, letGo, makeToy, runToy, sizeOf, type Plan, type Room, type Toy, type ToyEvent } from './toy';
import type { Point } from './types';

const ROOM: Room = { left: 0, right: 390, top: 20 };
const SCENE = Object.fromEntries(SCENES.map((s, i) => [s.name, i]));

/** Lets time pass, with the pull turned by some degrees to the right. */
function play(toy: Toy, seconds: number, turn = 0) {
  const a = (turn * Math.PI) / 180;
  return Array.from({ length: Math.round(seconds * 60) }, () => [...runToy(toy, 1 / 60, GRAVITY * Math.sin(a), GRAVITY * Math.cos(a))]).flat();
}
const degrees = (toy: Toy, i: number) => (toy.bodies[i].turn * 180) / Math.PI;
const scores = (events: ToyEvent[]) => events.filter((e) => e.type === 'score').length;
/** A room with nothing but these things in it. */
const bare = (more: Partial<Plan>, room = ROOM) => makeToy({ wood: [], things: [], bob: 0, ...more }, room);

/** Takes a thing by its middle and moves it along some points, like a finger does. */
function carry(toy: Toy, body: number, path: Point[], speed = 500) {
  let at: Point = { x: toy.bodies[body].x, y: toy.bodies[body].y };
  assert.equal(grab(toy, at), body);
  for (const to of path) {
    const steps = Math.ceil(Math.hypot(to.x - at.x, to.y - at.y) / (speed / 60));
    for (let i = 1; i <= steps; i++) {
      drag(toy, { x: at.x + ((to.x - at.x) * i) / steps, y: at.y + ((to.y - at.y) * i) / steps });
      play(toy, 1 / 60);
    }
    at = to;
  }
  play(toy, 0.3);
}

test('a ball that is dropped bounces a few times, lower each time, and comes to rest on the floor', () => {
  const toy = bare({ things: [{ kind: 'ball', x: 195, y: 300 }] });
  const tops: number[] = [];
  for (let i = 0, up = false; i < 300; i++) {
    play(toy, 1 / 60);
    const v = toy.bodies[0].vy;
    if (v < -40) up = true;
    if (up && v >= 0) { tops.push(535 - toy.bodies[0].y); up = false; }
  }
  assert.ok(tops.length >= 3, `${tops}`);
  // Real bounces follow the square of the bounciness.
  assert.ok(Math.abs(tops[0] / 235 - 0.58 ** 2) < 0.06, `it came back to ${tops[0]} of 235`);
  tops.slice(1).forEach((t, i) => assert.ok(t < tops[i]));
  assert.ok(Math.abs(toy.bodies[0].y - 535) < 1);
});

test('heavy and light things fall equally fast, and a balloon rises', () => {
  const toy = bare({ things: [{ kind: 'letter', x: 60, y: 100 }, { kind: 'iron', x: 160, y: 100 }, { kind: 'bead', x: 220, y: 100 }, { kind: 'balloon', x: 300, y: 400 }] });
  play(toy, 0.5);
  for (const i of [0, 1, 2]) assert.ok(Math.abs(toy.bodies[i].y - 100 - 0.5 * GRAVITY * 0.25) < 8, `${toy.bodies[i].y}`);
  assert.ok(toy.bodies[3].y < 340);
});

test('a letter can be pulled down past a shelf, and put back on it', () => {
  const toy = bare({ wood: [{ x: 195, y: 200, width: 300 }], things: [{ kind: 'letter', x: 120, y: 200 - 7 - BLOCK / 2 }, { kind: 'letter', x: 250, y: 200 - 7 - BLOCK / 2 }] });
  const { x, y } = toy.bodies[0];
  play(toy, 1);
  carry(toy, 0, [{ x: 140, y: 380 }]);
  letGo(toy);
  play(toy, 4);
  assert.ok(toy.bodies[0].y > 500 && asleep(toy), 'it lies on the floor');
  assert.ok(Math.abs(toy.bodies[1].x - 250) < 1, 'its neighbour stays');
  carry(toy, 0, [{ x: 140, y: 300 }, { x, y }]);
  letGo(toy);
  play(toy, 3);
  assert.ok(Math.abs(toy.bodies[0].y - y) < 2 && Math.abs(toy.bodies[0].x - x) < 10, `${toy.bodies[0].x}, ${toy.bodies[0].y}`);
});

test('letters can be stacked', () => {
  const toy = bare({ things: [40, 120, 200].map((x) => ({ kind: 'letter', x, y: 522 })) });
  [0, 1, 2].forEach((i) => {
    carry(toy, i, [{ x: toy.bodies[i].x, y: 250 }, { x: 320, y: 250 }, { x: 320, y: 550 - BLOCK / 2 - i * BLOCK - 3 }]);
    letGo(toy);
    play(toy, 1);
  });
  play(toy, 4);
  [0, 1, 2].forEach((i) => assert.ok(Math.abs(toy.bodies[i].y - (550 - BLOCK / 2 - i * BLOCK)) < 2, `number ${i} is at ${toy.bodies[i].y}`));
  assert.ok(asleep(toy));
});

test('a ball falls into the barrel, can be taken out, and does not go through the side', () => {
  const basket = { x: 300, y: 520 };
  const toy = bare({ basket, things: [{ kind: 'ball', x: 300, y: 380 }, { kind: 'ball', x: 100, y: 535 }] });
  assert.equal(scores(play(toy, 3)), 1);
  assert.ok(asleep(toy) && toy.inside[0]);
  carry(toy, 0, [{ x: 300, y: 400 }, { x: 60, y: 400 }]);
  assert.ok(!toy.inside[0] && toy.bodies[0].x < 70);
  letGo(toy);
  play(toy, 3);
  carry(toy, 1, [{ x: 200, y: 535 }, { x: 300, y: 535 }]);
  assert.ok(toy.bodies[1].x < 270, `${toy.bodies[1].x}`);
});

test('a touch on empty paper takes nothing, and neither does one on the sand in the glass', () => {
  const toy = makeToy(planOf(SCENE.Hourglass, ROOM), ROOM);
  play(toy, 9);
  assert.equal(grab(toy, { x: 60, y: 100 }), -1);
  const bead = toy.kinds.indexOf('bead');
  assert.equal(grab(toy, toy.bodies[bead]), -1);
});

test('the bowling ball hangs on its nail again when it is put there, and falls with a tap', () => {
  const plan = planOf(SCENE['Top shelf'], ROOM);
  const toy = makeToy(plan, ROOM, true);
  const iron = toy.kinds.indexOf('iron');
  const nail = { x: plan.things[iron].x, y: plan.things[iron].y };
  play(toy, 12);
  assert.ok(toy.pins[0].on, 'with Reduce Motion nothing starts by itself');
  const tap = () => { grab(toy, nail); play(toy, 0.05); letGo(toy); };
  tap();
  assert.equal(scores(play(toy, 6)), 1, 'the machine works');
  carry(toy, iron, [{ x: 220, y: 300 }, nail]);
  letGo(toy);
  play(toy, 2);
  assert.ok(toy.pins[0].on && Math.abs(toy.bodies[iron].y - nail.y) < 2);
  tap();
  play(toy, 2);
  assert.ok(toy.bodies[iron].y > 400);
});

// The scenes, in every kind of room they have to fit: a small iPhone or an iPad, and the largest iPhone, both ways round.
const ROOMS: Room[] = [110, 85, 20, -60].map((top) => ({ left: 0, right: 390, top }));
/** What has to have happened when the show is over. */
const SHOW: Record<string, (toy: Toy, events: ToyEvent[], k: 1 | -1) => void> = {
  'Top shelf': (_, events) => assert.equal(scores(events), 1, 'the ball lands in the barrel'),
  Tower: (toy) => {
    assert.ok(toy.bodies[toy.kinds.indexOf('iron')].y > 500, 'the bowling ball is down');
    [0, 1, 2, 3, 4].forEach((i) => assert.ok(Math.abs(toy.bodies[i].y - (522 - (4 - i) * BLOCK)) < 3, 'and the tower holds'));
  },
  'Domino street': (toy, events) => {
    toy.kinds.forEach((kind, i) => { if (kind === 'tile') assert.ok(Math.abs(degrees(toy, i)) > 30, `number ${i} has fallen`); });
    assert.equal(scores(events), 1);
  },
  'Ball pit': (toy) => toy.kinds.forEach((kind, i) => { if (kind === 'ball') assert.ok(toy.bodies[i].y > 350, `number ${i} came down`); }),
  Hourglass: (toy) => toy.kinds.forEach((kind, i) => { if (kind === 'bead') assert.ok(toy.bodies[i].y > 310, `number ${i} ran through`); }),
  Stairs: (_, events) => assert.equal(scores(events), 1, 'the ball lands in the barrel'),
  Scales: (toy) => [5, 6].forEach((i) => assert.ok(toy.bodies[i].y > 500, 'both balls are down')),
  Bridge: (toy) => assert.ok(toy.bodies[5].y > 462, 'the bridge has come down'),
  Balloons: (toy) => toy.kinds.forEach((kind, i) => { if (kind === 'balloon') assert.ok(toy.bodies[i].y < 370, `number ${i} is up`); }),
  Strings: (toy, events) => {
    assert.ok(events.filter((e) => e.type === 'hit' && e.what === 'letter').length >= 2, 'the letters clack');
    [0, 1, 2, 3, 4].forEach((i) => assert.ok(Math.abs(toy.bodies[i].x - (195 + (i - 2) * 57.5)) < 8, 'and hang straight'));
  },
};
/** Nothing is outside the room, in the floor or nowhere at all. */
function inside(toy: Toy, room: Room, where: string) {
  for (let i = 0; i < toy.loose; i++) {
    const { x, y, turn } = toy.bodies[i];
    assert.ok(Number.isFinite(x + y + turn) && x > room.left && x < room.right && y > room.top && y < 550, `${where}: ${toy.kinds[i]} ${i} is at ${x}, ${y}`);
  }
}

SCENES.forEach(({ name, down }, n) => {
  test(`${name}: everything fits, and the name can be read from left to right`, () => {
    for (const room of ROOMS) for (const mirror of [false, true]) {
      const { things } = planOf(n, room, mirror);
      for (let i = 1; i < 5; i++) assert.ok(down ? things[i].y > things[i - 1].y : things[i].x > things[i - 1].x);
      for (const t of things) {
        const { w, h, r } = sizeOf(t);
        const [hx, hy] = t.kind === 'deck' ? [w / 2, h / 2] : [r || 28, r || 28].map((v) => Math.min(v, Math.hypot(w, h) / 2));
        assert.ok(t.x - Math.min(hx, w / 2) >= room.left - 1 && t.x + Math.min(hx, w / 2) <= room.right + 1 && t.y - Math.min(hy, h / 2) >= room.top - 1 && t.y + Math.min(hy, h / 2) <= 551, `${t.kind} at ${t.x}, ${t.y}`);
      }
    }
  });

  test(`${name}: nothing moves before the name was read, the show runs by itself, and then all is still`, () => {
    for (const room of ROOMS) for (const mirror of [false, true]) {
      const toy = makeToy(planOf(n, room, mirror), room);
      if (name !== 'Hourglass') {
        const before = toy.bodies.slice(0, 5).map(({ x, y }) => ({ x, y }));
        play(toy, 1.5);
        before.forEach(({ x, y }, i) => assert.ok(Math.hypot(toy.bodies[i].x - x, toy.bodies[i].y - y) < 1.5, `letter ${i} waits`));
      }
      const events = play(toy, name === 'Hourglass' ? 10.5 : 9);
      const where = `room from ${room.top}${mirror ? ', mirrored' : ''}`;
      assert.ok(asleep(toy), `still after 10.5 seconds, ${where}`);
      SHOW[name](toy, events, mirror ? -1 : 1);
      inside(toy, room, where);
      const was = toy.bodies.map(({ x, y }) => x + y);
      assert.equal(play(toy, 5).length, 0);
      assert.deepEqual(toy.bodies.map(({ x, y }) => x + y), was, 'and stays so');
    }
  });

  test(`${name}: the same start runs the same way`, () => {
    const [a, b] = [0, 1].map(() => { const toy = makeToy(planOf(n, ROOM), ROOM); play(toy, 5); play(toy, 3, 17); return toy.bodies.map(({ x, y, turn }) => [x, y, turn]); });
    assert.deepEqual(a, b);
  });

  test(`${name}: nothing gets out while the phone is tilted, turned over and turned back, again and again`, () => {
    for (const mirror of [false, true]) {
      const room = ROOMS[mirror ? 0 : 3];
      const toy = makeToy(planOf(n, room, mirror), room);
      [0, 14, -25, 180, 0, 90, -90, 170, -10, 45, 180, -135, 30, 0, 180, 0, -60, 180, 75, 0].forEach((turn, i) => {
        for (let k = 0; k < 9; k++) { play(toy, 1 / 6, turn); inside(toy, room, `turn ${i} to ${turn}`); }
      });
      play(toy, 12);
      inside(toy, room, 'at the end');
      assert.ok(asleep(toy), 'and it all comes to rest again');
    }
  });

  test(`${name}: after the show, one second at 10 degrees moves a good part of it, to both sides`, () => {
    for (const room of ROOMS) for (const mirror of [false, true]) for (const turn of [-11, 11]) { // 10 degrees count as 11
      const toy = makeToy(planOf(n, room, mirror), room);
      play(toy, 10);
      const was = toy.bodies.map(({ x }) => x);
      play(toy, 1, turn);
      const ways = was.slice(0, toy.loose).map((x, i) => Math.abs(toy.bodies[i].x - x));
      assert.ok(ways.filter((w) => w > 10).length >= 3 && Math.max(...ways) > 20, `${turn}, room from ${room.top}, mirror ${mirror}: ${ways.map(Math.round)}`);
    }
  });

  test(`${name}: wild hands break nothing`, () => {
    const toy = makeToy(planOf(n, ROOM), ROOM);
    let seed = n + 1;
    const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    play(toy, 2);
    for (let i = 0; i < 40; i++) {
      const b = toy.bodies[Math.floor(random() * toy.loose)];
      grab(toy, { x: b.x, y: b.y });
      for (let k = 0; k < 3; k++) { drag(toy, { x: random() * 460 - 35, y: random() * 600 }); play(toy, 0.15, random() * 60 - 30); }
      letGo(toy);
      inside(toy, ROOM, `throw ${i}`);
    }
    play(toy, 15);
    inside(toy, ROOM, 'at the end');
    assert.ok(asleep(toy), 'it comes to rest');
  });
});

test('a small tilt is enough: at 10 degrees balls and letters are on their way', () => {
  const toy = bare({ wood: [{ x: 110, y: 200, width: 220 }], things: [{ kind: 'ball', x: 20, y: 535 }, { kind: 'letter', x: 40, y: 200 - 7 - BLOCK / 2 }] });
  play(toy, 1);
  play(toy, 1.5, 11);
  assert.ok(toy.bodies[0].x > 200, `the ball is at ${toy.bodies[0].x}`);
  assert.ok(toy.bodies[1].x > 80, `the letter is at ${toy.bodies[1].x}`);
});

test('the whole name marches off the top shelf, whatever the angle', () => {
  for (const turn of [8, 12, 20, 32, 42]) {
    const toy = makeToy(planOf(SCENE['Top shelf'], ROOM), ROOM);
    const y = toy.bodies[0].y;
    play(toy, 8);
    play(toy, 6, turn);
    const gone = [0, 1, 2, 3, 4].filter((i) => toy.bodies[i].y > y + 70).length;
    assert.ok(gone >= 4, `${gone} of 5 at ${turn}`);
  }
});
