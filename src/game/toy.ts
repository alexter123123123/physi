import { Box, Circle, Polygon, RevoluteJoint, Vec2, World, type Body, type Shape } from 'planck';

import { HOME } from '../levels/home';
import { BALL_RADIUS, BASKET, IRON_RADIUS, SEESAW, seesawAngle, SHELF_THICKNESS } from './shapes';
import { BOARD, type Hit, type Point } from './types';

/**
 * The home screen is a small workshop that is always alive: the name of the game lies there as wooden blocks, a machine
 * throws a ball into the basket again and again, and the player can throw balls and blocks around.
 * Unlike a level it is not worked out ahead of time, because nobody knows what the player will do.
 */
export const LETTERS = ['P', 'H', 'Y', 'S', 'I'] as const;
export const BLOCK = 62;
const BLOCK_GAP = 5;
const SHELF = 356;
export const GUESTS = 6; // balls the player can have around at once

const STEP = 1 / 120;
const GRAVITY = 9.8;
const M = 1 / 100;
const FASTEST = 14; // m/s, for anything that is thrown by hand
const REACH = 30; // units around a finger in which a block is picked up instead of a new ball
const HOP = 2.6; // m/s, up
const REST = 1.6; // seconds between two throws of the machine
const v = (x: number, y: number) => new Vec2(x * M, y * M);
const rad = (deg: number) => (deg * Math.PI) / 180;
const poly = (pts: readonly (readonly [number, number])[]) => new Polygon(pts.map(([x, y]) => v(x, y)));
const box = (w: number, h: number, x = 0, y = 0) => new Box((w / 2) * M, (h / 2) * M, v(x, y), 0);

export type ToyEvent =
  | { type: 'hit'; what: 'letter' | 'ball' | 'iron'; speed: number; hit: Hit; /** A block or a thrown ball took part, not only the machine. */ byHand: boolean }
  | { type: 'score'; byHand: boolean };

type Piece = { body: Body; what: 'letter' | 'ball' | 'iron'; scale: number; /** What the scale goes to. */ size: number; age: number; caught: number; there: boolean };

/** Where each letter stands on the shelf. */
export const letterHome = (i: number, shelf: number): Point => ({
  x: BOARD.width / 2 + (i - (LETTERS.length - 1) / 2) * (BLOCK + BLOCK_GAP),
  y: shelf - SHELF_THICKNESS / 2 - BLOCK / 2,
});
export const shelfOf = (y: number) => ({ x: BOARD.width / 2, y, width: SHELF });

export class Toy {
  private world = new World({ gravity: new Vec2(0, GRAVITY) });
  private events: ToyEvent[] = [];
  private left = 0;
  readonly letters: Piece[];
  readonly guests: Piece[];
  private ball: Piece;
  private iron: Piece;
  private tipper: Body;
  private nextGuest = 0;
  /** Seconds since the machine was made ready. */
  private clock = 0;
  private state: 'ready' | 'running' | 'over' = 'ready';
  private held: { piece: Piece; x: number; y: number } | null = null;

  /** `sides` are the edges of the screen, `top` its upper edge. `calm` starts with everything in place. */
  constructor(private readonly shelf: number, sides: { left: number; right: number; top: number }, private readonly calm = false) {
    const still = (at: Point, shapes: Shape[], restitution = 0.2) => {
      const body = this.world.createBody({ position: v(at.x, at.y) });
      for (const shape of shapes) body.createFixture({ shape, friction: 0.5, restitution });
      return body;
    };
    const wide = sides.right - sides.left + 200;
    still({ x: BOARD.width / 2, y: BOARD.height + 20 }, [box(wide, 40)], 0.35);
    for (const x of [sides.left - 20, sides.right + 20]) still({ x, y: 0 }, [box(40, 4000)], 0.4);
    still(shelfOf(shelf), [box(SHELF, SHELF_THICKNESS)]);
    for (const w of HOME.wood) still(w, [box(w.width, SHELF_THICKNESS)]);
    still(HOME.basket, BASKET.solids.map(poly), 0.1);
    this.tipper = this.seesaw();

    this.letters = LETTERS.map((_, i) => {
      const at = letterHome(i, shelf);
      const body = this.world.createBody({ type: 'dynamic', position: v(at.x, calm ? at.y : sides.top - 60 - i * 80), angle: calm ? 0 : rad([-3, 4, -2, 5, -14][i]) });
      body.createFixture({ shape: box(BLOCK, BLOCK), density: 0.5, friction: 0.55, restitution: 0.18, filterCategoryBits: 2 });
      return this.piece(body, 'letter');
    });
    this.above = sides.top - 90;
    this.ball = this.piece(this.round(HOME.ball, BALL_RADIUS, 1, 0.45), 'ball');
    this.iron = this.piece(this.round(HOME.irons![0], IRON_RADIUS, 2, 0.15), 'iron');
    this.guests = Array.from({ length: GUESTS }, () => {
      const p = this.piece(this.round({ x: 0, y: -900 }, BALL_RADIUS, 1, 0.55), 'ball');
      this.takeAway(p);
      return p;
    });
    this.makeReady();

    this.world.on('begin-contact', (c) => {
      const [a, b] = [c.getFixtureA().getBody(), c.getFixtureB().getBody()];
      const [va, vb] = [a.getLinearVelocity(), b.getLinearVelocity()];
      const meeting = c.getWorldManifold(null);
      const n = meeting?.normal;
      if (!n) return;
      const speed = Math.abs((va.x - vb.x) * n.x + (va.y - vb.y) * n.y);
      if (speed < 0.7) return;
      const mover = va.length() > vb.length() ? a : b;
      const piece = this.pieces.find((p) => p.body === mover);
      if (!piece) return;
      const at = meeting.points[0];
      const p = mover.getPosition();
      const far = Math.hypot(p.x - at.x, p.y - at.y) || 1;
      this.events.push({
        type: 'hit', what: piece.what, speed, byHand: piece.what === 'letter' || this.guests.includes(piece),
        hit: { x: at.x / M, y: at.y / M, nx: (p.x - at.x) / far, ny: (p.y - at.y) / far },
      });
    });
  }

