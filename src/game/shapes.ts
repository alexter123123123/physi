import type { Basket, Belt, Button, Copier, Dominoes, Flap, Lever, Placed, Point, Seesaw, Spot, Stove, Tap, ToolKind, Wood } from './types';

/** Sizes shared by the physics and the drawing, so what you see is what the ball hits. */
export const BALL_RADIUS = 15;
export const IRON_RADIUS = 22;
export const SHELF_THICKNESS = 16;

/** From this speed, in m/s, the basketball breaks glass. It catches fire then, so a player can see it coming. */
export const HOT = 6.2;

type Pts = readonly (readonly [number, number])[];

export const TRAMPOLINE = {
  bounce: 0.85,
  mat: [[-43, -5], [43, -5], [43, 4], [-43, 4]],
  frame: [[-34, 4], [34, 4], [40, 33], [-40, 33]],
} as const;

export const PLANK = { length: 110, thickness: 14 } as const;

/** The fan blows towards its own right-hand side. `reach` is how far the air goes. */
export const FAN = { depth: 34, height: 60, reach: 210, lanes: [-24, -12, 0, 12, 24] } as const;

export const SEESAW = {
  arm: 85,
  thickness: 10,
  /** The cup that holds the ball: two lips, measured from the end of the arm. */
  cup: { width: 38, height: 13 },
  rest: 20, // degrees the cup hangs down
  tip: 5, // degrees it swings up. A flat stop throws the ball steeply, which forgives small errors
  stand: 36,
} as const;

export const DOMINO = { width: 8, height: 46 } as const;
export const MARBLE_RADIUS = 9;
export const BALLOON_RADIUS = 22;
export const LEVER = { arm: 75, thickness: 10, stop: 12 } as const;
export const FLAP_THICKNESS = 10;
export const BUCKET = { width: 64, height: 46, wall: 5 } as const;
export const GATE = { width: 10, height: 84 } as const;

/** The base is fixed, the cap goes down. Both around the middle of the base. */
export const BUTTON = { width: 48, base: 8, cap: { width: 36, height: 8 } } as const;
export const BELT = { thickness: 24, tool: 120, speed: 1.8 } as const;
export const GLASS_THICKNESS = 10;
/** A teleport: a rim on both sides of an opening. */
export const RING = { width: 66, height: 16, opening: 52 } as const;

/** The barrel is drawn and measured at its old size, then made smaller around the middle of its bottom. */
export const BARREL = { size: 0.78, bottom: 34 } as const;
const small = (n: number) => Math.round(n * BARREL.size * 100) / 100;
const low = (y: number) => Math.round((BARREL.bottom - (BARREL.bottom - y) * BARREL.size) * 100) / 100;
export const BASKET = {
  halfWidth: small(45),
  top: low(-32),
  bottom: BARREL.bottom,
  solids: ([
    [[-45, -32], [-37, -32], [-29, 32], [-35, 32]],
    [[45, -32], [35, 32], [29, 32], [37, -32]],
    [[-35, 27], [35, 27], [34, 34], [-34, 34]],
  ] as const).map((part) => part.map(([x, y]) => [small(x), low(y)] as const)),
  /** Region for the ball's centre that counts as caught. */
  inside: { halfWidth: small(34), top: low(-20), bottom: low(30) },
};

/** `reach` is how far from its middle a magnet still pulls. */
export const MAGNET = { width: 50, height: 40, reach: 230 } as const;
/** The two posts of a times two line, and how wide the player's is. */
export const COPIER = { post: 8, height: 18, tool: 100 } as const;
export const BOMB = { size: 34, reach: 150 } as const;
export const CRATE = 26;
/** A funnel: two posts like those of the times two line, and how much bigger things come out at the wide end. */
export const SIZER = { width: 100, height: 40, post: 7, by: 1.6 } as const;
/** The valve of a tap. */
export const TAP = { width: 30, height: 38 } as const;
/** The plate, how far up its heat reaches, and how wide the player's is. */
export const STOVE = { height: 14, reach: 150, tool: 110 } as const;
/** The radius of popcorn before and after. */
export const CORN = { small: 3.6, big: 12 } as const;

