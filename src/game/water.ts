import { Vec2, type Body, type Polygon } from 'planck';

import { BASKET } from './shapes';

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
  /** The weight of water against a basketball, which floats high, and against iron, which sinks. */
  light: 1.9, heavy: 1.35,
  /** Drops that leave a tap in a second, and how fast. */
  pour: 120, spout: 420,
};

const COLUMNS = 40;

type Wall = { body: Body; left: number; right: number; top: number; bottom: number; /** x, y, and the way out, for each side. */ sides: Float64Array };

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
  private one = new Int32Array(1);
  private two = new Int32Array(1);
  private close = new Float64Array(1);
  private pairs = 0;
  private walls: Wall[] = [];
  private readonly rows: number;

  constructor(readonly most: number, depth: number, solids: Body[]) {
    const row = () => new Float64Array(most);
    this.x = row(); this.y = row(); this.vx = row(); this.vy = row(); this.oldX = row(); this.oldY = row(); this.crowd = row(); this.press = row();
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
      this.walls.push({ body, sides, left: Math.min(...xs) - WATER.skin, right: Math.max(...xs) + WATER.skin, top: Math.min(...ys) - WATER.skin, bottom: Math.max(...ys) + WATER.skin });
    }
  }

  add(x: number, y: number, vx: number, vy: number) {
    if (this.count >= this.most) return;
    const i = this.count++;
    this.x[i] = x; this.y[i] = y; this.vx[i] = vx; this.vy[i] = vy;
  }

  /** Takes away what ran off the board, and what is at the bottom of the barrel, which leaks: a full one would let nothing in. The last drop gets its place in the row. */
  tidy(barrel: { x: number; y: number; upside?: boolean }) {
    const way = barrel.upside ? -1 : 1;
    for (let i = this.count - 1; i >= 0; i--) {
      const inside = Math.abs(this.x[i] - barrel.x) < BASKET.inside.halfWidth && (this.y[i] - barrel.y) * way > 12 && (this.y[i] - barrel.y) * way < 34;
      if (!inside && this.x[i] > -60 && this.x[i] < 450 && this.y[i] > -160) continue;
      const last = --this.count;
      this.x[i] = this.x[last]; this.y[i] = this.y[last]; this.vx[i] = this.vx[last]; this.vy[i] = this.vy[last];
    }
  }

  /** One round. `gravity` in m/s², and `rounds` are the balls that float or sink in it. */
  flow(dt: number, gravity: number, rounds: { body: Body; r: number }[]) {
    const { x, y, vx, vy, oldX, oldY } = this;
    const n = this.count;
    if (!n) return;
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
    const lift = body.getMass() < 1.5 * area ? WATER.light : WATER.heavy;
    body.applyForceToCenter(new Vec2(((sx / c) * M - v.x) * drag, ((sy / c) * M * 0.4 - v.y) * drag - lift * gravity * area * share * dense * calm), true);
    body.setAngularVelocity(body.getAngularVelocity() * (1 - 2 * share * dt));
  }

  /** Out of the boards by the shortest way. */
  private wall() {
    const { x, y } = this;
    for (const w of this.walls) {
      if (!w.body.isActive()) continue;
      const { sides, left, right, top, bottom } = w;
      for (let i = 0; i < this.count; i++) {
        const px = x[i];
        const py = y[i];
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

  /** Whether hardly anything flows any more. */
  get still() {
    let fast = 0;
    for (let i = 0; i < this.count; i++) if (this.y[i] > 0 && Math.abs(this.vx[i]) + Math.abs(this.vy[i]) > 60) fast++;
    return fast < this.count * 0.04;
  }
}
