import { BALL_RADIUS, BARREL, CRATE, IRON_RADIUS, SEESAW, SHELF_THICKNESS } from '../game/shapes';
import { BLOCK, DECK, type Plan, type Room, type Thing, TILE } from '../game/toy';
import { BOARD } from '../game/types';

/**
 * The scenes of the home screen. Each opens with the name easy to read, shows a small machine that runs by itself once, and
 * leaves room for the tilt to do something big. They are built from the floor up, so that they work the same in every room:
 * 445 units high on a small iPhone or an iPad, 600 on a large one. What is left over is air, or a longer rope.
 *
 * The five letters always come first, and are named after where they stand: see `mirrored`.
 */
export type Scene = { name: string; /** The name stands in a column, not in a row. */ down?: boolean; build: (room: Room) => Plan };

const FLOOR = BOARD.height;
const MID = BOARD.width / 2;
const HALF = BLOCK / 2;
const T = SHELF_THICKNESS / 2;
const RAD = Math.PI / 180;

const letters = (at: (i: number) => { x: number; y: number; turn?: number }): Thing[] => [0, 1, 2, 3, 4].map((i) => ({ kind: 'letter', ...at(i) }));
const ball = (x: number, y = FLOOR - BALL_RADIUS, tint?: number): Thing => ({ kind: 'ball', x, y, tint });
const crate = (x: number, up: number): Thing => ({ kind: 'crate', x, y: FLOOR - CRATE / 2 - up * CRATE });
/** A shelf from one end to the other, given by the middle of its top edge at both ends. */
const from = (x1: number, y1: number, x2: number, y2: number) => {
  const a = Math.atan2(y2 - y1, x2 - x1);
  return { x: (x1 + x2) / 2 - Math.sin(a) * T, y: (y1 + y2) / 2 + Math.cos(a) * T, width: Math.hypot(x2 - x1, y2 - y1), angle: a / RAD };
};
/** Where something of this radius lies on such a shelf, at a given x. */
const on = (x1: number, y1: number, x2: number, y2: number, x: number, r: number) => {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const foot = x - Math.sin(a) * r;
  return { x, y: y1 + ((foot - x1) * (y2 - y1)) / (x2 - x1) - Math.cos(a) * r };
};
/** The seesaw of the levels, with its cup on the right when `k` is 1. */
const seesaw = (x: number, y: number, k: 1 | -1) => {
  const { arm, thickness, cup, rest, tip } = SEESAW;
  const lip = { y: -(thickness + cup.height) / 2, w: 6, h: cup.height, weight: 6 * cup.height * 0.3, grip: 0.4 };
  return {
    look: 'seesaw', x, y, turn: k * rest, low: k > 0 ? -tip : -rest, high: k > 0 ? rest : tip,
    parts: [{ x: 0, y: 0, w: arm * 2, h: thickness, weight: arm * 2 * thickness * 0.6 }, { ...lip, x: k * (arm - 3) }, { ...lip, x: k * (arm - cup.width) }],
  };
};

/** The machine everybody meets first, under a shelf that ends before the wall: tilt the phone, and the name marches off. */
const topShelf: Scene = {
  name: 'Top shelf',
  build: ({ left, top }) => {
    const y = top + 72 + (FLOOR - top - 445) * 0.22;
    const see = { x: 168, y: 514 };
    const a = SEESAW.rest * RAD;
    const seat = { x: see.x + (SEESAW.arm - 19) * Math.cos(a) + 20 * Math.sin(a), y: see.y + (SEESAW.arm - 19) * Math.sin(a) - 20 * Math.cos(a) };
    return {
      bob: 347,
      wood: [{ x: (left + 304) / 2, y, width: 304 - left }],
      basket: { x: 46, y: FLOOR - BARREL.bottom },
      things: [
        // Polished, or they get stuck between the shelf and the wall when the phone is tilted far.
        ...letters((i) => ({ x: 32 + i * 60, y: y - T - HALF })).map((t) => ({ ...t, grip: 0.1 })),
        { kind: 'ball', ...seat }, ball(372, FLOOR - 2 * CRATE - BALL_RADIUS), ball(338),
        { kind: 'iron', x: 122, y: 225 },
        crate(372, 0), crate(372, 1),
      ],
      boards: [seesaw(see.x, see.y, 1)],
      pins: [{ body: 8, lets: 2, nail: true }],
    };
  },
};

