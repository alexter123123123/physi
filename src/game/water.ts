import { Vec2, type Body, type Polygon } from 'planck';

import { BASKET, BUCKET, facing, RING } from './shapes';
import type { Copier, Hoist, Pool, Spot } from './types';

const M = 1 / 100; // board units -> metres

/**
 * Water is many small drops that push each other apart when they get close (Clavet and others, 2005). It is not made of circles in the
 * physics engine: those pile up like marbles. Everything here works on flat rows of numbers and looks at each pair of drops once, because
 * an iPhone has to work out a second of water in much less than a second.
 */
export const WATER = {
  /** How far a drop feels its neighbours, in board units. In still water they are about half of this apart. */
  reach: 16,
  /** How much a drop is kept away from a wall. */
  skin: 4,
  /** How crowded it is in still water, how firmly it goes back to that, and how firmly two drops keep apart. */
  rest: 2.2, stiff: 4200, near: 9000,
  /** Drops that move apart hold on to each other a little. */
  sticky: 9,
  /** Units a second. Nothing falls faster, so nothing falls through a board. */
  fastest: 700,
  /** The weight of water against a basketball, which floats high, and against steel, which sinks. */
  light: 4, heavy: 1.35,
  /** Drops that leave a tap in a second, and how fast. */
  pour: 120, spout: 420,
  /** Kilograms. A bucket full of water is a little heavier than what it can hold. */
  weight: 0.0062,
  /** Seconds before a drop that was doubled can be doubled again. */
  again: 0.25,
  /** Units a second. Slower than this it is standing water, which does not cross anything. */
  wakes: 60,
};

const COLUMNS = 40;

type Wall = { body: Body; /** Where it stood when its sides were measured. Buckets and gates go up and down. */ from: number; left: number; right: number; top: number; bottom: number; /** x, y, and the way out, for each side. */ sides: Float64Array };

export class Water {
  count = 0;
  readonly x: Float64Array;
  readonly y: Float64Array;
  private vx: Float64Array;
  private vy: Float64Array;
  private oldX: Float64Array;
  private oldY: Float64Array;
  private crowd: Float64Array;
  private press: Float64Array;
  private next: Int32Array;
  private cell: Int32Array;
  private heads: Int32Array;
  /** Until when a drop cannot be doubled. */
  private wait: Float64Array;
  /** Seconds since it froze, or 0. */
  ice = 0;
  private one = new Int32Array(1);
  private two = new Int32Array(1);
  private close = new Float64Array(1);
  private pairs = 0;
  private walls: Wall[] = [];
  private readonly rows: number;

  constructor(readonly most: number, depth: number, solids: Body[]) {
    const row = () => new Float64Array(most);
    this.x = row(); this.y = row(); this.vx = row(); this.vy = row(); this.oldX = row(); this.oldY = row(); this.crowd = row(); this.press = row(); this.wait = row();
    this.next = new Int32Array(most);
    this.cell = new Int32Array(most);
    this.one = new Int32Array(most * 40);
    this.two = new Int32Array(most * 40);
    this.close = new Float64Array(most * 40);
    this.rows = Math.ceil((depth + 400) / WATER.reach) + 2;
    this.heads = new Int32Array(COLUMNS * this.rows);
    for (const body of solids) for (let f = body.getFixtureList(); f; f = f.getNext()) {
      const shape = f.getShape();
      if (shape.getType() !== 'polygon') continue;
      const points = (shape as Polygon).m_vertices.map((p) => { const q = body.getWorldPoint(p); return { x: q.x / M, y: q.y / M }; });
      const mid = { x: points.reduce((n, p) => n + p.x, 0) / points.length, y: points.reduce((n, p) => n + p.y, 0) / points.length };
      const sides = new Float64Array(points.length * 4);
      points.forEach((p, i) => {
        const q = points[(i + 1) % points.length];
        const long = Math.hypot(q.x - p.x, q.y - p.y) || 1;
        let [nx, ny] = [(q.y - p.y) / long, (p.x - q.x) / long];
        if ((mid.x - p.x) * nx + (mid.y - p.y) * ny > 0) [nx, ny] = [-nx, -ny];
        sides.set([p.x, p.y, nx, ny], i * 4);
      });
      const [xs, ys] = [points.map((p) => p.x), points.map((p) => p.y)];
      this.walls.push({ body, sides, from: body.getPosition().y / M, left: Math.min(...xs) - WATER.skin, right: Math.max(...xs) + WATER.skin, top: Math.min(...ys) - WATER.skin, bottom: Math.max(...ys) + WATER.skin });
    }
  }

