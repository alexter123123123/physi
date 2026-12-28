import { Box, Circle, Polygon, PrismaticJoint, RevoluteJoint, Vec2, World, type Body, type Contact, type Fixture, type Shape } from 'planck';

import {
  airLanes, BALL_RADIUS, BALLOON_RADIUS, BASKET, BELT, BUCKET, BUTTON, facing, FAN, FLAP_THICKNESS, flapAngle, GATE, GLASS_THICKNESS, IRON_RADIUS, LEVER,
  MARBLE_RADIUS, PLANK, RING, ringsOf, rowOf, SEESAW, seesawAngle, SHELF_THICKNESS, TRAMPOLINE, windbreaks,
} from './shapes';
import { BOARD, levelHeight, type Belt, type Button, type Flap, type Hit, type Hoist, type Level, type Lever, type Placed, type SimEvent, type Spot, type Surface, type Wood } from './types';

/**
 * The run always advances in fixed steps, so the same setup always gives the same result.
 * Machines with many parts use longer steps: at 240 a second an iPhone cannot keep up with them (see docs/6-tech.md).
 */
export const stepsPerSecond = (level: Level) => (level.marbles || level.dominoes ? 120 : 240);
const M = 1 / 100; // board units -> metres
const GRAVITY = 9.8;
const MAX_SECONDS = 12;
const MAX_SECONDS_CHAIN = 25;
const STAR_REACH = BALL_RADIUS + 9;

/** Air: speed at the fan in m/s, and how firmly it takes hold of a ball. */
const AIR = { speed: 11, grip: 0.24 };

/** Heavy enough to throw the ball, light enough that a seesaw throw peaks smoothly part-way along the arm. */
const IRON_DENSITY = 2;

/** The bucket holds still under anything lighter than this, in newtons. The bowling ball weighs 3, the basketball 0.7. */
const BUCKET_HOLDS = 1.6;

/** A balloon rises steadily at 1.5 m/s and pushes with 2 newtons when something is in its way: enough for the basketball, too little for iron. */
const BALLOON = { density: 0.55, lift: 2.5, drag: 16 };

/** Glass breaks from this much momentum: under the bowling ball after a fall of 10 units, under the basketball only when it is really fast, at `HOT`. */
const GLASS_HOLDS = 0.44;

/** A teleport keeps the speed, within these limits in m/s. The upper one makes endless falling end in the same speed every time. */
const WARP = { least: 1.2, most: 9.5 };

/**
 * The first landing on a trampoline throws the bowling ball up at least this fast, in m/s. After a very short fall it would
 * only tremble, and that looks as if a trampoline did nothing to it.
 */
const SPRING = { least: 2.7, from: 0.5 };

const v = (x: number, y: number) => new Vec2(x * M, y * M);
const rad = (deg: number) => (deg * Math.PI) / 180;
const poly = (pts: readonly (readonly [number, number])[]) => new Polygon(pts.map(([x, y]) => v(x, y)));
const box = (w: number, h: number, x = 0, y = 0) => new Box((w / 2) * M, (h / 2) * M, v(x, y), 0);

/** The point where something was hit, and the direction from there to its middle. */
function spotOf(meeting: ReturnType<Contact['getWorldManifold']>, body: Body): Hit {
  const p = body.getPosition();
  const at = meeting?.points[0] ?? p;
  const far = Math.hypot(p.x - at.x, p.y - at.y) || 1;
  return { x: at.x / M, y: at.y / M, nx: (p.x - at.x) / far, ny: (p.y - at.y) / far };
}

export class Sim {
  readonly stars: boolean[];
  result: 'running' | 'win' | 'miss' = 'running';
  time = 0;

