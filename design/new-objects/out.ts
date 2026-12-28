// @ts-nocheck
import { writeFileSync } from 'fs';
import * as A from './scenes';
const which = (process.argv[2] || 'water,frost,boom,flip,magnet,grow,copy,popcorn').split(','), out: any = {}, R = (v: number) => Math.round(v * 10) / 10;
for (const k of which) { const s: any = (A as any)[k]();
  // thing appears late: fill its missing first frames
  const n = Math.max(...s.things.map((t: any) => t.f.length));
  out[k] = { n, marks: s.marks, water: s.px.length ? s.water.map((w: number[]) => w.map((v) => Math.round(v))) : undefined,
    things: s.things.map((t: any) => { const f = [...Array(n - t.f.length).fill([-999, -999, 0, 1]), ...t.f.map((q: number[]) => [R(q[0]), R(q[1]), Math.round(q[2] * 100) / 100, R(q[3])])]; const still = f.every((q) => q.join() === f[0].join()); return { k: t.k, w: t.w, h: t.h, r: t.r, look: t.look, f: still ? [f[0]] : f }; }) };
}
writeFileSync(process.argv[3] ?? 'scenes.json', JSON.stringify(out)); 
