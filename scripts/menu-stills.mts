/**
 * Makes the still lifes on the shelves of the chapters page, and the pencil drawing of each for as long as its chapter is locked:
 *   npx tsx scripts/menu-stills.mts        (needs Playwright; takes about two minutes)
 * What they show is in menu-stills-scenes.tsx. For a new chapter, add a scene there and a line to STILLS in src/ui/ChaptersScreen.tsx.
 * It builds the web version with one page more, and takes that page away again.
 */
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { CHAPTERS, label } from '../src/levels';
import { chromium, serve } from './browser.mjs';

const root = join(import.meta.dirname, '..');
const page = join(root, 'src/app/stills.tsx');
const web = mkdtempSync(join(tmpdir(), 'stills-'));
const save = (name: string, bytes: Uint8Array) => writeFileSync(join(root, 'assets/menu', `${name}.png`), bytes);

writeFileSync(page, "export { default } from '../../scripts/menu-stills-scenes';\n");
try {
  execFileSync('npx', ['expo', 'export', '-p', 'web', '--output-dir', web], { cwd: root, stdio: 'inherit', env: { ...process.env, CI: '1' } });
} finally {
  rmSync(page);
}
copyFileSync(join(root, 'node_modules/canvaskit-wasm/bin/full/canvaskit.wasm'), join(web, 'canvaskit.wasm'));

const { url, close } = await serve(web, (code) => code.replace(/rgba\(43,36,19,[\d.]+\)/g, 'rgba(43,36,19,0)'));
const browser = await chromium.launch();

async function open(query: string, scale: number) {
  const tab = await browser.newPage({ viewport: { width: 1500, height: 500 }, deviceScaleFactor: scale });
  await tab.addInitScript('globalThis.__name = (f) => f'); // tsx wraps the functions it sends to the page in this
  await tab.goto(`${url}/stills${query}`);
  await tab.getByTestId('s1').waitFor();
  await tab.addStyleTag({ content: '*{background-color:transparent!important}' });
  await tab.waitForTimeout(2500);
  return { tab, shoot: (id: string): Promise<Buffer> => tab.getByTestId(id).screenshot({ omitBackground: true }) };
}

const real = await open('', 3);
for (const [i, chapter] of CHAPTERS.entries()) save(`still-${label(chapter)}`, await real.shoot(`s${i + 1}`));
for (const name of ['ball', 'play', 'board']) save(name, await real.shoot(name));
await real.tab.close();

const bare = await open('?bare', 6);
for (const [i, chapter] of CHAPTERS.entries()) {
  const drawing: string = await bare.tab.evaluate(draw, (await bare.shoot(`s${i + 1}`)).toString('base64'));
  save(`still-${label(chapter)}-line`, Buffer.from(drawing, 'base64'));
}
await browser.close();
close();
rmSync(web, { recursive: true });

/** Runs in the browser. A pencil drawing in half the size: white on nothing, coloured by the app. */
async function draw(shot: string) {
  const image = new Image();
  image.src = `data:image/png;base64,${shot}`;
  await image.decode();
  const { width: w, height: h } = image;
  const canvas = new OffscreenCanvas(w, h);
  const c = canvas.getContext('2d', { willReadFrequently: true })!;
  c.drawImage(image, 0, 0);
  const { data } = c.getImageData(0, 0, w, h);
  const plane = (f: (at: number) => number) => Float32Array.from({ length: w * h }, (_, i) => f(i * 4));
  const step = (x: number, a: number, b: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const blur = (from: Float32Array, r: number) => {
    const n = Math.ceil(r * 3);
    const weights = Array.from({ length: 2 * n + 1 }, (_, i) => Math.exp(-((i - n) ** 2) / (2 * r * r)));
    const sum = weights.reduce((a, b) => a + b);
    const pass = (a: Float32Array, across: boolean) => a.map((_, i) => {
      const [x, y] = [i % w, Math.floor(i / w)];
      let v = 0;
      for (let k = -n; k <= n; k++) v += weights[k + n] * (across ? a[y * w + Math.min(w - 1, Math.max(0, x + k))] : a[Math.min(h - 1, Math.max(0, y + k)) * w + x]);
      return v / sum;
    });
    return pass(pass(from, true), false);
  };
  const solid = plane((i) => data[i + 3] / 255);
  const colour = [0, 1, 2].map((k) => plane((i) => (data[i + k] * data[i + 3]) / 65025 + 0.9 * (1 - data[i + 3] / 255))); // on light grey
  const soft = colour.map((p) => blur(p, 2));
  const light = plane((i) => colour[0][i / 4] * 0.3 + colour[1][i / 4] * 0.59 + colour[2][i / 4] * 0.11);
  const [near, far] = [blur(light, 1.6), blur(light, 9)];
  const shape = solid.map((a) => step(a, 0.2, 0.8));
  const edge = blur(shape, 2.6);
  const out = new ImageData(w, h);
  for (let i = 0; i < w * h; i++) {
    const [x, y] = [i % w, Math.floor(i / w)];
    const steep = Math.max(...soft.map((p) => Math.hypot(p[i + (x < w - 1 ? 1 : 0)] - p[i - (x ? 1 : 0)], p[i + (y < h - 1 ? w : 0)] - p[i - (y ? w : 0)]) / 2));
    const line = Math.max(
      step(far[i] - near[i], 0.07, 0.19), // thin dark strokes
      step(4 * edge[i] * (1 - edge[i]), 0.45, 0.9), // the outline
      0.8 * step(steep, 0.016, 0.04), // where one colour ends and the next begins
      0.1 * shape[i], // a breath of colour inside
    );
    out.data.set([255, 255, 255, 255 * line], i * 4);
  }
  c.putImageData(out, 0, 0);
  const half = new OffscreenCanvas(w / 2, h / 2);
  const s = half.getContext('2d')!;
  s.imageSmoothingQuality = 'high';
  s.drawImage(canvas, 0, 0, w / 2, h / 2);
  const small = s.getImageData(0, 0, w / 2, h / 2);
  for (let i = 0; i < small.data.length; i += 4) small.data.set([255, 255, 255, Math.round(small.data[i + 3] / 8.5) * 8.5], i); // thirty steps make a small file
  s.putImageData(small, 0, 0);
  const bytes = new Uint8Array(await (await half.convertToBlob({ type: 'image/png' })).arrayBuffer());
  let text = '';
  for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(text);
}
