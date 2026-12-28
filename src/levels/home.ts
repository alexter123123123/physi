import { seat } from '../game/shapes';
import type { Level, Seesaw } from '../game/types';

const seesaw: Seesaw = { x: 250, y: 470, side: 'right' };

/** The little machine that plays by itself on the home screen. It is not a level. */
export const HOME: Level = {
  id: 0,
  number: 0,
  name: 'Home',
  idea: '',
  ball: seat(seesaw),
  resting: true,
  basket: { x: 110, y: 490 },
  wood: [{ x: 110, y: 532, width: 118 }],
  seesaw,
  irons: [{ x: 190, y: 240 }],
  stars: [],
  tools: [],
  solution: [],
};
