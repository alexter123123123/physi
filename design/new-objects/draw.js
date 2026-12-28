// The game's own shapes and colours, drawn on a plain canvas.
const C = { walnut: ['#8a5a3a', '#6b4128', '#43261a'], steel: ['#dfe6ea', '#76858f'], forged: ['#8b959b', '#5b666d', '#2f383e'], bowling: ['#6f8fd0', '#2c458a', '#0f1838'], ball: ['#f7a04a', '#e0761f', '#9a4710'], brass: ['#f6dc93', '#cf9f3f', '#8a6420'], portal: ['#e6f7ff', '#4fa6dc', '#1c4f86'] };
const P = (d) => new Path2D(d), shade = 'rgba(43,36,19,0.3)';
const seam = P('M-14.4 0H14.4M0 -14.4V14.4M-9.6 -11.2Q-1.5 0 -9.6 11.2M9.6 -11.2Q1.5 0 9.6 11.2'), swirl = P('M-19 3Q-10 -3 -4 5T12 14M-15 12Q-8 9 -3 17M-6 -19Q-1 -12 -9 -7M13 -15Q20 -8 18 2');
const tub = P('M-41 -26H41L34 34H-34Z'), staves = P('M-30 -30L-24 40M-15 -30L-12 40M0 -30V40M15 -30L12 40M30 -30L24 40'), hoops = P('M-45 -14H45V-7H-45ZM-45 16H45V23H-45Z');
const puff = [[-0.42, -0.3, 0.62], [0.4, -0.38, 0.6], [0.02, 0.36, 0.66], [-0.5, 0.3, 0.44], [0.55, 0.25, 0.44]];
const lin = (g, y0, y1, cs, x) => { const l = x ? g.createLinearGradient(y0, 0, y1, 0) : g.createLinearGradient(0, y0, 0, y1); cs.forEach((c, i) => l.addColorStop(i / (cs.length - 1), c)); return l; };
const rad = (g, x, y, r, cs) => { const l = g.createRadialGradient(x, y, 0, x, y, r); cs.forEach((c, i) => l.addColorStop(i / (cs.length - 1), c)); return l; };
const disc = (g, x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const bar = (g, x, y, w, h, r, f) => { g.fillStyle = f; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const line = (g, p, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.stroke(p); };
const metal = (g, x, y, w, h, r) => { bar(g, x, y, w, h, r, lin(g, y, y + h, C.forged)); };
const wood = (g, w, h) => { bar(g, -w / 2, -h / 2, w, h, 3, lin(g, -h / 2, h / 2, C.walnut)); line(g, P(`M${-w / 2 + 6} -2.5Q0 -5 ${w / 2 - 6} -2M${-w / 2 + 10} 3Q0 1 ${w / 2 - 12} 4`), 1, 'rgba(28,13,6,0.5)'); if (w > 40) for (const x of [-w / 2 + 9, w / 2 - 9]) { disc(g, x, 0, 3, '#76858f'); line(g, P(`M${x - 1.6} 1.6L${x + 1.6} -1.6`), 1.1, '#2f383e'); } };
const sprite = {
  wood(g, t) { g.save(); const wall = t.h > t.w; if (wall) g.rotate(Math.PI / 2); wood(g, wall ? t.h : t.w, wall ? t.w : t.h); g.restore(); },
  arm(g, t) { wood(g, t.w, t.h); }, stand(g) { g.fillStyle = lin(g, -17, 17, C.walnut); g.fill(P('M-5 -17H5L20 17H-20Z')); },
  lid(g, t) { metal(g, -t.w / 2, -t.h / 2, t.w, t.h, 3); metal(g, -t.w / 2 - 1, -t.h / 2 - 2, 6, t.h + 4, 2); metal(g, t.w / 2 - 5, -t.h / 2 - 2, 6, t.h + 4, 2); }, hidden() {}, steel() {},
  ball(g) { g.save(); }, 
  crate(g) { bar(g, -13, -13, 26, 26, 2, '#5f3a22'); bar(g, -10.5, -10.5, 21, 21, 1, '#9a6a42'); line(g, P('M-10 10L10 -10'), 4.5, '#6f4529'); line(g, P('M-10.5 -10.5H10.5V10.5H-10.5Z'), 2, '#4a2a18'); },
  domino(g) { bar(g, -4, -23, 8, 46, 2, lin(g, -4, 4, ['#f7ecd2', '#d8c194'], 1)); line(g, P('M-3 0H3'), 1.2, '#8a6420'); disc(g, 0, -11, 1.8, '#43261a'); disc(g, 0, 11, 1.8, '#43261a'); },
  glass(g, t) { bar(g, -t.w / 2, -t.h / 2, t.w, t.h, 2, 'rgba(150,214,236,0.6)'); line(g, P(`M${-t.w / 2 + 8} -1.5H${-t.w / 2 + 36}`), 2, 'rgba(255,255,255,0.9)'); g.strokeStyle = 'rgba(58,130,160,0.8)'; g.lineWidth = 1.2; g.strokeRect(-t.w / 2, -t.h / 2, t.w, t.h); },
  bucket(g) { bar(g, -32, -23, 64, 46, 4, lin(g, -32, 32, ['#5b666d', '#a5b0b6', '#4b555b'], 1)); bar(g, -34, -25, 68, 8, 3, '#76858f'); }, gate(g) { bar(g, -5, -35, 10, 70, 2, lin(g, -5, 5, ['#8a5a3a', '#43261a'], 1)); metal(g, -7, -37, 14, 7, 2); metal(g, -7, 28, 14, 7, 2); },
};
const rounds = {
  ball(g, a) { disc(g, 0, 0, 15, rad(g, -4, -6, 24, C.ball)); g.save(); g.rotate(a); line(g, seam, 1.7, '#4a2208'); g.restore(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(-5, -7.5, 4, 2.5, 0, 0, 7); g.fill(); },
  iron(g, a) { disc(g, 0, 0, 22, rad(g, -6, -8, 36, C.bowling)); g.save(); g.rotate(a); line(g, swirl, 2.2, 'rgba(168,196,245,.32)'); for (const [x, y, r] of [[2.5, -8.5, 2.9], [11, -5.5, 2.9], [4.6, 2.2, 3.3]]) { disc(g, x, y + 0.9, r, 'rgba(190,210,250,.5)'); disc(g, x, y, r, '#070b1c'); } g.restore(); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(-8.5, -12.5, 5.5, 3.5, 0, 0, 7); g.fill(); },
  marble(g, a, r) { const k = r / 9; g.scale(k, k); disc(g, 0, 0, 9, rad(g, -2.6, -3, 14, ['#f4f8fa', '#a9b5bc', '#56636b', '#262e33'])); g.strokeStyle = '#262e33'; g.lineWidth = 1.1 / k; g.beginPath(); g.arc(0, 0, 8.6, 0, 7); g.stroke(); disc(g, -2.8, -3.2, 1.9, '#fff'); if (k > 1.3) { g.save(); g.rotate(a); line(g, P('M-6 3Q0 6 6 3'), 0.5, 'rgba(38,46,51,.5)'); g.restore(); } },
  corn(g, a, r) { g.rotate(a); if (r < 4.5) { disc(g, 0, 0, r, '#e8a92c'); disc(g, -1, -1, 1.2, '#ffe7a0'); return; } for (const [x, y, k] of puff) disc(g, x * r, y * r + 1, k * r, '#d9b871'); for (const [x, y, k] of puff) disc(g, x * r, y * r, k * r * 0.94, '#fff6dd'); disc(g, 0, 0, r * 0.2, '#e8b64a'); },
};
export const W = 360, H = 320;
let pot; // water is drawn as soft dots on a small canvas, then cut off sharply
const wet = (g, w, n, bodies) => {
  if (!w.length) return; const q = 1; pot ??= Object.assign(document.createElement('canvas'), { width: W * q, height: H * q }); const c = pot.getContext('2d', { willReadFrequently: true });
  if (!pot.dot) { const d = (pot.dot = Object.assign(document.createElement('canvas'), { width: 24, height: 24 })), x = d.getContext('2d'); const l = x.createRadialGradient(12, 12, 0, 12, 12, 12); l.addColorStop(0, 'rgba(0,0,0,.95)'); l.addColorStop(0.45, 'rgba(0,0,0,.5)'); l.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = l; x.fillRect(0, 0, 24, 24); }
  c.clearRect(0, 0, W, H); for (let i = 0; i < w.length; i += 2) if (w[i + 1] < H + 10) c.drawImage(pot.dot, w[i] * q - 12, w[i + 1] * q - 12, 24, 24);
  for (const [x, y, r] of bodies) { const near = []; for (let i = 0; i < w.length; i += 2) if (Math.abs(w[i] - x) < r + 14) near.push(w[i + 1]); if (near.length < 14) continue; near.sort((a, b) => a - b); const top = near[Math.floor(near.length * 0.06)]; if (top > y + r) continue; c.save(); c.beginPath(); c.rect(0, top * q, W, H); c.clip(); disc(c, x * q, y * q, (r + 2) * q, '#000'); c.restore(); }
  const im = c.getImageData(0, 0, W * q, H * q), d = im.data, row = W * q * 4;
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3]; if (a < 80) { d[i + 3] = 0; continue; }
    const y = i / row / H / q, rim = Math.max(0, 1 - Math.max(0, a - 112) / 34), cut = Math.min(1, (a - 80) / 26), base = n ? [200, 230, 245, 245] : [58 - y * 20, 152 - y * 46, 214 - y * 40, 150], top = n ? [255, 255, 255, 250] : [190, 232, 248, 225];
    for (let k = 0; k < 3; k++) d[i + k] = base[k] + (top[k] - base[k]) * rim;
    d[i + 3] = (base[3] + (top[3] - base[3]) * rim) * cut;
  }
  c.putImageData(im, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(pot, 0, 0, W, H);
};
/** Draws scene S at time T, in units of 360 by 320. */
export function draw(g, S, T) {
  const f = Math.min(S.n - 1.001, T * 30), i = Math.floor(f), u = f - i, seen = (k) => S.marks.filter((m) => m.k === k && m.t <= T);
  const boom = seen('boom')[0], since = boom ? T - boom.t : 9; g.save(); if (since < 0.5) g.translate(Math.sin(since * 90) * 7 * (0.5 - since), Math.cos(since * 70) * 7 * (0.5 - since));
  g.fillStyle = '#e9e4d4'; g.fillRect(-9, -9, W + 18, H + 18);
  g.lineWidth = 0.7; for (let k = 0; k <= 36; k++) { g.strokeStyle = k % 5 ? 'rgba(111,147,168,.2)' : 'rgba(77,122,148,.34)'; g.beginPath(); g.moveTo(k * 10, -9); g.lineTo(k * 10, H + 9); g.moveTo(-9, k * 10); g.lineTo(W + 9, k * 10); g.stroke(); }
  const flipped = seen('flip')[0]; if (flipped) { const a = Math.min(1, (T - flipped.t) * 2); g.strokeStyle = `rgba(63,127,164,${0.35 * a})`; g.lineWidth = 3; g.lineCap = 'round'; for (let x = 30; x < W; x += 60) for (let y = 0; y < 5; y++) { const Y = ((y * 80 + (x % 120) - T * 60) % 400 + 400) % 400 - 40; g.beginPath(); g.moveTo(x - 8, Y + 8); g.lineTo(x, Y); g.lineTo(x + 8, Y + 8); g.stroke(); } }
  const mg = seen('magnet')[0]; if (mg) for (let k = 0; k < 4; k++) { const r = 150 * (1 - ((T * 0.9 + k / 4) % 1)); g.strokeStyle = `rgba(168,50,31,${0.45 * (1 - r / 150)})`; g.lineWidth = 3; g.beginPath(); g.arc(306, 60, r + 14, 1.9, 4.4); g.stroke(); }
  const rope = S.marks.find((m) => m.k === 'rope');
  const at = (t, k = i) => { if (t.f.length < 2) return t.f[0]; const a = t.f[k], b = t.f[k + 1] ?? a; return a[0] < -900 || b[0] < -900 || Math.hypot(a[0] - b[0], a[1] - b[1]) > 60 ? a : a.map((v, j) => v + (b[j] - v) * u); };
  const put = (t, fn, soft) => { const p = at(t); if (p[0] < -900) return; g.save(); g.translate(p[0], p[1]); fn(p); g.restore(); };
  const shadow = (t) => put(t, (p) => { if (t.r) disc(g, 2, 5, p[3], shade); else if (t.w && t.k !== 'hidden' && t.k !== 'steel' && t.k !== 'ice') { g.translate(2, 5); g.rotate(p[2]); bar(g, -t.w / 2, -t.h / 2, t.w, t.h, 3, shade); } });
  if (rope) { const b = S.things.find((t) => t.k === 'bucket'), q = S.things.find((t) => t.k === 'gate'); g.strokeStyle = '#7a5a33'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(rope.x, at(b)[1] - 22); g.lineTo(rope.x, 14); g.lineTo(rope.y, 14); g.lineTo(rope.y, at(q)[1] - 34); g.stroke(); for (const x of [rope.x, rope.y]) { disc(g, x, 14, 8, '#5b666d'); disc(g, x, 14, 3, '#dfe6ea'); } }
  for (const t of S.things) if (t.k === 'basket') put(t, (p) => { g.rotate(p[2]); g.fillStyle = shade; g.save(); g.translate(2, p[2] ? -5 : 5); g.fill(tub); g.restore(); g.fillStyle = '#2c170d'; g.fill(tub); });
  for (const t of S.things) shadow(t);
  const pipe = S.marks.find((m) => m.k === 'pipe'); 
  if (S.water && S.water[i]) { const a = S.water[i], b = S.water[i + 1] ?? a, w = a.map((v, k) => (k < b.length && Math.abs(b[k] - v) < 40 ? v + (b[k] - v) * u : v)); S.wet = w; }
  const ice = seen('freeze')[0];
  for (const t of S.things) if (t.k === 'iron' && S.water) put(t, (p) => rounds.iron(g, p[2])); if (S.water && !ice) for (const t of S.things) if (t.k === 'ball') put(t, (p) => rounds.ball(g, p[2]));
  if (S.water && S.wet) { wet(g, S.wet, !!ice, S.things.filter((t) => t.r).map((t) => { const p = at(t); return [p[0], p[1], t.r]; })); }
  if (S.water && !ice) { g.globalAlpha = 0.55; for (const t of S.things) if (rounds[t.k]) put(t, (p) => rounds[t.k](g, p[2], p[3])); g.globalAlpha = 1; }
  if (ice) { const a = Math.min(1, (T - ice.t) * 3); g.strokeStyle = `rgba(255,255,255,${0.95 * a})`; g.lineWidth = 1.6; for (let k = 0; k < 6; k++) { const x = 94 + k * 24, y = 214 + ((k * 37) % 48), r = 7 + (k % 3) * 3; for (let q = 0; q < 3; q++) { const c = Math.cos(q * 1.047 + k) * r * a, s = Math.sin(q * 1.047 + k) * r * a; g.beginPath(); g.moveTo(x - c, y - s); g.lineTo(x + c, y + s); g.stroke(); } } }
  for (const t of S.things) {
    if (t.k === 'basket' || (S.water && (t.k === 'iron' || (t.k === 'ball' && !ice)))) continue;
    put(t, (p) => {
      if (t.k === 'tnt') { if (p[3] < 0.5) return; const k = Math.max(0, 1 - T / 2); for (let q = 0; q < 3; q++) { const x = -13 + q * 13; bar(g, x - 6, -40, 12, 40, 3, lin(g, x - 6, x + 6, ['#e0644a', '#a8321f', '#741c10'], 1)); } bar(g, -21, -26, 42, 9, 2, '#2f383e'); const L = 6 + 34 * k; g.strokeStyle = '#d8c194'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(0, -40); g.quadraticCurveTo(2, -44 - L * 0.6, L * 0.5, -42 - L); g.stroke(); for (let q = 0; q < 9; q++) { const a = q * 0.7 + T * 23, r = 4 + ((q * 5 + T * 60) % 9); disc(g, L * 0.5 + Math.cos(a) * r, -42 - L + Math.sin(a) * r, 1.7, q % 2 ? '#ffd25a' : '#ff7a2a'); } disc(g, L * 0.5, -42 - L, 4, '#fff3b8'); return; }
      if (t.k === 'button') { const d = p[3] > 0.5 ? 6 : 0; bar(g, -18, -12 + d, 36, 13, 5, lin(g, -12, 1, t.look === 'frost' ? ['#e6f7ff', '#4fa6dc'] : ['#a6d38f', '#4b8438'])); bar(g, -13, -10 + d, 26, 2, 1, 'rgba(255,255,255,.6)'); metal(g, -24, -4, 48, 8, 2.5); return; }
      if (t.k === 'magnet') { const on = p[3] > 0.5; g.save(); g.scale(1.15, 1.15); g.strokeStyle = '#4a120a'; g.lineCap = 'butt'; g.lineWidth = 18; const u1 = P('M-20 -17H4A17 17 0 0 1 4 17H-20'); g.stroke(u1); g.strokeStyle = on ? '#d8452c' : '#a8321f'; g.lineWidth = 15; g.stroke(u1); for (const y of [-24.5, 9.5]) bar(g, -27, y, 13, 15, 1, lin(g, y, y + 15, C.steel)); if (on) for (const y of [-17, 17]) disc(g, -29, y, 5 + 2 * Math.sin(T * 40 + y), 'rgba(255,230,140,.85)'); g.restore(); return; }
      if (t.k === 'ring') { g.fillStyle = lin(g, -40, 34, ['rgba(214,150,40,0)', 'rgba(214,150,40,.45)']); g.fill(P('M-20 0L-9 -34H9L20 0Z')); g.fillStyle = lin(g, 0, 46, ['rgba(214,150,40,.45)', 'rgba(214,150,40,0)']); g.fill(P('M-20 0H20L38 44H-38Z')); g.fillStyle = lin(g, -11, 11, C.forged); g.beginPath(); g.ellipse(0, 0, 34, 11, 0, 0, 7); g.fill(); g.fillStyle = rad(g, 0, 0, 28, ['#fffbe6', '#f2b93c', '#a86a10']); g.beginPath(); g.ellipse(0, 0, 27, 7.5, 0, 0, 7); g.fill(); return; }
      if (t.k === 'copier') { for (const y of [44, 76, 108, 140, 172]) { bar(g, -78, y - 4, 156, 8, 4, 'rgba(120,84,190,.28)'); g.strokeStyle = 'rgba(104,66,176,.9)'; g.lineWidth = 2; g.setLineDash([8, 6]); g.lineDashOffset = -T * 20; g.beginPath(); g.moveTo(-76, y); g.lineTo(76, y); g.stroke(); g.setLineDash([]); g.font = '700 13px "Zilla Slab",serif'; g.textAlign = 'center'; g.fillStyle = '#5b3aa0'; g.fillText('×2', -64, y - 7); } return; }
      if (t.k === 'stove') { const on = p[3] > 0.5; bar(g, -62, 7, 124, 14, 3, '#2f383e'); for (let q = 0; q < 9; q++) { const h = on ? 9 + 4 * Math.sin(T * 17 + q * 2) : 3; g.fillStyle = on ? (q % 2 ? '#ff9a2e' : '#ffcf4d') : '#4b555b'; g.beginPath(); g.ellipse(-52 + q * 13, 8, 4, h * 0.7, 0, 0, 7); g.fill(); } return; }
      if (t.k === 'ice') { bar(g, -t.w / 2, -7, t.w, 13, 3, lin(g, -7, 6, ['#ffffff', '#bfe4f5'])); line(g, P(`M${-t.w / 2 + 8} -4H${t.w / 2 - 30}`), 2, '#fff'); return; }
      if (rounds[t.k]) { rounds[t.k](g, p[2], p[3]); return; }
      g.rotate(p[2]); sprite[t.k]?.(g, t);
    });
  }
  if (pipe) { const on = T > 0.55 && !(seen('off')[0]); metal(g, pipe.x - 13, -4, 26, 34, 3); metal(g, pipe.x - 17, 24, 34, 10, 3); if (on) bar(g, pipe.x - 8, 32, 16, 6, 3, 'rgba(60,150,208,.9)'); }
  for (const t of S.things) if (t.k === 'basket') put(t, (p) => { g.rotate(p[2]); g.save(); g.clip(tub); g.fillStyle = lin(g, -40, 40, ['#5a3422', '#a06a44', '#4a2a1a'], 1); g.fillRect(-50, -40, 100, 90); line(g, staves, 1.6, 'rgba(30,14,6,.6)'); g.fillStyle = '#4b555b'; g.fill(hoops); g.restore(); bar(g, -45, -32, 90, 10, 5, lin(g, -32, -22, C.walnut)); });
  for (const m of S.marks) { const a = T - m.t; if (a < 0) continue;
    if (m.k === 'smash' && a < 0.9) for (let q = 0; q < 14; q++) { const x = m.x + (q / 13 - 0.5) * m.v + Math.sin(q * 9) * 60 * a, y = m.y - 60 * a * (0.4 + ((q * 7) % 10) / 14) + 420 * a * a; g.save(); g.translate(x, y); g.rotate(q + a * 9); g.fillStyle = `rgba(130,205,232,${0.95 - a})`; g.fill(P('M-6 4L0 -6L5 5Z')); g.restore(); }
    if (m.k === 'pop' && a < 0.22) { g.strokeStyle = `rgba(232,150,30,${1 - a * 4.5})`; g.lineWidth = 2; g.beginPath(); g.arc(m.x, m.y, 8 + a * 70, 0, 7); g.stroke(); }
    if (m.k === 'grow' && a < 0.5) { g.strokeStyle = `rgba(242,185,60,${1 - a * 2})`; g.lineWidth = 5; g.beginPath(); g.arc(m.x, m.y, 20 + a * 130, 0, 7); g.stroke(); }
    if ((m.k === 'freeze' || m.k === 'flip') && a < 0.35) { g.fillStyle = `rgba(255,255,255,${0.75 - a * 2.1})`; g.fillRect(-9, -9, W + 18, H + 18); }
    if (m.k === 'boom' && a < 1.4) { const z = Math.min(1, a * 5); if (a < 0.09) { g.fillStyle = 'rgba(255,248,214,.85)'; g.fillRect(-9, -9, W + 18, H + 18); } for (let q = 0; q < 34; q++) { const b = q * 2.399, r = Math.sqrt(q / 34) * 92 * z * (1 + a * 0.35), hot = a < 0.12 + (1 - q / 34) * 0.4, fade = Math.max(0, 1 - a / 1.4); disc(g, m.x + Math.cos(b) * r, m.y - 18 + Math.sin(b) * r * 0.75 - a * 46, (30 - q * 0.45) * z * (0.6 + fade * 0.4), hot ? ['#ffb13d', '#ff8a2a', '#ffd968'][q % 3] : `rgba(${q % 2 ? '96,82,70' : '128,112,98'},${0.6 * fade})`); } if (a < 0.3) disc(g, m.x, m.y - 14, 40 * (1 - a * 2.4), '#fff1b0'); } }
  g.restore();
}
