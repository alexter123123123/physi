import { Box, Circle, Polygon, Vec2, World, type Body, type Contact } from 'planck';

import { BALL_RADIUS, BASKET, SHELF_THICKNESS, TRAMPOLINE } from './shapes';
import { BOARD, type Level, type Placed, type SimEvent, type Surface } from './types';

/** The run always advances in this fixed step, so the same setup always gives the same result. */
export const STEP = 1 / 120;
const M = 1 / 100; // board units -> metres
const GRAVITY = 9.8;
const MAX_SECONDS = 12;
const STAR_REACH = BALL_RADIUS + 9;

const v = (x: number, y: number) => new Vec2(x * M, y * M);
const poly = (pts: readonly (readonly [number, number])[]) => new Polygon(pts.map(([x, y]) => v(x, y)));

export class Sim {
  readonly stars: boolean[];
  result: 'running' | 'win' | 'miss' = 'running';
  time = 0;

  private world = new World({ gravity: new Vec2(0, GRAVITY) });
  private body: Body;
  private events: SimEvent[] = [];
  private inBasketFor = 0;
  private stillFor = 0;
  private matHits = { x: 0, count: 0 };

  constructor(private level: Level, placed: readonly Placed[]) {
    this.stars = level.stars.map(() => false);

    this.solid('bench', BOARD.width / 2, BOARD.height + 20, 0, 0.35, [
      new Box(4, 0.2),
    ]);
    for (const s of level.shelves) {
      this.solid('wood', s.x, s.y, 0, 0.35, [new Box((s.width / 2) * M, (SHELF_THICKNESS / 2) * M)]);
    }
    this.solid('basket', level.basket.x, level.basket.y, 0, 0.12, BASKET.solids.map(poly));
    for (const p of placed) {
      this.solid('mat', p.x, p.y, p.angle, TRAMPOLINE.bounce, [poly(TRAMPOLINE.mat)]);
      this.solid('wood', p.x, p.y, p.angle, 0.2, [poly(TRAMPOLINE.frame)]);
    }

    this.body = this.world.createBody({
      type: 'dynamic',
      position: v(level.ball.x, level.ball.y),
      bullet: true,
    });
    this.body.createFixture({
      shape: new Circle(BALL_RADIUS * M),
      density: 1,
      friction: 0.4,
      restitution: 0, // each surface decides how bouncy it is
    });

    this.world.on('begin-contact', (c: Contact) => {
      const surface = (c.getFixtureA().getUserData() ?? c.getFixtureB().getUserData()) as Surface;
      const n = c.getWorldManifold(null)?.normal;
      const vel = this.body.getLinearVelocity();
      const speed = n ? Math.abs(vel.x * n.x + vel.y * n.y) : vel.length();
      this.events.push({ type: 'bounce', surface, speed });
      if (surface === 'bench') this.finish('miss');
      if (surface === 'mat') {
        // Bouncing on one spot goes nowhere. Three times is enough to see it; do not make the player wait.
        const { x } = this.ball;
        const samePlace = this.matHits.count > 0 && Math.abs(x - this.matHits.x) < 1;
        this.matHits = { x, count: samePlace ? this.matHits.count + 1 : 1 };
        if (this.matHits.count === 3) this.finish('miss');
      }
    });
  }

  get ball() {
    const p = this.body.getPosition();
    return { x: p.x / M, y: p.y / M, angle: this.body.getAngle() };
  }

  /** Advance one fixed step and return what happened during it. */
  step(): SimEvent[] {
    this.events = [];
    this.world.step(STEP, 8, 3);
    this.time += STEP;
    const { x, y } = this.ball;

    this.level.stars.forEach((s, i) => {
      if (!this.stars[i] && this.result === 'running' && Math.hypot(s.x - x, s.y - y) < STAR_REACH) {
        this.stars[i] = true;
        this.events.push({ type: 'star', index: i });
      }
    });

    if (this.result === 'running') {
      const bx = x - this.level.basket.x;
      const by = y - this.level.basket.y;
      const inside = Math.abs(bx) < BASKET.inside.halfWidth && by > BASKET.inside.top && by < BASKET.inside.bottom;
      this.inBasketFor = inside ? this.inBasketFor + STEP : 0;
      this.stillFor = this.body.getLinearVelocity().length() < 0.05 ? this.stillFor + STEP : 0;

      if (this.inBasketFor > 0.3) this.finish('win');
      else if (x < -BALL_RADIUS || x > BOARD.width + BALL_RADIUS || this.stillFor > 0.5 || this.time > MAX_SECONDS) {
        this.finish('miss');
      }
    }
    return this.events;
  }

  private finish(result: 'win' | 'miss') {
    if (this.result !== 'running') return;
    this.result = result;
    this.events.push({ type: result });
  }

  private solid(
    surface: Surface,
    x: number,
    y: number,
    degrees: number,
    restitution: number,
    shapes: (Box | Polygon)[],
  ) {
    const body = this.world.createBody({ position: v(x, y), angle: (degrees * Math.PI) / 180 });
    for (const shape of shapes) {
      body.createFixture({ shape, restitution, friction: 0.35, userData: surface });
    }
  }
}

/** Run a setup to the end without drawing anything. Used by the level checker and tests. */
export function simulate(level: Level, placed: readonly Placed[]) {
  const sim = new Sim(level, placed);
  while (sim.result === 'running') sim.step();
  return { result: sim.result, stars: sim.stars.filter(Boolean).length, time: sim.time };
}
