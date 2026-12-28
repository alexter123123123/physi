import type { Level } from '../game/types';

/** A test for the phone, not part of the game: is water fast and good enough there to build a chapter on? Opened from the end of the chapter list. */
export const waterTrial: Level = {
  id: 900,
  number: 0,
  name: 'Water test',
  clue: 'What does a basketball do in water?',
  idea: 'Fill the well and the basketball floats out.',
  ball: { x: 216, y: 449 },
  resting: true,
  basket: { x: 90, y: 510 },
  irons: [{ x: 262, y: 442, resting: true }],
  taps: [{ x: 90, y: 90, drops: 960 }],
  wood: [
    { x: 36, y: 460, width: 12, height: 120 },
    { x: 230, y: 470, width: 134, height: 12 },
    { x: 170, y: 420, width: 12, height: 112 },
    { x: 291, y: 304, width: 12, height: 344 },
  ],
  stars: [{ x: 206, y: 400 }, { x: 226, y: 350 }, { x: 128, y: 420 }],
  tools: [{ kind: 'plank' }],
  solution: [{ x: 90, y: 170, angle: 20 }],
};