  private readonly above: number;

  private get pieces() {
    return [...this.letters, ...this.guests, this.ball, this.iron];
  }

  private piece(body: Body, what: Piece['what']): Piece {
    return { body, what, scale: 1, size: 1, age: 0, caught: 0, there: true };
  }

  private round(at: Point, r: number, density: number, restitution: number) {
    const body = this.world.createBody({ type: 'dynamic', position: v(at.x, at.y), bullet: true, angularDamping: 0.6 });
    body.createFixture({ shape: new Circle(r * M), density, friction: 0.4, restitution });
    return body;
  }

  private seesaw() {
    const s = HOME.seesaw!;
    const k = s.side === 'left' ? -1 : 1;
    const { arm, thickness, cup, rest, tip } = SEESAW;
    const body = this.world.createBody({ type: 'dynamic', position: v(s.x, s.y), angle: rad(seesawAngle(s)) });
    const add = (shape: Shape, density: number) => body.createFixture({ shape, density, friction: 0.5, restitution: 0.05 });
    add(box(arm * 2, thickness), 0.6);
    for (const end of [arm - 3, arm - cup.width]) add(box(6, cup.height, k * end, -thickness / 2 - cup.height / 2), 0.3);
    const [lo, hi] = s.side === 'left' ? [-rest, tip] : [-tip, rest];
    this.world.createJoint(new RevoluteJoint({
      bodyA: this.world.createBody({ position: v(s.x, s.y) }), bodyB: body, localAnchorA: new Vec2(0, 0), localAnchorB: new Vec2(0, 0),
      referenceAngle: 0, enableLimit: true, lowerAngle: rad(lo), upperAngle: rad(hi),
    }));
    return body;
  }

  private put(p: Piece, at: Point, angle = 0, pop = true) {
    p.body.setActive(true);
    p.body.setTransform(v(at.x, at.y), angle);
    p.body.setLinearVelocity(new Vec2(0, 0));
    p.body.setAngularVelocity(0);
    p.body.setAwake(true);
    p.scale = pop ? 0 : 1;
    p.size = 1;
    p.age = 0;
    p.caught = 0;
    p.there = true;
  }

  private takeAway(p: Piece) {
    p.body.setActive(false);
    p.there = false;
    p.scale = p.size = 0;
  }

  /** Puts the machine back as it was: the bowling ball on its nail and a new ball in the cup. */
  private makeReady() {
    this.clock = 0;
    this.state = 'ready';
    const s = HOME.seesaw!;
    this.tipper.setTransform(v(s.x, s.y), rad(seesawAngle(s)));
    this.tipper.setAngularVelocity(0);
    this.put(this.ball, HOME.ball);
    this.put(this.iron, HOME.irons![0]);
    this.iron.body.setGravityScale(0);
    this.iron.body.setStatic();
  }

  /** Which of the player's balls came last. */
  get latest() {
    return (this.nextGuest + GUESTS - 1) % GUESTS;
  }

  /** Which way is down, in m/s² to the right. It follows the way the phone is held. */
  lean = (x: number) => {
    this.world.setGravity(new Vec2(Math.max(-7, Math.min(7, x)), GRAVITY));
    for (const p of this.pieces) if (p.there) p.body.setAwake(true);
  };

  /** A finger goes down: it takes the block under it, or brings a new ball. */
  grab(at: Point) {
    const near = this.letters
      .map((p) => ({ p, far: Math.hypot(p.body.getPosition().x / M - at.x, p.body.getPosition().y / M - at.y) }))
      .filter((q) => q.far < BLOCK / 2 + REACH - 18)
      .sort((a, b) => a.far - b.far)[0];
    let piece = near?.p;
    if (!piece) {
      piece = this.guests[this.nextGuest];
      this.nextGuest = (this.nextGuest + 1) % GUESTS;
      this.put(piece, at);
    }
    this.held = { piece, ...at };
    return near ? 'letter' : 'ball';
  }

  drag(at: Point) {
    if (this.held) Object.assign(this.held, at);
  }

