import { CORN, sizerShape, stoveShape, tapShape, bombShape, canTurn, copierShape, crateShape, magnetShape, beltShape, buttonShape, paneShape, ringShape, BALL_RADIUS, BALLOON_RADIUS, BASKET, BUCKET, fanShape, flapShape, GATE, IRON_RADIUS, leverShape, MARBLE_RADIUS, place, rowOf, SEESAW, seesawAngle, toolShapes, woodShape } from './shapes';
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

/**
 * Slide a tool back to the board, then snap it to the grid. A tool that turns may stick out over the sides and the top by half,
 * so its middle can always be grabbed. Balls and balloons stay inside.
 */
export function snapInside(p: Point, kind: ToolKind, angle: number, height: number = BOARD.height): Point {
  const b = toolBounds({ x: 0, y: 0, angle, kind });
  const out = canTurn(kind);
  const fit = (n: number, lo: number, hi: number) =>
    Math.min(Math.floor(hi / GRID) * GRID, Math.max(Math.ceil(lo / GRID) * GRID, snap(n)));
  return {
    x: fit(p.x, out ? 0 : -b.l, BOARD.width - (out ? 0 : b.r)),
    y: fit(p.y, out ? 0 : -b.t, height - b.b),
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
    basket.upside
      ? box(basket.x - BASKET.halfWidth, basket.y - BASKET.bottom, basket.x + BASKET.halfWidth, basket.y - BASKET.top)
      : box(basket.x - BASKET.halfWidth, basket.y + BASKET.top, basket.x + BASKET.halfWidth, basket.y + BASKET.bottom),
    ...level.wood.map(woodShape),
    ...(level.fans ?? []).map(fanShape),
    ...(level.buttons ?? []).map(buttonShape),
    ...(level.doors ?? []).map(woodShape), // also where one will appear
    ...(level.belts ?? []).map(beltShape),
    ...(level.panes ?? []).map(paneShape),
    ...(level.rings ?? []).map(ringShape),
    ...(level.magnets ?? []).map(magnetShape),
    ...(level.copiers ?? []).map(copierShape),
    ...(level.bombs ?? []).map(bombShape),
    ...(level.sizers ?? []).map(sizerShape),
    ...(level.taps ?? []).map(tapShape),
    ...(level.stoves ?? []).map(stoveShape),
    ...(level.crates ?? []).map(crateShape),
  ];
  for (const p of level.irons ?? []) {
    const r = p.small ? MARBLE_RADIUS : IRON_RADIUS;
    shapes.push(box(p.x - r, p.y - r - (p.resting ? 0 : 15), p.x + r, p.y + r));
  }
  for (const b of level.balloons ?? []) shapes.push(box(b.x - BALLOON_RADIUS, b.y - BALLOON_RADIUS, b.x + BALLOON_RADIUS, b.y + BALLOON_RADIUS));
  for (const l of level.levers ?? []) shapes.push(leverShape(l));
  for (const f of level.flaps ?? []) shapes.push(flapShape(f));
  for (const d of level.dominoes ?? []) {
    const row = rowOf(d);
    // One block from the first to the last, so nothing can be squeezed in between small gaps. Wide gaps stay open.
    row.forEach((t, i) => {
      const next = row[i + 1];
      const to = next && next.x - t.x < 40 ? next.x : t.x;
      shapes.push(box(t.x - t.width / 2, t.y - t.height / 2, to + t.width / 2, d.y));
    });
  }
  for (const m of level.marbles ?? []) shapes.push(box(m.x - MARBLE_RADIUS, m.y - MARBLE_RADIUS, m.x + MARBLE_RADIUS, m.y + MARBLE_RADIUS));
  for (const c of level.corn ?? []) shapes.push(box(c.x - CORN.small, c.y - CORN.small, c.x + CORN.small, c.y + CORN.small));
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

/**
 * The place itself when it is free, or else the first free one a single step up, down or to a side. So a tool slips into a gap that is hardly wider
 * than it is, without the finger having to find the one right row. When all are taken, the place as it was.
 */
export function slipIn(level: Level, others: readonly Placed[], tool: Placed): Placed {
  for (const [dx, dy] of [[0, 0], [0, -GRID], [0, GRID], [-GRID, 0], [GRID, 0]]) {
    const at = snapInside({ x: tool.x + dx, y: tool.y + dy }, tool.kind, tool.angle, level.height);
    const next = { ...tool, ...at };
    if (at.x === tool.x + dx && at.y === tool.y + dy && canPlace(level, others, next)) return next;
  }
  return tool;
}

/** Tools that do the same when they are upside down. A ball does the same however it is turned. */
const SAME_AFTER: Partial<Record<ToolKind, number>> = { plank: 180, belt: 180, copier: 180 };

/** Whether a tool lies where the lamp showed it: exactly there, there but turned wrongly, or not there. */
export function fits(spot: Spot, kind: ToolKind, placed: readonly Placed[]): 'yes' | 'turn' | 'no' {
  const near = placed.filter((p) => p.kind === kind && Math.hypot(p.x - spot.x, p.y - spot.y) < GRID * 1.5);
  const round = SAME_AFTER[kind] ?? 360;
  const off = (p: Placed) => (canTurn(kind) ? Math.abs((((p.angle - spot.angle) % round) + round * 1.5) % round - round / 2) : 0);
  if (near.some((p) => off(p) < 1 && Math.hypot(p.x - spot.x, p.y - spot.y) < 1)) return 'yes';
  return near.length > 0 && near.every((p) => off(p) > TURN * 2) ? 'turn' : 'no';
}
