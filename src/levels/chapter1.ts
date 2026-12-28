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

const lift: Seesaw = { x: 140, y: 470, side: 'left' };
const relay: Seesaw = { x: 110, y: 470, side: 'left' };

/**
 * Chapter 1: falling, bouncing, weight and wind.
 * Every level has its own `idea`: something no earlier level showed. "The same, but further" does not count.
 * See docs/7-chapter-1.md for how these were chosen.
 */
export const chapter1: readonly LevelPlan[] = [
  {
    id: 1,
    name: 'First Bounce',
    idea: 'Turning the trampoline chooses where the ball goes.',
    ball: { x: 80, y: 64 },
    basket: { x: 300, y: 480 },
    wood: [{ x: 300, y: 522, width: 118 }],
    stars: [{ x: 80, y: 170 }, { x: 160, y: 130 }, { x: 280, y: 415 }],
    tools: [{ kind: 'trampoline' }],
    demo: { x: 80, y: 220, angle: 20 },
    solution: [{ x: 90, y: 280, angle: 10 }],
    bait: [{ x: 80, y: 280, angle: 0 }],
  },
  {
    id: 4,
    name: 'Backstop',
    idea: 'A plank can stop the ball instead of carrying it.',
    ball: { x: 50, y: 64 },
    basket: { x: 215, y: 480 },
    wood: [{ x: 70, y: 200, width: 120, angle: 25 }, { x: 215, y: 522, width: 118 }],
    stars: [{ x: 50, y: 115 }, { x: 205, y: 285 }, { x: 250, y: 385 }],
    tools: [{ kind: 'plank' }],
    solution: [{ x: 280, y: 420, angle: -90 }],
    bait: [{ x: 200, y: 330, angle: 25 }],
  },
  {
    id: 5,
    name: 'Flat Out',
    idea: 'A ball that is already moving keeps moving, so a flat trampoline throws it forward.',
    ball: { x: 30, y: 166 },
    basket: { x: 320, y: 490 },
    wood: [slope(10, 90, 190, 8), { x: 115, y: 198, width: 60 }, { x: 255, y: 465, width: 16, height: 170 }, { x: 320, y: 532, width: 118 }],
    stars: [{ x: 200, y: 325 }, { x: 230, y: 240 }, { x: 315, y: 425 }],
    tools: [{ kind: 'trampoline' }],
    solution: [{ x: 190, y: 370, angle: 0 }],
    bait: [{ x: 190, y: 370, angle: 15 }],
  },
  {
    id: 7,
    name: 'Mind the Gap',
    idea: 'The heavy ball can help by lying still: it fills a hole.',
    ball: { x: 50, y: 180 },
    basket: { x: 330, y: 490 },
    wood: [
      { x: 62, y: 314, width: 130, angle: 15 },
      { x: 150, y: 338, width: 80 },
      { x: 214, y: 382, width: 80 },
      { x: 182, y: 360, width: 16, height: 60 },
      { x: 246, y: 360, width: 16, height: 60 },
      { x: 330, y: 532, width: 118 },
    ],
    stars: [{ x: 130, y: 312 }, { x: 214, y: 312 }, { x: 295, y: 395 }],
    tools: [{ kind: 'iron' }],
    solution: [{ x: 210, y: 250, angle: 0 }],
  },
  {
    id: 8,
    name: 'Lift-Off',
    idea: 'On a seesaw, one fall becomes another throw.',
    ball: seat(lift),
    resting: true,
    basket: { x: 280, y: 490 },
    wood: [{ x: 280, y: 532, width: 118 }],
    seesaw: lift,
    stars: [{ x: 125, y: 355 }, { x: 220, y: 350 }, { x: 265, y: 430 }],
    tools: [{ kind: 'iron' }],
    solution: [{ x: 200, y: 230, angle: 0 }],
  },
  {
    id: 10,
    name: 'Windbreak',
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
    id: 11,
    name: 'Updraft',
    idea: 'Aim the wind yourself and it lifts the ball over a wall.',
    ball: { x: 30, y: 220 },
    basket: { x: 320, y: 440 },
    wood: [slope(10, 90, 250, 14), { x: 110, y: 258, width: 50 }, { x: 250, y: 425, width: 16, height: 250 }, { x: 320, y: 482, width: 118 }],
    stars: [{ x: 205, y: 281 }, { x: 263, y: 271 }, { x: 334, y: 378 }],
    tools: [{ kind: 'fan' }],
    solution: [{ x: 170, y: 400, angle: -80 }],
    bait: [{ x: 180, y: 510, angle: -90 }],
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
