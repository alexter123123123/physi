import { SHELF_THICKNESS, seat } from '../game/shapes';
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
 * Chapter 1: the first machines. Each one looks bigger than it is: one good move sets it off.
 * Every level has its own `idea`: something no earlier level showed. "The same, but further" does not count.
 * See docs/7-chapter-1.md for how these were chosen.
 */
export const chapter1: readonly LevelPlan[] = [
  {
    id: 46,
    name: 'Wake-Up Call',
    clue: 'The bowling ball does all the work. Where does it have to land?',
    idea: 'One good bounce into the first bucket sets everything off.',
    ball: { x: 246, y: 327 },
    resting: true,
    basket: { x: 190, y: 490 },
    irons: [{ x: 45, y: 50 }],
    hoists: [
      { bucket: { x: 140, y: 330 }, gate: { x: 338, y: 98 }, travel: 60, pulleys: 20 },
      { bucket: { x: 350, y: 300 }, gate: { x: 222, y: 315 }, travel: 60, pulleys: 200 },
    ],
    marbles: [
      { x: 253.45, y: 108.27 }, { x: 271.24, y: 111.73 }, { x: 288.42, y: 115.07 }, { x: 305.79, y: 118.14 }, { x: 323.36, y: 121.55 },
      { x: 232.03, y: 103.81 }, { x: 265.72, y: 95.13 }, { x: 283.18, y: 98.32 }, { x: 305.27, y: 100.6 }, { x: 323, y: 103.62 },
      { x: 245.38, y: 92.19 }, { x: 257.75, y: 79.55 }, { x: 277.09, y: 81.4 }, { x: 295.74, y: 85.45 },
    ],
    wood: [
      { x: 190, y: 532, width: 104 },
      { x: 284, y: 130, width: 126, height: 12, angle: 11 },
      { x: 216, y: 80, width: 12, height: 120 },
      { x: 256, y: 342, width: 103, height: 12, angle: -11 },
      { x: 387, y: 178, width: 12, height: 236 },
      { x: 203, y: 219, width: 12, height: 158 },
      { x: 192, y: 277, width: 67, height: 12, angle: 110 },
    ],
    stars: [{ x: 200, y: 335 }, { x: 190, y: 390 }, { x: 192, y: 445 }],
    tools: [{ kind: 'trampoline' }],
    demo: { x: 60, y: 420, angle: -20 },
    solution: [{ x: 40, y: 280, angle: 15 }],
    bait: [{ x: 40, y: 300, angle: 0 }],
  },
  {
    id: 47,
    name: 'China Shop',
    clue: 'The glass is the only way across. What would break it?',
    idea: 'The thing that is in your way can do a job for you.',
    ball: { x: 30, y: 60 },
    basket: { x: 120, y: 490 },
    irons: [{ x: 205, y: 50 }],
    panes: [{ x: 205, y: 240, width: 150 }],
    buttons: [{ x: 386, y: 230, angle: -90 }],
    doors: [{ x: 120, y: 430, width: 104, button: 0, color: 'red' }],
    wood: [
      { x: 120, y: 532, width: 104 },
      { x: 68, y: 220, width: 120, height: 12, angle: 14 },
      { x: 336, y: 405, width: 12, height: 270 },
      { x: 260, y: 365, width: 146, height: 12, angle: 164 },
    ],
    stars: [{ x: 240, y: 219 }, { x: 298, y: 325 }, { x: 157, y: 380 }],
    tools: [{ kind: 'plank' }],
    solution: [{ x: 210, y: 160, angle: 25 }],
    bait: [{ x: 200, y: 300, angle: 0 }],
  },
  {
    id: 10,
    name: 'Crosswind',
    idea: 'Wind carries the ball away, and a plank can block the wind.',
    ball: { x: 290, y: 64 },
    basket: { x: 120, y: 480 },
    wood: [{ x: 120, y: 522, width: 118 }],
    fans: [{ x: 130, y: 170, angle: 0 }],
    stars: [{ x: 290, y: 170 }, { x: 290, y: 300 }, { x: 200, y: 300 }],
    tools: [{ kind: 'plank' }, { kind: 'trampoline' }],
    solution: [{ x: 190, y: 170, angle: -90 }, { x: 280, y: 440, angle: -10 }],
    bait: [{ x: 60, y: 300, angle: 0 }, { x: 290, y: 380, angle: -15 }],
  },
  {
    id: 12,
    name: 'Chain Reaction',
    idea: 'You can steer the helper: one thing sets off the next.',
    ball: seat(relay),
    resting: true,
    basket: { x: 325, y: 490 },
    wood: [
      slope(8, 80, 110, 54),
      { x: 92, y: 118, width: 35 },
      { x: 139, y: 267, width: 12, height: 66 },
      { x: 201, y: 267, width: 12, height: 66 },
      { x: 325, y: 532, width: 118 },
    ],
    seesaw: relay,
    irons: [{ x: 28, y: 36 }],
    stars: [{ x: 115, y: 345 }, { x: 265, y: 345 }, { x: 305, y: 410 }],
    tools: [{ kind: 'plank' }, { kind: 'trampoline' }],
    solution: [{ x: 240, y: 120, angle: -60 }, { x: 240, y: 420, angle: -5 }],
  },
];
