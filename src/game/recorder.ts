import { COPIES, COPY_KINDS, CORNS, Sim, stepsPerSecond } from './sim';
import { rowOf } from './shapes';
import type { Level, Placed, Point, SimEvent } from './types';

/** Rows a second. The picture is blended between two rows, so motion is smooth at any refresh rate. */
export const RATE = 120;
/** Rows in one block. The first block is a quarter of a second. */
export const BLOCK = 30;
const AFTER = 0.9; // seconds recorded after the run is decided

const SINK = 0.05; // seconds a button takes to go down
const FADE = 0.12; // seconds a switched board takes to appear or vanish
/** Seconds the pieces of a broken pane can be seen. */
export const SHATTER = 0.9;

const DEG = 180 / Math.PI;

/** Whether anything can come out twice in this level. */
export const canCopy = (level: Level) => !!level.copiers || level.tools.some((t) => t.kind === 'copier');
/** Whether anything can get bigger or smaller. */
export const canGrow = (level: Level) => !!level.sizers || level.tools.some((t) => t.kind === 'sizer');
/** The most grains and the most drops of water there can be. */
export const mostCorn = (level: Level) => (level.corn ? (canCopy(level) ? CORNS : level.corn.length) : 0);
export const mostDrops = (level: Level) => [...(level.taps ?? []), ...(level.pools ?? [])].reduce((n, t) => n + t.drops, 0) * (canCopy(level) ? 2 : 1);

/** Numbers for each twin (kind, x, y, angle, size) and for each grain (x, y, angle, radius). */
export const TWIN = 5;
export const GRAIN = 4;

/** Where each kind of number starts in a row: ball, tilt, focus, loose balls, dominoes, marbles, buckets, boards, buttons, switched boards, glass, twins, sizes, popcorn, water. Loose balls turn in degrees, and a twin starts with its kind. */
export function rowLayout(level: Level, looseCount: number) {
  const loose = 5;
  const tiles = loose + looseCount * 3;
  const beads = tiles + ((level.dominoes ?? []).reduce((n, d) => n + rowOf(d).length, 0) + (level.crates?.length ?? 0)) * 3;
  const sunk = beads + (level.marbles?.length ?? 0) * 3;
  const turned = sunk + (level.hoists?.length ?? 0);
  const pressed = turned + (level.levers?.length ?? 0) + (level.flaps?.length ?? 0);
  const standing = pressed + (level.buttons?.length ?? 0);
  const broken = standing + (level.doors?.length ?? 0);
  const twins = broken + (level.panes?.length ?? 0);
  // How large the ball and each loose ball is against how it started.
  const sizes = twins + (canCopy(level) ? COPIES * TWIN : 0);
  const corn = sizes + (canGrow(level) ? 1 + looseCount : 0);
  const drops = corn + mostCorn(level) * GRAIN;
  // How many drops there are, for how many seconds they have been ice, then x and y of each.
  const wet = level.taps || level.pools ? 2 + 2 * mostDrops(level) : 0;
  return { loose, tiles, beads, sunk, turned, pressed, standing, broken, twins, sizes, corn, drops, size: drops + wet };
}

export type RowLayout = ReturnType<typeof rowLayout>;

/**
 * Works out a run before it is shown. The same setup always gives the same run, so this can start while the player
 * is still thinking, a few milliseconds at a time. The screen then only has to play the rows back.
 */
export class Recorder {
  readonly looseIds: string[];
  readonly layout: RowLayout;
  readonly blocks: Float32Array[] = [];
  /** What happened, with the row in which it shows. */
  readonly events: { row: number; event: SimEvent }[] = [];
  /** The row in which the run was won or lost. */
  decided = Infinity;
  done = false;
  private readonly sim: Sim;
  private readonly steps: number;
  private block: Float32Array | null = null;
  private row = 0;
  /** How much of each switched board is there, from 0 to 1, so it fades in and out. */
  private shown: number[];

  constructor(readonly level: Level, readonly placed: readonly Placed[]) {
    this.sim = new Sim(level, placed);
    this.steps = stepsPerSecond(level) / RATE;
    this.looseIds = this.sim.loose.map((p) => p.id);
    this.layout = rowLayout(level, this.looseIds.length);
    this.shown = this.sim.standing.map(Number);
    this.write(); // how everything stands before the drop
  }

