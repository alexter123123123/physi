import { createHash } from 'node:crypto';

import type { Level } from '../src/game/types';
import type { Chapter } from '../src/levels';

/**
 * The part of each level that its picture in the menu shows, by level id: x and y of the left upper corner and the width, in board
 * units. The height follows. Chosen by hand: one clear subject, nothing important cut in half, and never a hint at the solution.
 * To choose one, look at the whole board with a ruler: npx tsx scripts/level-pictures.mts <folder> --boards <folder for them>
 */
export const CROPS: Record<number, [x: number, y: number, width: number]> = {
  46: [132, 0, 217], // Wake-Up Call
  25: [175, 365, 212], // Doorbell
  54: [80, 154, 290], // Deep End
  36: [86, 279, 304], // No Entry
  47: [0, 12, 290], // China Shop
  10: [95, 22, 260], // Crosswind
  42: [190, 374, 200], // Locked Lid
  52: [15, 158, 265], // Mind the Gap
  51: [210, 10, 178], // Fresh Air
  33: [0, 225, 390], // Road Works
  12: [12, 358, 212], // Chain Reaction
  24: [5, 30, 320], // The Big One
  34: [85, 15, 305], // Big Jump
  41: [14, 282, 302], // Thin Ice
  48: [58, 172, 275], // Tug of War
  57: [15, 580, 190], // Long Way Home
  49: [140, 195, 250], // After You
  45: [185, 130, 205], // Master Class
  61: [8, 4, 185], // Too Light
  59: [0, 72, 300], // Big Brother
  77: [36, 6, 330], // Last Straw
  50: [3, 6, 318], // Clockwork
  60: [0, 187, 390], // Double Shift
  62: [98, 262, 255], // New Rules
  64: [92, 276, 298], // Short Fuse
  63: [178, 368, 205], // There and Back
  65: [85, 2, 305], // Hang On
  75: [0, 160, 360], // Round Trip
  66: [0, 510, 180], // Better Half
  76: [0, 290, 390], // Upstairs
  71: [0, 6, 240], // Cold Feet
  67: [45, 245, 345], // Half Full
  70: [0, 207, 390], // Fair Share
  80: [150, 318, 240], // Bath Time
  81: [76, 289, 275], // Leaky Ceiling
  82: [100, 626, 290], // Moving Day
  72: [136, 326, 254], // Second Helping
  68: [120, 25, 270], // Fitting Room
  69: [70, 268, 185], // Movie Night
  74: [0, 225, 280], // Small Beginnings
  83: [86, 902, 222], // Going Up
  55: [0, 514, 212], // Hot Pursuit
  84: [5, 665, 365], // The Works
  85: [145, 8, 180], // So Close
  86: [92, 326, 292], // Sink or Swim
  87: [10, 148, 245], // The Other Side
  90: [95, 1050, 205], // Bad Timing
  94: [5, 1028, 255], // No Parking
  93: [5, 984, 262], // Ship in a Bottle
  91: [78, 634, 312], // Mix-Up
  95: [90, 685, 300], // Potholes
  92: [15, 566, 365], // Return to Sender
  96: [0, 18, 360], // Three Left Feet
  97: [55, 905, 265], // Sorry, Taken
  98: [18, 330, 290], // Mind Your Step
  99: [5, 168, 290], // Out of Order
  101: [5, 800, 290], // Man Overboard
  100: [60, 90, 325], // Sit, Stay
};

/** Height divided by width. The last level of a chapter with an odd number of levels has a row of its own, so its picture is wide. */
export const SHAPE = { tile: 224 / 260, wide: 190 / 390 };
export const isWide = (chapter: Chapter, level: Level) => chapter.levels.length % 2 === 1 && chapter.levels.at(-1) === level;

/** What cannot be seen in a picture. All the rest of a level can. */
const UNSEEN: (keyof Level)[] = ['number', 'mark', 'name', 'idea', 'clue', 'solution', 'bait', 'demo', 'tools', 'seconds', 'late'];

/** Changes when the picture of a level has to be taken again. */
export function looksOf(chapter: Chapter, level: Level) {
  const seen = Object.fromEntries(Object.entries(level).filter(([key]) => !UNSEEN.includes(key as keyof Level)).sort(([a], [b]) => (a < b ? -1 : 1)));
  return createHash('sha1').update(JSON.stringify([seen, CROPS[level.id], isWide(chapter, level)])).digest('hex').slice(0, 12);
}