/** The name on top of itself. A bowling ball rolls down and knocks at its foot. It holds, just. */
const tower: Scene = {
  name: 'Tower',
  down: true,
  build: ({ left }) => {
    const ramp = [left, 206, 112, 234] as const;
    return {
      bob: 334,
      wood: [from(...ramp), from(206, 306, 74, 338), from(left, 412, 108, 454)],
      things: [
        ...letters((i) => ({ x: 262, y: FLOOR - HALF - (4 - i) * BLOCK })),
        { kind: 'iron', ...on(...ramp, 30, IRON_RADIUS) },
        ball(330), ball(366), ball(30),
      ],
      pins: [{ body: 5, lets: 1.8, bolt: { ...on(...ramp, 57, 5), turn: 14 } }],
    };
  },
};

/** Two rows of dominoes, one after the other, and a ball in the barrel at the end. */
const dominoes: Scene = {
  name: 'Domino street',
  build: ({ left, right }) => {
    const [a, b] = [272, 404];
    const ledge = [left, 196, 40, 230] as const;
    const wedge = [right, b - 66, right - 46, b - 20] as const;
    return {
      bob: 214,
      wood: [from(...ledge), from(left, a, 317, a), from(87, b, right, b), from(wedge[2], wedge[3], wedge[0], wedge[1])],
      basket: { x: 60, y: FLOOR - BARREL.bottom },
      things: [
        ...letters((i) => ({ x: 130 + i * 57.5, y: FLOOR - HALF })),
        { kind: 'ball', ...on(...ledge, 24, BALL_RADIUS) },
        ball(312, a - BALL_RADIUS),
        ball(92, b - BALL_RADIUS),
        ...Array.from({ length: 11 }, (_, i): Thing => ({ kind: 'tile', x: 68 + i * 20.5, y: a - TILE.height / 2, tint: i })),
        ...Array.from({ length: 10 }, (_, i): Thing => ({ kind: 'tile', x: 318 - i * 20.5, y: b - TILE.height / 2, tint: 11 + i })),
      ],
      pins: [{ body: 5, lets: 1.8, bolt: { ...on(...ledge, 42, 5), turn: 40 } }],
    };
  },
};

/** A crate full of balls, and the floor of the crate has two doors. */
const pit: Scene = {
  name: 'Ball pit',
  build: ({ top }) => {
    const [w, door] = [190, top + 118 + (FLOOR - top - 445) * 0.1];
    const [l, r] = [MID - w / 2, MID + w / 2];
    const rows = [6, 5, 6]; // with more of them the heap is packed so tight that it does not roll at 10 degrees
    return {
      bob: 358,
      wood: [l - 5, r + 5].map((x) => ({ x, y: (top + door) / 2, width: 10, height: door - top })),
      things: [
        ...letters((i) => ({ x: MID + (i - 2) * 64, y: FLOOR - HALF })).map((t) => ({ ...t, grip: 0.2 })),
        ...rows.flatMap((n, k) => Array.from({ length: n }, (_, i): Thing => ball(MID + (i - (n - 1) / 2) * 30.6, door - 5 - BALL_RADIUS - k * 26.4, (i * 2 + k * 3) % 5)).map((b) => ({ ...b, grip: 0.15 }))),
      ],
      boards: [1, -1].map((k) => ({
        look: 'door', x: k > 0 ? l : r, y: door, turn: 0, low: k > 0 ? 0 : -86, high: k > 0 ? 86 : 0,
        parts: [{ x: k * (w / 4 - 1), y: 0, w: w / 2 - 2, h: 10, weight: 1400, grip: 0.1 }],
      })),
      pins: [{ body: 22, lets: 1.8, bolt: { x: MID, y: door + 8, turn: 90 } }, { body: 23, lets: 1.8 }],
    };
  },
};

/** Where the beads lie in the upper half of the glass, seen from its middle. */
const SAND: readonly (readonly [number, number])[] = [
  [-52.5, -52.9], [-41.0, -41.8], [-29.6, -30.5], [-15.1, -24.0], [0.9, -24.0], [16.9, -24.0], [30.8, -31.7], [42.2, -42.9],
  [53.6, -54.1], [-63.5, -64.4], [-36.6, -57.2], [-25.2, -45.9], [-10.7, -39.4], [5.3, -39.1], [20.5, -43.9], [31.9, -55.1],
  [43.4, -66.2], [64.7, -65.6], [-74.8, -75.8], [-48.0, -68.4], [-25.8, -68.9], [-14.4, -57.7], [1.3, -54.6], [16.5, -59.4],
  [27.9, -70.6], [39.0, -82.1], [54.4, -77.8], [-59.2, -79.8], [-37.2, -80.2], [-22.1, -85.5], [-10.7, -74.3], [4.7, -70.2],
  [0.6, -85.6], [16.1, -81.4], [50.4, -93.3], [76.0, -76.9], [-70.5, -91.2], [-48.4, -91.6],
];
export const GLASS = { half: 96, tall: 146, neck: 24, side: 62, throat: 12 } as const;

