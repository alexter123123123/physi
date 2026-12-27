import type { Level } from '../game/types';

/**
 * One idea: a longer drop makes a bigger bounce.
 * The basket is high up, so the first instinct is to put the trampoline high too. That bounce is too weak to reach it.
 */
export const level2: Level = {
  number: 2,
  name: 'Long Drop',
  ball: { x: 60, y: 64 },
  basket: { x: 330, y: 270 },
  shelves: [{ x: 330, y: 312, width: 118 }],
  stars: [
    { x: 60, y: 270 },
    { x: 150, y: 210 },
    { x: 210, y: 160 },
  ],
  tools: [{ kind: 'trampoline' }],
};
