import type { LevelPlan } from '../game/types';

/**
 * Chapter X stands apart: one level at a time, on a big board, harder than anything before it.
 * It always comes last. New chapters go before it.
 */
export const chapterX: readonly LevelPlan[] = [
  {
    id: 85,
    name: 'So Close',
    clue: 'The barrel hangs upside down, so the ball has to fall up. What will your tools do then?',
    idea: 'Build the way down so that it is a way back up too. The world turns over at the bottom, and then the ball meets every tool again from the other side: the plank rolls it to the barrel, the funnel makes it big again, the belt pushes it left.',
    height: 1650,
    ball: { x: 292, y: 60 },
    basket: { x: 213, y: 62, upside: true },
    irons: [{ x: 353, y: 1428, resting: true }],
    rings: [{ x: 178, y: 1345, angle: 0 }, { x: 45, y: 1432, angle: 180 }],
    buttons: [
      { x: 45, y: 1606, angle: 0 },
      { x: 102, y: 1585, angle: 90, flip: true },
      { x: 353, y: 22, angle: 180 },
    ],
    doors: [
      { x: 353, y: 1456, width: 50, height: 12, button: 0, color: 'red' },
      { x: 48, y: 890, width: 56, height: 12, button: 0, color: 'red' },
      { x: 207, y: 120, width: 62, height: 12, angle: -8, button: 2, color: 'red' },
    ],
    dominoes: [{ x: 260, y: 1614, count: 6, gap: -27 }],
    wood: [
      { x: 384, y: 815, width: 12, height: 1610 },
      { x: 322, y: 775, width: 12, height: 1530 },
      { x: 353, y: 8, width: 62, height: 12 },
      { x: 6, y: 715, width: 12, height: 1410 },
      { x: 213, y: 20, width: 72, height: 12 },
      { x: 245, y: 149.5, width: 12, height: 13 },
      { x: 170, y: 176, width: 12, height: 124 },
      { x: 281, y: 191, width: 71, height: 12, angle: 168.7 },
      { x: 246, y: 304, width: 12, height: 212 },
      { x: 21, y: 227, width: 39, height: 12, angle: 41.9 },
      { x: 33, y: 335, width: 12, height: 190 },
      { x: 42, y: 680, width: 424, height: 12, angle: 98 },
      { x: 161, y: 491, width: 12, height: 258 },
      { x: 242, y: 420, width: 166, height: 12, angle: 14 },
      { x: 153, y: 890, width: 154, height: 12 },
      { x: 230, y: 757.5, width: 12, height: 265 },
      { x: 288, y: 844, width: 67, height: 12, angle: 146.5 },
      { x: 242, y: 1100, width: 46, height: 12 },
      { x: 223, y: 1092.5, width: 12, height: 15 },
      { x: 261, y: 1318, width: 124, height: 12, angle: 153.6 },
      { x: 79, y: 1318, width: 155, height: 12, angle: 20.8 },
      { x: 164, y: 1420, width: 316, height: 12 },
      { x: 78, y: 1520, width: 12, height: 200 },
      { x: 12, y: 1520, width: 12, height: 200 },
      { x: 200, y: 1546, width: 233, height: 12, angle: -5.7 },
      { x: 195, y: 1620, width: 390, height: 12 },
      { x: 353, y: 1600, width: 71, height: 12, angle: 156 },
    ],
    stars: [
      { x: 228, y: 555 },
      { x: 97, y: 938 },
      { x: 172, y: 332 },
    ],
    tools: [
      { kind: 'plank' },
      { kind: 'sizer' },
      { kind: 'trampoline' },
      { kind: 'belt' },
    ],
    solution: [
      { x: 150, y: 310, angle: -15 },
      { x: 100, y: 410, angle: 0 },
      { x: 120, y: 780, angle: 10 },
      { x: 200, y: 1000, angle: 5 },
    ],
    bait: [
      { x: 160, y: 300, angle: -20 },
      { x: 100, y: 410, angle: 0 },
      { x: 120, y: 780, angle: 10 },
      { x: 200, y: 1000, angle: 5 },
    ],
  },
];