/** It runs when you come in. Turn the phone over, and it runs back. */
const hourglass: Scene = {
  name: 'Hourglass',
  build: () => {
    const y = FLOOR - 104 - GLASS.tall;
    const { half, tall, neck, side, throat } = GLASS;
    const wall = (x1: number, y1: number, x2: number, y2: number) => ({ x: (x1 + x2) / 2, y: (y1 + y2) / 2, width: Math.hypot(x2 - x1, y2 - y1) + 4, angle: Math.atan2(y2 - y1, x2 - x1) / RAD, height: 8 });
    return {
      bob: 352,
      wood: [-1, 1].map((k) => ({ x: MID, y: y + k * (tall + 7), width: 2 * half + 44, height: 14 })),
      glass: [-1, 1].flatMap((k) => [-1, 1].flatMap((d) => [
        wall(MID + k * (half + 4), y + d * tall, MID + k * (half + 4), y + d * (tall - side)),
        wall(MID + k * (half + 4), y + d * (tall - side), MID + k * (neck + 4), y + d * throat),
      ]).concat([wall(MID + k * (neck + 4), y - throat, MID + k * (neck + 4), y + throat)])),
      things: [
        ...letters((i) => ({ x: MID + (i - 2) * 62, y: FLOOR - HALF })),
        ball(18), ball(372),
        ...SAND.map(([x, dy]): Thing => ({ kind: 'bead', x: MID + x, y: y + dy, sealed: true, grip: 0.05 })),
      ],
    };
  },
};

/** The letters are a staircase, and a ball hops down. */
const stairs: Scene = {
  name: 'Stairs',
  build: ({ left }) => {
    const [x0, dx, y0, dy] = [31, 61, 240, 60];
    const chute = [left, 138, 30, 156] as const;
    return {
      bob: 292,
      wood: [from(...chute), ...Array.from({ length: 5 }, (_, i) => ({ x: x0 + i * dx, y: y0 + i * dy + T, width: 58 }))],
      basket: { x: 352, y: FLOOR - BARREL.bottom },
      things: [
        ...letters((i) => ({ x: x0 + i * dx, y: y0 + i * dy - HALF })),
        { kind: 'ball', ...on(...chute, 17, BALL_RADIUS) }, ball(40), ball(76), ball(112),
      ],
      pins: [{ body: 5, lets: 1.6, bolt: { ...on(...chute, 32, 5), turn: 30 } }],
    };
  },
};

/** The name on a balance. Two balls come down, one on each side. */
const scales: Scene = {
  name: 'Scales',
  build: () => {
    const y = FLOOR - 176;
    const arm = 158;
    const lean = -7;
    const a = lean * RAD;
    const up = (x: number, h: number) => ({ x: MID + x * Math.cos(a) + h * Math.sin(a), y: y + x * Math.sin(a) - h * Math.cos(a) });
    return {
      bob: 195,
      wood: [],
      things: [
        ...letters((i) => ({ ...up((i - 2) * 56.4, 6 + HALF), turn: lean })),
        ball(MID + 158, y - 190), ball(MID - 158, y - 190), ball(36), ball(150), ball(352),
      ],
      boards: [{ look: 'beam', x: MID, y, turn: lean, low: lean, high: -lean, parts: [{ x: 0, y: 0, w: arm * 2, h: 12, weight: 3000, grip: 0.19 }] }],
      pins: [{ body: 5, lets: 1.8, nail: true }, { body: 6, lets: 3.2, nail: true }],
    };
  },
};

/** The name on a bridge of crates. A bowling ball comes down a pipe and takes one of its legs away. */
const bridge: Scene = {
  name: 'Bridge',
  build: ({ left }) => {
    const [mid, legs] = [240, 4];
    const deck = FLOOR - legs * CRATE - DECK;
    return {
      bob: 226,
      wood: [from(left, FLOOR - 62, 58, FLOOR - 2)],
      things: [
        ...letters((i) => ({ x: mid + (i - 2) * 57, y: deck - HALF })),
        { kind: 'deck', x: mid, y: deck + DECK / 2, width: 288 },
        ...[-1, 1].flatMap((k) => Array.from({ length: legs }, (_, i) => ({ ...crate(mid + k * 112, i), grip: 0.3 }))),
        { kind: 'iron', x: 26, y: 148 }, ball(mid - 114, deck - BLOCK - BALL_RADIUS), ball(mid + 114, deck - BLOCK - BALL_RADIUS),
      ],
      pins: [{ body: 6 + 2 * legs, lets: 1.8, nail: true }],
    };
  },
};