  add(x: number, y: number, vx: number, vy: number) {
    if (this.count >= this.most) return;
    const i = this.count++;
    this.x[i] = x; this.y[i] = y; this.vx[i] = vx; this.vy[i] = vy; this.wait[i] = 0;
  }

  /** The last drop gets its place in the row. */
  private remove(i: number) {
    const last = --this.count;
    this.x[i] = this.x[last]; this.y[i] = this.y[last]; this.vx[i] = this.vx[last]; this.vy[i] = this.vy[last]; this.wait[i] = this.wait[last];
  }

  /** Takes away what ran off the board, and what is at the bottom of the barrel, which leaks: a full one would let nothing in. A barrel in a lake stays full. */
  tidy(barrel: { x: number; y: number; upside?: boolean }, leaks: boolean) {
    const way = barrel.upside ? -1 : 1;
    for (let i = this.count - 1; i >= 0; i--) {
      const inside = leaks && Math.abs(this.x[i] - barrel.x) < BASKET.inside.halfWidth && (this.y[i] - barrel.y) * way > 12 && (this.y[i] - barrel.y) * way < 34;
      if (!inside && this.x[i] > -60 && this.x[i] < 450 && this.y[i] > -160) continue;
      this.remove(i);
    }
  }

  /** Fills a tub, and lets the water come to rest around the balls that lie in it. */
  fill({ x, y, width, drops }: Pool, gravity: number, rounds: { x: number; y: number; r: number }[]) {
    const gap = 6.4;
    const wide = Math.max(1, Math.floor((width - 2 * WATER.skin) / gap));
    const from = this.count;
    for (let i = 0; i < drops; i++) {
      const row = Math.floor(i / wide);
      this.add(x + ((i % wide) - (wide - 1) / 2 + (row % 2 ? 0.25 : -0.25)) * gap, y - WATER.skin - 2 - row * gap * 0.92, 0, 0);
    }
    for (let k = 0; k < 150; k++) {
      this.flow(1 / 120, gravity, []);
      for (const ball of rounds) for (let i = from; i < this.count; i++) {
        const dx = this.x[i] - ball.x;
        const dy = this.y[i] - ball.y;
        const d = Math.hypot(dx, dy) || 0.01;
        if (d < ball.r + WATER.skin) { this.x[i] = ball.x + (dx / d) * (ball.r + WATER.skin); this.y[i] = ball.y + (dy / d) * (ball.r + WATER.skin); }
      }
      for (let i = from; i < this.count; i++) { this.vx[i] *= 0.9; this.vy[i] *= 0.9; }
    }
    for (let i = from; i < this.count; i++) this.vx[i] = this.vy[i] = 0;
  }

  /** One round. `gravity` in m/s², and `rounds` are the balls that float or sink in it. */
  flow(dt: number, gravity: number, rounds: { body: Body; r: number }[]) {
    const { x, y, vx, vy, oldX, oldY } = this;
    const n = this.count;
    if (!n || this.ice) return;
    const g = (gravity / M) * dt;
    for (let i = 0; i < n; i++) {
      vy[i] += g;
      const speed = Math.sqrt(vx[i] * vx[i] + vy[i] * vy[i]);
      if (speed > WATER.fastest) { vx[i] *= WATER.fastest / speed; vy[i] *= WATER.fastest / speed; }
      oldX[i] = x[i]; oldY[i] = y[i];
      x[i] += vx[i] * dt; y[i] += vy[i] * dt;
    }
    this.pair();
    this.push(dt);
    for (const ball of rounds) this.carry(ball.body, ball.r, dt, gravity);
    this.wall();
    for (let i = 0; i < n; i++) { vx[i] = (x[i] - oldX[i]) / dt; vy[i] = (y[i] - oldY[i]) / dt; }
  }

