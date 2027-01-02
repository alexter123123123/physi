/** Makes the small pictures that windows and menus use: node scripts/menu-art.mjs (needs Playwright). */
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const folder = join(resolve(import.meta.dirname, '..'), 'assets/menu');

const star = Array.from({ length: 10 }, (_, i) => {
  const [r, a] = [i % 2 ? 0.48 : 1, -Math.PI / 2 + (i * Math.PI) / 5];
  return `${(r * Math.cos(a) * 34).toFixed(2)},${(r * Math.sin(a) * 34).toFixed(2)}`;
}).join(' ');
const brass = '<linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6dc93"/><stop offset=".5" stop-color="#cf9f3f"/><stop offset="1" stop-color="#8a6420"/></linearGradient>';

// Confetti: one row for each colour, and in each row a piece of paper that turns over.
const COLOURS = ['#ea7a5d', '#f6dc93', '#8fc7e8', '#7fb56c', '#f3e3c4'];
const FRAMES = 8;
const CELL = 48;
const paper = COLOURS.flatMap((color, row) => Array.from({ length: FRAMES }, (_, k) => {
  const h = Math.max(2, 25 * Math.abs(Math.cos((k / FRAMES) * Math.PI)));
  const [x, y] = [k * CELL + CELL / 2, row * CELL + CELL / 2];
  return `<path d="M${x - 21} ${y - h / 2}L${x + 21} ${y - h / 3}V${y + h / 2}L${x - 21} ${y + h / 3}Z" fill="${color}"/>`;
})).join('');

/** A sheet of paper that hangs on the wall. Its shadow is close at the top, and its lower corners stand off a little. 17 points around it. */
const sheet = (w, h) => [w + 34, h + 34, 3, `<defs><filter id="a" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="2.2"/></filter><filter id="b" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="5.5"/></filter></defs>
  <g transform="translate(17 17)" fill="#2b2413">
    <path d="M5 5H${w + 1}L${w + 5} ${h + 6.3}L${w / 2} ${h + 1}L2 ${h + 6.3}Z" opacity=".36" filter="url(#b)"/>
    <path d="M1 2H${w}L${w + 1} ${h + 1.7}L${w / 2} ${h - 0.3}L1 ${h + 1.7}Z" opacity=".41" filter="url(#a)"/>
    <rect width="${w}" height="${h}" rx="3" fill="#fbf8ef"/>
  </g>`];

const PICTURES = {
  'star-big': [80, 80, 3, `<defs>${brass}</defs><g transform="translate(40 42)"><polygon points="${star}" fill="url(#b)" stroke="#7a5718" stroke-width="1.6" stroke-linejoin="round"/></g>`],
  'star-big-empty': [80, 80, 3, `<g transform="translate(40 42)"><polygon points="${star}" fill="none" stroke="#17324a" stroke-opacity=".4" stroke-width="2" stroke-linejoin="round"/></g>`],
  replay: [30, 30, 3, '<g transform="translate(15 15)"><path d="M-6.5 -6.5A9.2 9.2 0 1 1 -6.5 6.5" fill="none" stroke="#17324a" stroke-width="3" stroke-linecap="round"/><path d="M-12 -13V-2H-1Z" fill="#17324a"/></g>'],
  // White, and coloured by the app.
  'lock-mark': [32, 38, 2, '<path d="M9.25 19V11a6.75 6.75 0 0 1 13.5 0V19" fill="none" stroke="#fff" stroke-width="4.5"/><path fill="#fff" fill-rule="evenodd" d="M6.5 16.5h19a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4h-19a4 4 0 0 1-4-4v-12a4 4 0 0 1 4-4ZM15 27.5V32H17V27.5A2.5 2.5 0 1 0 15 27.5Z"/>'],
  paper: sheet(173, 149),
  'paper-wide': sheet(362, 176),
  // The shadow that a shelf throws on the wall below it. The app makes it as wide as the screen.
  shade: [8, 20, 3, `<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1">${Array.from({ length: 11 }, (_, i) => `<stop offset="${i / 10}" stop-color="#2b2413" stop-opacity="${(0.34 * Math.exp(-((i * 0.26) ** 1.5)) * (1 - i / 10)).toFixed(3)}"/>`).join('')}</linearGradient></defs><rect width="8" height="20" fill="url(#s)"/>`],
  confetti: [CELL * FRAMES, CELL * COLOURS.length, 1, paper],
};

const browser = await chromium.launch();
for (const [name, [w, h, scale, body]] of Object.entries(PICTURES)) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
  await page.setContent(`<style>body{margin:0}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`);
  await page.screenshot({ path: join(folder, `${name}.png`), omitBackground: true });
  await page.close();
}

// The light on the wall behind a still life. A little noise, or the rings of so soft a light can be counted.
const page = await browser.newPage();
const light = await page.evaluate(() => {
  const [w, h] = [420, 300];
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const c = canvas.getContext('2d');
  const out = c.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const t = Math.max(0, 1 - Math.hypot(x / (w / 2) - 1, y / (h / 2) - 1));
    out.data.set([255, 255, 255, t && t * t * (3 - 2 * t) * 255 + (Math.random() - 0.5) * 5], (y * w + x) * 4);
  }
  c.putImageData(out, 0, 0);
  return canvas.toDataURL().split(',')[1];
});
writeFileSync(join(folder, 'light.png'), Buffer.from(light, 'base64'));
await browser.close();