  get result() { return this.sim.result; }
  get stars() { return this.sim.stars; }
  get stoppedAt() { return this.sim.stoppedAt; }
  /** How far the chain got: parts set off, and parts there are. */
  get chain(): [number, number] { return [this.sim.reached, this.sim.links]; }

  /** How close the ball came to the basket, up to a row. */
  nearest(until: number) {
    const { x, y } = this.level.basket;
    let best = Infinity;
    for (let r = Math.min(until, this.decided, this.blocks.length * BLOCK - 1); r >= 0; r -= 2) best = Math.min(best, Math.hypot(this.at(r, 0) - x, this.at(r, 1) - y));
    return best;
  }

  /** Records one row. */
  work() {
    if (this.done) return;
    for (let i = 0; i < this.steps; i++) for (const event of this.sim.step()) this.events.push({ row: this.row, event });
    if (this.sim.result !== 'running' && this.decided === Infinity) this.decided = this.row;
    this.write();
    if (this.row >= this.decided + AFTER * RATE && this.row % BLOCK === 0) this.done = true;
  }

  at(row: number, index: number) {
    return this.blocks[Math.floor(row / BLOCK)][(row % BLOCK) * this.layout.size + index];
  }

  /** The ball's way, up to a row. In a machine the loose balls carry the action, so they leave a trail as well. */
  trail(until: number, every: number, withLoose: boolean): Point[] {
    const dots: Point[] = [];
    const last = Math.min(until, this.decided, this.blocks.length * BLOCK - 1);
    for (let r = 0; r <= last; r += every) {
      dots.push({ x: this.at(r, 0), y: this.at(r, 1) });
      for (let k = this.layout.twins; k < this.layout.sizes && this.at(r, k); k += TWIN) if (COPY_KINDS[this.at(r, k)] === 'ball') dots.push({ x: this.at(r, k + 1), y: this.at(r, k + 2) });
      if (!withLoose) continue;
      this.looseIds.forEach((_, i) => {
        const k = this.layout.loose + i * 3;
        const p = { x: this.at(r, k), y: this.at(r, k + 1) };
        if (Math.hypot(p.x - this.at(0, k), p.y - this.at(0, k + 1)) > 4) dots.push(p);
      });
    }
    return dots;
  }

  private write() {
    const { sim, layout } = this;
    this.block ??= new Float32Array(BLOCK * layout.size);
    const b = this.block;
    let k = (this.row % BLOCK) * layout.size;
    const put = (n: number) => { b[k++] = n; };
    const { ball } = sim;
    put(ball.x); put(ball.y); put(ball.angle);
    put(sim.tilt ?? 0);
    put(sim.focus?.y ?? NaN);
    for (const p of sim.loose) { put(p.x); put(p.y); put(p.angle * DEG); }
    for (const p of sim.dominoes) { put(p.x); put(p.y); put(p.angle); }
    for (const p of sim.marbles) { put(p.x); put(p.y); put(p.angle); }
    sim.sunk.forEach(put);
    sim.turned.forEach(put);
    sim.pressed.forEach((s) => put(Math.min(1, s / SINK)));
    sim.standing.forEach((there, i) => put(this.shown[i] = Math.max(0, Math.min(1, this.shown[i] + (there ? 1 : -1) / (FADE * RATE)))));
    sim.broken.forEach((s) => put(Math.min(SHATTER, s)));
    for (const p of sim.copies) { put(COPY_KINDS.indexOf(p.kind)); put(p.x); put(p.y); put(p.angle); put(p.size); }
    const start = (this.row % BLOCK) * layout.size;
    if (layout.corn > layout.sizes) {
      k = start + layout.sizes;
      sim.sizes.forEach(put);
    }
    if (layout.drops > layout.corn) {
      k = start + layout.corn;
      for (const p of sim.kernels) { put(p.x); put(p.y); put(p.angle); put(p.r); }
    }
    if (sim.drops) {
      const { count, x, y, ice } = sim.drops;
      k = start + layout.drops;
      put(count); put(ice);
      for (let i = 0; i < count; i++) { put(x[i]); put(y[i]); }
    }
    if (++this.row % BLOCK === 0) {
      this.blocks.push(b);
      this.block = null;
    }
  }
}