  private world = new World({ gravity: new Vec2(0, GRAVITY) });
  private body: Body;
  /** Iron balls, single marbles and balloons: the scene's and the player's. */
  private irons: { id: string; body: Body }[] = [];
  private boards: Body[] = [];
  private tipper: Body | null = null;
  private tiles: Body[] = [];
  private beads: Body[] = [];
  private buckets: { body: Body; joint: PrismaticJoint; gate: Body; gateY: number }[] = [];
  /** Everything that can move, with where it began. Used to see how far the chain has got. */
  private pieces: { body: Body; x: number; y: number; angle: number; moved: boolean; at?: { x: number; y: number } }[] = [];
  private buttons: { body: Body; cap: Fixture; pressed: number }[] = [];
  private doors: { body: Body; button: number; w: number; h: number; waits: boolean }[] = [];
  private belts = new Map<Body, { speed: number; button?: number }>();
  private riding = new Set<Body>();
  private panes: { body: Body; broken: number }[] = [];
  private rings: Spot[];
  private lead: Body | null = null;
  private readonly dt: number;
  private readonly floor: number;
  private winds: { fan: Spot; lanes: number[] }[];
  private events: SimEvent[] = [];
  /** Bowling balls that have been on a trampoline, and the push the last step still owes them. */
  private sprung = new Set<Body>();
  private springs: { body: Body; x: number; y: number }[] = [];
  private inBasketFor = 0;
  private stillFor = 0;
  /** Only with belts: the last time anything got somewhere. A ball can turn against a wall forever. */
  private last = 0;
  private warps = 0;
  private matHits = { x: 0, count: 0 };

  constructor(private level: Level, placed: readonly Placed[]) {
    this.dt = 1 / stepsPerSecond(level);
    this.floor = levelHeight(level);
    this.stars = level.stars.map(() => false);

    this.solid('bench', { x: BOARD.width / 2, y: this.floor + 20, angle: 0 }, 0.35, [box(800, 40)]);
    for (const w of level.wood) {
      this.solid('wood', { x: w.x, y: w.y, angle: w.angle ?? 0 }, 0.3, [box(w.width, w.height ?? SHELF_THICKNESS)]);
    }
    this.solid('basket', { ...level.basket, angle: 0 }, 0.12, BASKET.solids.map(poly));

    const fans = [...(level.fans ?? [])];
    for (const p of placed) {
      if (p.kind === 'trampoline') {
        this.solid('mat', p, TRAMPOLINE.bounce, [poly(TRAMPOLINE.mat)]);
        this.solid('wood', p, 0.2, [poly(TRAMPOLINE.frame)]);
      } else if (p.kind === 'plank') {
        this.solid('wood', p, 0.2, [box(PLANK.length, PLANK.thickness)]);
      } else if (p.kind === 'belt') {
        this.belt({ ...p, width: BELT.tool });
      } else if (p.kind === 'ring') {
        continue; // with the scene's, below
      } else if (p.kind === 'fan') {
        fans.push(p);
      } else if (p.kind === 'balloon') {
        this.irons.push({ id: p.id, body: this.balloon(p.x, p.y) });
      } else {
        this.irons.push({ id: p.id, body: this.round(p, IRON_RADIUS, IRON_DENSITY, 0.15, 'iron') });
      }
    }
    level.irons?.forEach((p, i) => this.irons.push({ id: `iron-${i}`, body: p.small ? this.marble(p.x, p.y) : this.round(p, IRON_RADIUS, IRON_DENSITY, 0.15, 'iron') }));
    level.balloons?.forEach((p, i) => this.irons.push({ id: `balloon-${i}`, body: this.balloon(p.x, p.y) }));
    for (const row of level.dominoes ?? []) for (const t of rowOf(row)) this.tiles.push(this.domino(t));
    for (const l of level.levers ?? []) this.boards.push(this.lever(l));
    for (const f of level.flaps ?? []) this.boards.push(this.flap(f));
    for (const p of level.marbles ?? []) this.beads.push(this.marble(p.x, p.y));
    for (const h of level.hoists ?? []) this.buckets.push(this.buildHoist(h));
    for (const f of fans) this.solid('wood', f, 0.2, [box(FAN.depth, FAN.height)]);
    for (const b of level.buttons ?? []) this.buttons.push(this.button(b));
    for (const d of level.doors ?? []) {
      const body = this.solid('wood', { x: d.x, y: d.y, angle: d.angle ?? 0 }, 0.2, [box(d.width, d.height ?? SHELF_THICKNESS)]);
      if (d.color === 'green') body.setActive(false);
      this.doors.push({ body, button: d.button, w: d.width, h: d.height ?? SHELF_THICKNESS, waits: false });
    }
    for (const b of level.belts ?? []) this.belt(b);
    for (const p of level.panes ?? []) this.panes.push({ body: this.pane(p), broken: 0 });
    this.rings = ringsOf(level, placed);
    for (const r of this.rings) this.solid('wood', r, 0.1, this.rim());
    const stops = windbreaks(level, placed);
    this.winds = fans.map((fan) => ({ fan, lanes: airLanes(fan, stops) }));

    if (level.seesaw) this.tipper = this.buildSeesaw(level.seesaw);
    this.body = this.round(level.ball, BALL_RADIUS, 1, 0, 'ball'); // each surface decides how bouncy it is

    for (const body of [...this.irons.map((q) => q.body), ...this.tiles, ...this.buckets.map((q) => q.body), ...(this.tipper ? [this.tipper] : []), ...this.boards, ...this.beads, this.body]) {
      const p = body.getPosition();
      this.pieces.push({ body, x: p.x, y: p.y, angle: body.getAngle(), moved: false });
    }

    this.world.on('begin-contact', (c: Contact) => this.touch(c));
    if (this.panes.length || this.belts.size) this.world.on('pre-solve', (c: Contact) => this.meet(c));
  }