  /** Lets go with the speed of the finger, in units a second. */
  release(vx: number, vy: number) {
    if (!this.held) return;
    const { body } = this.held.piece;
    const speed = Math.hypot(vx, vy) * M;
    const k = M * Math.min(1, FASTEST / (speed || 1));
    body.setLinearVelocity(new Vec2(vx * k, vy * k));
    if (this.held.piece.what === 'letter') body.setAngularVelocity(vx * k * 0.8);
    this.held.piece.age = 0;
    this.held = null;
  }

  /** Moves everything on by some seconds and tells what happened. */
  run(seconds: number): ToyEvent[] {
    this.events = [];
    this.left = Math.min(this.left + seconds, 0.05);
    while (this.left >= STEP) {
      this.left -= STEP;
      this.step();
    }
    return this.events;
  }

  private step() {
    if (this.held) {
      const { piece: { body }, x, y } = this.held;
      const p = body.getPosition();
      const pull = new Vec2((x * M - p.x) * 28, (y * M - p.y) * 28);
      if (pull.length() > 18) pull.mul(18 / pull.length());
      body.setAwake(true);
      body.setLinearVelocity(pull);
      body.setAngularVelocity(body.getAngularVelocity() * 0.9);
    }
    this.world.step(STEP, 8, 3);
    this.machine();
    for (const p of this.pieces) {
      p.scale += (p.size - p.scale) * 0.12;
      if (!p.there || this.held?.piece === p) continue;
      p.age += STEP;
      if (p.what === 'letter') this.mind(p);
    }
    for (const p of this.guests) {
      if (!p.there || this.held?.piece === p) continue;
      if (this.inBasket(p) > 0.25) {
        this.events.push({ type: 'score', byHand: true });
        p.size = 0;
        p.caught = -9;
      }
      if (p.age > 8) p.size = 0;
      if (p.size === 0 && p.scale < 0.04) this.takeAway(p);
    }
  }

  /** How long a ball has been lying in the basket. */
  private inBasket(p: Piece) {
    const at = p.body.getPosition();
    const [x, y] = [at.x / M - HOME.basket.x, at.y / M - HOME.basket.y];
    const { halfWidth, top, bottom } = BASKET.inside;
    p.caught = Math.abs(x) < halfWidth && y > top && y < bottom ? p.caught + STEP : Math.min(p.caught, 0);
    return p.caught;
  }

  private machine() {
    this.clock += STEP;
    if (this.state === 'ready') {
      if (this.clock > REST && !this.calm) {
        this.state = 'running';
        this.clock = 0;
        this.iron.body.setDynamic();
        this.iron.body.setGravityScale(1);
        this.iron.body.setAwake(true);
      }
      return;
    }
    if (this.state === 'running') {
      const caught = this.inBasket(this.ball) > 0.25;
      if (caught) this.events.push({ type: 'score', byHand: false });
      if (!caught && this.clock < 6) return;
      this.state = 'over';
      this.clock = 0;
      return;
    }
    if (this.clock > 0.9) this.ball.size = this.iron.size = 0;
    if (this.clock > 1.4) this.makeReady();
  }

  /** A letter that lies wrong hops back into place. One that went far away comes back from above. */
  private mind(p: Piece) {
    const i = this.letters.indexOf(p);
    const home = letterHome(i, this.shelf);
    const at = p.body.getPosition();
    const turn = Math.atan2(Math.sin(p.body.getAngle()), Math.cos(p.body.getAngle()));
    const aside = home.x - at.x / M;
    if (Math.abs(aside) < 9 && Math.abs(at.y / M - home.y) < 6 && Math.abs(turn) < 0.2) p.age = 0;
    if (p.age > 1 && Math.abs(aside) < BLOCK && Math.abs(at.y / M - home.y) < 16 && p.body.getLinearVelocity().length() < 0.1) {
      const air = (2 * HOP) / GRAVITY;
      p.body.setLinearVelocity(new Vec2((aside * M) / air, -HOP));
      p.body.setAngularVelocity(-turn / air);
      this.meets(p, false);
      p.age = -air;
    }
    if (p.age > 0.05) this.meets(p, true);
    if (p.age > 3.2) p.size = 0;
    if (p.size || p.scale > 0.04) return;
    // The place must be free first, or the blocks would pile up.
    this.put(p, { x: home.x, y: this.above }, 0, false);
  }

  /** Whether a letter bumps into the others. It does not while it hops, or it could never turn between them. */
  private meets(p: Piece, others: boolean) {
    const f = p.body.getFixtureList()!;
    if ((f.getFilterMaskBits() === 0xffff) !== others) f.setFilterData({ groupIndex: 0, categoryBits: 2, maskBits: others ? 0xffff : 0xffff - 2 });
  }

  /** x, y, angle and size of every letter, then of every thrown ball, then of the machine's ball and bowling ball. Last the tilt. */
  write(): number[] {
    const out: number[] = [];
    for (const p of this.pieces) {
      const at = p.body.getPosition();
      out.push(at.x / M, at.y / M, p.body.getAngle(), p.there ? p.scale : 0);
    }
    out.push((this.tipper.getAngle() * 180) / Math.PI);
    return out;
  }
}