  /** Finds every two drops that feel each other, once. */
  private pair() {
    const { x, y, next, cell, heads, one, two, close, crowd, press } = this;
    const R = WATER.reach;
    const n = this.count;
    const most = one.length;
    heads.fill(-1);
    let k = 0;
    for (let i = 0; i < n; i++) {
      crowd[i] = 0; press[i] = 0;
      const cx = Math.max(1, Math.min(COLUMNS - 2, Math.floor((x[i] + 100) / R)));
      const cy = Math.max(1, Math.min(this.rows - 2, Math.floor((y[i] + 200) / R)));
      const c = cy * COLUMNS + cx;
      cell[i] = c;
      // Only drops that are already in the boxes, so each pair comes up once.
      for (let row = -COLUMNS; row <= COLUMNS; row += COLUMNS) for (let col = -1; col < 2; col++) {
        for (let j = heads[c + row + col]; j >= 0; j = next[j]) {
          const dx = x[j] - x[i];
          const dy = y[j] - y[i];
          const d = dx * dx + dy * dy;
          if (d >= R * R || k >= most) continue;
          const s = 1 - Math.sqrt(d) / R;
          one[k] = i; two[k] = j; close[k] = s; k++;
          crowd[i] += s * s; crowd[j] += s * s;
          press[i] += s * s * s; press[j] += s * s * s;
        }
      }
      next[i] = heads[c];
      heads[c] = i;
    }
    this.pairs = k;
  }

  private push(dt: number) {
    const { x, y, vx, vy, one, two, close, crowd, press } = this;
    const R = WATER.reach;
    for (let i = 0; i < this.count; i++) {
      crowd[i] = Math.max(-0.12, crowd[i] - WATER.rest) * WATER.stiff;
      press[i] *= WATER.near;
    }
    const half = (dt * dt) / 2;
    for (let k = 0; k < this.pairs; k++) {
      const i = one[k];
      const j = two[k];
      const s = close[k];
      let dx = x[j] - x[i];
      let dy = y[j] - y[i];
      let d = Math.sqrt(dx * dx + dy * dy);
      if (d < 0.01) { dx = ((i % 7) - 3) * 0.01 || 0.01; dy = ((j % 5) - 2) * 0.01; d = 0.03; }
      let by = (crowd[i] + crowd[j]) * s + (press[i] + press[j]) * s * s;
      const away = ((vx[i] - vx[j]) * dx + (vy[i] - vy[j]) * dy) / d;
      if (away > 0) by += away * WATER.sticky * s;
      const most = R * 0.12;
      const move = Math.min(most, by * half) / d;
      x[j] += dx * move; y[j] += dy * move;
      x[i] -= dx * move; y[i] -= dy * move;
    }
  }

