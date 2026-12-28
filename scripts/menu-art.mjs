/** Makes the small pictures that windows and menus use: node scripts/menu-art.mjs (needs Playwright). */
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

const PICTURES = {
  'star-big': [80, 80, 3, `<defs>${brass}</defs><g transform="translate(40 42)"><polygon points="${star}" fill="url(#b)" stroke="#7a5718" stroke-width="1.6" stroke-linejoin="round"/></g>`],
  'star-big-empty': [80, 80, 3, `<g transform="translate(40 42)"><polygon points="${star}" fill="none" stroke="#17324a" stroke-opacity=".4" stroke-width="2" stroke-linejoin="round"/></g>`],
  replay: [30, 30, 3, '<g transform="translate(15 15)"><path d="M-6.5 -6.5A9.2 9.2 0 1 1 -6.5 6.5" fill="none" stroke="#17324a" stroke-width="3" stroke-linecap="round"/><path d="M-12 -13V-2H-1Z" fill="#17324a"/></g>'],
  confetti: [CELL * FRAMES, CELL * COLOURS.length, 1, paper],
};

const browser = await chromium.launch();
for (const [name, [w, h, scale, body]] of Object.entries(PICTURES)) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
  await page.setContent(`<style>body{margin:0}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`);
  await page.screenshot({ path: join(folder, `${name}.png`), omitBackground: true });
  await page.close();
}
await browser.close();
