/** Board units: 100 units = 1 metre. Origin is the board's top-left, y points down. One screen shows this much. */
export const BOARD = { width: 390, height: 550 } as const;

export type Point = { x: number; y: number };
export type Spot = Point & { angle: number };

export type ToolKind = 'plank' | 'trampoline' | 'iron' | 'fan';
export type Placed = Spot & { id: string; kind: ToolKind };

/** Fixed wood: a shelf when wide, a wall when tall. */
export type Wood = Point & { width: number; height?: number; angle?: number };

/** A seesaw stands in the scene. Its cup is on `side`, which hangs down until something lands on the other arm. */
export type Seesaw = Point & { side: 'left' | 'right' };

/** Dominoes in a row, standing on a surface at height y. `x` is the first one. */
export type Dominoes = Point & { count: number; gap: number };

/** A bucket on a rope over two pulleys. When something heavy lands in it, it sinks and lifts the gate as far. */
export type Hoist = { bucket: Point; gate: Point; travel: number; pulleys: number };

export type Level = {
  number: number;
  /** Taller than one screen: the player slides the board up and down. */
  height?: number;
  name: string;
  /** The one thing this level shows that no earlier level did. Every level needs its own. */
  idea: string;
  /** Where the ball starts. */
  ball: Point;
  /** The ball sits on something instead of hanging from the claw. */
  resting?: boolean;
  /** Centre of the basket. */
  basket: Point;
  /** Every piece of wood must have a job in the level. */
  wood: Wood[];
  seesaw?: Seesaw;
  /** Fans that are part of the scene. The player cannot move them. */
  fans?: Spot[];
  /** Iron balls that are part of the scene. They hang from a nail until the drop, or rest on something. */
  irons?: (Point & { resting?: boolean })[];
  dominoes?: Dominoes[];
  hoists?: Hoist[];
  /** Marbles, already settled, so they lie still until something lets them go. */
  marbles?: Point[];
  stars: Point[];
  /** Tools the player gets. They come out of the tray flat: turning them is part of the puzzle. */
  tools: { kind: ToolKind }[];
  /** Only for a level that teaches a new control: where the wordless demo puts and turns the tool. Must NOT solve the level. */
  demo?: Spot;
  /** A setup that wins all the stars, one spot per tool. Kept so the tests can prove it still works. */
  solution: Spot[];
  /** What most people try first. It must fail clearly. Left out when the first idea is the right one. */
  bait?: Spot[];
};

export type Surface = 'mat' | 'wood' | 'basket' | 'bench' | 'iron';

export type SimEvent =
  | { type: 'bounce'; surface: Surface; speed: number }
  | { type: 'clank'; speed: number }
  | { type: 'tick'; speed: number }
  | { type: 'star'; index: number }
  | { type: 'win' }
  | { type: 'miss' };

export const levelHeight = (level: Level) => level.height ?? BOARD.height;
