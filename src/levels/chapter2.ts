import type { Level } from '../game/types';

/**
 * Chapter 2: chain reactions. The machine is already built, but some links are missing.
 * What makes these fair: messy things (marbles) only ever count by their total weight, and every link after the
 * player's last one always works. See docs/8-chapter-2.md.
 */
export const chapter2: readonly Level[] = [
  {
    number: 13,
    name: 'Top Shelf',
    idea: 'Nobody knows where one marble goes, but the weight of the crowd always arrives.',
    height: 1100,
    ball: { x: 255, y: 793 },
    resting: true,
    basket: { x: 258, y: 1030 },
    irons: [{ x: 55, y: 50 }, { x: 272, y: 220, resting: true }],
    dominoes: [{ x: 132, y: 242, count: 6, gap: 22 }],
    hoists: [
      { bucket: { x: 230, y: 530 }, gate: { x: 112, y: 597 }, travel: 75, pulleys: 330 },
      { bucket: { x: 160, y: 745 }, gate: { x: 276, y: 772 }, travel: 75, pulleys: 660 },
    ],
    // Settled by the physics itself, so they lie still until the gate lifts.
    marbles: [
      { x: 24.19, y: 615.49 }, { x: 48.99, y: 621.75 }, { x: 66.17, y: 625.84 }, { x: 83.56, y: 630.39 },
      { x: 39.69, y: 606.37 }, { x: 61.69, y: 608.43 }, { x: 79.07, y: 613.03 }, { x: 97.36, y: 619.62 },
      { x: 21.53, y: 598.1 }, { x: 55.19, y: 591.89 }, { x: 74.36, y: 595.68 }, { x: 93.19, y: 602.26 },
      { x: 37.62, y: 588.55 }, { x: 63.47, y: 576.34 }, { x: 81.27, y: 578 }, { x: 97.26, y: 585.13 },
      { x: 21.98, y: 580.61 }, { x: 46.03, y: 572.79 },
    ],
    wood: [
      { x: 53.5, y: 522, width: 100, height: 12, angle: -7 },
      { x: 191, y: 250, width: 178 },
      { x: 294, y: 257.5, width: 39, height: 16, angle: 23 },
      { x: 384, y: 285, width: 12, height: 130 },
      { x: 264, y: 1072, width: 106 },
      { x: 6, y: 570, width: 12, height: 170 },
      { x: 64, y: 641.5, width: 115, height: 12, angle: 14 },
      { x: 282, y: 479, width: 50, height: 12, angle: 137 },
      { x: 190, y: 450, width: 12, height: 110 },
      { x: 258, y: 816.5, width: 95, height: 12, angle: 15 },
      { x: 204, y: 955, width: 12, height: 290 },
    ],
    stars: [{ x: 335, y: 830 }, { x: 312, y: 930 }, { x: 272, y: 985 }],
    tools: [{ kind: 'plank' }, { kind: 'plank' }, { kind: 'trampoline' }],
    solution: [{ x: 60, y: 180, angle: 30 }, { x: 350, y: 920, angle: -50 }, { x: 330, y: 400, angle: -5 }],
  },
];