  /** The lift on a ball is the weight of the water it pushes aside, and the water around it drags it along. */
  private carry(body: Body, r: number, dt: number, gravity: number) {
    const { x, y, vx, vy } = this;
    const p = body.getPosition();
    const bx = p.x / M;
    const by = p.y / M;
    const out = r + WATER.skin;
    const far = r + WATER.reach * 0.9;
    let wet = 0;
    let sx = 0;
    let sy = 0;
    let c = 0;
    for (let i = 0; i < this.count; i++) {
      const dx = x[i] - bx;
      const dy = y[i] - by;
      if (dx > far || dx < -far || dy > far || dy < -far) continue;
      const d = Math.sqrt(dx * dx + dy * dy) || 0.01;
      if (d >= far) continue;
      c++; sx += vx[i]; sy += vy[i];
      wet |= 1 << (Math.floor((Math.atan2(dy, dx) / Math.PI + 1) * 8) & 15);
      if (d < out) { x[i] += (dx / d) * (out - d); y[i] += (dy / d) * (out - d); }
    }
    if (c < 3) return;
    // Counted in sixteen directions. A ball in a corner has wood on some sides, and water lifts it all the same.
    let share = 0;
    for (let k = 0; k < 16; k++) if (wet & (1 << k)) share += 1;
    share = Math.max(0, Math.min(1, (share - 2) / 9));
    // Spray and falling water do not carry anything: only water that is dense and slow does.
    const full = (Math.PI * (far * far - out * out)) / 39;
    const dense = Math.min(1, (1.8 * c) / (full * Math.max(share, 0.2)));
    const calm = Math.max(0, 1 - Math.hypot(sx, sy) / c / 260);
    const v = body.getLinearVelocity();
    const area = Math.PI * (r * M) ** 2;
    const drag = 3 * area * share;
    // Going up and down in water makes waves, and that costs speed. Without it a ball would bob for ever.
    // What floats goes where the water goes, also when only its underside is wet.
    const along = 6 * area * Math.max(share, Math.min(0.4, share * 3));
    const waves = 9 * area * Math.min(1, share * 2.5) * dense;
    const solid = body.getMass() / area;
    const lift = solid < 1.3 ? WATER.light : Math.min(WATER.heavy, solid * 0.75);
    body.applyForceToCenter(new Vec2(((sx / c) * M - v.x) * along, ((sy / c) * M * 0.4 - v.y) * drag - v.y * waves - lift * gravity * area * share * dense * calm), true);
    body.setAngularVelocity(body.getAngularVelocity() * (1 - 2 * share * dt));
  }

  /** Out of the boards by the shortest way. */
  private wall() {
    const { x, y } = this;
    for (const w of this.walls) {
      if (!w.body.isActive()) continue;
      const { sides, left, right, top, bottom } = w;
      const moved = w.body.getPosition().y / M - w.from;
      for (let i = 0; i < this.count; i++) {
        const px = x[i];
        const py = y[i] - moved;
        if (px < left || px > right || py < top || py > bottom) continue;
        let best = -1e9;
        let nx = 0;
        let ny = 0;
        for (let k = 0; k < sides.length; k += 4) {
          const d = (px - sides[k]) * sides[k + 2] + (py - sides[k + 1]) * sides[k + 3];
          if (d > best) { best = d; nx = sides[k + 2]; ny = sides[k + 3]; }
        }
        if (best >= WATER.skin) continue;
        x[i] += nx * (WATER.skin - best);
        y[i] += ny * (WATER.skin - best);
      }
    }
  }

  /** Through the teleports, like everything else. */
  warp(rings: readonly Spot[]) {
    if (this.ice) return;
    for (let k = 0; k < rings.length; k++) {
      const ring = rings[k];
      const other = rings[k ^ 1];
      if (!other) continue;
      const n = facing(ring);
      const out = facing(other);
      for (let i = 0; i < this.count; i++) {
        const dx = this.x[i] - ring.x;
        const dy = this.y[i] - ring.y;
        const ahead = dx * n.x + dy * n.y;
        if (ahead < -RING.height / 2 || ahead > RING.height / 2 + 6) continue;
        const aside = dx * n.y - dy * n.x;
        if (Math.abs(aside) > RING.opening / 2 || this.vx[i] * n.x + this.vy[i] * n.y > 0) continue;
        const speed = Math.max(180, Math.hypot(this.vx[i], this.vy[i]));
        const far = RING.height / 2 + 9;
        this.x[i] = other.x + out.x * far - out.y * aside * 0.7;
        this.y[i] = other.y + out.y * far + out.x * aside * 0.7;
        this.vx[i] = out.x * speed;
        this.vy[i] = out.y * speed;
      }
    }
  }

