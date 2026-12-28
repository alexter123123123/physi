// @ts-nocheck
import { Box, Circle, Polygon, Vec2, World, type Body } from 'planck';
export const M = 1 / 100, HZ = 120, FPS = 30, W = 360, H = 320;
export type Thing = { k: string; body?: Body; r?: number; w?: number; h?: number; at?: () => number[]; f: number[][] };
/** One little scene: bodies in planck, water by particle pressure, both pushing each other. */
export class Scene {
  world = new World({ gravity: new Vec2(0, 9.8) });
  things: Thing[] = []; marks: any[] = []; t = 0;
  walls: { x: number; y: number; w: number; h: number; a: number; off?: boolean }[] = [];
  px: number[] = []; py: number[] = []; vx: number[] = []; vy: number[] = []; frozen = false; water: number[][] = [];
  tick: ((t: number) => void)[] = [];
  constructor() { this.world.on('post-solve', () => {}); }
  fixed(k: string, x: number, y: number, w: number, h: number, a = 0, o: any = {}) {
    const b = this.world.createBody({ position: new Vec2(x * M, y * M), angle: (a * Math.PI) / 180 });
    b.createFixture({ shape: new Box((w / 2) * M, (h / 2) * M), friction: o.friction ?? 0.35, restitution: o.restitution ?? 0.2, userData: k });
    const wall = { x, y, w, h, a: (a * Math.PI) / 180 }; this.walls.push(wall);
    return this.add({ k, body: b, w, h, wall, f: [] } as any);
  }
  basket(x: number, y: number, up = 1) {
    const b = this.world.createBody({ position: new Vec2(x * M, y * M), angle: up < 0 ? Math.PI : 0 });
    for (const s of [[[-45, -32], [-37, -32], [-29, 32], [-35, 32]], [[45, -32], [35, 32], [29, 32], [37, -32]], [[-35, 27], [35, 27], [34, 34], [-34, 34]]])
      b.createFixture({ shape: new Polygon(s.map(([a, c]) => new Vec2(a * M, c * M))), friction: 0.6, restitution: 0.05 });
    return this.add({ k: 'basket', body: b, f: [] });
  }
  round(k: string, x: number, y: number, r: number, density: number, restitution = 0.3, o: any = {}) {
    const b = this.world.createBody({ type: 'dynamic', position: new Vec2(x * M, y * M), bullet: true, angularDamping: o.spin ?? 0.4 });
    b.createFixture({ shape: new Circle(r * M), density, restitution, friction: o.friction ?? 0.4, userData: k });
    return this.add({ k, body: b, r, f: [] });
  }
  ball(x: number, y: number) { return this.round('ball', x, y, 15, 1, 0.55); }
  iron(x: number, y: number) { return this.round('iron', x, y, 22, 2, 0.15); }
  box(k: string, x: number, y: number, w: number, h: number, density = 0.6, a = 0) {
    const b = this.world.createBody({ type: 'dynamic', position: new Vec2(x * M, y * M), angle: (a * Math.PI) / 180 });
    b.createFixture({ shape: new Box((w / 2) * M, (h / 2) * M), density, friction: 0.5, restitution: 0.1, userData: k });
    return this.add({ k, body: b, w, h, f: [] });
  }
  add<T extends Thing>(t: T) { this.things.push(t); return t; }
  gone(t: Thing) { if (t.body) { this.world.destroyBody(t.body); t.body = undefined; (t as any).left = true; const w = (t as any).wall; if (w) w.off = true; } }
  mark(k: string, x = 0, y = 0, v = 0) { this.marks.push({ k, t: +this.t.toFixed(2), x, y, v }); }
  drop(x: number, y: number, vx = 0, vy = 0) { this.px.push(x); this.py.push(y); this.vx.push(vx); this.vy.push(vy); }
  // water: double-density relaxation (Clavet 2005), in board units
  static R = 13; static REST = 2.6; static K = 9000; static KN = 26000; static MASS = 0.0048;
  flow(dt: number) {
    const n = this.px.length; if (!n || this.frozen) return;
    const { px, py, vx, vy } = this, R = Scene.R, g = this.world.getGravity().y * 100, ox = px.slice(), oy = py.slice();
    for (let i = 0; i < n; i++) { vy[i] += g * dt; const s = Math.hypot(vx[i], vy[i]); if (s > 700) { vx[i] *= 700 / s; vy[i] *= 700 / s; } px[i] += vx[i] * dt; py[i] += vy[i] * dt; }
    const cells = new Map<number, number[]>(), key = (x: number, y: number) => Math.floor(x / R) * 4096 + Math.floor(y / R);
    for (let i = 0; i < n; i++) { const k = key(px[i], py[i]); const c = cells.get(k); if (c) c.push(i); else cells.set(k, [i]); }
    for (let i = 0; i < n; i++) {
      const near: number[] = [], q: number[] = []; let d = 0, dn = 0;
      for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const j of cells.get(key(px[i] + a * R, py[i] + b * R)) ?? []) {
        if (j === i) continue; const l = Math.hypot(px[j] - px[i], py[j] - py[i]); if (l >= R) continue;
        const s = 1 - l / R; near.push(j); q.push(s); d += s * s; dn += s * s * s;
      }
      const young = Math.min(1, Math.max(0.02, (py[i] - 90) / 90)), P = Math.max(-0.15, d - Scene.REST) * Scene.K * young, Pn = dn * Scene.KN * young; let sx = 0, sy = 0;
      near.forEach((j, m) => {
        const s = q[m]; let x = px[j] - px[i], y = py[j] - py[i]; const l = Math.hypot(x, y) || 1e-3; if (l < 0.01) { x = ((i % 7) - 3) * 0.01; y = ((j % 5) - 2) * 0.01; }
        const D = Math.min(1.6, dt * dt * (P * s + Pn * s * s)) / l / 2;
        // a little stickiness between neighbours that move apart
        const u = ((vx[i] - vx[j]) * x + (vy[i] - vy[j]) * y) / l; const I = u > 0 ? (dt * dt * s * (3 * u)) / l / 2 : 0;
        px[j] += x * (D + I); py[j] += y * (D + I); sx -= x * (D + I); sy -= y * (D + I);
      });
      px[i] += sx; py[i] += sy;
    }
    const rounds = this.things.filter((t) => t.body && t.r && t.k !== 'drop');
    // lift: as much as the water that the ball pushes aside weighs
    for (const t of rounds) {
      const p = t.body!.getPosition(), bx = p.x * 100, by = p.y * 100; let wet = 0, sx = 0, sy = 0, c = 0;
      const near: number[] = []; for (let i = 0; i < n; i++) if (Math.hypot(px[i] - bx, py[i] - by) < t.r! + 16) near.push(i);
      for (let a = 0; a < 16; a++) { const qx = bx + Math.cos((a * Math.PI) / 8) * (t.r! + 5), qy = by + Math.sin((a * Math.PI) / 8) * (t.r! + 5); if (near.some((i) => Math.hypot(px[i] - qx, py[i] - qy) < 9)) wet++; }
      for (const i of near) { sx += vx[i]; sy += vy[i]; c++; } if (!c) continue;
      const share = wet / 16, area = Math.PI * (t.r! * M) ** 2, v = t.body!.getLinearVelocity(), D = 1.35 * area * 2.2 * share;
      t.body!.applyForceToCenter(new Vec2((sx / c * M - v.x) * D, (sy / c * M * 0.35 - v.y) * D - Math.sign(g) * 1.35 * Math.abs(g * M) * area * share), true);
    }
    for (let i = 0; i < n; i++) {
      for (const w of this.walls) {
        if (w.off) continue; const c = Math.cos(w.a), s = Math.sin(w.a), dx = px[i] - w.x, dy = py[i] - w.y; const u = dx * c + dy * s, v = -dx * s + dy * c, hw = w.w / 2 + 3, hh = w.h / 2 + 3;
        if (Math.abs(u) < hw && Math.abs(v) < hh) { let nu = u, nv = v; if (hw - Math.abs(u) < hh - Math.abs(v)) nu = Math.sign(u) * hw; else nv = Math.sign(v) * hh; px[i] = w.x + nu * c - nv * s; py[i] = w.y + nu * s + nv * c; }
      }
      for (const t of rounds) {
        const p = t.body!.getPosition(), bx = p.x * 100, by = p.y * 100, dx = px[i] - bx, dy = py[i] - by, l = Math.hypot(dx, dy) || 1e-3, R2 = t.r! + 3; if (l >= R2) continue;
        const push = R2 - l, nx = dx / l, ny = dy / l; px[i] += nx * push; py[i] += ny * push;
        t.body!.applyLinearImpulse(new Vec2((-nx * push * M * Scene.MASS * 0.15) / dt, (-ny * push * M * Scene.MASS * 0.15) / dt), new Vec2(bx * M, by * M), true);
        const v = t.body!.getLinearVelocity(), wet = 0; if (wet) t.body!.applyLinearImpulse(new Vec2((vx[i] * M - v.x) * wet, (vy[i] * M - v.y) * wet), p, true);
      }
      vx[i] = (px[i] - ox[i]) / dt; vy[i] = (py[i] - oy[i]) / dt;
    }
  }
  run(seconds: number) {
    const per = HZ / FPS;
    for (let s = 0; s <= seconds * HZ; s++) {
      this.t = s / HZ;
      if (s % per === 0) { for (const t of this.things) t.f.push(t.at ? t.at() : t.body ? [t.body.getPosition().x * 100, t.body.getPosition().y * 100, t.body.getAngle(), t.r ?? 1] : [-999, -999, 0, 1]); this.water.push(this.px.flatMap((x, i) => [x, this.py[i]])); }
      for (const f of this.tick) f(this.t);
      this.world.step(1 / HZ, 8, 3); this.flow(1 / HZ);
    }
    return this;
  }
  pos(t: Thing) { const p = t.body!.getPosition(); return [p.x * 100, p.y * 100]; }
}
