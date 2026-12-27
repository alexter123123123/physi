import type { Level } from '../game/types';

/** One idea: a longer drop makes a bigger bounce. The only choice is where the trampoline goes. */
export const level1: Level = {
  number: 1,
  name: 'First Bounce',
  ball: { x: 80, y: 64 },
  basket: { x: 300, y: 480 },
  shelves: [{ x: 300, y: 522, width: 118 }],
  stars: [
    { x: 80, y: 190 },
    { x: 160, y: 118 },
    { x: 284, y: 330 },
  ],
  tools: [{ kind: 'trampoline', angle: 10 }],
  demo: { x: 80, y: 220 },
};
