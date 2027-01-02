import assert from 'node:assert/strict';
import { test } from 'node:test';

import { Sim, simulate } from '../game/sim';
import type { Level, Spot } from '../game/types';
import { LEVELS } from '.';
import { legal, put } from './check';

// The trick of each level itself, so that a later change cannot quietly take it out.

const named = (name: string) => LEVELS.find((l) => l.name === name)!;
/** Plays the answer and lists what happened, in order. */
const events = (level: Level, spots = level.solution) => {
  const sim = new Sim(level, put(level, spots));
  const all: string[] = [];
  while (sim.result === 'running') for (const e of sim.step()) all.push('index' in e ? `${e.type} ${e.index}` : e.type === 'size' ? `${e.type} ${e.big ? 'up' : 'down'}` : e.type);
  return { sim, all };
};
/** The same level without water and without frost. */
const dry = (level: Level): Level => ({ ...level, taps: undefined, pools: undefined, buttons: level.buttons?.map((b) => ({ ...b, cold: undefined })) });

test('Wake-Up Call: most bounces win, but only through the whole machine', () => {
  const level = named('Wake-Up Call');
  let tried = 0;
  let won = 0;
  for (const x of [10, 40, 70]) for (const y of [240, 300]) for (const angle of [0, 10, 20, 30]) {
    const placed = put(level, [{ x, y, angle }]);
    if (!legal(level, placed)) continue;
    const sim = new Sim(level, placed);
    while (sim.result === 'running') sim.step();
    tried++;
    if (sim.result !== 'win') continue;
    won++;
    assert.ok(sim.sunk.every((s) => s > 50), `a shortcut at ${x}, ${y}, ${angle}`);
  }
  assert.ok(won > tried / 2, `${won} of ${tried}`);
});

test('China Shop: the glass is whole when the ball needs it', () => {
  const level = named('China Shop');
  const broken = (spots: readonly Spot[]) => {
    const sim = new Sim(level, put(level, spots));
    while (sim.result === 'running') sim.step();
    return sim.broken[0] > 0;
  };
  assert.ok(broken([]) && !broken(level.solution));
});

const played = (name: string, see: (sim: Sim) => void) => {
  const level = LEVELS.find((l) => l.name === name)!;
  const sim = new Sim(level, put(level, level.solution));
  while (sim.result === 'running') {
    sim.step();
    see(sim);
  }
};

test('Deep End: the gate throws the ball from the bottom of the shaft to above it', () => {
  let top = Infinity;
  played('Deep End', (sim) => (top = Math.min(top, sim.ball.y)));
  assert.ok(top < 100, `${top}`);
});

test('Mind the Gap: the ball crosses on the fallen giant', () => {
  let crossed = false;
  played('Mind the Gap', (sim) => {
    const giant = sim.dominoes.at(-1)!;
    if (sim.ball.x > 225 && sim.ball.x < 285 && sim.ball.y > 300) crossed ||= Math.abs(giant.angle) > 1.3 && sim.ball.y < giant.y;
  });
  assert.ok(crossed);
});

test('Road Works: the ball presses the buttons one after the other', () => {
  const level = named('Road Works');
  const sim = new Sim(level, put(level, level.solution));
  const pressed: number[] = [];
  while (sim.result === 'running') for (const e of sim.step()) if (e.type === 'press') pressed.push(e.index);
  assert.deepEqual(pressed, [0, 1, 2, 3]);
});

test('Hot Pursuit: all the glass breaks, and the ball gets to the teleport before the bowling ball', () => {
  const level = named('Hot Pursuit');
  const sim = new Sim(level, put(level, level.solution));
  let first = '';
  while (sim.result === 'running') {
    const before = sim.ball.y;
    for (const e of sim.step()) if (e.type === 'warp') first ||= Math.abs(sim.ball.y - before) > 50 ? 'ball' : 'bowling ball';
  }
  assert.ok(sim.broken.every((s) => s > 0));
  assert.equal(first, 'ball');
});

