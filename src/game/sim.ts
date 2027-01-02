import { Box, Chain, Circle, Polygon, PrismaticJoint, RevoluteJoint, Vec2, World, type Body, type Contact, type Fixture, type Shape } from 'planck';

import {
  airLanes, BALL_RADIUS, BALLOON_RADIUS, BASKET, basketParts, BELT, BOMB, COPIER, CORN, CRATE, SIZER, STOVE, MAGNET, BUCKET, BUTTON, facing, FAN, FLAP_THICKNESS, flapAngle, GATE, GLASS_THICKNESS, IRON_RADIUS, LEVER,
  MARBLE_RADIUS, PLANK, RING, ringsOf, rowOf, SEESAW, seesawAngle, paneShape, SHELF_THICKNESS, TRAMPOLINE, windbreaks, woodShape,
} from './shapes';
import { skipPlainCases } from './faster';
import { Water, WATER } from './water';
import { BOARD, levelHeight, type Belt, type Button, type Copier, type Flap, type Hit, type Hoist, type Level, type Lever, type Placed, type Point, type SimEvent, type Spot, type Stove, type Surface, type Tap, type Wood } from './types';

/**
 * The run always advances in fixed steps, so the same setup always gives the same result.
 * Machines with many parts use longer steps: at 240 a second an iPhone cannot keep up with them (see docs/6-tech.md).
 */
export const stepsPerSecond = (level: Level) => (level.taps || level.pools || level.corn || level.marbles || level.dominoes || level.crates || level.copiers || level.tools.some((t) => t.kind === 'copier') ? 120 : 240);
const M = 1 / 100; // board units -> metres
const GRAVITY = 9.8;
const MAX_SECONDS = 12;
const MAX_SECONDS_CHAIN = 25;
/** After that time a run goes on for as long as something still gets somewhere it has not been: a balloon on its long way down is not the end. */
const FRESH = 2.5;
const MAX_SECONDS_EVER = 60;
/** The side of a square that counts as one place, in metres. */
const PLACE = 0.25;
/** What happens a few times at most. Things that go round can be copied or change size for ever. */
const ONCE: ReadonlySet<SimEvent['type']> = new Set(['star', 'dry', 'freeze', 'boom', 'smash', 'press', 'flip']);
/** Water never lies quite still, and grains can go round for ever. A run with either is over after this long without anything new. */
const NOTHING_NEW = 5;
const NEWS: ReadonlySet<SimEvent['type']> = new Set(['star', 'dry', 'freeze', 'corn', 'size', 'copy', 'boom', 'smash', 'press', 'flip']);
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

/** Force per mass, in m/s2: `most` when it touches, and less with the square of the distance. Close by it carries the bowling ball, further away it only rolls it along. */
const PULL = { most: 60, strength: 140000, soft: 900 };

/** Copies a level can hold. After that the line lets things pass as they are. */
export const COPIES = 36;
/** The same for popcorn, together with what was there from the start. */
export const CORNS = 46;
/** How fast the two halves move apart, in m/s, and how long a thing has to be away from the line before it counts again. */
const SPLIT = { apart: 0.65, rest: 0.2 };

/** Speeds in m/s right at the blast, by weight. `hit` is how hard something has to land on dynamite, `fuse` how long the next box takes, `loose` how long a magnet has no hold on what was thrown. */
const BLAST = { ball: 11, marble: 9, iron: 5, wood: 10, hit: 0.5, fuse: 0.14, loose: 0.4 };

/** Popcorn: seconds above the heat until the first and the last pop, and how light it is before and after. */
const POP = { first: 0.35, spread: 2.6, seed: 1.5, light: 0.42, steps: 5, kick: 1.1 };

const v = (x: number, y: number) => new Vec2(x * M, y * M);
const rad = (deg: number) => (deg * Math.PI) / 180;
const poly = (pts: readonly (readonly [number, number])[]) => new Polygon(pts.map(([x, y]) => v(x, y)));
const box = (w: number, h: number, x = 0, y = 0) => new Box((w / 2) * M, (h / 2) * M, v(x, y), 0);

/** What a copy can be, in the order in which it is written into a recorded row. 0 is an empty place. */
export const COPY_KINDS = ['', 'marble', 'iron', 'ball', 'balloon'] as const;
type CopyKind = Exclude<(typeof COPY_KINDS)[number], ''>;
type Doubled = { kind: CopyKind | 'corn'; body: Body };

/** The point where something was hit, and the direction from there to its middle. */
function spotOf(meeting: ReturnType<Contact['getWorldManifold']>, body: Body): Hit {
  const p = body.getPosition();
  const at = meeting?.points[0] ?? p;
  const far = Math.hypot(p.x - at.x, p.y - at.y) || 1;
  return { x: at.x / M, y: at.y / M, nx: (p.x - at.x) / far, ny: (p.y - at.y) / far };
}

const pools = new WeakMap<Level, Float64Array>();

