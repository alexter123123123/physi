import { seat } from '../game/shapes';
import type { Level, Seesaw } from '../game/types';

const seesaw: Seesaw = { x: 250, y: 514, side: 'right' };

/** What stands on the home screen. It is not a level. Everything stands on the floor, because here the floor is in sight. */
export const HOME: Level = {
  id: 0,
  number: 0,
  name: 'Home',
  idea: '',
  ball: seat(seesaw),
  resting: true,
  basket: { x: 112, y: 516 },
  wood: [],
  seesaw,
  irons: [{ x: 212, y: 225 }],
  stars: [],
  tools: [],
  solution: [],
};