  get ball() {
    return this.where(this.body);
  }

  /** Where the loose iron balls are now, by tool id. */
  get loose() {
    return this.irons.map(({ id, body }) => ({ id, ...this.where(body) }));
  }

  /** The seesaw's tilt in degrees, or null when the level has none. */
  get tilt() {
    return this.tipper && (this.tipper.getAngle() * 180) / Math.PI;
  }

  /** Levers first, then flaps: how far each is turned, in radians. */
  get turned() {
    return this.boards.map((b) => b.getAngle());
  }

  get dominoes() {
    return this.tiles.map((b) => this.where(b));
  }

  get marbles() {
    return this.beads.map((b) => this.where(b));
  }

  /** How far each bucket has sunk, which is how far its gate has risen. */
  get sunk() {
    return this.buckets.map((q) => q.joint.getJointTranslation() / M);
  }

  /** How long ago each button was pressed, in seconds. 0 when it was not. */
  get pressed() {
    return this.buttons.map((b) => b.pressed);
  }

  /** Which of the switched boards are there now. */
  get standing() {
    return this.doors.map((d) => d.body.isActive());
  }

  /** How long ago each pane of glass broke, in seconds. 0 when it is whole. */
  get broken() {
    return this.panes.map((p) => p.broken);
  }

  /** Where the action is: the part that was set off last. Once the basketball moves, always the basketball. */
  get focus() {
    if (!this.lead) return null;
    if (this.beads.includes(this.lead)) {
      const out = this.beads.map((b) => this.where(b)).filter((p) => p.x > 0 && p.x < BOARD.width);
      if (out.length) return { x: out.reduce((n, p) => n + p.x, 0) / out.length, y: out.reduce((n, p) => n + p.y, 0) / out.length };
    }
    const { x, y } = this.where(this.lead);
    return { x, y };
  }

  /** The first part, from the top, that was never set off: where the player should look after a miss. Null when all were. */
  get stoppedAt(): { x: number; y: number } | null {
    const idle = this.pieces.filter((p) => !p.moved).sort((a, b) => a.y - b.y)[0];
    return idle ? { x: idle.x / M, y: idle.y / M } : null;
  }

  /** How many separate parts the chain has set off so far. */
  get reached() {
    return this.pieces.filter((p) => p.moved).length;
  }