const rect = (w: number, h: number): Pts => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
const ring = (r: number, n: number): Pts =>
  Array.from({ length: n }, (_, i) => {
    const a = ((i + 0.5) / n) * 2 * Math.PI;
    return [Math.cos(a) * r, Math.sin(a) * r] as const;
  });

/** Outline of every tool around its own centre, as convex parts. */
export const TOOL_PARTS: Record<ToolKind, readonly Pts[]> = {
  plank: [rect(PLANK.length, PLANK.thickness)],
  trampoline: [TRAMPOLINE.mat, TRAMPOLINE.frame],
  iron: [ring(IRON_RADIUS, 12)],
  fan: [rect(FAN.depth, FAN.height)],
  balloon: [ring(BALLOON_RADIUS, 12)],
  ring: [rect(RING.width, RING.height)],
  belt: [rect(BELT.tool, BELT.thickness)],
  magnet: [rect(MAGNET.width, MAGNET.height)],
  copier: [rect(COPIER.tool, COPIER.height)],
  bomb: [rect(BOMB.size, BOMB.size)],
  sizer: [rect(SIZER.width, SIZER.height)],
  stove: [rect(STOVE.tool, STOVE.height)],
};

/** Iron balls and balloons are let go at the drop. The other tools stay where they are. */
export const comesLoose = (kind: ToolKind) => kind === 'iron' || kind === 'balloon';

/** Turning a ball or a blast changes nothing, so those get no turning knob. */
export const canTurn = (kind: ToolKind) => !comesLoose(kind) && kind !== 'bomb';

/** Every domino of a row: its middle and its size. */
export function rowOf({ x, y, count, gap, size = 1, grow = 1 }: Dominoes) {
  const out: (Point & { width: number; height: number })[] = [];
  let scale = size;
  for (let i = 0, at = x; i < count; i++) {
    const height = DOMINO.height * scale;
    out.push({ x: at, y: y - height / 2, width: DOMINO.width * scale, height });
    at += (gap * scale * (1 + grow)) / 2;
    scale *= grow;
  }
  return out;
}

export const leverShape = (l: Lever) => place(rect(LEVER.arm * 2, LEVER.thickness), { x: l.x, y: l.y, angle: l.rest });

/** How a flap stands before the drop, in degrees. */
export const flapAngle = (f: Flap) => (f.length > 0 ? -1 : 1) * (f.lift ?? 0);

export const flapShape = (f: Flap) =>
  place(rect(Math.abs(f.length), FLAP_THICKNESS).map(([px, py]) => [px + f.length / 2, py] as const), { x: f.x, y: f.y, angle: flapAngle(f) });

export const buttonShape = (b: Button) => {
  const top = -BUTTON.base / 2 - BUTTON.cap.height;
  return place([[-BUTTON.width / 2, top], [BUTTON.width / 2, top], [BUTTON.width / 2, BUTTON.base / 2], [-BUTTON.width / 2, BUTTON.base / 2]], b);
};

export const beltShape = (b: Belt) => place(rect(b.width, BELT.thickness), { x: b.x, y: b.y, angle: b.angle ?? 0 });

export const paneShape = (w: Wood) => place(rect(w.width, w.height ?? GLASS_THICKNESS), { x: w.x, y: w.y, angle: w.angle ?? 0 });

export const ringShape = (r: Spot) => place(rect(RING.width, RING.height), r);

export const magnetShape = (m: Spot) => place(rect(MAGNET.width, MAGNET.height), m);
export const copierShape = (c: Copier) => place(rect(c.width, COPIER.height), c);
export const bombShape = (b: Point) => place(rect(BOMB.size, BOMB.size), { ...b, angle: 0 });
export const sizerShape = (s: Spot) => place(rect(SIZER.width, SIZER.height), s);
export const tapShape = (t: Tap) => place(rect(TAP.width, TAP.height), { x: t.x, y: t.y, angle: 0 });
export const stoveShape = (s: Stove) => place(rect(s.width, STOVE.height), s);
export const crateShape = (c: Point) => place(rect(CRATE, CRATE), { ...c, angle: 0 });

/** The solid parts of a basket, the right way up. */
export const basketParts = ({ upside }: Basket): readonly Pts[] => (upside ? BASKET.solids.map((part) => part.map(([x, y]) => [x, -y] as const)) : BASKET.solids);