test('Tug of War: the balloon presses both buttons, the near one first', () => {
  const level = named('Tug of War');
  const sim = new Sim(level, put(level, level.solution));
  const pressed: number[] = [];
  while (sim.result === 'running') for (const e of sim.step()) if (e.type === 'press') pressed.push(e.index);
  assert.deepEqual(pressed, [0, 1]);
});

test('After You: the bowling ball breaks every window and stays in the hole', () => {
  const level = named('After You');
  const sim = new Sim(level, put(level, level.solution));
  while (sim.result === 'running') sim.step();
  assert.ok(sim.broken.every((s) => s > 0));
  assert.ok(sim.loose[0].x > 270 && sim.loose[0].x < 340 && sim.loose[0].y > 320 && sim.loose[0].y < 370);
});

test('No Entry: the board never appears while the bowling ball lies there', () => {
  const level = named('No Entry');
  const sim = new Sim(level, put(level, level.solution));
  while (sim.result === 'running') sim.step();
  assert.ok(sim.pressed[0] > 0 && !sim.standing[0]);
});

test('Thin Ice: the glass holds, and breaks without help', () => {
  const level = named('Thin Ice');
  const whole = (spots: typeof level.solution) => {
    const sim = new Sim(level, put(level, spots));
    while (sim.result === 'running') sim.step();
    return sim.broken[0] === 0;
  };
  assert.ok(whole(level.solution) && !whole([]));
});

test('Locked Lid: one trampoline throws both balls', () => {
  const level = named('Locked Lid');
  const sim = new Sim(level, put(level, level.solution));
  const order: string[] = [];
  while (sim.result === 'running') for (const e of sim.step()) if (e.type === 'press' || (e.type === 'bounce' && e.surface === 'mat')) order.push(e.type);
  assert.deepEqual(order, ['bounce', 'press']);
});

test('Long Way Home: the ball goes through the teleport after the bowling ball', () => {
  const level = named('Long Way Home');
  const sim = new Sim(level, put(level, level.solution));
  const warps: string[] = [];
  while (sim.result === 'running') {
    const before = sim.ball;
    for (const e of sim.step()) if (e.type === 'warp') warps.push(Math.hypot(sim.ball.x - before.x, sim.ball.y - before.y) > 50 ? 'ball' : 'bowling ball');
  }
  assert.equal(warps[0], 'bowling ball');
  assert.ok(warps.includes('ball'), `${warps}`);
});

test('Clockwork: three trips, and each one changes the machine', () => {
  const level = named('Clockwork');
  const sim = new Sim(level, put(level, level.solution));
  const order: string[] = [];
  while (sim.result === 'running') for (const e of sim.step()) if (e.type === 'press' || e.type === 'warp' || e.type === 'smash') order.push(e.type);
  assert.deepEqual(order, ['press', 'warp', 'smash', 'smash', 'smash', 'press', 'warp']);
});

test('Big Brother: the magnet holds the bowling ball and the glass stays whole', () => {
  const { sim } = events(named('Big Brother'));
  assert.ok(!sim.broken[0] && sim.loose[0].y < 200);
});

test('Double Shift: one twin sinks the bucket, the other presses the button', () => {
  const { sim, all } = events(named('Double Shift'));
  assert.ok(sim.sunk[0] > 70 && all.includes('press 0'));
  assert.deepEqual(sim.copies.map((c) => c.kind), ['iron']);
});

test('Too Light: one marble becomes many', () => {
  const { sim } = events(named('Too Light'));
  assert.ok(sim.copies.length > 8 && sim.sunk[0] > 80, `${sim.copies.length}`);
});

test('New Rules: everything ends up at the top', () => {
  const { sim } = events(named('New Rules'));
  assert.ok(sim.loose[0].y < 200 && sim.dominoes.filter((p) => p.y < 200).length >= 2);
});

test('There and Back: gravity turns over, and back before the catch', () => {
  assert.equal(events(named('There and Back')).all.filter((e) => e === 'flip').length, 2);
});