/** Where the drops are that are in the scene from the start, x and y of each one after the other. Worked out once for each level. */
export function standingWater(level: Level): Float64Array {
  let still = pools.get(level);
  if (!still) {
    const { count, x, y } = level.pools ? new Sim(level, [], true).drops! : { count: 0, x: [], y: [] };
    still = new Float64Array(count * 2);
    for (let i = 0; i < count; i++) { still[i * 2] = x[i]; still[i * 2 + 1] = y[i]; }
    pools.set(level, still);
  }
  return still;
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
  private pieces: { body: Body; x: number; y: number; angle: number; moved: boolean; at?: { x: number; y: number }; been: { x: number; y: number }[]; places?: Set<number>; place?: number }[] = [];
  private buttons: { body: Body; cap: Fixture; pressed: number; flip: boolean; cold: boolean }[] = [];
  private magnets: Spot[];
  private copiers: Copier[];
  /** Everything a times two line has made, and when each thing last crossed each line. */
  private made: { kind: CopyKind; body: Body }[] = [];
  private crossed = new Map<Body, number[]>();
  /** Every basketball still in play. One of them in the basket is enough. */
  private balls: Body[];
  private lost = new Set<Body>();
  private bombs: { id: string; body: Body; x: number; y: number; at: number }[] = [];
  private crates = new Set<Body>();
  private steel: Body[];
  private shaken = new Map<Body, number>();
  private up = false;
  private doors: { body: Body; button: number; w: number; h: number; waits: boolean }[] = [];
  private belts = new Map<Body, { speed: number; button?: number }>();
  private riding = new Set<Body>();
  private panes: { body: Body; broken: number }[] = [];
  private rings: Spot[];
  private water: Water | null = null;
  /** The barrel stands in one of the pools. */
  private readonly drowned: boolean;
  private taps: readonly Tap[];
  private poured: number[] = [];
  private sizers: Spot[];
  private stoves: Stove[];
  /** On which side of each funnel a thing was, and how much bigger or smaller than at the start it is: -1, 0 or 1. */
  private passed = new Map<Body, number[]>();
  private grown = new Map<Body, number>();
  private corn: { body: Body; warm: number; stage: number; hot?: boolean }[] = [];
  private lead: Body | null = null;
  private readonly dt: number;
  private readonly floor: number;
  private winds: { fan: Spot; lanes: number[] }[];
  /** What stops the air and never moves. */
  private stops: Point[][];
  private events: SimEvent[] = [];
  /** Bowling balls that have been on a trampoline, and the push the last step still owes them. */
  private sprung = new Set<Body>();
  private springs: { body: Body; x: number; y: number }[] = [];
  private inBasketFor = 0;
  private stillFor = 0;
  /** Only with belts: the last time anything got somewhere. A ball can turn against a wall forever. */
  private last = 0;
  /** Only with water or grains: the last time something new happened. */
  private news = 0;
  /** When something last got to a new place, or did something that can only happen a few times. */
  private fresh = 0;
  private warps = 0;
  private matHits = { x: 0, count: 0 };

  /** `settle` is only for `standingWater`: it lets the pools come to rest, which takes a while. */
  constructor(private level: Level, placed: readonly Placed[], settle = false) {
    skipPlainCases(this.world);
    this.dt = 1 / stepsPerSecond(level);
    this.floor = levelHeight(level);
    this.stars = level.stars.map(() => false);

    this.solid('bench', { x: BOARD.width / 2, y: this.floor + 20, angle: 0 }, 0.35, [box(800, 40)]);
    for (const w of level.wood) {
      this.solid('wood', { x: w.x, y: w.y, angle: w.angle ?? 0 }, 0.3, [box(w.width, w.height ?? SHELF_THICKNESS)]);
    }
    this.solid('basket', { ...level.basket, angle: 0 }, 0.12, basketParts(level.basket).map(poly));

    const fans = [...(level.fans ?? [])];
    for (const p of placed) {
      if (p.kind === 'trampoline') {
        this.solid('mat', p, TRAMPOLINE.bounce, [poly(TRAMPOLINE.mat)]);
        this.solid('wood', p, 0.2, [poly(TRAMPOLINE.frame)]);
      } else if (p.kind === 'plank') {
        this.solid('wood', p, 0.2, [box(PLANK.length, PLANK.thickness)]);
      } else if (p.kind === 'belt') {
        this.belt({ ...p, width: BELT.tool });
      } else if (p.kind === 'ring' || p.kind === 'magnet' || p.kind === 'copier' || p.kind === 'sizer' || p.kind === 'stove') {
        continue; // with the scene's, below
      } else if (p.kind === 'bomb') {
        this.bomb(p.id, p);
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
    for (const { x, y } of level.crates ?? []) {
      const crate = this.crate(x, y);
      this.tiles.push(crate);
      this.crates.add(crate);
    }
    level.bombs?.forEach((b, i) => this.bomb(`bomb-${i}`, b));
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
    this.magnets = [...(level.magnets ?? []), ...placed.filter((p) => p.kind === 'magnet')];
    for (const m of this.magnets) this.solid('iron', m, 0.05, [box(MAGNET.width, MAGNET.height)]);
    this.copiers = [...(level.copiers ?? []), ...placed.filter((p) => p.kind === 'copier').map((p) => ({ ...p, width: COPIER.tool }))];
    for (const c of this.copiers) this.solid('wood', c, 0.1, [-1, 1].map((k) => box(COPIER.post, COPIER.height, (k * (c.width - COPIER.post)) / 2)));
    this.stops = windbreaks(level, placed);
    this.winds = fans.map((fan) => ({ fan, lanes: [] }));
    this.air();

    if (level.seesaw) this.tipper = this.buildSeesaw(level.seesaw);
    this.body = this.round(level.ball, BALL_RADIUS, 1, 0, 'ball'); // each surface decides how bouncy it is
    this.balls = [this.body];
    this.steel = [...this.irons.filter((q) => (q.body.getFixtureList()!.getUserData() as string) !== 'balloon').map((q) => q.body), ...this.beads];

    for (const body of [...this.irons.map((q) => q.body), ...this.tiles, ...this.buckets.map((q) => q.body), ...(this.tipper ? [this.tipper] : []), ...this.boards, ...this.beads, this.body]) {
      const p = body.getPosition();
      this.pieces.push({ body, x: p.x, y: p.y, angle: body.getAngle(), moved: false, been: [] });
    }

    this.sizers = [...(level.sizers ?? []), ...placed.filter((p) => p.kind === 'sizer')];
    for (const s of this.sizers) this.solid('wood', s, 0.1, [-1, 1].map((k) => box(SIZER.post, SIZER.height, (k * (SIZER.width - SIZER.post)) / 2)));
    this.stoves = [...(level.stoves ?? []), ...placed.filter((p) => p.kind === 'stove').map((p) => ({ ...p, width: STOVE.tool }))];
    for (const s of this.stoves) this.solid('iron', s, 0.05, [box(s.width, STOVE.height)]);
    // Dozens of tiny things at rest would each be checked for passing through boards. At their speed, and at this many steps, nothing does.
    if (level.corn) this.world.setContinuousPhysics(false);
    for (const { x, y } of level.corn ?? []) this.corn.push({ body: this.kernel(x, y, 0), warm: 0, stage: 0 });

    this.taps = level.taps ?? [];
    this.drowned = !!level.pools?.some((p) => Math.abs(p.x - level.basket.x) < p.width / 2 && Math.abs(p.y - level.basket.y - BASKET.bottom) < 12);
    if (this.taps.length || level.pools) {
      const solids: Body[] = [];
      for (let b = this.world.getBodyList(); b; b = b.getNext()) if (!b.isDynamic() || this.buckets.some((q) => q.body === b)) solids.push(b);
      this.water = new Water([...this.taps, ...(level.pools ?? [])].reduce((n, t) => n + t.drops, 0) * (this.copiers.length ? 2 : 1), this.floor, solids);
      if (settle) for (const p of level.pools ?? []) this.water.fill(p, GRAVITY, this.pieces.filter(({ body }) => body.getFixtureList()!.getShape().getType() === 'circle').map(({ body }) => ({ ...this.where(body), r: this.radius(body) })));
      else {
        const still = standingWater(level);
        for (let i = 0; i < still.length; i += 2) this.water.add(still[i], still[i + 1], 0, 0);
      }
      this.poured = this.taps.map(() => 0);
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

  /** What the times two lines have made so far. */
  get copies() {
    return this.made.map(({ kind, body }) => {
      const p = body.getPosition();
      return { kind, x: p.x / M, y: p.y / M, angle: body.getAngle(), size: SIZER.by ** (this.grown.get(body) ?? 0) };
    });
  }

  /** Where every drop of water is. Null in a level without. */
  get drops() {
    return this.water;
  }

  /** How large each thing is against how it started: the basketball, the loose balls, and the copies. */
  get sizes() {
    return [this.body, ...this.irons.map((q) => q.body)].map((b) => SIZER.by ** (this.grown.get(b) ?? 0));
  }

  /** Popcorn, popped or not: where, how it is turned, and its radius. */
  get kernels() {
    return this.corn.map(({ body }) => ({ ...this.where(body), r: this.radius(body) }));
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
    this.pull();
    for (const { joint, gate, body, gateY } of this.buckets) {
      // The rope: the gate always rises exactly as far as the bucket has sunk.
      const want = gateY * M - joint.getJointTranslation() - body.getLinearVelocity().y * this.dt;
      gate.setLinearVelocity(new Vec2(0, (want - gate.getPosition().y) / this.dt));
    }
    this.world.step(this.dt, 8, 3);
    this.cook();
    this.pour();
    this.spring();
    this.warp();
    this.time += this.dt;
    this.copy();
    this.resize();
    for (const p of this.pieces) {
      if (p.moved) continue;
      const at = p.body.getPosition();
      if (Math.hypot(at.x - p.x, at.y - p.y) < 0.05 && Math.abs(p.body.getAngle() - p.angle) < 0.15) continue;
      p.moved = true;
      if (this.lead !== this.body && (p.body !== this.body || !this.level.late)) this.lead = p.body;
    }
    if (this.level.late && this.lead !== this.body && this.where(this.body).y > this.level.late) this.lead = this.body;
    if (this.belts.size || this.water || this.corn.length) for (const p of this.pieces) {
      const at = p.body.getPosition();
      if (p.at && Math.hypot(at.x - p.at.x, at.y - p.at.y) < (this.water || this.corn.length ? 0.25 : 0.06)) continue;
      p.at = { x: at.x, y: at.y };
      if (Math.abs(at.x - 1.95) >= 2.2) continue;
      this.last = this.time;
      if (p.been.some((q) => Math.hypot(at.x - q.x, at.y - q.y) < 0.25)) continue; // a ball that drifts to and fro in a tub
      p.been.push(p.at);
      this.news = this.time;
    }
    for (const p of this.pieces) {
      const { x, y } = p.body.getPosition();
      if (Math.abs(x - 1.95) >= 2.2 || y < -0.6 || y > (this.floor + 60) * M) continue;
      const place = Math.floor(x / PLACE) * 1000 + Math.floor(y / PLACE);
      if (p.place === place) continue;
      p.place = place;
      if ((p.places ??= new Set()).has(place)) continue;
      p.places.add(place);
      this.fresh = this.time;
    }
    // The last trickle out of a tub can still let a ball down on something.
    if (this.water && !this.calm) this.last = this.time;
    if (this.corn.some((c) => c.body.getLinearVelocity().length() > 0.4 && Math.abs(c.body.getPosition().x - 1.95) < 2.2)) this.last = this.time;
    let inside = false;
    for (const ball of this.balls) {
      if (this.lost.has(ball)) continue;
      const { x, y } = this.where(ball);
      this.level.stars.forEach((s, i) => {
        if (!this.stars[i] && this.result === 'running' && Math.hypot(s.x - x, s.y - y) < STAR_REACH + this.radius(ball) - BALL_RADIUS) {
          this.stars[i] = true;
          this.events.push({ type: 'star', index: i });
        }
      });
      const bx = x - this.level.basket.x;
      const by = (y - this.level.basket.y) * (this.level.basket.upside ? -1 : 1);
      // Lying on top of something else in the barrel counts too: there is only so much room.
      const top = ball.getLinearVelocity().length() < 0.4 ? BASKET.top - this.radius(ball) : BASKET.inside.top;
      if (Math.abs(bx) < BASKET.inside.halfWidth && by > top && by < BASKET.inside.bottom) inside = true;
      if (x < -BALL_RADIUS || x > BOARD.width + BALL_RADIUS || (this.up && y < -80)) this.lose(ball);
    }

    if (this.taps.some((t, i) => this.poured[i] < t.drops) && !this.water!.ice || this.events.some((e) => NEWS.has(e.type))) this.news = this.time;
    if (this.events.some((e) => ONCE.has(e.type))) this.fresh = this.time;

    if (this.result === 'running') {
      this.inBasketFor = inside ? this.inBasketFor + this.dt : 0;
      this.stillFor = this.allStill() ? this.stillFor + this.dt : 0;

      if (this.inBasketFor > 0.3) this.finish('win');
      else if (this.stillFor > 0.5 || this.dull() || (this.time > this.enough() && this.time - this.fresh > FRESH) || this.time > MAX_SECONDS_EVER) {
        this.finish('miss');
      }
    }
    return this.events;
  }

  private where(body: Body) {
    const p = body.getPosition();
    return { x: p.x / M, y: p.y / M, angle: body.getAngle() };
  }

  private radius(body: Body) {
    return (body.getFixtureList()!.getShape() as Circle).getRadius() / M;
  }

  /** The seconds after which a run has to show something new to go on. */
  private enough() {
    if (this.made.length && this.level.seconds) return this.level.seconds;
    return this.water || this.corn.length || this.tiles.length || this.beads.length || this.doors.length || this.made.length ? MAX_SECONDS_CHAIN : MAX_SECONDS;
  }

  /** Things still move, but only to and fro, or round and round. */
  private dull() {
    if (this.warps > 24 && !(this.corn.length && this.time - this.news < 4) && this.time - this.fresh > FRESH) return true;
    if (this.cooking) return false;
    if ((this.belts.size || (this.water && this.calm) || this.corn.length) && this.time - this.last > 1.2) return true;
    return !!(this.water || this.corn.length) && this.time - this.news > NOTHING_NEW;
  }

  /** Nothing is moving, or can still move, that could reach the ball. */
  private allStill() {
    const still = (b: Body) => b.getLinearVelocity().length() < 0.05 && Math.abs(b.getAngularVelocity()) < 0.1;
    if (!still(this.body) || (this.water && !this.calm) || this.cooking) return false;
    const gone = (b: Body) => b.getPosition().x < -0.3 || b.getPosition().x > BOARD.width * M + 0.3 || b.getPosition().y < -0.6 || b.getPosition().y > (this.floor + 60) * M;
    const settled = (b: Body) => gone(b) || (b.getLinearVelocity().length() < 0.12 && Math.abs(b.getAngularVelocity()) < 1.5);
    if (![...this.tiles, ...this.beads, ...this.corn.map((c) => c.body)].every(settled) || !this.buckets.every((q) => still(q.body))) return false;
    if (!this.boards.every(still) || this.bombs.some((b) => b.at < Infinity && b.body.isActive())) return false;
    if (!this.made.every(({ body }) => settled(body))) return false;
    return (
      this.irons.every(({ body }) => still(body) || gone(body)) &&
      (!this.tipper || still(this.tipper))
    );
  }

  /** How far the air of each fan gets. A door that is there and glass that is whole stop it too. */
  private air() {
    if (!this.winds.length) return;
    const { doors = [], panes = [] } = this.level;
    const stops = [...this.stops, ...doors.filter((_, i) => this.doors[i].body.isActive()).map(woodShape), ...panes.filter((_, i) => !this.panes[i].broken).map(paneShape)];
    for (const w of this.winds) w.lanes = airLanes(w.fan, stops);
  }

  /** Moving air pulls a ball towards its own speed. The same push hardly moves something heavy. */
  private blow() {
    for (const { fan, lanes } of this.winds) {
      const c = Math.cos(rad(fan.angle));
      const s = Math.sin(rad(fan.angle));
      for (let k = -1 - this.irons.length; k < this.made.length; k++) {
        if (k >= 0 && this.made[k].kind === 'marble') continue;
        const b = k >= 0 ? this.made[k].body : k === -1 - this.irons.length ? this.body : this.irons[k + this.irons.length].body;
        const at = b.getPosition();
        const x = at.x / M - fan.x;
        const y = at.y / M - fan.y;
        const along = x * c + y * s - FAN.depth / 2;
        if (along < 0) continue;
        const r = Math.max(BALL_RADIUS * 0.6, this.radius(b));
        const across = -x * s + y * c;
        let hit = 0;
        for (let i = 0; i < lanes.length; i++) if (along < lanes[i] && Math.abs(FAN.lanes[i] - across) < r) hit++;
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
        if (b.flip) {
          this.up = !this.up;
          this.world.setGravity(new Vec2(0, this.up ? -GRAVITY : GRAVITY));
          this.events.push({ type: 'flip', up: this.up });
        }
        this.air();
        if (b.cold) this.freeze();
        for (const p of this.pieces) p.body.setAwake(true);
        for (const c of this.corn) c.body.setAwake(true);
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
      this.air();
    }
    for (const b of this.bombs) if (this.time >= b.at && b.body.isActive()) this.explode(b);
    for (const p of this.panes) {
      if (!p.broken) continue;
      if (p.broken === this.dt) {
        p.body.setActive(false);
        this.air();
        for (const q of this.pieces) q.body.setAwake(true);
      }
      p.broken += this.dt;
    }
    // A ball that lies on a belt soon stops spinning and moves along with it.
    for (const b of this.riding) b.setAngularVelocity(b.getAngularVelocity() * (1 - 14 * this.dt));
    this.riding.clear();
  }

  /** Magnets draw steel towards their poles. Wood does not stop them. */
  private pull() {
    for (const m of this.magnets) {
      const n = facing(m);
      const pole = { x: m.x + n.x * 14, y: m.y + n.y * 14 };
      for (const body of this.steel) {
        if ((this.shaken.get(body) ?? 0) > this.time) continue;
        const p = body.getPosition();
        const dx = pole.x - p.x / M;
        const dy = pole.y - p.y / M;
        const d = Math.hypot(dx, dy) || 1;
        const front = -(dx * n.x + dy * n.y) / d; // 1 right in front of it, 0 beside it
        if (d > MAGNET.reach || front <= 0) continue;
        const f = (Math.min(PULL.most, PULL.strength / (d * d + PULL.soft)) * Math.min(1, front * 1.6)) * body.getMass();
        body.applyForceToCenter(new Vec2((dx / d) * f, (dy / d) * f), true);
        if (d > 26 + this.radius(body)) continue;
        // It clicks on and stays there, instead of swinging to and fro.
        const vel = body.getLinearVelocity();
        const hold = 1 - 10 * this.dt;
        body.setLinearVelocity(new Vec2(vel.x * hold, vel.y * hold));
        body.setAngularVelocity(body.getAngularVelocity() * hold);
      }
    }
  }

  /** The taps have run dry and hardly any water still moves. */
  private get calm() {
    return this.water!.still && (this.water!.ice > 0 || this.taps.every((t, i) => this.poured[i] >= t.drops));
  }

  private pour() {
    const { water } = this;
    if (!water) return;
    if (water.ice) {
      water.ice += this.dt;
      return;
    }
    this.taps.forEach((t, i) => {
      const due = Math.min(t.drops, Math.floor(this.time * WATER.pour));
      if (due === t.drops && this.poured[i] < due) this.events.push({ type: 'dry' });
      for (; this.poured[i] < due; this.poured[i]++) water.add(t.x + ((this.poured[i] % 2) - 0.5) * 9, t.y + 24, 0, this.up ? 0 : WATER.spout);
    });
    const rounds = [...this.balls.map((body) => ({ body, r: this.radius(body) })), ...[...this.irons, ...this.made.filter((m) => m.kind !== 'ball')].map(({ body }) => ({ body, r: this.radius(body) })), ...this.beads.map((body) => ({ body, r: this.radius(body) }))];
    water.flow(this.dt, this.up ? -GRAVITY : GRAVITY, rounds);
    if (this.rings.length > 1) water.warp(this.rings);
    if (this.copiers.length) water.double(this.copiers, this.time, this.dt);
    water.tidy(this.level.basket, !this.drowned);
    this.buckets.forEach(({ body, joint }, i) => {
      const weight = water.load(this.level.hoists![i], joint.getJointTranslation() / M);
      if (weight) body.applyForceToCenter(new Vec2(0, weight * GRAVITY), true);
    });
  }

  /** All the water becomes one solid, very smooth thing. */
  private freeze() {
    const { water } = this;
    if (!water || water.ice) return;
    const rounds = this.pieces.filter(({ body }) => body.getFixtureList()!.getShape().getType() === 'circle').map(({ body }) => ({ ...this.where(body), r: this.radius(body) }));
    const body = this.world.createBody();
    for (const loop of water.freeze(rounds, this.taps.map((t) => ({ x: t.x, y: t.y + 24 })))) {
      body.createFixture({ shape: new Chain(loop.map((p) => v(p.x, p.y)), true), friction: 0.02, restitution: 0.1, userData: 'glass' });
    }
    this.events.push({ type: 'freeze' });
    this.last = this.time;
  }

  /** Whether any popcorn is still going to pop. A grain that has left the heat half warm is not. */
  private get cooking() {
    return this.corn.some((c) => c.stage < POP.steps && (c.stage > 0 || c.hot));
  }

  /** Popcorn above a hot plate gets warm, and pops after a while. Each has a time of its own, which looks random and is not. */
  private cook() {
    for (const [i, c] of this.corn.entries()) {
      if (c.stage === POP.steps) continue;
      if (!c.stage) {
        const { x, y } = this.where(c.body);
        c.hot = false;
        for (const s of this.stoves) {
          const n = facing(s);
          const above = (x - s.x) * n.x + (y - s.y) * n.y;
          const aside = (y - s.y) * n.x - (x - s.x) * n.y;
          if (above > 0 && above < STOVE.reach && Math.abs(aside) < s.width / 2 + 6) {
            c.warm += this.dt;
            c.hot = true;
          }
        }
        if (c.warm < POP.first + POP.spread * ((i * 0.618034) % 1)) continue;
        this.events.push({ type: 'corn', x, y });
        const vel = c.body.getLinearVelocity();
        c.body.setLinearVelocity(new Vec2(vel.x + (((i * 0.37) % 1) - 0.5) * POP.kick, vel.y - POP.kick * (this.up ? -1 : 1)));
      }
      c.stage++;
      this.shape(c.body, CORN.small + ((CORN.big - CORN.small) * c.stage) / POP.steps, POP.light);
    }
  }

  /** Gives a round thing another size. */
  private shape(body: Body, r: number, density?: number) {
    const f = body.getFixtureList()!;
    const as = { shape: new Circle(r * M), density: density ?? f.getDensity(), friction: f.getFriction(), restitution: f.getRestitution(), userData: f.getUserData() };
    body.destroyFixture(f);
    body.createFixture(as);
    body.setAwake(true);
  }

  /** What goes through a funnel towards its wide end gets bigger, and the other way smaller. Nothing gets more than one size bigger or smaller than it was. */
  private resize() {
    if (!this.sizers.length) return;
    const ways = this.sizers.map(facing);
    for (let k = -1 - this.irons.length; k < this.made.length; k++) {
      const body = k >= 0 ? this.made[k].body : k === -1 - this.irons.length ? this.body : this.irons[k + this.irons.length].body;
      const at = body.getPosition();
      const x = at.x / M;
      const y = at.y / M;
      let seen = this.passed.get(body);
      if (!seen) this.passed.set(body, seen = this.sizers.map(() => 0));
      for (let i = 0; i < this.sizers.length; i++) {
        const s = this.sizers[i];
        const n = ways[i];
        const side = (x - s.x) * n.x + (y - s.y) * n.y > 0 ? 1 : -1;
        const was = seen[i];
        seen[i] = side;
        const along = (y - s.y) * n.x - (x - s.x) * n.y;
        if (!was || was === side || Math.abs(along) > SIZER.width / 2) continue;
        const now = this.grown.get(body) ?? 0;
        const next = Math.max(-1, Math.min(1, now + side));
        if (next === now) continue;
        const r = this.radius(body) * SIZER.by ** (next - now);
        this.grown.set(body, next);
        this.shape(body, r);
        // Something big still has to fit between the posts.
        const room = Math.max(0, SIZER.width / 2 - SIZER.post - r);
        const mid = Math.max(-room, Math.min(room, along));
        body.setPosition(v(x - n.y * (mid - along), y + n.x * (mid - along)));
        this.events.push({ type: 'size', x, y, big: side > 0 });
      }
    }
  }

  /** Whatever crosses a times two line becomes two, side by side, which drift apart. */
  private copy() {
    if (!this.copiers.length) return;
    const things: Doubled[] = [
      { kind: 'ball', body: this.body },
      ...this.irons.map(({ body }) => ({ kind: body.getFixtureList()!.getUserData() as CopyKind, body })),
      ...this.beads.map((body) => ({ kind: 'marble' as const, body })),
      ...this.made,
      ...this.corn.map(({ body }) => ({ kind: 'corn' as const, body })),
    ];
    const ways = this.copiers.map(facing);
    for (let k = 0; k < things.length; k++) {
      const { kind, body } = things[k];
      const at = body.getPosition();
      const x = at.x / M;
      const y = at.y / M;
      let seen = this.crossed.get(body);
      if (!seen) this.crossed.set(body, seen = this.copiers.map(() => 0));
      for (let i = 0; i < this.copiers.length; i++) {
        const c = this.copiers[i];
        const n = ways[i];
        const side = (x - c.x) * n.x + (y - c.y) * n.y > 0 ? 1 : -1;
        const along = (x - c.x) * -n.y + (y - c.y) * n.x;
        const was = seen[i];
        // `seen` holds the side it is on, and after a crossing also until when it does not count.
        if (!was || Math.sign(was) === side) {
          if (!was || this.time > Math.abs(was)) seen[i] = side * 1e-6;
          continue;
        }
        const waits = Math.abs(was) > this.time;
        seen[i] = side * (this.time + SPLIT.rest);
        if (waits || Math.abs(along) > c.width / 2 || (kind === 'corn' ? this.corn.length >= CORNS : this.made.length >= COPIES)) continue;
        const r = this.radius(body);
        const vel = body.getLinearVelocity();
        const inner = c.width / 2 - COPIER.post - r;
        const mid = Math.max(-Math.max(0, inner - r), Math.min(Math.max(0, inner - r), along));
        const put = (b: Body, k: number) => {
          const far = mid + k * (r + 0.6) - along;
          b.setPosition(v(x - n.y * far, y + n.x * far));
          b.setLinearVelocity(new Vec2(vel.x - n.y * k * SPLIT.apart, vel.y + n.x * k * SPLIT.apart));
          b.setAwake(true);
        };
        const size = this.grown.get(body);
        const twin = kind === 'corn' ? this.kernel(x, y, 0) : kind === 'marble' ? this.marble(x, y) : kind === 'balloon' ? this.balloon(x, y) : kind === 'iron' ? this.round({ x, y }, IRON_RADIUS, IRON_DENSITY, 0.15, 'iron') : this.round({ x, y }, BALL_RADIUS, 1, 0, 'ball');
        if (size) {
          this.shape(twin, r);
          this.grown.set(twin, size);
        }
        if (this.passed.has(body)) this.passed.set(twin, [...this.passed.get(body)!]);
        twin.setAngularVelocity(body.getAngularVelocity());
        const beyond = this.beyond(c, along, side * -1, r, body);
        if (beyond) {
          const far = beyond.along - along;
          twin.setPosition(v(x - n.y * far + n.x * beyond.ahead, y + n.x * far + n.y * beyond.ahead));
          twin.setLinearVelocity(vel);
        } else {
          put(body, -1);
          put(twin, 1);
        }
        this.crossed.set(twin, [...seen]);
        if (kind === 'corn') {
          const { warm, stage } = this.corn.find((q) => q.body === body)!;
          if (stage) this.shape(twin, r, POP.light);
          this.corn.push({ body: twin, warm, stage });
          this.events.push({ type: 'copy', x, y });
          break;
        }
        this.made.push({ kind, body: twin });
        if (kind === 'ball') this.balls.push(twin);
        else if (kind !== 'balloon') this.steel.push(twin);
        // A crowd shares its places, or a heap that jostles would always find a new one.
        this.pieces.push({ body: twin, x: x * M, y: y * M, angle: 0, moved: true, been: [], places: this.pieces.find((p) => p.body === body)?.places });
        this.events.push({ type: 'copy', x, y });
        break;
      }
    }
  }

  /**
   * The line fits through a gap in a wall that is too narrow for what crosses it. Then the copy comes out on the other side of the wall: this is where.
   * Null when there is no such wall between the posts. Something big has no room next to the far post, so it comes out a little further on.
   */
  private beyond(c: Copier, along: number, from: number, r: number, body: Body) {
    const n = facing(c);
    const end = c.width / 2 - COPIER.post;
    const at = (a: number, up: number) => v(c.x - n.y * a + n.x * up, c.y + n.x * a + n.y * up);
    /** How far along the line the first wood is, seen from `a` towards `b`, a little beside the line. */
    const wall = (a: number, b: number, up: number) => {
      let first = NaN;
      this.world.rayCast(at(a, up), at(b, up), (f, _p, _n, part) => {
        if (f.getBody() === body || !f.getBody().isStatic() || f.getUserData() !== 'wood') return -1;
        first = a + (b - a) * part;
        return part;
      });
      return first;
    };
    for (const k of [1, -1]) {
      if ((end * k - along) * k <= 0) continue;
      const beside = [-0.85 * r, 0.85 * r];
      const near = beside.map((up) => wall(along, end * k, up));
      if (near.some(Number.isNaN)) continue;
      const far = Math.max(...beside.map((up) => wall(end * k, along, up) * k));
      if (Number.isNaN(far) || Math.abs(near[0] - near[1]) > r || end - far < 6) continue;
      const mid = far + r + 0.6;
      const inside = Math.max(0, end - mid);
      return { along: mid * k, ahead: inside < r ? -from * (COPIER.height / 2 + Math.sqrt(r * r - inside * inside) + 0.6) : 0 };
    }
    return null;
  }

  /** A blast throws everything it can see away from it, breaks glass, and sets off the next box. */
  private explode(bomb: (typeof this.bombs)[number]) {
    bomb.body.setActive(false);
    const from = v(bomb.x, bomb.y);
    this.events.push({ type: 'boom', id: bomb.id, x: bomb.x, y: bomb.y });
    const sees = (to: Vec2, target: Body) => {
      let free = true;
      this.world.rayCast(from, to, (f) => {
        const b = f.getBody();
        if (b === target || !b.isStatic() || this.panes.some((p) => p.body === b)) return -1;
        free = false;
        return 0;
      });
      return free;
    };
    for (const { body } of this.pieces) {
      if (this.boards.includes(body) || body === this.tipper || this.buckets.some((q) => q.body === body)) continue;
      const p = body.getPosition();
      const [dx, dy] = [p.x - from.x, p.y - from.y];
      const d = Math.hypot(dx, dy) || 0.01;
      if (d > BOMB.reach * M || !sees(new Vec2(p.x, p.y), body)) continue;
      const kind = body.getFixtureList()!.getUserData() as string;
      const most = kind === 'ball' || kind === 'balloon' ? BLAST.ball : kind === 'marble' ? BLAST.marble : kind === 'iron' ? BLAST.iron : BLAST.wood;
      const give = most * Math.min(1, 1.25 - d / (BOMB.reach * M));
      const vel = body.getLinearVelocity();
      body.setLinearVelocity(new Vec2(vel.x + (dx / d) * give, vel.y + (dy / d) * give));
      if (kind === 'domino') body.setAngularVelocity(((dx > 0 ? 1 : -1) * (7 + 40 * Math.abs(dx * dy))));
      body.setAwake(true);
      this.shaken.set(body, this.time + BLAST.loose);
    }
    for (const [i, p] of this.panes.entries()) {
      if (p.broken) continue;
      const at = p.body.getLocalPoint(from);
      const w = this.level.panes![i];
      const half = { x: (w.width / 2) * M, y: ((w.height ?? GLASS_THICKNESS) / 2) * M };
      const near = p.body.getWorldPoint(new Vec2(Math.max(-half.x, Math.min(half.x, at.x)), Math.max(-half.y, Math.min(half.y, at.y))));
      if (Math.hypot(near.x - from.x, near.y - from.y) > BOMB.reach * M || !sees(near, p.body)) continue;
      p.broken = this.dt;
      this.events.push({ type: 'smash', index: i });
    }
    for (const other of this.bombs) if (other.at === Infinity && Math.hypot(other.x - bomb.x, other.y - bomb.y) < BOMB.reach) other.at = this.time + BLAST.fuse;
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
    for (const { body } of [...this.pieces, ...this.corn]) {
      if (this.boards.includes(body) || this.tiles.includes(body) || body === this.tipper || this.buckets.some((q) => q.body === body)) continue;
      const r = this.radius(body);
      if (r > RING.opening / 2) continue; // too big for the opening
      const { x, y } = this.where(body);
      const vel = body.getLinearVelocity();
      for (const [i, ring] of this.rings.entries()) {
        const other = this.rings[i ^ 1];
        if (!other) continue;
        const n = facing(ring);
        const ahead = (x - ring.x) * n.x + (y - ring.y) * n.y - RING.height / 2;
        const towards = -(vel.x * n.x + vel.y * n.y);
        // What lies in the mouth of a teleport falls through, even if it has not moved yet.
        const lies = ahead < r - RING.height + 6 && n.y * (this.up ? 1 : -1) > 0.3;
        if (ahead < 0 || ahead > r + 4 || (towards < 0.12 && !lies)) continue;
        // Where it would go through, if nothing stopped it: something that comes in at a slant counts too.
        const aside = (x - ring.x) * n.y - (y - ring.y) * n.x;
        const drift = lies ? 0 : ((vel.x * n.y - vel.y * n.x) / towards) * ahead;
        if (Math.abs(aside) > RING.width / 2 + 6 || Math.abs(aside + drift) > RING.opening / 2) continue;
        const speed = Math.min(WARP.most, Math.max(WARP.least, vel.length()));
        const out = facing(other);
        const far = RING.height / 2 + r + 2;
        if (this.shut(other, out, far + r)) continue;
        // Popcorn is so small that it does not all come out in the same place.
        const beside = r <= CORN.big && this.corn.some((c) => c.body === body) ? aside : 0;
        body.setPosition(v(other.x + out.x * far - out.y * beside, other.y + out.y * far + out.x * beside));
        this.crossed.delete(body);
        this.passed.delete(body);
        body.setLinearVelocity(new Vec2(out.x * speed, out.y * speed));
        body.setAwake(true);
        this.events.push({ type: 'warp', pair: i >> 1 });
        if (!this.copiers.length) this.warps++; // a line and a teleport together may go round as long as they like
        break;
      }
    }
  }

  /** Something fixed stands so close in front of a teleport that nothing fits in between. It would come out behind it. */
  private shut(ring: Spot, out: { x: number; y: number }, far: number) {
    let shut = false;
    // From just inside the teleport: a line that starts in the wood does not see it, and a teleport may touch a wall.
    const near = RING.height / 2 - 1;
    this.world.rayCast(v(ring.x + out.x * near, ring.y + out.y * near), v(ring.x + out.x * far, ring.y + out.y * far), (f) => {
      if (!f.getBody().isStatic()) return -1;
      shut = true;
      return 0;
    });
    return shut;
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
      const by = (a === q.cap ? b : a).getBody();
      if (this.corn.some((g) => g.body === by && !g.stage)) continue; // a grain weighs next to nothing, popcorn has some size
      q.pressed = this.dt;
      this.events.push({ type: 'press', index: i });
    }
    for (const q of this.bombs) {
      if (q.at < Infinity || (a.getBody() !== q.body && b.getBody() !== q.body)) continue;
      const hit = c.getWorldManifold(null)?.normal;
      const [p, r] = [a.getBody().getLinearVelocity(), b.getBody().getLinearVelocity()];
      if (hit && Math.abs((p.x - r.x) * hit.x + (p.y - r.y) * hit.y) > BLAST.hit) q.at = this.time;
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
    const me = (names[0] === 'ball' ? a : b).getBody();
    if (other === 'ball' as string) {
      this.events.push({ type: 'tick', speed });
      return;
    }
    this.events.push({ type: 'bounce', surface, speed, hit: spotOf(meeting, me), ...(me === this.body ? {} : { twin: true as const }) });
    if (surface === 'bench') this.lose(me);
    if (surface === 'mat' && this.balls.length === 1) {
      // Bouncing on one spot goes nowhere. Three times is enough to see it; do not make the player wait.
      const { x } = this.ball;
      const samePlace = this.matHits.count > 0 && Math.abs(x - this.matHits.x) < 1;
      this.matHits = { x, count: samePlace ? this.matHits.count + 1 : 1 };
      if (this.matHits.count === 3) this.finish('miss');
    }
  }

  /** A basketball on the floor or off the board is out. The run is lost with the last one. */
  private lose(ball: Body) {
    this.lost.add(ball);
    if (this.balls.every((b) => this.lost.has(b))) this.finish('miss');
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
    return { body, cap: body.createFixture({ shape: box(cap.width, cap.height, 0, -(base + cap.height) / 2), restitution: 0.25, friction: 0.35, userData: 'wood' }), pressed: 0, flip: !!at.flip, cold: !!at.cold };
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
    const top = f.swings ? 0 : flapAngle(f);
    const [lo, hi] = length > 0 ? [top - 1, drop] : [-drop, top + 1];
    return this.hinged({ x, y }, flapAngle(f), lo, hi, 0.005, [box(Math.abs(length), FLAP_THICKNESS, length / 2)]);
  }

  private domino({ x, y, width, height }: { x: number; y: number; width: number; height: number }) {
    const body = this.world.createBody({ type: 'dynamic', position: v(x, y) });
    body.createFixture({ shape: box(width, height), density: 1.2, friction: 0.35, restitution: 0.05, userData: 'domino' });
    return body;
  }

  private crate(x: number, y: number) {
    const body = this.world.createBody({ type: 'dynamic', position: v(x, y) });
    body.createFixture({ shape: box(CRATE, CRATE), density: 0.5, friction: 0.45, restitution: 0.05, userData: 'domino' });
    return body;
  }

  private bomb(id: string, { x, y }: { x: number; y: number }) {
    this.bombs.push({ id, body: this.solid('wood', { x, y, angle: 0 }, 0.1, [box(BOMB.size, BOMB.size)]), x, y, at: Infinity });
  }

  private kernel(x: number, y: number, stage: number) {
    const body = this.world.createBody({ type: 'dynamic', position: v(x, y), angularDamping: 2, linearDamping: 0.1 });
    body.createFixture({ shape: new Circle((stage ? CORN.big : CORN.small) * M), density: stage ? POP.light : POP.seed, friction: 0.2, restitution: 0.1, userData: 'marble' });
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