  /** How many separate parts the chain has. */
  get links() {
    return this.pieces.length;
  }

  /** Advance one fixed step and return what happened during it. */
  step(): SimEvent[] {
    this.events = [];
    this.follow();
    this.blow();
    for (const { joint, gate, body, gateY } of this.buckets) {
      // The rope: the gate always rises exactly as far as the bucket has sunk.
      const want = gateY * M - joint.getJointTranslation() - body.getLinearVelocity().y * this.dt;
      gate.setLinearVelocity(new Vec2(0, (want - gate.getPosition().y) / this.dt));
    }
    this.world.step(this.dt, 8, 3);
    this.spring();
    this.warp();
    this.time += this.dt;
    for (const p of this.pieces) {
      if (p.moved) continue;
      const at = p.body.getPosition();
      if (Math.hypot(at.x - p.x, at.y - p.y) < 0.05 && Math.abs(p.body.getAngle() - p.angle) < 0.15) continue;
      p.moved = true;
      if (this.lead !== this.body) this.lead = p.body;
    }
    if (this.belts.size) for (const p of this.pieces) {
      const at = p.body.getPosition();
      if (p.at && Math.hypot(at.x - p.at.x, at.y - p.at.y) < 0.06) continue;
      p.at = { x: at.x, y: at.y };
      if (Math.abs(at.x - 1.95) < 2.2) this.last = this.time;
    }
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
      this.inBasketFor = inside ? this.inBasketFor + this.dt : 0;
      this.stillFor = this.allStill() ? this.stillFor + this.dt : 0;

      if (this.inBasketFor > 0.3) this.finish('win');
      else if (x < -BALL_RADIUS || x > BOARD.width + BALL_RADIUS || this.stillFor > 0.5 || (this.belts.size && this.time - this.last > 1.2) || this.warps > 24 || this.time > (this.tiles.length || this.beads.length || this.doors.length ? MAX_SECONDS_CHAIN : MAX_SECONDS)) {
        this.finish('miss');
      }
    }
    return this.events;
  }

  private where(body: Body) {
    const p = body.getPosition();
    return { x: p.x / M, y: p.y / M, angle: body.getAngle() };
  }

  /** Nothing is moving, or can still move, that could reach the ball. */
  private allStill() {
    const still = (b: Body) => b.getLinearVelocity().length() < 0.05 && Math.abs(b.getAngularVelocity()) < 0.1;
    const gone = (b: Body) => b.getPosition().x < -0.3 || b.getPosition().x > BOARD.width * M + 0.3 || b.getPosition().y < -0.6;
    const settled = (b: Body) => gone(b) || (b.getLinearVelocity().length() < 0.12 && Math.abs(b.getAngularVelocity()) < 1.5);
    if (![...this.tiles, ...this.beads].every(settled) || !this.buckets.every((q) => still(q.body))) return false;
    if (!this.boards.every(still)) return false;
    return (
      still(this.body) &&
      this.irons.every(({ body }) => still(body) || gone(body)) &&
      (!this.tipper || still(this.tipper))
    );
  }

  /** Moving air pulls a ball towards its own speed. The same push hardly moves something heavy. */
  private blow() {
    for (const { fan, lanes } of this.winds) {
      const c = Math.cos(rad(fan.angle));
      const s = Math.sin(rad(fan.angle));
      const bodies = [{ b: this.body, r: BALL_RADIUS }, ...this.irons.map(({ body }) => ({ b: body, r: IRON_RADIUS }))];
      for (const { b, r } of bodies) {
        const p = this.where(b);
        const along = (p.x - fan.x) * c + (p.y - fan.y) * s - FAN.depth / 2;
        const across = -(p.x - fan.x) * s + (p.y - fan.y) * c;
        if (along < 0) continue;
        const hit = lanes.filter((reach, i) => along < reach && Math.abs(FAN.lanes[i] - across) < r).length;
        if (!hit) continue;
        const vel = b.getLinearVelocity();
        const air = AIR.speed * (1 - (0.75 * along) / FAN.reach);
        const push = (AIR.grip * hit * (air - (vel.x * c + vel.y * s))) / 3;
        const steady = (-0.3 * AIR.grip * hit * (-vel.x * s + vel.y * c)) / 3;
        b.applyForceToCenter(new Vec2(push * c - steady * s, push * s + steady * c), true);
      }
    }
  }

  /** What a press or a crash changes, done between two steps because nothing may be removed during one. */
  private follow() {
    for (const [i, b] of this.buttons.entries()) {
      if (!b.pressed) continue;
      if (b.pressed === this.dt) {
        b.body.destroyFixture(b.cap);
        for (const d of this.doors) {
          if (d.button !== i) continue;
          if (d.body.isActive()) d.body.setActive(false);
          else d.waits = true;
        }
        for (const belt of this.belts.values()) if (belt.button === i) belt.speed *= -1;
        for (const p of this.pieces) p.body.setAwake(true);
      }
      b.pressed += this.dt;
    }
    // A board only appears where nothing is in the way. Otherwise it waits a moment.
    for (const d of this.doors) {
      if (!d.waits || this.pieces.some(({ body }) => {
        const p = d.body.getLocalPoint(body.getPosition());
        return Math.hypot(Math.max(0, Math.abs(p.x) - (d.w / 2) * M), Math.max(0, Math.abs(p.y) - (d.h / 2) * M)) < (IRON_RADIUS + 2) * M;
      })) continue;
      d.waits = false;
      d.body.setActive(true);
    }
    for (const p of this.panes) {
      if (!p.broken) continue;
      if (p.broken === this.dt) {
        p.body.setActive(false);
        for (const q of this.pieces) q.body.setAwake(true);
      }
      p.broken += this.dt;
    }
    // A ball that lies on a belt soon stops spinning and moves along with it.
    for (const b of this.riding) b.setAngularVelocity(b.getAngularVelocity() * (1 - 14 * this.dt));
    this.riding.clear();
  }

  /** The least a trampoline gives back to a bowling ball. */
  private spring() {
    for (const { body, x, y } of this.springs) {
      const vel = body.getLinearVelocity();
      const more = SPRING.least - (vel.x * x + vel.y * y);
      if (more > 0) body.setLinearVelocity(new Vec2(vel.x + x * more, vel.y + y * more));
    }
    this.springs.length = 0;
  }

  /** In at one teleport, out at the other, straight ahead and just as fast. */
  private warp() {
    if (this.rings.length < 2) return;
    for (const { body } of this.pieces) {
      if (this.boards.includes(body) || this.tiles.includes(body) || body === this.tipper || this.buckets.some((q) => q.body === body)) continue;
      const r = (body.getFixtureList()!.getShape() as Circle).getRadius() / M;
      const { x, y } = this.where(body);
      const vel = body.getLinearVelocity();
      for (const [i, ring] of this.rings.entries()) {
        const other = this.rings[i ^ 1];
        if (!other) continue;
        const n = facing(ring);
        const ahead = (x - ring.x) * n.x + (y - ring.y) * n.y - RING.height / 2;
        const towards = -(vel.x * n.x + vel.y * n.y);
        if (ahead < 0 || ahead > r + 4 || towards < 0.12) continue;
        // Where it would go through, if nothing stopped it: something that comes in at a slant counts too.
        const aside = (x - ring.x) * n.y - (y - ring.y) * n.x;
        const drift = ((vel.x * n.y - vel.y * n.x) / towards) * ahead;
        if (Math.abs(aside) > RING.width / 2 + 6 || Math.abs(aside + drift) > RING.opening / 2) continue;
        const speed = Math.min(WARP.most, Math.max(WARP.least, vel.length()));
        const out = facing(other);
        const far = RING.height / 2 + r + 2;
        body.setPosition(v(other.x + out.x * far, other.y + out.y * far));
        body.setLinearVelocity(new Vec2(out.x * speed, out.y * speed));
        body.setAwake(true);
        this.events.push({ type: 'warp' });
        this.warps++;
        break;
      }
    }
  }

  /** Just before two things push each other: belts pull along, and glass gives way. */
  private meet(c: Contact) {
    const a = c.getFixtureA().getBody();
    const b = c.getFixtureB().getBody();
    const n = c.getWorldManifold(null)?.normal;
    if (!n) return;
    for (const [belt, other, k] of [[a, b, 1], [b, a, -1]] as const) {
      const run = this.belts.get(belt);
      if (run) {
        // The surface goes round clockwise, so it runs one way on top and the other way underneath.
        const s = { x: -n.y * k * run.speed, y: n.x * k * run.speed };
        c.setTangentSpeed((s.x * n.y - s.y * n.x) * k);
        this.riding.add(other);
      }
      const pane = this.panes.find((p) => p.body === belt);
      if (!pane) continue;
      const vel = other.getLinearVelocity();
      if (!pane.broken && Math.abs(vel.x * n.x + vel.y * n.y) * other.getMass() > GLASS_HOLDS) {
        pane.broken = this.dt;
        this.events.push({ type: 'smash', index: this.panes.indexOf(pane) });
      }
      if (pane.broken) c.setEnabled(false);
    }
  }

  private touch(c: Contact) {
    const a = c.getFixtureA();
    const b = c.getFixtureB();
    for (const [i, q] of this.buttons.entries()) {
      if (q.pressed || (a !== q.cap && b !== q.cap)) continue;
      q.pressed = this.dt;
      this.events.push({ type: 'press', index: i });
    }
    const names = [a.getUserData(), b.getUserData()] as (Surface | 'ball' | 'domino' | 'marble' | 'balloon')[];
    const meeting = c.getWorldManifold(null);
    const n = meeting?.normal;
    const va = a.getBody().getLinearVelocity();
    const vb = b.getBody().getLinearVelocity();
    const dx = va.x - vb.x;
    const dy = va.y - vb.y;
    const speed = n ? Math.abs(dx * n.x + dy * n.y) : Math.hypot(dx, dy);
    if (!names.includes('ball')) {
      if (names.includes('balloon')) return;
      if (names.includes('marble') || names.includes('domino')) this.events.push({ type: 'tick', speed });
      else if (names.includes('mat') && names.includes('iron')) {
        const body = (names[0] === 'iron' ? a : b).getBody();
        const hit = spotOf(meeting, body);
        this.events.push({ type: 'spring', speed, hit });
        if (speed > SPRING.from && !this.sprung.has(body)) this.springs.push({ body, x: hit.nx, y: hit.ny });
        this.sprung.add(body);
      } else this.events.push({ type: 'clank', speed, hit: spotOf(meeting, va.length() > vb.length() ? a.getBody() : b.getBody()) });
      return;
    }
    const other = names[names[0] === 'ball' ? 1 : 0];
    if (other === 'balloon') return;
    if (other === 'marble' || other === 'domino') {
      this.events.push({ type: 'tick', speed });
      return;
    }
    const surface = other as Surface;
    this.events.push({ type: 'bounce', surface, speed, hit: spotOf(meeting, this.body) });
    if (surface === 'bench') this.finish('miss');
    if (surface === 'mat') {
      // Bouncing on one spot goes nowhere. Three times is enough to see it; do not make the player wait.
      const { x } = this.ball;
      const samePlace = this.matHits.count > 0 && Math.abs(x - this.matHits.x) < 1;
      this.matHits = { x, count: samePlace ? this.matHits.count + 1 : 1 };
      if (this.matHits.count === 3) this.finish('miss');
    }
  }

  private finish(result: 'win' | 'miss') {
    if (this.result !== 'running') return;
    this.result = result;
    this.events.push({ type: result });
  }

  private solid(surface: Surface, at: Spot, restitution: number, shapes: Shape[]) {
    const body = this.world.createBody({ position: v(at.x, at.y), angle: rad(at.angle) });
    for (const shape of shapes) body.createFixture({ shape, restitution, friction: 0.35, userData: surface });
    return body;
  }

  private button(at: Button) {
    const { width, base, cap } = BUTTON;
    const body = this.solid('wood', at, 0.1, [box(width, base)]);
    return { body, cap: body.createFixture({ shape: box(cap.width, cap.height, 0, -(base + cap.height) / 2), restitution: 0.25, friction: 0.35, userData: 'wood' }), pressed: 0 };
  }

  private belt({ x, y, width, angle = 0, left, button }: Belt) {
    const body = this.world.createBody({ position: v(x, y), angle: rad(angle) });
    const r = BELT.thickness / 2;
    const shapes = [box(width - 2 * r, 2 * r), new Circle(v(r - width / 2, 0), r * M), new Circle(v(width / 2 - r, 0), r * M)];
    for (const shape of shapes) body.createFixture({ shape, restitution: 0.1, friction: 0.9, userData: 'belt' });
    this.belts.set(body, { speed: left ? -BELT.speed : BELT.speed, button });
  }

  private pane({ x, y, width, height = GLASS_THICKNESS, angle = 0 }: Wood) {
    return this.solid('glass', { x, y, angle }, 0.25, [box(width, height)]);
  }

  /** The solid parts of a teleport. Its opening has only a floor. */
  private rim() {
    const { width, height, opening } = RING;
    const side = (width - opening) / 2;
    return [box(side, height, -(width - side) / 2), box(side, height, (width - side) / 2), box(width, 4, 0, height / 2 - 2)];
  }

  private round(at: { x: number; y: number }, radius: number, density: number, restitution: number, userData: Surface | 'ball') {
    const body = this.world.createBody({ type: 'dynamic', position: v(at.x, at.y), bullet: true });
    body.createFixture({ shape: new Circle(radius * M), density, friction: 0.4, restitution, userData });
    return body;
  }

  private balloon(x: number, y: number) {
    const body = this.world.createBody({ type: 'dynamic', position: v(x, y), gravityScale: -BALLOON.lift, linearDamping: BALLOON.drag, angularDamping: 2 });
    body.createFixture({ shape: new Circle(BALLOON_RADIUS * M), density: BALLOON.density, friction: 0.2, restitution: 0.2, userData: 'balloon' });
    return body;
  }

  private hinged(at: { x: number; y: number }, angle: number, lo: number, hi: number, grip: number, shapes: Shape[]) {
    const body = this.world.createBody({ type: 'dynamic', position: v(at.x, at.y), angle: rad(angle) });
    for (const shape of shapes) body.createFixture({ shape, density: 0.6, friction: 0.35, restitution: 0.05, userData: 'wood' });
    this.world.createJoint(new RevoluteJoint({
      bodyA: this.world.createBody({ position: v(at.x, at.y) }),
      bodyB: body,
      localAnchorA: new Vec2(0, 0),
      localAnchorB: new Vec2(0, 0),
      referenceAngle: 0,
      enableLimit: true,
      lowerAngle: rad(lo),
      upperAngle: rad(hi),
      enableMotor: true, // a little friction in the hinge, so boards do not swing forever
      motorSpeed: 0,
      maxMotorTorque: grip,
    }));
    return body;
  }

  private lever({ x, y, rest, tip }: Lever) {
    const { arm, thickness, stop } = LEVER;
    const low = rest > 0 ? 1 : -1; // turned clockwise, the right end starts low
    return this.hinged({ x, y }, rest, Math.min(rest, tip), Math.max(rest, tip), 0.02, [
      box(arm * 2, thickness), box(6, stop, low * (arm - 3), -thickness / 2 - stop / 2),
    ]);
  }

  private flap(f: Flap) {
    const { x, y, length, drop } = f;
    const [lo, hi] = length > 0 ? [flapAngle(f) - 1, drop] : [-drop, flapAngle(f) + 1];
    return this.hinged({ x, y }, flapAngle(f), lo, hi, 0.005, [box(Math.abs(length), FLAP_THICKNESS, length / 2)]);
  }

  private domino({ x, y, width, height }: { x: number; y: number; width: number; height: number }) {
    const body = this.world.createBody({ type: 'dynamic', position: v(x, y) });
    body.createFixture({ shape: box(width, height), density: 1.2, friction: 0.35, restitution: 0.05, userData: 'domino' });
    return body;
  }

  private marble(x: number, y: number) {
    // The drag stands for the rolling resistance that a perfect circle does not have, so marbles come to rest.
    const body = this.world.createBody({ type: 'dynamic', position: v(x, y), angularDamping: 1.5, linearDamping: 0.05 });
    body.createFixture({ shape: new Circle(MARBLE_RADIUS * M), density: 1.4, friction: 0.25, restitution: 0.25, userData: 'marble' });
    return body;
  }

  private buildHoist({ bucket, gate, travel }: Hoist) {
    const { width: w, height: h, wall } = BUCKET;
    const body = this.world.createBody({ type: 'dynamic', position: v(bucket.x, bucket.y), fixedRotation: true });
    for (const shape of [box(w, wall, 0, h / 2 - wall / 2), box(wall, h, -w / 2 + wall / 2, 0), box(wall, h, w / 2 - wall / 2, 0)]) {
      body.createFixture({ shape, density: 0.6, friction: 0.4, restitution: 0.02, userData: 'iron' });
    }
    const post = this.world.createBody({ position: v(bucket.x, bucket.y) });
    const joint = new PrismaticJoint(
      { enableLimit: true, lowerTranslation: 0, upperTranslation: travel * M, enableMotor: true, motorSpeed: 0, maxMotorForce: body.getMass() * GRAVITY + BUCKET_HOLDS },
      post, body, v(bucket.x, bucket.y), new Vec2(0, 1),
    );
    this.world.createJoint(joint);
    const slab = this.world.createBody({ type: 'kinematic', position: v(gate.x, gate.y) });
    slab.createFixture({ shape: box(GATE.width, GATE.height), friction: 0.05, restitution: 0, userData: 'wood' });
    return { body, joint, gate: slab, gateY: gate.y };
  }

  private buildSeesaw(s: NonNullable<Level['seesaw']>) {
    const k = s.side === 'left' ? -1 : 1;
    const { arm, thickness, cup, rest, tip } = SEESAW;
    const body = this.world.createBody({ type: 'dynamic', position: v(s.x, s.y), angle: rad(seesawAngle(s)) });
    const add = (shape: Shape, density: number) => body.createFixture({ shape, density, friction: 0.5, restitution: 0.05, userData: 'wood' });
    add(box(arm * 2, thickness), 0.6);
    for (const end of [arm - 3, arm - cup.width]) add(box(6, cup.height, k * end, -thickness / 2 - cup.height / 2), 0.3);
    const [lo, hi] = s.side === 'left' ? [-rest, tip] : [-tip, rest];
    this.world.createJoint(new RevoluteJoint({
      bodyA: this.world.createBody({ position: v(s.x, s.y) }),
      bodyB: body,
      localAnchorA: new Vec2(0, 0),
      localAnchorB: new Vec2(0, 0),
      referenceAngle: 0, // measure the limits from level, not from the tilt it starts with
      enableLimit: true,
      lowerAngle: rad(lo),
      upperAngle: rad(hi),
    }));
    return body;
  }
}

/** Run a setup to the end without drawing anything. Used by the level checker and tests. */
export function simulate(level: Level, placed: readonly Placed[]) {
  const sim = new Sim(level, placed);
  while (sim.result === 'running') sim.step();
  return { result: sim.result, stars: sim.stars.filter(Boolean).length, time: sim.time };
}