/** Which way a teleport, a magnet or the wide end of a funnel faces. */
export const facing = (r: Spot): Point => ({ x: Math.sin((r.angle * Math.PI) / 180), y: -Math.cos((r.angle * Math.PI) / 180) });

/** The scene's teleports and then the player's: numbers 0 and 1 belong together, 2 and 3, and so on. */
export const ringsOf = (level: { rings?: Spot[] }, placed: readonly Placed[]): Spot[] => [...(level.rings ?? []), ...placed.filter((p) => p.kind === 'ring')];

export function place(part: Pts, { x, y, angle }: Spot): Point[] {
  const a = (angle * Math.PI) / 180;
  return part.map(([px, py]) => ({
    x: x + px * Math.cos(a) - py * Math.sin(a),
    y: y + px * Math.sin(a) + py * Math.cos(a),
  }));
}

export const toolShapes = (t: Spot & { kind: ToolKind }) => TOOL_PARTS[t.kind].map((part) => place(part, t));

export const woodShape = (w: Wood) =>
  place(rect(w.width, w.height ?? SHELF_THICKNESS), { x: w.x, y: w.y, angle: w.angle ?? 0 });

export const fanShape = (f: Spot) => place(rect(FAN.depth, FAN.height), f);

export const seesawAngle = (s: Seesaw) => (s.side === 'left' ? -SEESAW.rest : SEESAW.rest);

/** Where the ball sits when it waits in the seesaw's cup. */
export function seat(s: Seesaw): Point {
  const k = s.side === 'left' ? -1 : 1;
  const [p] = place([[k * (SEESAW.arm - SEESAW.cup.width / 2), -SEESAW.thickness / 2 - BALL_RADIUS]], { ...s, angle: seesawAngle(s) });
  return p;
}

/**
 * How far each lane of a fan's air gets before something solid stops it.
 * The game draws these same lanes, so a player can see that a plank blocks the wind.
 */
export function airLanes(fan: Spot, solids: readonly Point[][]): number[] {
  const a = (fan.angle * Math.PI) / 180;
  const dir = { x: Math.cos(a), y: Math.sin(a) };
  return FAN.lanes.map((lane) => {
    const from = { x: fan.x + dir.x * (FAN.depth / 2) - dir.y * lane, y: fan.y + dir.y * (FAN.depth / 2) + dir.x * lane };
    let reach: number = FAN.reach;
    for (const shape of solids) {
      shape.forEach((p, i) => {
        const q = shape[(i + 1) % shape.length];
        const ex = q.x - p.x;
        const ey = q.y - p.y;
        const den = dir.x * ey - dir.y * ex;
        if (Math.abs(den) < 1e-9) return;
        const t = ((p.x - from.x) * ey - (p.y - from.y) * ex) / den;
        const s = ((p.x - from.x) * dir.y - (p.y - from.y) * dir.x) / den;
        if (t >= 0 && t < reach && s >= 0 && s <= 1) reach = t;
      });
    }
    return reach;
  });
}

/** Everything that stops air and is always there: fixed wood, teleports, and the player's planks and trampolines. */
export const windbreaks = ({ wood, rings }: { wood: readonly Wood[]; rings?: readonly Spot[] }, placed: readonly Placed[]) => [
  ...wood.map(woodShape),
  ...(rings ?? []).map(ringShape),
  ...placed.filter((p) => p.kind === 'plank' || p.kind === 'trampoline').flatMap(toolShapes),
];

/** A fan's air: how far it gets, and how far with each door or pane that can be in its way. Only those that make a difference. */
export type Wind = { reach: number[]; doors: { index: number; reach: number[] }[]; panes: { index: number; reach: number[] }[] };
export function windOf(fan: Spot, level: { doors?: readonly Wood[]; panes?: readonly Wood[] }, stops: readonly Point[][]): Wind {
  const reach = airLanes(fan, stops);
  const shorter = (shapes: Point[][]) => shapes.map((shape, index) => ({ index, reach: airLanes(fan, [shape]) })).filter((s) => s.reach.some((far, i) => far < reach[i]));
  return { reach, doors: shorter((level.doors ?? []).map(woodShape)), panes: shorter((level.panes ?? []).map(paneShape)) };
}