test('Short Fuse: the bowling ball sets off one box, and that one the other', () => {
  const level = named('Short Fuse');
  assert.equal(events(level).all.filter((e) => e === 'boom').length, 2);
  assert.ok(!events(level, []).all.includes('boom'));
});

test('Hang On: a push from below does not get the bowling ball off the magnet', () => {
  const level = named('Hang On');
  const below = events(level, [{ x: 80, y: 180, angle: 0 }, level.solution[1]]);
  assert.ok(below.all.includes('boom') && below.sim.sunk[0] < 1);
  assert.ok(events(level).sim.sunk[0] > 70);
});

test('Better Half: your own ball presses the button, and its twin gets home', () => {
  const level = named('Better Half');
  const { sim, all } = events(level);
  assert.equal(sim.copies.filter((c) => c.kind === 'ball').length, 1);
  assert.deepEqual(all.filter((e) => e.startsWith('press')), ['press 0', 'press 1']);
  // Alone, the ball turns the world over and then sits in the wrong shaft.
  assert.equal(events(level, [level.solution[0]]).sim.result, 'miss');
});

test('the answers need the water', () => {
  // In Sink or Swim and Ship in a Bottle the water is what is in the way.
  for (const level of LEVELS) if ((level.taps || level.pools) && !['Sink or Swim', 'Ship in a Bottle'].includes(level.name)) assert.equal(simulate(dry(level), put(level, level.solution)).result, 'miss', level.name);
});

test('Sink or Swim: only the lake keeps the ball out, and it has to freeze before the world turns back', () => {
  const level = named('Sink or Swim');
  assert.equal(simulate(level, []).result, 'miss');
  assert.equal(simulate(dry(level), []).result, 'win');
  const { sim, all } = events(level);
  assert.equal(sim.result, 'win');
  assert.deepEqual(all.filter((e) => /^(flip|freeze)/.test(e)), ['flip', 'freeze', 'flip']);
  const cold = level.buttons!.map((b) => (b.cold ? { ...b, x: -200 } : b));
  assert.equal(simulate({ ...level, buttons: cold }, put(level, level.solution)).result, 'miss');
});

