import type { Body, Circle, Contact, Fixture, Polygon, World } from 'planck';

/** The closest two things may get, in metres, as Planck has it (`linearSlop`), and the thin skin it gives every polygon. */
const SLOP = 0.005;
const SKIN = 2 * SLOP;

type Point = { x: number; y: number };
/** What Planck keeps to itself. Not in its types, so `faster.test.ts` checks that it is still there. */
type Inner = {
  world: { m_stepComplete: boolean; m_bodyList: InnerBody | null; m_contactList: InnerContact | null; m_solver: { solveWorldTOI(step: unknown): void } };
};
type InnerBody = Body & { m_next: InnerBody | null; m_islandFlag: boolean; m_sweep: { alpha0: number; c0: Point; c: Point } };
type InnerContact = Contact & { m_next: InnerContact | null; m_toiFlag: boolean; m_islandFlag: boolean; m_toiCount: number; m_toi: number; m_fixtureA: Fixture; m_fixtureB: Fixture };

/** Each side of something that never moves, five numbers a side: its direction (x, y), how far out it is, and the corner where it starts (x, y). */
const walls = new WeakMap<Fixture, number[]>();
const EACH = 5;

function sidesOf(f: Fixture): number[] {
  let sides = walls.get(f);
  if (sides) return sides;
  sides = [];
  const { m_vertices: corners, m_normals: out } = f.getShape() as Polygon;
  const body = f.getBody();
  for (let i = 0; i < corners.length; i++) {
    const n = body.getWorldVector(out[i]);
    const p = body.getWorldPoint(corners[i]);
    sides.push(n.x, n.y, n.x * p.x + n.y * p.y, p.x, p.y);
  }
  walls.set(f, sides);
  return sides;
}

/** Planck acts when two things are three slops into each other, give or take a quarter of one. Further apart than this nothing happens. */
const near = (skins: number) => Math.max(SLOP, skins - 3 * SLOP) + SLOP / 2;

const sweepOf = (f: Fixture) => (f.getBody() as InnerBody).m_sweep;

/** Whether one straight line keeps a ball and a wall apart during the whole step: along a side of the wall, or across its nearest corner. */
function missesWall(ball: Fixture, wall: Fixture): boolean {
  const { c0: from, c: to } = sweepOf(ball);
  const gap = near(ball.getShape().getRadius() + SKIN);
  const sides = sidesOf(wall);
  let corner = 0;
  let least = Infinity;
  for (let i = 0; i < sides.length; i += EACH) {
    const x = sides[i];
    const y = sides[i + 1];
    const far = sides[i + 2] + gap;
    if (x * from.x + y * from.y > far && x * to.x + y * to.y > far) return true;
    const dx = to.x - sides[i + 3];
    const dy = to.y - sides[i + 4];
    if (dx * dx + dy * dy < least) {
      least = dx * dx + dy * dy;
      corner = i;
    }
  }
  const long = Math.sqrt(least);
  if (long <= gap) return false;
  const x = (to.x - sides[corner + 3]) / long;
  const y = (to.y - sides[corner + 4]) / long;
  let far = -Infinity;
  for (let i = 0; i < sides.length; i += EACH) far = Math.max(far, x * sides[i + 3] + y * sides[i + 4]);
  far += gap;
  return x * from.x + y * from.y > far && x * to.x + y * to.y > far;
}

/** The same for two balls, seen from one of them. */
function missesBall(one: Fixture, two: Fixture): boolean {
  const a = sweepOf(one);
  const b = sweepOf(two);
  const gap = near(one.getShape().getRadius() + two.getShape().getRadius());
  const x = a.c.x - b.c.x;
  const y = a.c.y - b.c.y;
  const long = Math.sqrt(x * x + y * y);
  return long > gap && ((a.c0.x - b.c0.x) * x + (a.c0.y - b.c0.y) * y) / long > gap;
}

/** Round, with its middle at the middle of its body. The round ends of a belt are not: they sit beside it. */
function isBall(f: Fixture): boolean {
  if (f.getType() !== 'circle') return false;
  const { m_p: middle } = f.getShape() as Circle;
  return middle.x === 0 && middle.y === 0;
}

/** True only when it is plain. False means: let Planck work it out. */
function misses(a: Fixture, b: Fixture): boolean {
  const roundA = isBall(a);
  const roundB = isBall(b);
  if (roundA && roundB) return missesBall(a, b);
  if (roundA) return b.getType() === 'polygon' && b.getBody().isStatic() && missesWall(a, b);
  return roundB && a.getType() === 'polygon' && a.getBody().isStatic() && missesWall(b, a);
}

/**
 * In every step Planck works out for each two things that are close when one would go through the other. In a heap of thirty balls that took half
 * of all the time, and nearly all of them just lie there. This writes down the plain answers ("not in this step") first, in the place where Planck
 * keeps its own. When a hit changes the way of something, Planck throws away what it knew about it, these answers too. So the result is the same to
 * the last digit: see `faster.test.ts`.
 */
export function skipPlainCases(of: World) {
  const world = of as unknown as Inner['world'];
  const solver = world.m_solver;
  const rest = solver.solveWorldTOI;
  solver.solveWorldTOI = function (step) {
    if (world.m_stepComplete) {
      // What Planck does itself at this point. It leaves it out when a step is not complete.
      for (let b = world.m_bodyList; b; b = b.m_next) {
        b.m_islandFlag = false;
        b.m_sweep.alpha0 = 0;
      }
      for (let c = world.m_contactList; c; c = c.m_next) {
        c.m_islandFlag = false;
        c.m_toiCount = 0;
        c.m_toi = 1;
        c.m_toiFlag = misses(c.m_fixtureA, c.m_fixtureB);
      }
      world.m_stepComplete = false;
    }
    rest.call(solver, step);
  };
}
