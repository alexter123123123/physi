/** Board units: 100 units = 1 metre. Origin is the board's top-left, y points down. */
export const BOARD = { width: 390, height: 550 } as const;

export type ToolKind = 'trampoline';

export type Placed = { id: string; kind: ToolKind; x: number; y: number; angle: number };

export type Point = { x: number; y: number };

export type Level = {
  number: number;
  name: string;
  /** Where the ball hangs before the run starts. */
  ball: Point;
  /** Centre of the basket. */
  basket: Point;
  /** Fixed wooden shelves. Every shelf must have a job in the level. */
  shelves: { x: number; y: number; width: number }[];
  stars: Point[];
  /** Tools the player gets. They always come out of the tray flat: turning them is part of the puzzle. */
  tools: { kind: ToolKind }[];
  /** Only for a level that teaches a new control: where the wordless demo puts and turns the tool. Must NOT solve the level. */
  demo?: Point & { angle: number };
};

export type SimEvent =
  | { type: 'bounce'; surface: Surface; speed: number }
  | { type: 'star'; index: number }
  | { type: 'win' }
  | { type: 'miss' };

export type Surface = 'mat' | 'wood' | 'basket' | 'bench';
