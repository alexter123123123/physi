import { BALL_RADIUS, BASKET, SHELF_THICKNESS, TRAMPOLINE } from './shapes';
import { BOARD, type Level, type Placed, type Point } from './types';

/** Tools snap to this grid. It is half of one small square on the drafting paper. */
export const GRID = 10;

export const snap = (n: number) => Math.round(n / GRID) * GRID;

type Rect = { l: number; t: number; r: number; b: number };

const overlaps = (a: Rect, b: Rect) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;

/** Upright box around a tilted trampoline. */
export function toolBounds({ x, y, angle }: Pick<Placed, 'x' | 'y' | 'angle'>): Rect {
  const a = (angle * Math.PI) / 180;
  const pts = [...TRAMPOLINE.mat, ...TRAMPOLINE.frame].map(([px, py]) => ({
    x: x + px * Math.cos(a) - py * Math.sin(a),
    y: y + px * Math.sin(a) + py * Math.cos(a),
  }));
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  return { l: Math.min(...xs), t: Math.min(...ys), r: Math.max(...xs), b: Math.max(...ys) };
}

/** Slide a tool back inside the board edges, then snap it to the grid. */
export function snapInside(p: Point, angle: number): Point {
  const box = toolBounds({ x: 0, y: 0, angle });
  const fit = (n: number, lo: number, hi: number) =>
    Math.min(Math.floor(hi / GRID) * GRID, Math.max(Math.ceil(lo / GRID) * GRID, snap(n)));
  return {
    x: fit(p.x, -box.l, BOARD.width - box.r),
    y: fit(p.y, -box.t, BOARD.height - box.b),
  };
}

/** A tool may not sit on the ball, the basket, a shelf or another tool. */
export function canPlace(level: Level, others: readonly Placed[], tool: Placed): boolean {
  const box = toolBounds(tool);
  const { ball, basket } = level;
  const blocked: Rect[] = [
    { l: ball.x - 24, t: 0, r: ball.x + 24, b: ball.y + BALL_RADIUS },
    { l: basket.x - BASKET.halfWidth, t: basket.y + BASKET.top, r: basket.x + BASKET.halfWidth, b: basket.y + BASKET.bottom },
    ...level.shelves.map((s) => ({
      l: s.x - s.width / 2, t: s.y - SHELF_THICKNESS / 2, r: s.x + s.width / 2, b: s.y + SHELF_THICKNESS / 2,
    })),
    ...others.filter((o) => o.id !== tool.id).map(toolBounds),
  ];
  return !blocked.some((r) => overlaps(box, r));
}