  /** Every drop that crosses a times two line becomes two, as long as there is room for more. Returns where, for a sparkle. */
  double(lines: readonly Copier[], now: number, dt: number) {
    if (this.ice) return;
    for (const c of lines) {
      const n = facing(c);
      const before = this.count;
      for (let i = 0; i < before && this.count < this.most; i++) {
        const dx = this.x[i] - c.x;
        const dy = this.y[i] - c.y;
        const side = dx * n.x + dy * n.y;
        const was = side - (this.vx[i] * n.x + this.vy[i] * n.y) * dt;
        const along = dy * n.x - dx * n.y;
        if (side > 0 === was > 0 || Math.abs(along) > c.width / 2 - 8 || this.wait[i] > now) continue;
        if (Math.abs(this.vx[i]) + Math.abs(this.vy[i]) < WATER.wakes) continue;
        this.wait[i] = now + WATER.again;
        this.add(this.x[i] - n.y * 5, this.y[i] + n.x * 5, this.vx[i], this.vy[i]);
        this.wait[this.count - 1] = now + WATER.again;
        this.x[i] += n.y * 5; this.y[i] -= n.x * 5;
      }
    }
  }

  /** How heavy the water in a bucket is, in kilograms. */
  load({ bucket }: Hoist, sunk: number) {
    if (this.ice) return 0;
    let n = 0;
    for (let i = 0; i < this.count; i++) {
      if (Math.abs(this.x[i] - bucket.x) < BUCKET.width / 2 && Math.abs(this.y[i] - bucket.y - sunk) < BUCKET.height / 2 + 6) n++;
    }
    return n * WATER.weight;
  }

  /**
   * Turns everything to ice where it is, and returns its outline as closed loops. Drops that hang on to nothing are lost.
   * `rounds` keep a little room around them, `spouts` are where a stream hangs from.
   */
  freeze(rounds: readonly { x: number; y: number; r: number }[], spouts: readonly { x: number; y: number }[]): { x: number; y: number }[][] {
    this.pair();
    // Which drops belong together: follow the pairs until nothing changes.
    const n = this.count;
    const group = new Int32Array(n).map((_, i) => i);
    const top = (i: number) => { while (group[i] !== i) i = group[i] = group[group[i]]; return i; };
    for (let k = 0; k < this.pairs; k++) if (this.close[k] > 0.12) group[top(this.one[k])] = top(this.two[k]);
    const size = new Int32Array(n);
    const holds = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const g = top(i);
      const [x, y] = [this.x[i], this.y[i]];
      size[g]++;
      if (spouts.some((s) => Math.hypot(s.x - x, s.y - y) < 45)) holds[g] = 1;
      for (const w of this.walls) if (w.body.isActive() && w.body.isStatic() && x > w.left - 2 && x < w.right + 2 && y > w.top - 2 && y < w.bottom + 2) holds[g] = 1;
    }
    const stays = Array.from({ length: n }, (_, i) => size[top(i)] > 9 && holds[top(i)] === 1);
    for (let i = n - 1; i >= 0; i--) if (!stays[i]) this.remove(i);
    this.ice = 1e-6;
    return outline(this, rounds);
  }

  /** Whether hardly anything flows any more. */
  get still() {
    if (this.ice) return true;
    let fast = 0;
    for (let i = 0; i < this.count; i++) if (this.y[i] > 0 && Math.abs(this.vx[i]) + Math.abs(this.vy[i]) > 60) fast++;
    return fast < this.count * 0.04;
  }
}

const CELL = 6; // units between two points at which the water is measured
const FEEL = 14; // how far around it a drop counts
/** How much further the ice stays away from something, for every unit it is bigger than a bowling ball: a film on top of it is no lid. */
const ROOM = 0.8;
const EDGE = 0.42; // from here on it is ice