/** Every letter has a balloon. They are let go one by one. */
const balloons: Scene = {
  name: 'Balloons',
  build: ({ top }) => {
    const more = Math.min(70, FLOOR - top - 445);
    return {
      bob: 350,
      wood: [],
      things: [
        ...letters((i) => ({ x: MID + (i - 2) * 66, y: FLOOR - HALF })),
        ...[0, 1, 2, 3, 4].map((i): Thing => ({ kind: 'balloon', x: MID + (i - 2) * 66, y: FLOOR - BLOCK - 34, tint: i })),
        ball(17), ball(373),
      ],
      ropes: [0, 1, 2, 3, 4].map((i) => ({ from: 5 + i, at: { x: 0, y: 26 }, body: i, to: { x: 0, y: -HALF }, long: 130 + more + [0, 46, 74, 46, 0][i] })),
      pins: [0, 1, 2, 3, 4].map((i) => ({ body: 5 + i, lets: 1.5 + i * 0.3 })),
      calm: 7,
    };
  },
};

/** Each letter hangs on its own rope. The first is held to the side, and let go. */
const strings: Scene = {
  name: 'Strings',
  build: ({ top }) => {
    const long = 150 + (FLOOR - top - 445) * 0.4;
    const gap = 57.5;
    const out = Math.asin(50 / (long + HALF));
    return {
      bob: 360,
      wood: [],
      things: [
        ...letters((i) => {
          const x = MID + (i - 2) * gap;
          return i ? { x, y: top + long + HALF } : { x: x - Math.sin(out) * (long + HALF), y: top + Math.cos(out) * (long + HALF), turn: out / RAD };
        }).map((t) => ({ ...t, bounce: 0.75, grip: 0.1 })),
        ball(60), ball(96), ball(330), { kind: 'iron', x: 290, y: FLOOR - IRON_RADIUS },
      ],
      ropes: [0, 1, 2, 3, 4].map((i) => ({ from: i, at: { x: 0, y: -HALF }, to: { x: MID + (i - 2) * gap, y: top }, long })),
      pins: [{ body: 0, lets: 1.7, bolt: { x: MID - 2 * gap - Math.sin(out) * (long + HALF) - 31, y: top + Math.cos(out) * (long + HALF), turn: 90 } }],
      calm: 5,
    };
  },
};

export const SCENES: readonly Scene[] = [topShelf, tower, dominoes, pit, hourglass, stairs, scales, bridge, balloons, strings];

const flip = (x: number) => 2 * MID - x;

/** The same scene the other way round. The name still reads from left to right, so the letters change places. */
export function mirrored(plan: Plan, down = false): Plan {
  const order = (i: number) => (down || i > 4 ? i : 4 - i);
  const things = plan.things.map((t) => ({ ...t, x: flip(t.x), turn: -(t.turn ?? 0) }));
  return {
    ...plan,
    wood: plan.wood.map((w) => ({ ...w, x: flip(w.x), angle: -(w.angle ?? 0) })),
    glass: plan.glass?.map((w) => ({ ...w, x: flip(w.x), angle: -(w.angle ?? 0) })),
    basket: plan.basket && { ...plan.basket, x: flip(plan.basket.x) },
    things: things.map((_, i) => things[order(i)]),
    boards: plan.boards?.map((b) => ({ ...b, x: flip(b.x), turn: -b.turn, low: -b.high, high: -b.low, parts: b.parts.map((p) => ({ ...p, x: -p.x, lean: -(p.lean ?? 0) })) })),
    ropes: plan.ropes?.map((r) => ({
      ...r, from: order(r.from), body: r.body === undefined ? undefined : order(r.body),
      at: { x: -r.at.x, y: r.at.y }, to: { x: r.body === undefined ? flip(r.to.x) : -r.to.x, y: r.to.y },
    })),
    pins: plan.pins?.map((p) => ({ ...p, body: order(p.body), bolt: p.bolt && { x: flip(p.bolt.x), y: p.bolt.y, turn: -p.bolt.turn } })),
    bob: flip(plan.bob),
  };
}

/** One of the scenes, built for a room. */
export function planOf(scene: number, room: Room, mirror = false): Plan {
  const { build, down } = SCENES[scene];
  const plan = build(room);
  return mirror ? mirrored(plan, down) : plan;
}
