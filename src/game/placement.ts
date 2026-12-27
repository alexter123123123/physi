import { BALL_RADIUS, BASKET, SHELF_THICKNESS, TRAMPOLINE } from './shapes';
import { BOARD, type Level, type Placed, type Point } from './types';

/** Tools snap to this grid. It is half of one small square on the drafting paper. */
export const GRID = 10;

/** Tools turn in steps of this many degrees. */
export const TURN = 5;

export const snapAngle = (deg: number) => Math.round(deg / TURN) * TURN;

export const snap = (n: number) => Math.round(n / GRID) * GRID;

type Shape = Point[];

const box = (l: number, t: number, r: number, b: number): Shape => [
  { x: l, y: t }, { x: r, y: t }, { x: r, y: b }, { x: l, y: b },
];

/** True when two convex shapes overlap: no straight line can be drawn between them. */
function overlap(a: Shape, b: Shape): boolean {
  for (const shape of [a, b]) {
    for (let i = 0; i < shape.length; i++) {
      const p = shape[i];
      const q = shape[(i + 1) % shape.length];
      const span = (s: Shape) => {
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

type Spot = Pick<Placed, 'x' | 'y' | 'angle'>;

function toolShapes({ x, y, angle }: Spot): Shape[] {
  const a = (angle * Math.PI) / 180;
  return [TRAMPOLINE.mat, TRAMPOLINE.frame].map((part) =>
    part.map(([px, py]) => ({
      x: x + px * Math.cos(a) - py * Math.sin(a),
      y: y + px * Math.sin(a) + py * Math.cos(a),
    })),
  );
}

/** Upright box around a turned tool. */
export function toolBounds(spot: Spot) {
  const pts = toolShapes(spot).flat();
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  return { l: Math.min(...xs), t: Math.min(...ys), r: Math.max(...xs), b: Math.max(...ys) };
}

/** Slide a tool back inside the board edges, then snap it to the grid. */
export function snapInside(p: Point, angle: number): Point {
  const b = toolBounds({ x: 0, y: 0, angle });
  const fit = (n: number, lo: number, hi: number) =>
    Math.min(Math.floor(hi / GRID) * GRID, Math.max(Math.ceil(lo / GRID) * GRID, snap(n)));
  return {
    x: fit(p.x, -b.l, BOARD.width - b.r),
    y: fit(p.y, -b.t, BOARD.height - b.b),
  };
}

/** A tool may not sit on the ball, the basket, a shelf or another tool. */
export function canPlace(level: Level, others: readonly Placed[], tool: Placed): boolean {
  const { ball, basket } = level;
  const blocked: Shape[] = [
    box(ball.x - 24, 0, ball.x + 24, ball.y + BALL_RADIUS),
    box(basket.x - BASKET.halfWidth, basket.y + BASKET.top, basket.x + BASKET.halfWidth, basket.y + BASKET.bottom),
    ...level.shelves.map((s) =>
      box(s.x - s.width / 2, s.y - SHELF_THICKNESS / 2, s.x + s.width / 2, s.y + SHELF_THICKNESS / 2),
    ),
    ...others.filter((o) => o.id !== tool.id).flatMap(toolShapes),
  ];
  return !toolShapes(tool).some((part) => blocked.some((b) => overlap(part, b)));
}