/** The outline of the water, by marching squares: every square between four points is crossed by the edge or not. */
function outline({ count, x, y }: Water, rounds: readonly { x: number; y: number; r: number }[]) {
  if (!count) return [];
  let [left, top, right, bottom] = [1e9, 1e9, -1e9, -1e9];
  for (let i = 0; i < count; i++) { left = Math.min(left, x[i]); right = Math.max(right, x[i]); top = Math.min(top, y[i]); bottom = Math.max(bottom, y[i]); }
  left -= 3 * CELL; top -= 3 * CELL;
  const w = Math.ceil((right - left) / CELL) + 4;
  const h = Math.ceil((bottom - top) / CELL) + 4;
  const wet = new Float64Array(w * h);
  for (let i = 0; i < count; i++) {
    const cx = Math.round((x[i] - left) / CELL);
    const cy = Math.round((y[i] - top) / CELL);
    for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) {
      const [gx, gy] = [cx + a, cy + b];
      if (gx < 0 || gy < 0 || gx >= w || gy >= h) continue;
      const d = (left + gx * CELL - x[i]) ** 2 + (top + gy * CELL - y[i]) ** 2;
      if (d < FEEL * FEEL) wet[gy * w + gx] += (1 - d / (FEEL * FEEL)) ** 2;
    }
  }
  for (const o of rounds) for (let gy = 0; gy < h; gy++) for (let gx = 0; gx < w; gx++) {
    const d = Math.hypot(left + gx * CELL - o.x, top + gy * CELL - o.y) - o.r;
    const room = 5 + Math.max(0, o.r - 22) * ROOM;
    if (d < room) wet[gy * w + gx] = Math.min(wet[gy * w + gx], EDGE * Math.max(0, d / room) * 0.99);
  }
  // Every edge point lies between two neighbours, and gets a number of its own. The ice is always on the same hand.
  const next = new Map<number, number>();
  const spot = (id: number) => {
    const down = id % 2;
    const g = (id - down) / 2;
    const o = down ? g + w : g + 1;
    const t = (EDGE - wet[g]) / (wet[o] - wet[g]);
    const [gx, gy] = [g % w, Math.floor(g / w)];
    return { x: left + (gx + (down ? 0 : t)) * CELL, y: top + (gy + (down ? t : 0)) * CELL };
  };
  for (let gy = 0; gy < h - 1; gy++) for (let gx = 0; gx < w - 1; gx++) {
    const g = gy * w + gx;
    const [a, b, c, d] = [wet[g] >= EDGE, wet[g + 1] >= EDGE, wet[g + w + 1] >= EDGE, wet[g + w] >= EDGE];
    const [north, east, south, west] = [g * 2, (g + 1) * 2 + 1, (g + w) * 2, g * 2 + 1];
    if (a && !b) next.set(north, d ? (c ? east : south) : (c ? east : west));
    if (b && !c) next.set(east, a ? (d ? south : west) : (d ? south : north));
    if (c && !d) next.set(south, b ? (a ? west : north) : (a ? west : east));
    if (d && !a) next.set(west, c ? (b ? north : east) : (b ? north : south));
  }
  const loops: { x: number; y: number }[][] = [];
  while (next.size) {
    const from = next.keys().next().value!;
    const loop: { x: number; y: number }[] = [];
    for (let at: number | undefined = from; at !== undefined && next.has(at);) {
      loop.push(spot(at));
      const to: number = next.get(at)!;
      next.delete(at);
      at = to;
    }
    const thin = simple(soft(loop));
    if (thin.length > 3) loops.push(thin);
  }
  return loops;
}

/** Takes the small steps out of a loop. */
function soft(loop: { x: number; y: number }[]) {
  let now = loop;
  for (let round = 0; round < 3; round++) now = now.map((p, i) => {
    const a = now[(i + now.length - 1) % now.length];
    const b = now[(i + 1) % now.length];
    return { x: (a.x + 2 * p.x + b.x) / 4, y: (a.y + 2 * p.y + b.y) / 4 };
  });
  return now;
}

/** Leaves out points that lie on a straight line, and those too close to the one before. */
function simple(loop: { x: number; y: number }[]) {
  const out: { x: number; y: number }[] = [];
  loop.forEach((p, i) => {
    const a = out[out.length - 1];
    const b = loop[(i + 1) % loop.length];
    if (a) {
      const far = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      if (Math.hypot(p.x - a.x, p.y - a.y) < 1.5 || (far < 40 && Math.abs((p.x - a.x) * (b.y - a.y) - (p.y - a.y) * (b.x - a.x)) / far < 0.35)) return;
    }
    out.push(p);
  });
  return out;
}
