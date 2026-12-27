import { BALL_RADIUS, BASKET, BUCKET, DOMINO, fanShape, GATE, IRON_RADIUS, MARBLE_RADIUS, place, SEESAW, seesawAngle, toolShapes, woodShape } from './shapes';
import { BOARD, type Level, type Placed, type Point, type Spot, type ToolKind } from './types';

/** Tools snap to this many board units, so aiming never needs pixel precision. */
export const GRID = 10;

/** Tools turn in steps of this many degrees. */
export const TURN = 5;

export const snapAngle = (deg: number) => Math.round(deg / TURN) * TURN;

export const snap = (n: number) => Math.round(n / GRID) * GRID;

const box = (l: number, t: number, r: number, b: number): Point[] => [
  { x: l, y: t }, { x: r, y: t }, { x: r, y: b }, { x: l, y: b },
];

/** True when two convex shapes overlap: no straight line can be drawn between them. */
function overlap(a: Point[], b: Point[]): boolean {
  for (const shape of [a, b]) {
    for (let i = 0; i < shape.length; i++) {
      const p = shape[i];
      const q = shape[(i + 1) % shape.length];
      const span = (s: Point[]) => {
        const d = s.map((c) => c.x * (p.y - q.y) + c.y * (q.x - p.x));
        return [Math.min(...d), Math.max(...d)];
      };
      const [a0, a1] = span(a);
      const [b0, b1] = span(b);
      if (a1 <= b0 || b1 <= a0) return false;
    }
  }
  return true;
}

/** Upright box around a turned tool. */
export function toolBounds(tool: Spot & { kind: ToolKind }) {
  const pts = toolShapes(tool).flat();
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  return { l: Math.min(...xs), t: Math.min(...ys), r: Math.max(...xs), b: Math.max(...ys) };
}

/** Slide a tool back inside the board edges, then snap it to the grid. */
export function snapInside(p: Point, kind: ToolKind, angle: number, height: number = BOARD.height): Point {
  const b = toolBounds({ x: 0, y: 0, angle, kind });
  const fit = (n: number, lo: number, hi: number) =>
    Math.min(Math.floor(hi / GRID) * GRID, Math.max(Math.ceil(lo / GRID) * GRID, snap(n)));
  return {
    x: fit(p.x, -b.l, BOARD.width - b.r),
    y: fit(p.y, -b.t, height - b.b),
  };
}

const blockers = new WeakMap<Level, Point[][]>();

/** Everything in the scene that a tool may not overlap. */
function sceneShapes(level: Level): Point[][] {
  const known = blockers.get(level);
  if (known) return known;
  const { ball, basket, seesaw } = level;
  const shapes = [
    // A hanging ball also blocks the pole above it.
    box(ball.x - (level.resting ? BALL_RADIUS : 24), level.resting ? ball.y - BALL_RADIUS : 0, ball.x + (level.resting ? BALL_RADIUS : 24), ball.y + BALL_RADIUS),
    box(basket.x - BASKET.halfWidth, basket.y + BASKET.top, basket.x + BASKET.halfWidth, basket.y + BASKET.bottom),
    ...level.wood.map(woodShape),
    ...(level.fans ?? []).map(fanShape),
  ];
  for (const p of level.irons ?? []) {
    shapes.push(p.resting ? box(p.x - IRON_RADIUS, p.y - IRON_RADIUS, p.x + IRON_RADIUS, p.y + IRON_RADIUS) : box(p.x - 24, p.y - IRON_RADIUS - 15, p.x + 24, p.y + IRON_RADIUS));
  }
  for (const d of level.dominoes ?? []) shapes.push(box(d.x - DOMINO.width / 2, d.y - DOMINO.height, d.x + (d.count - 1) * d.gap + DOMINO.width / 2, d.y));
  for (const m of level.marbles ?? []) shapes.push(box(m.x - MARBLE_RADIUS, m.y - MARBLE_RADIUS, m.x + MARBLE_RADIUS, m.y + MARBLE_RADIUS));
  for (const h of level.hoists ?? []) {
    // The whole way the bucket and the gate travel has to stay free.
    const { bucket: b, gate: g, travel } = h;
    shapes.push(
      box(b.x - BUCKET.width / 2, b.y - BUCKET.height / 2, b.x + BUCKET.width / 2, b.y + BUCKET.height / 2 + travel),
      box(g.x - GATE.width / 2, g.y - GATE.height / 2 - travel, g.x + GATE.width / 2, g.y + GATE.height / 2),
    );
  }
  if (seesaw) {
    const { arm, thickness, stand } = SEESAW;
    shapes.push(
      place([[-arm, -thickness / 2], [arm, -thickness / 2], [arm, thickness / 2], [-arm, thickness / 2]], { ...seesaw, angle: seesawAngle(seesaw) }),
      box(seesaw.x - 20, seesaw.y, seesaw.x + 20, seesaw.y + stand),
    );
  }
  blockers.set(level, shapes);
  return shapes;
}

/** A tool may not sit on anything in the scene or on another tool. */
export function canPlace(level: Level, others: readonly Placed[], tool: Placed): boolean {
  const blocked = [...sceneShapes(level), ...others.filter((o) => o.id !== tool.id).flatMap(toolShapes)];
  return !toolShapes(tool).some((part) => blocked.some((b) => overlap(part, b)));
}
