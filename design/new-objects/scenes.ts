// @ts-nocheck
import { Box, Circle, PrismaticJoint, Vec2 } from 'planck';
import { M, Scene } from './kit';
const near = (a: number[], x: number, y: number, r: number) => Math.hypot(a[0] - x, a[1] - y) < r;
const rnd = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const button = (s: Scene, x: number, y: number, look: string) => { s.fixed('hidden', x, y - 4, 40, 16); const p = { k: 'button', look, x, y, down: false, f: [] as number[][], at: () => [x, y, 0, p.down ? 1 : 0] }; s.add(p as any); return p; };

const PX = +(process.env.PX ?? 44), SEED = +(process.env.SEED ?? 1), BX = +(process.env.BX ?? 60);
export function water() {
  const s = new Scene();
  s.fixed('wood', 95, 296, 176, 16); s.fixed('wood', 13, 190, 12, 196); s.fixed('wood', 177, 244, 12, 88); s.fixed('wood', 220, 214, 78, 12, 11);
  const b = s.round('ball', BX, 273, 15, +(process.env.D ?? 0.8), 0.55), i = s.iron(128, 266); s.basket(300, 278); s.fixed('wood', 351, 196, 10, 150); s.mark('pipe', PX, 0);
  let c = 0; s.tick.push((t) => { if (t > 0.6 && c < 760) { c++; s.drop(PX - 5 + (c % 3) * 5, 34, 0, 270); } if (c === 760) { s.mark('off'); c++; } });
  return s.run(8);
}
export function frost() {
  const s = new Scene();
  s.fixed('wood', 40, 176, 80, 14); s.fixed('wood', 72, 230, 12, 110); s.fixed('wood', 232, 244, 12, 90); s.fixed('wood', 152, 280, 172, 14); 
  s.fixed('wood', 40, 118, 74, 12, 14); s.basket(300, 272);
  const bt = button(s, 326, 130, 'frost'); s.fixed('wood', 326, 142, 58, 12); 
  for (let y = 192; y < 270; y += 6.3) for (let x = 82; x < 224; x += 6.8) s.drop(x + (Math.round(y) % 2) * 3, y);
  const i = s.iron(326, 38), b = s.ball(24, 92); const hold = [s.world.createBody(), s.world.createBody()];
  const pin = (t: any) => t.body.setType('static'); pin(i); pin(b);
  s.tick.push((t) => {
    if (t > 0.9 && i.body!.getType() === 'static') { i.body!.setType('dynamic'); i.body!.setAwake(true); s.mark('go'); }
    if (!bt.down && near(s.pos(i), 326, 94, 8)) { bt.down = true; s.mark('press'); }
    if (bt.down && !s.frozen) { s.frozen = true; const y = [...s.py].sort((a, b) => a - b)[Math.floor(s.py.length * 0.06)] - 3; s.fixed('ice', 152, y + 6, 148, 12, 0, { friction: 0.01, restitution: 0.1 }); s.mark('freeze', 152, y); (s as any).when = s.t; }
    if (s.frozen && s.t > (s as any).when + 0.7 && b.body!.getType() === 'static') { b.body!.setType('dynamic'); b.body!.setAwake(true); }
  });
  return s.run(6);
}
export function boom() {
  const s = new Scene(); const r = rnd(11);
  s.fixed('wood', 180, 302, 360, 16); s.basket(306, 260);
  const all: any[] = []; for (let row = 0; row < 6; row++) for (let k = 0; k < 2; k++) all.push(s.box('crate', 160 + k * 27, 280.5 - row * 27, 26, 26, 0.5));
  const b = s.ball(98, 279); let off = false; s.add({ k: 'tnt', f: [], at: () => [58, 294, 0, off ? 0 : 1] } as any);
  s.tick.push((t) => {
    if (t < 2 || off) return; off = true; s.mark('boom', 58, 280);
    b.body!.setLinearVelocity(new Vec2(2.15, -6.2)); b.body!.setAngularVelocity(9);
    for (const o of all) { const p = s.pos(o), dx = p[0] - 58, dy = p[1] - 330, d = Math.hypot(dx, dy); o.body.setLinearVelocity(new Vec2((dx / d) * (2.6 + r() * 1.6) * (p[1] > 200 ? 0.55 : 1), (dy / d) * (3.5 + r() * 3))); o.body.setAngularVelocity((r() - 0.5) * 22); }
  });
  return s.run(5.5);
}
export function flip() {
  const s = new Scene(); s.fixed('hidden', 180, -30, 360, 10); s.fixed('hidden', -6, 160, 10, 400);
  s.fixed('wood', 180, 312, 360, 16); s.fixed('wood', 122, 107, 280, 14, -6); s.basket(298, 42, -1);
  const b = s.ball(176, 199); s.fixed('wood', 176, 221, 60, 14); s.fixed('hidden', 366, 160, 10, 300);
  s.fixed('wood', 66, 236, 104, 12); for (let k = 0; k < 4; k++) s.box('domino', 30 + k * 24, 207, 8, 46, 1.2);
  const bt = button(s, 306, 300, 'flip'); const m = s.round('marble', 306, 170, 9, 1.4, 0.2);
  for (let k = 0; k < 14; k++) s.round('marble', 40 + (k % 7) * 19 + Math.floor(k / 7) * 9, 294 - Math.floor(k / 7) * 17, 9, 1.4, 0.2);
  m.body!.setType('static');
  s.tick.push((t) => {
    if (t > 1 && m.body!.getType() === 'static') { m.body!.setType('dynamic'); m.body!.setAwake(true); }
    if (!bt.down && near(s.pos(m), 306, 281, 9)) { bt.down = true; s.mark('flip'); s.world.setGravity(new Vec2(0, -7.5)); for (let q = s.world.getBodyList(); q; q = q.getNext()) q.setAwake(true); }
  });
  return s.run(6);
}
export function magnet() {
  const s = new Scene();
  s.fixed('wood', 90, 216, 150, 14); s.fixed('wood', 318, 158, 12, 90); s.basket(276, 280); s.fixed('steel', 330, 60, 46, 60);
  const i = s.iron(52, 187), b = s.ball(100, 194); let on = false;
  s.add({ k: 'magnet', f: [], at: () => [330, 60, 0, on ? 1 : 0] } as any);
  s.tick.push((t) => {
    if (t > 1.2 && !on) { on = true; s.mark('magnet', 306, 60); }
    if (on && i.body) { const p = s.pos(i), dx = 306 - p[0], dy = 60 - p[1], d = Math.hypot(dx, dy); const f = i.body.getMass() * Math.min(60, 9 + 90000 / (d * d + 900)); i.body.applyForceToCenter(new Vec2((dx / d) * f, (dy / d) * f), true); if (d < 42) { const v = i.body.getLinearVelocity(); i.body.setLinearVelocity(new Vec2(v.x * 0.8, v.y * 0.8)); i.body.setAngularVelocity(i.body.getAngularVelocity() * 0.9); } }
  });
  return s.run(5);
}
export function grow() {
  const s = new Scene();
  const m = s.round('marble', 92, 34, 9, 1.4, 0.1); m.body!.setType('static'); s.add({ k: 'ring', f: [], at: () => [92, 96, 0, 1] } as any);
  s.fixed('wood', 40, 166, 10, 116); s.fixed('wood', 144, 126, 10, 36);
  const panes = [140, 166, 192].map((y) => s.fixed('glass', 92, y, 94, 9)); 
  s.fixed('wood', 106, 232, 146, 12, 9); s.fixed('wood', 218, 244, 84, 12); const b = s.ball(210, 223); s.basket(322, 276);
  let big = false;
  s.tick.push((t) => {
    if (t > 0.9 && m.body!.getType() === 'static') { m.body!.setType('dynamic'); m.body!.setAwake(true); }
    const p = s.pos(m);
    if (!big && p[1] > 94) { big = true; s.mark('grow', 92, 100); m.r = 33; m.body!.destroyFixture(m.body!.getFixtureList()!); m.body!.createFixture({ shape: new Circle(0.33), density: 3, friction: 0.4, restitution: 0.05 }); m.body!.setLinearVelocity(new Vec2(0, 1.8)); }
    if (big) panes.forEach((g) => { if (g.body && p[1] + 33 > (g as any).h0) { s.mark('smash', 92, (g as any).h0, 94); s.gone(g); const v = m.body!.getLinearVelocity(); m.body!.setLinearVelocity(new Vec2(v.x, v.y * 0.96)); } });
  });
  panes.forEach((g, k) => ((g as any).h0 = [140, 166, 192][k] - 6));
  return s.run(5);
}
export function copy() {
  const s = new Scene(); const r = rnd(7);
  const rows = [44, 76, 108, 140, 172]; s.add({ k: 'copier', f: [], at: () => [95, 0, 0, 1] } as any);
  s.fixed('wood', 14, 118, 10, 196); s.fixed('wood', 180, 102, 10, 188);
  const made = new Map<any, number>(); let count = 0; const live: any[] = [];
  const add = (x: number, y: number, vx: number, vy: number, seen: number) => { const m = s.round('marble', x, y, 9, 1.4, 0.35, { friction: 0.1 }); m.body!.setLinearVelocity(new Vec2(vx, vy)); made.set(m, seen); live.push(m); count++; return m; };
  const first = add(95, 18, 0, 0, 0); first.body!.setType('static');
  // the marbles run down into a bucket, which pulls up the gate
  s.fixed('wood', 97, 226, 180, 10, 9);
  const kin = (k: string, x: number, y: number, boxes: number[][]) => { const b = s.world.createBody({ type: 'kinematic', position: new Vec2(x * M, y * M) }); for (const [cx, cy, w, h] of boxes) b.createFixture({ shape: new Box((w / 2) * M, (h / 2) * M, new Vec2(cx * M, cy * M)), friction: 0.4 }); return s.add({ k, body: b, f: [] }); };
  const bk = kin('bucket', 220, 268, [[-29, 0, 5, 46], [29, 0, 5, 46], [0, 21, 64, 5]]), gate = kin('gate', 268, 96, [[0, 0, 10, 70]]); s.mark('rope', 220, 268, 14);
  const b = s.ball(238, 107); s.fixed('wood', 258, 130, 62, 12, 7); s.basket(318, 262);
  s.tick.push((t) => {
    if (t > 0.8 && first.body!.getType() === 'static') { first.body!.setType('dynamic'); first.body!.setAwake(true); }
    for (const m of [...live]) { const n = made.get(m)!, p = s.pos(m); if (n < rows.length && p[1] > rows[n]) { made.set(m, n + 1); const v = m.body!.getLinearVelocity(), side = 0.35 + r() * 0.75; m.body!.setLinearVelocity(new Vec2(-side, v.y * 0.5)); add(p[0] + 6, p[1] + 1, side, v.y * 0.5, n + 1); m.body!.setPosition(new Vec2((p[0] - 6) * M, p[1] * M)); s.mark('copy', p[0], rows[n], count); } }
    const y = bk.body!.getPosition().y * 100, inside = live.filter((m) => { const p = s.pos(m); return Math.abs(p[0] - 220) < 30 && Math.abs(p[1] - y) < 40; }).length;
    const go = inside > 7 && y < 296 ? 0.45 : 0; bk.body!.setLinearVelocity(new Vec2(0, go)); gate.body!.setLinearVelocity(new Vec2(0, -go * 1.6));
  });
  return s.run(6);
}
export function popcorn() {
  const s = new Scene(); const r = rnd(SEED);
  s.fixed('wood', 90, 298, 152, 14); s.fixed('wood', 20, 180, 12, 222); s.fixed('wood', 160, 246, 12, 90); s.fixed('wood', 202, 217, 88, 12, 20); s.basket(300, 278);
  s.fixed('hidden', -2, 180, 32, 222); s.fixed('hidden', 190, 266, 48, 66); s.fixed('hidden', 90, 316, 260, 30); s.add({ k: 'stove', f: [], at: () => [90, 298, 0, s.t > 0.8 ? 1 : 0] } as any);
  const corn: any[] = []; for (let k = 0; k < 70; k++) corn.push(s.round('corn', 33 + (k % 15) * 8.1 + (Math.floor(k / 15) % 2) * 3, 286 - Math.floor(k / 15) * 7, 3.6, 1.6, 0.1, { friction: 0.3 }));
  const lid = s.box('lid', 90, 238, 120, 8, 0.6, 5); s.world.createJoint(new PrismaticJoint({}, s.world.createBody(), lid.body!, lid.body!.getPosition(), new Vec2(0, 1))); const b = s.ball(110, 222); const at = corn.map(() => 1.4 + 3.4 * Math.pow(r(), 0.75));
  s.tick.push((t) => corn.forEach((c, k) => {
    if (t < at[k] || c.done) return; c.r = Math.min(11, c.r + 0.35); c.body.destroyFixture(c.body.getFixtureList()); c.body.createFixture({ shape: new Circle(c.r * M), density: 0.2, friction: 0.12, restitution: 0.15 });
    if (!c.pop) { c.pop = true; s.mark('pop', s.pos(c)[0], s.pos(c)[1]); c.body.setLinearVelocity(new Vec2((r() - 0.5) * 1.2, -2.2 * r())); }
    if (c.r >= 11) c.done = true;
  }));
  return s.run(7.5);
}
