/** Board units: 100 units = 1 metre. Origin is the board's top-left, y points down. One screen shows this much. */
export const BOARD = { width: 390, height: 550 } as const;

export type Point = { x: number; y: number };
export type Spot = Point & { angle: number };

export type ToolKind = 'plank' | 'trampoline' | 'iron' | 'fan' | 'balloon' | 'ring' | 'belt' | 'magnet' | 'copier' | 'bomb' | 'sizer' | 'stove';
export type Placed = Spot & { id: string; kind: ToolKind };

/** Fixed wood: a shelf when wide, a wall when tall. */
export type Wood = Point & { width: number; height?: number; angle?: number };

/** A seesaw stands in the scene. Its cup is on `side`, which hangs down until something lands on the other arm. */
export type Seesaw = Point & { side: 'left' | 'right' };

/**
 * Dominoes in a row, standing on a surface at height y. `x` is the first one.
 * `size` scales them, and `grow` makes each one that many times larger than the one before.
 */
export type Dominoes = Point & { count: number; gap: number; size?: number; grow?: number };

/** A board on a pivot at its middle. It starts at `rest` degrees and can swing as far as `tip`. A small stop sits on the end that starts low. */
export type Lever = Point & { rest: number; tip: number };

/**
 * A shelf hinged at (x, y) that reaches `length` to the right, or to the left when negative. Its free end starts `lift` degrees high.
 * Unless something holds it up, it drops at once, as far as `drop` degrees below level.
 * With `swings` it can be pushed up to level again: hanging in front of a hole it is a door that opens one way.
 */
export type Flap = Point & { length: number; drop: number; lift?: number; swings?: true };

/**
 * A bucket on a rope over two pulleys. When something heavy lands in it, it sinks and lifts the gate as far.
 * With `pump` there is no rope: the bucket stands on a rod that pushes the gate up from below, through a pipe at that height.
 */
export type Hoist = { bucket: Point; gate: Point; travel: number } & ({ pulleys: number; pump?: undefined } | { pump: number; pulleys?: undefined });

/** A push button. At 0 degrees it faces up. The first thing that touches it presses it, and it stays down. With `flip` it turns gravity over, with `cold` it turns all water into ice. */
export type Button = Spot & { flip?: true; cold?: true };

/** A board that a button switches. A red one is there until the button is pressed, a green one appears at that moment. */
export type Door = Wood & { button: number; color: 'red' | 'green' };

/** A moving belt. Its top runs to the right, or to the left. A button can turn it around. */
export type Belt = Point & { width: number; angle?: number; left?: boolean; button?: number };

/** A basket. `upside` hangs it from the ceiling with its opening down, for a ball that falls up. */
export type Basket = Point & { upside?: true };

/** Pours this many drops of water. */
export type Tap = Point & { drops: number };

/** Water that is there from the start. It fills a tub of this width from (x, y), the middle of its floor. */
export type Pool = Point & { width: number; drops: number };

/** A plate that is always hot. Popcorn above it pops, also through the bottom of a pot. */
export type Stove = Spot & { width: number };

/** A line between two posts. Whatever crosses it comes out twice. */
export type Copier = Spot & { width: number };

export type LevelPlan = {
  /** Never changes and is never used again, also when levels are added or removed: a player's stars are saved under it. */
  id: number;
  /** Taller than one screen: the player slides the board up and down. */
  height?: number;
  /** How long a chain may run before it counts as a miss, when 25 seconds are too few. */
  seconds?: number;
  name: string;
  /** The one thing this level shows that no earlier level did. Every level needs its own. */
  idea: string;
  /** The first hint: it says where to look, and gives nothing away. Left out when the idea itself is a gentle start. */
  clue?: string;
  /** Where the ball starts. */
  ball: Point;
  /** The ball sits on something instead of hanging from the claw. */
  resting?: boolean;
  /** The view goes to the basketball only when it is lower than this: it floats while the interesting part happens somewhere else. */
  late?: number;
  /** Centre of the basket. */
  basket: Basket;
  /** Every piece of wood must have a job in the level. */
  wood: Wood[];
  seesaw?: Seesaw;
  /** Fans that are part of the scene. The player cannot move them. */
  fans?: Spot[];
  /** Iron balls that are part of the scene. They hang from a nail until the drop, or rest on something. `small` makes it a single glass marble. */
  irons?: (Point & { resting?: boolean; small?: boolean })[];
  /** Balloons, tied down until the drop. */
  balloons?: Point[];
  levers?: Lever[];
  flaps?: Flap[];
  dominoes?: Dominoes[];
  hoists?: Hoist[];
  /** Marbles, already settled, so they lie still until something lets them go. */
  marbles?: Point[];
  buttons?: Button[];
  doors?: Door[];
  belts?: Belt[];
  /** Magnets, pulling from above at 0 degrees. They pull everything made of steel, also through wood, and never the basketball. */
  magnets?: Spot[];
  copiers?: Copier[];
  /** Boxes of dynamite. They go off when something hits them, or when another one goes off close by. */
  bombs?: Point[];
  /** Light wooden crates, already settled. */
  crates?: Point[];
  taps?: Tap[];
  pools?: Pool[];
  /** Funnels. What goes in at the narrow end, at the bottom at 0 degrees, comes out bigger. The other way round it gets smaller. */
  sizers?: Spot[];
  /** Popcorn that has not popped yet, already settled. */
  corn?: Point[];
  stoves?: Stove[];
  /** Glass. It carries the basketball, and breaks under anything that lands hard. */
  panes?: Wood[];
  /** Teleports, facing up at 0 degrees. Two in a row belong together. The last one may be waiting for the player's. */
  rings?: Spot[];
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

/** A level as it is played. `number` is its place in the whole game, `mark` what the player sees instead of it in a chapter that is not counted. */
export type Level = LevelPlan & { number: number; mark?: string };

export type Surface = 'mat' | 'wood' | 'basket' | 'bench' | 'iron' | 'belt' | 'glass';

/** Where two things met, and which way the one that moved most was pushed. */
export type Hit = Point & { nx: number; ny: number };

export type SimEvent =
  /** `twin` when it is a copy and not the ball itself. */
  | { type: 'bounce'; surface: Surface; speed: number; hit: Hit; twin?: true }
  | { type: 'clank'; speed: number; hit: Hit }
  /** The bowling ball on a trampoline. */
  | { type: 'spring'; speed: number; hit: Hit }
  | { type: 'tick'; speed: number }
  | { type: 'star'; index: number }
  | { type: 'press'; index: number }
  | { type: 'warp'; /** 0 for the blue teleports, 1 for a second pair. */ pair: number }
  | { type: 'copy'; x: number; y: number }
  /** Gravity turned over. */
  | { type: 'flip'; up: boolean }
  /** Something went through a funnel. */
  | { type: 'size'; x: number; y: number; big: boolean }
  /** A grain popped. */
  | { type: 'corn'; x: number; y: number }
  /** The taps have run dry. */
  | { type: 'dry' }
  /** All water turned into ice. */
  | { type: 'freeze' }
  | { type: 'boom'; id: string; x: number; y: number }
  | { type: 'smash'; index: number }
  | { type: 'win' }
  | { type: 'miss' };

export const levelHeight = (level: Level) => level.height ?? BOARD.height;