test('The Other Side: three things come out beyond the fence, and all six halves have a job', () => {
  const level = named('The Other Side');
  const { sim, all } = events(level);
  assert.equal(sim.result, 'win');
  assert.deepEqual(sim.copies.map((c) => c.kind), ['iron', 'balloon', 'ball']);
  assert.ok(sim.pressed.every((p) => p > 0));
  // Every copy on the right, everything it was made from still on the left.
  const fence = level.wood.find((w) => w.height === 10 && w.width === 8)!.x;
  assert.ok(sim.copies.every((c) => c.x > fence) && [sim.ball, ...sim.loose].every((b) => b.x < fence));
  assert.equal(all.filter((e) => e.startsWith('copy')).length, 3);
  // Without any one of the buttons the chain stops.
  level.buttons!.forEach((_, i) => {
    const buttons = level.buttons!.map((b, j) => (j === i ? { ...b, x: -200 } : b));
    assert.equal(simulate({ ...level, buttons }, put(level, level.solution)).result, 'miss', `button ${i}`);
  });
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

test('a run is not over while something slow is still on its way', () => {
  // What the player tried: the balloon takes 24 seconds to come down five shelves, and the run used to end above the last one.
  const level = named('Ship in a Bottle');
  for (const [iron, balloon] of [[{ x: 280, y: 310 }, { x: 270, y: 170 }], [{ x: 350, y: 300 }, { x: 350, y: 140 }]]) {
    const sim = new Sim(level, [{ ...iron, id: 'iron', kind: 'iron', angle: 0 }, { ...balloon, id: 'balloon', kind: 'balloon', angle: 0 }]);
    while (sim.result === 'running') sim.step();
    assert.ok(sim.loose.find((p) => p.id === 'balloon')!.y > 1165);
    assert.ok(sim.time < 35, `${sim.time}`);
  }
});

test('a ball that falls through two teleports for ever does not keep the run going', () => {
  const level = named('No Parking');
  const { sim } = events({ ...level, balloons: undefined }, level.solution);
  assert.equal(sim.result, 'miss');
  assert.ok(sim.time < 20, `${sim.time}`);
});

test('Small Beginnings: the marble grows, breaks through, and the dynamite breaks the dam', () => {
  const { all } = events(named('Small Beginnings'));
  assert.deepEqual(all.filter((e) => /size|smash|boom/.test(e)).slice(0, 5), ['size up', 'smash 0', 'smash 1', 'boom', 'smash 2']);
});

test('Last Straw: one ball is too light, two are too light, and a magnet above does not help', () => {
  const level = named('Last Straw');
  const [magnet, twice, plank] = level.solution;
  assert.ok(events(level, [{ x: 100, y: 20, angle: 180 }, twice, plank]).sim.sunk[0] < 40);
  assert.ok(events(level, [magnet, { x: 330, y: 60, angle: 0 }, plank]).sim.sunk[0] < 40);
  assert.ok(events(level).sim.sunk[0] > 60);
});

test('Round Trip: one balloon turns the world over, and back', () => {
  const { all } = events(named('Round Trip'));
  assert.deepEqual(all.filter((e) => e.startsWith('press')), ['press 0', 'press 1']);
});

test('Upstairs: dynamite, glass, the button at the bottom, and then the one the crates press', () => {
  const { all } = events(named('Upstairs'));
  assert.deepEqual(all.filter((e) => /boom|smash|press|win/.test(e)), ['boom', 'smash 0', 'press 0', 'press 1', 'win']);
});

test('Bath Time: without the steel the water never gets the ball out', () => {
  const level = named('Bath Time');
  const { sim } = events({ ...level, marbles: undefined });
  assert.ok(sim.ball.y > 340 && sim.ball.x < 320, `${sim.ball.x}, ${sim.ball.y}`);
});

test('Leaky Ceiling: the ball floats below the water, and one stream is not enough', () => {
  const level = named('Leaky Ceiling');
  assert.ok(events(level).all.includes('flip'));
  const without = events({ ...level, copiers: undefined, tools: level.tools.slice(0, 2) }, level.solution.slice(0, 2));
  assert.equal(without.sim.result, 'miss');
});

test('Moving Day: the world turns twice, and the rain sinks the bucket', () => {
  const { sim, all } = events(named('Moving Day'));
  assert.equal(all.filter((e) => e === 'flip').length, 2);
  assert.ok(sim.sunk[0] > 70);
});

test('Going Up: only the balloon that grew brings the bowling ball up', () => {
  const level = named('Going Up');
  const top = (spots: typeof level.solution) => {
    const sim = new Sim(level, put(level, spots));
    let [deep, y] = [0, 0];
    while (sim.result === 'running') {
      sim.step();
      if (sim.loose[0].x > 100 && sim.loose[0].x < 176) deep = Math.max(deep, sim.loose[0].y);
      y = sim.sunk[0];
    }
    return { deep, sunk: y };
  };
  const good = top(level.solution);
  assert.ok(good.deep > 400 && good.sunk > 70);
  assert.ok(top([{ ...level.solution[0], angle: 180 }, level.solution[1], level.solution[2]]).sunk < 1);
});

test('The Works: every link in its order', () => {
  const { all } = events(named('The Works'));
  const links = ['corn', 'press 0', 'size up', 'smash 0', 'press 1', 'flip', 'win'].map((e) => all.indexOf(e));
  assert.ok(links.every((at, i) => at >= 0 && at > (links[i - 1] ?? -1)), `${links}`);
});

/** Ways a player won these levels without the tools that matter. */
const holes: [string, [number, Spot][]][] = [
  ['Crosswind', [[1, { x: 350, y: 330, angle: -135 }]]],
  ['Crosswind', [[0, { x: 300, y: 240, angle: 145 }]]],
  ['Road Works', [[0, { x: 360, y: 100, angle: -60 }]]],
  ['Road Works', [[1, { x: 60, y: 510, angle: 45 }]]],
  ['Road Works', [[0, { x: 340, y: 130, angle: -120 }]]],
  ['Tug of War', [[1, { x: 10, y: 420, angle: 140 }]]],
  ['Long Way Home', [[1, { x: 50, y: 360, angle: 10 }]]],
  ['Long Way Home', [[1, { x: 20, y: 290, angle: 20 }]]],
  ['Double Shift', [[2, { x: 230, y: 430, angle: 170 }], [1, { x: 90, y: 130, angle: -75 }]]],
  ['Double Shift', [[1, { x: 110, y: 140, angle: 135 }], [0, { x: 230, y: 430, angle: -195 }]]],
  ['Last Straw', [[2, { x: 320, y: 340, angle: 110 }], [0, { x: 40, y: 270, angle: 80 }]]],
  ['Leaky Ceiling', [[0, { x: 80, y: 240, angle: 35 }], [1, { x: 150, y: 420, angle: -15 }]]],
  ['Moving Day', [[1, { x: 90, y: 140, angle: 0 }], [2, { x: 260, y: 950, angle: -50 }]]],
  ['Going Up', [[1, { x: 170, y: 300, angle: 20 }], [2, { x: 310, y: 970, angle: -50 }]]],
];
for (const [name, uses] of holes) {
  test(`${name}: the way around the machine stays closed, ${JSON.stringify(uses)}`, () => {
    const level = named(name);
    const part = { ...level, tools: uses.map(([tool]) => level.tools[tool]) };
    const placed = put(part, uses.map(([, spot]) => spot));
    if (!legal(part, placed)) return; // nothing fits there any more
    assert.equal(simulate(part, placed).result, 'miss');
  });
}

test('Bad Timing: everything works too early, unless a closed door holds it', () => {
  const level = named('Bad Timing');
  const { sim, all } = events(level);
  assert.equal(sim.result, 'win');
  // The ball lies in the teleport until the balloon opens the lid.
  const steps = all.filter((e) => /^(press|warp)/.test(e));
  assert.deepEqual(steps, ['press 0', 'press 1', 'press 2', 'warp']);
  const moved = (tool: string, spot: { x: number; y: number; angle?: number }) => events(level, level.solution.map((s, i) => (level.tools[i].kind === tool ? { ...s, ...spot } : s)));
  // In the room of its own button, each helper shuts the ball's way before the ball gets there.
  for (const [tool, y] of [['iron', 690], ['balloon', 500]] as const) {
    const early = moved(tool, { x: level.solution[level.tools.findIndex((t) => t.kind === tool)].x, y });
    assert.equal(early.sim.result, 'miss', tool);
    assert.equal(early.sim.pressed[0], 0, tool);
  }
  // Away from the lid, the teleport lets the ball out before the lid is open.
  const free = moved('ring', { x: 200, y: 970, angle: 180 });
  assert.equal(free.sim.result, 'miss');
  assert.ok(free.all.indexOf('warp') < free.all.indexOf('press 2'));
});

/** The answer with one tool somewhere else, or left out. */
const without = (level: Level, index: number) => simulate(level, put(level, level.solution).filter((_, i) => i !== index)).result;
const steps = (all: string[], what: RegExp) => all.filter((e) => what.test(e));

test('Mix-Up: each ball ends on the road of the other one', () => {
  const level = named('Mix-Up');
  const { sim, all } = events(level);
  assert.equal(sim.result, 'win');
  assert.deepEqual(steps(all, /^press/), ['press 0', 'press 1']);
  // Without the wind, the ball does not wait for the switch.
  assert.equal(without(level, 0), 'miss');
});

test('Return to Sender: one funnel, smaller from one side and bigger from the other', () => {
  const level = named('Return to Sender');
  const { sim, all } = events(level);
  assert.equal(sim.result, 'win');
  assert.deepEqual(steps(all, /^(size|press|warp)/), ['size down', 'press 0', 'warp', 'size up', 'press 1', 'warp', 'size up']);
});

test('Ship in a Bottle: the world turns over, and the balloon that grew is the cork', () => {
  const level = named('Ship in a Bottle');
  const { sim, all } = events(level);
  assert.equal(sim.result, 'win');
  assert.ok(all.indexOf('size up') < all.indexOf('press 0'));
  // The balloon as it is falls through the neck, and the water comes down with it.
  assert.equal(without(level, 3), 'miss');
  assert.equal(without(level, 2), 'miss');
});

test('No Parking: the ball falls round and round until the way is open', () => {
  const level = named('No Parking');
  const { sim, all } = events(level);
  assert.equal(sim.result, 'win');
  assert.ok(steps(all.slice(0, all.indexOf('press 0')), /^warp/).length >= 5);
});

test('Potholes: a crowd fills the holes, and has to grow to get over the last wall', () => {
  const level = named('Potholes');
  const { sim } = events(level);
  assert.equal(sim.result, 'win');
  assert.equal(sim.copies.length, 36);
  assert.equal(without(level, 2), 'miss');
  // On its own, the ball stays in the first room.
  assert.equal(without(level, 1), 'miss');
});

test('Three Left Feet: they turn the world over for each other, in turn', () => {
  const level = named('Three Left Feet');
  const { sim, all } = events(level);
  assert.equal(sim.result, 'win');
  // Ball, bowling ball, balloon, bowling ball, ball, bowling ball.
  assert.deepEqual(steps(all, /^press/), ['press 0', 'press 2', 'press 5', 'press 3', 'press 1', 'press 4']);
  // Right next to its button, the balloon is too early.
  assert.equal(events(level, level.solution.map((spot, i) => (level.tools[i].kind === 'balloon' ? { x: 240, y: 810, angle: 0 } : spot))).sim.result, 'miss');
});

test('Sorry, Taken: a magnet throws what it never gets, and holds what it gets', () => {
  const level = named('Sorry, Taken');
  const { sim, all } = events(level);
  assert.equal(sim.result, 'win');
  // Nothing opens the door but a bowling ball over the wall.
  assert.ok(all.indexOf('warp') < all.indexOf('press 0') && all.lastIndexOf('warp') > all.indexOf('press 0'));
  // Without a teleport in between, the top one comes out of the barrel and stays on the magnet.
  const caught = new Sim(level, put(level, level.solution).slice(0, 1));
  while (caught.result === 'running') caught.step();
  const [low, top] = caught.loose;
  assert.ok(top.y < level.basket.y - 50 && low.y > top.y);
  // Above the wall it is the same: up to the edge, and no further.
  const held = events(level, level.bait!).sim;
  assert.deepEqual([held.result, held.pressed[0]], ['miss', 0]);
  assert.ok(held.loose.some((q) => q.y < 620 && q.x < 124));
});

test('Mind Your Step: every accident happens before the ball comes', () => {
  const level = named('Mind Your Step');
  const { sim, all } = events(level);
  assert.equal(sim.result, 'win');
  assert.deepEqual(steps(all, /^(press|star|win)/).map((e) => e.replace(/ .*/, '')), ['press', 'press', 'press', 'press', 'press', 'star', 'star', 'star', 'win']);
  // The last button is the one that lets the ball go.
  assert.equal(steps(all, /^press/).at(-1), 'press 0');
  // Where the bowling ball comes out of the chimney, a trampoline catches nothing. It has to be a lid.
  assert.equal(events(level, level.bait!).sim.result, 'miss');
});

test('Out of Order: the lift is too weak for the bowling ball, so it comes down', () => {
  const level = named('Out of Order');
  const { sim, all } = events(level);
  assert.equal(sim.result, 'win');
  assert.deepEqual(steps(all, /^(press|size|smash)/), ['press 0', 'size up', 'smash 0']);
  const moved = (tool: string, x: number, y: number) => events(level, level.solution.map((s, i) => (level.tools[i].kind === tool ? { ...s, x, y } : s)));
  // Right on its button, the bowling ball opens the door to an empty shaft.
  const early = moved('iron', 260, 1030);
  assert.equal(early.sim.result, 'miss');
  assert.ok(early.sim.pressed[0] > 0);
  // A magnet right beside the button keeps the bowling ball, and the balloon leaves without the ball.
  const held = moved('magnet', 230, 930);
  assert.equal(held.sim.result, 'miss');
  assert.equal(held.sim.pressed[0], 0);
});

test('Man Overboard: one goes under, and everybody else walks', () => {
  const level = named('Man Overboard');
  const { sim, all } = events(level);
  assert.equal(sim.result, 'win');
  assert.ok(all.indexOf('press 0') < all.indexOf('press 1') && all.indexOf('press 1') < all.indexOf('size up') && all.indexOf('size up') < all.indexOf('press 2'));
  // One bowling ball stays in the ice, the other went over the lake.
  const [low, high] = sim.loose.map((q) => q.y).sort((a, b) => b - a);
  assert.ok(high > 660 && high < 720 && low > 1040);
  // Without frost the lake keeps whoever falls in.
  const wet = new Sim({ ...level, buttons: level.buttons!.map((b) => ({ ...b, cold: undefined })) }, put(level, level.solution));
  while (wet.result === 'running') wet.step();
  assert.deepEqual([wet.result, wet.pressed[1]], ['miss', 0]);
  // A magnet over the pool holds the bowling ball right above the water.
  const held = events(level, level.bait!).sim;
  assert.deepEqual([held.result, held.pressed[0]], ['miss', 0]);
  assert.ok(held.loose.some((q) => q.x > 300 && q.y > 600 && q.y < 660));
  // And a ball that stayed small rolls under the last button, past the barrel.
  const small = new Sim(level, put(level, level.solution).filter((q) => q.kind !== 'sizer'));
  while (small.result === 'running') small.step();
  assert.deepEqual([small.result, small.pressed[1] > 0, small.pressed[2]], ['miss', true, 0]);
});

test('Sit, Stay: the world turns over, and only the balloon goes for a walk', () => {
  const level = named('Sit, Stay');
  const placed = put(level, level.solution);
  const sim = new Sim(level, placed);
  const pressed: number[] = [];
  const held = { ball: 0, steel: 0 };
  let seat: { x: number; y: number } | null = null;
  while (sim.result === 'running') {
    for (const e of sim.step()) if (e.type === 'press') pressed.push(e.index);
    if (pressed.length !== 2) continue;
    // While the balloon is on its way, your ball and the bowling ball in the cup hang upside down and do not stir.
    const mine = sim.loose[0];
    seat ??= { x: mine.x, y: mine.y };
    held.ball = Math.max(held.ball, Math.hypot(sim.ball.x - level.ball.x, sim.ball.y - level.ball.y));
    held.steel = Math.max(held.steel, Math.hypot(mine.x - seat.x, mine.y - seat.y));
  }
  assert.equal(sim.result, 'win');
  assert.deepEqual(pressed, [0, 1, 2, 4]);
  assert.ok(held.ball < 6 && held.steel < 2, `${held.ball} and ${held.steel}`);
  const without = (kind: string) => {
    const run = new Sim(level, placed.filter((p) => p.kind !== kind));
    while (run.result === 'running') run.step();
    return run;
  };
  // Without wind your ball turns the world back at once. Without the magnet the balloon falls into the cup, and so it does with the magnet over the blue button.
  assert.ok(without('fan').pressed[3] > 0);
  for (const run of [without('magnet'), events(level, level.bait!).sim]) {
    assert.deepEqual([run.result, run.pressed[2]], ['miss', 0]);
    const balloon = run.loose.at(-1)!;
    assert.ok(balloon.x < 62 && balloon.y > 670);
  }
});
