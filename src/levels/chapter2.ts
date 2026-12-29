import { SHELF_THICKNESS } from '../game/shapes';
import type { LevelPlan, Seesaw, Wood } from '../game/types';

/** A sloping plank whose top ends level with a shelf at height `top`. */
function slope(x0: number, x1: number, top: number, drop: number): Wood {
  const run = x1 - x0;
  return {
    x: (x0 + x1) / 2,
    y: Math.round(top - drop / 2 + SHELF_THICKNESS / 2),
    width: Math.round(Math.hypot(run, drop)) + 6,
    angle: Math.round((Math.atan2(drop, run) * 180) / Math.PI),
  };
}

const relay: Seesaw = { x: 110, y: 470, side: 'left' };

/**
 * Chapter 2: chain reactions. The machine is already built, but some links are missing.
 * New here: dominoes, balloons, the seesaw, boards that appear.
 * What makes these fair: messy things (marbles) only ever count by their total weight, and every link after the
 * player's last one always works. Marble spots were settled by the physics itself, so they lie still until a gate lifts.
 */
export const chapter2: readonly LevelPlan[] = [
  {
    id: 42,
    name: 'Locked Lid',
    idea: 'One tool can do two jobs in one run.',
    ball: { x: 80, y: 50 },
    basket: { x: 335, y: 490 },
    irons: [{ x: 130, y: 260 }],
    buttons: [{ x: 240, y: 500, angle: 0 }],
    doors: [{ x: 335, y: 432, width: 104, button: 0, color: 'red' }],
    wood: [{ x: 335, y: 532, width: 104 }, { x: 240, y: 512, width: 70 }],
    stars: [{ x: 124, y: 216 }, { x: 277, y: 232 }, { x: 334, y: 400 }],
    tools: [{ kind: 'trampoline' }],
    solution: [{ x: 90, y: 350, angle: 10 }],
    bait: [{ x: 80, y: 420, angle: 10 }],
  },
  {
    id: 52,
    name: 'Mind the Gap',
    clue: 'The gap is too wide to roll over. What here is long enough to cover it?',
    idea: 'What stands in the way can fall down and become the way.',
    ball: { x: 174, y: 185 },
    resting: true,
    basket: { x: 350, y: 490 },
    irons: [{ x: 255, y: 30 }],
    dominoes: [{ x: 56, y: 370, count: 5, gap: 28, size: 0.5, grow: 1.5 }],
    buttons: [{ x: 311, y: 370, angle: 0 }],
    doors: [{ x: 195, y: 189, width: 12, height: 36, button: 0, color: 'red' }],
    wood: [
      { x: 350, y: 532, width: 104 },
      { x: 21, y: 348, width: 62, height: 12, angle: 47 },
      { x: 124, y: 378, width: 176 },
      { x: 311, y: 378, width: 38 },
      { x: 133, y: 199, width: 147, height: 12, angle: 11 },
      { x: 133, y: 114, width: 137, height: 12, angle: 168 },
      { x: 4, y: 197.5, width: 12, height: 255 },
    ],
    stars: [{ x: 252, y: 290 }, { x: 320, y: 327 }, { x: 366, y: 460 }],
    tools: [{ kind: 'plank' }],
    solution: [{ x: 260, y: 80, angle: -20 }],
    bait: [{ x: 260, y: 80, angle: 25 }],
  },
  {
    id: 51,
    name: 'Fresh Air',
    clue: 'The button is up a chimney. What would go up there?',
    idea: 'Wind can steer a balloon around a corner.',
    ball: { x: 345, y: 60 },
    basket: { x: 345, y: 490 },
    buttons: [{ x: 265, y: 58, angle: 180 }],
    doors: [{ x: 345, y: 430, width: 86, button: 0, color: 'red' }],
    wood: [
      { x: 345, y: 532, width: 104 },
      { x: 166, y: 262, width: 152 },
      { x: 225, y: 326, width: 150 },
      { x: 236, y: 156, width: 12, height: 212 },
      { x: 294, y: 186, width: 12, height: 272 },
      { x: 265, y: 42, width: 70 },
    ],
    stars: [{ x: 345, y: 200 }, { x: 345, y: 330 }, { x: 345, y: 484 }],
    tools: [{ kind: 'balloon' }, { kind: 'fan' }],
    solution: [{ x: 110, y: 400, angle: 0 }, { x: 40, y: 290, angle: 0 }],
    bait: [{ x: 220, y: 400, angle: 0 }, { x: 100, y: 60, angle: 0 }],
  },
  {
    id: 33,
    name: 'Road Works',
    idea: 'A road can build itself in front of the ball.',
    height: 900,
    ball: { x: 60, y: 50 },
    basket: { x: 270, y: 840 },
    buttons: [{ x: 386, y: 195, angle: -90 }, { x: 4, y: 360, angle: 90 }, { x: 386, y: 480, angle: -90 }, { x: 4, y: 660, angle: 90 }],
    doors: [
      { x: 286, y: 293, width: 195, height: 12, angle: -10, button: 0, color: 'green' },
      { x: 110, y: 443, width: 203, height: 12, angle: 10, button: 1, color: 'green' },
      { x: 231, y: 629, width: 307, height: 12, angle: -10, button: 2, color: 'green' },
      { x: 105, y: 737, width: 193, height: 12, angle: 10, button: 3, color: 'green' },
    ],
    wood: [{ x: 270, y: 882, width: 104 }, { x: 155, y: 121, width: 276, height: 12, angle: 12 }, { x: 384, y: 561, width: 12, height: 102 }, { x: 306, y: 700, width: 170, height: 12, angle: 6 }, { x: 100, y: 492, width: 204, height: 12, angle: -8 }, { x: 292, y: 334, width: 196, height: 12, angle: 8 }],
    stars: [{ x: 31, y: 350 }, { x: 359, y: 504 }, { x: 65, y: 708 }],
    tools: [{ kind: 'plank' }, { kind: 'trampoline' }],
    solution: [{ x: 130, y: 350, angle: -5 }, { x: 260, y: 520, angle: 20 }],
  },
  {
    id: 12,
    name: 'Chain Reaction',
    idea: 'You can steer the helper: one thing sets off the next.',
    ball: { x: 41.4, y: 472.1 },
    resting: true,
    basket: { x: 325, y: 490 },
    wood: [
      slope(8, 80, 110, 54),
      { x: 92, y: 118, width: 35 },
      { x: 139, y: 267, width: 12, height: 66 },
      { x: 201, y: 267, width: 12, height: 66 },
      { x: 325, y: 532, width: 118 },
      { x: 372, y: 400, width: 12, height: 260 }, // a ball that flies too far still drops in
    ],
    seesaw: relay,
    irons: [{ x: 28, y: 36 }],
    stars: [{ x: 115, y: 345 }, { x: 265, y: 345 }, { x: 305, y: 410 }],
    tools: [{ kind: 'plank' }, { kind: 'trampoline' }],
    solution: [{ x: 240, y: 120, angle: -60 }, { x: 240, y: 410, angle: 0 }],
  },
  {
    id: 24,
    name: 'The Big One',
    idea: 'A heavy landing on one end throws the other end into the air.',
    height: 1160,
    ball: { x: 203.21, y: 927.05 },
    resting: true,
    basket: { x: 334, y: 1100 },
    irons: [{ x: 60.5, y: 217.62, resting: true }, { x: 349.95, y: 699.89, resting: true }],
    levers: [{ x: 260, y: 935, rest: -12, tip: 10 }],
    dominoes: [{ x: 180, y: 282, count: 5, gap: 24, size: 0.6, grow: 1.25 }],
    hoists: [
      { bucket: { x: 230, y: 110 }, gate: { x: 88, y: 200 }, travel: 75, pulleys: 50 },
      { bucket: { x: 330, y: 430 }, gate: { x: 80, y: 584 }, travel: 75, pulleys: 390 },
      { bucket: { x: 195, y: 770 }, gate: { x: 322, y: 692 }, travel: 75, pulleys: 620 },
    ],
    marbles: [
      { x: 22.28, y: 608.35 }, { x: 39.9, y: 612.75 }, { x: 60.2, y: 617.82 }, { x: 31.21, y: 593.25 },
      { x: 48.28, y: 597.31 }, { x: 65.5, y: 601.14 }, { x: 21.7, y: 578.56 }, { x: 43.38, y: 579.99 },
      { x: 60.77, y: 584.3 },
    ],
    wood: [
      { x: 80, y: 250, width: 142, height: 12, angle: 10 },
      { x: 225, y: 290, width: 150 },
      { x: 384, y: 265, width: 12, height: 130 },
      { x: 6, y: 560, width: 12, height: 160 },
      { x: 49, y: 631, width: 85, height: 12, angle: 14 },
      { x: 349, y: 729, width: 79, height: 12, angle: 170 },
      { x: 384, y: 691, width: 12, height: 62 },
      { x: 334, y: 1142, width: 104 },
      { x: 238, y: 790, width: 10, height: 180 },
      { x: 384, y: 967.5, width: 12, height: 215 },
      { x: 146, y: 645, width: 10, height: 70 },
    ],
    stars: [{ x: 150, y: 954 }, { x: 152, y: 1042 }, { x: 304, y: 1036 }],
    tools: [{ kind: 'iron' }, { kind: 'plank' }, { kind: 'trampoline' }],
    solution: [{ x: 230, y: 50, angle: 0 }, { x: 100, y: 720, angle: 25 }, { x: 100, y: 1070, angle: 35 }],
  },
];
