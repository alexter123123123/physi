/**
 * Takes the pictures of the levels for the menu from the real game, and makes a drawing of each for as long as it is locked.
 * A new level only needs a line in level-crops.ts. src/ui/pictures.ts is written here.
 *   npx expo export -p web --output-dir <folder>             (with canvaskit.wasm copied into it)
 *   npx tsx scripts/level-pictures.mts <folder>               those that are new or look different now (needs Playwright)
 *   npx tsx scripts/level-pictures.mts <folder> --all         every level, after a change in the art: five minutes or more
 *   npx tsx scripts/level-pictures.mts <folder> 46 25         only these, by id
 *   npx tsx scripts/level-pictures.mts <folder> --boards <to> whole boards with a ruler, to choose what a picture shows
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { levelHeight, type Level } from '../src/game/types';
import { CHAPTERS, LEVELS, type Chapter } from '../src/levels';
import { chromium, serve } from './browser.mjs';
import { CROPS, isWide, looksOf, SHAPE } from './level-crops';

const [web, ...rest] = process.argv.slice(2);
const boards = rest[0] === '--boards' ? resolve(rest[1]) : null;
const only = rest.filter((a) => Number(a)).map(Number);
const folder = boards ?? join(import.meta.dirname, '../assets/levels');
const notes = join(import.meta.dirname, '../assets/levels/made-from.json');
const made: Record<string, string> = existsSync(notes) ? JSON.parse(readFileSync(notes, 'utf8')) : {};
const SCALE = 3; // pixels for each board unit
const WIDTH = { tile: 520, wide: 1086 }; // pixels: three for each point on an iPhone
mkdirSync(folder, { recursive: true });

// On a cream page cream paper cannot be seen: the sheets in the menu are whiter, and their grid is fainter.
const PAPER = '#fbf8ef';
const { url, close } = await serve(web, (code) => code
  .replaceAll('#e9e4d4', PAPER).replaceAll('rgba(111,147,168,0.28)', 'rgba(111,147,168,0.13)').replaceAll('rgba(77,122,148,0.38)', 'rgba(77,122,148,0.2)'));

const browser = await chromium.launch();
const context = await browser.newContext({ deviceScaleFactor: SCALE, reducedMotion: 'reduce' });
await context.addInitScript('globalThis.__name = (f) => f'); // tsx wraps the functions it sends to the page in this
await context.addInitScript((ids: number[]) => localStorage.setItem('progress', JSON.stringify({ best: Object.fromEntries(ids.map((id) => [id, 3])) })), LEVELS.map((l) => l.id));

const SKY = 120; // above the board, so the claw is in the picture
const BENCH = 128 + 12;

/** The game with the whole board in sight, and the clip of it that holds the board. */
async function open(page: Awaited<ReturnType<typeof context.newPage>>, level: Level) {
  const height = levelHeight(level);
  await page.setViewportSize({ width: 390, height: height + SKY + BENCH }); // one board unit is one point here
  await page.goto(`${url}/level/${level.number}`);
  await page.getByLabel('Drop the ball').waitFor();
  // The level starts behind a dark curtain. It is gone when there is something to see and two pictures in a row are the same.
  const settle = async () => {
    let was = Buffer.alloc(0);
    for (let i = 0; i < 40; i++) {
      await page.waitForTimeout(350);
      const now = await page.screenshot({ type: 'jpeg', quality: 30 });
      if (now.equals(was) && now.length > 20_000) return;
      was = now;
    }
    throw new Error(`level ${level.number} (id ${level.id}) does not come to rest`);
  };
  await settle();
  if (height > 550) { // a tall one starts at its top. With its floor in sight the rest stands above it, in all the room there is
    await page.mouse.move(6, height);
    await page.mouse.down();
    await page.mouse.move(6, 90, { steps: 12 });
    await page.waitForTimeout(120);
    await page.mouse.move(6, 80);
    await page.mouse.up();
    await settle();
  }
  return { x: 0, y: SKY, width: 390, height };
}

async function shoot(level: Level, chapter: Chapter, page: Awaited<ReturnType<typeof context.newPage>>) {
  const at = await open(page, level);
  if (boards) {
    await page.evaluate(({ top, height }: { top: number; height: number }) => {
      const marks = [...Array(Math.ceil(height / 50))].map((_, i) => `<div style="position:fixed;left:0;top:${top + i * 50}px;width:14px;border-top:1px solid red">${i * 50}</div>`);
      const across = [...Array(8)].map((_, i) => `<div style="position:fixed;left:${i * 50}px;top:${top}px;height:8px;border-left:1px solid red">${i * 50}</div>`);
      document.body.insertAdjacentHTML('beforeend', `<div style="font:9px sans-serif;color:red">${marks.join('')}${across.join('')}</div>`);
    }, { top: at.y, height: at.height });
    await page.screenshot({ path: join(folder, `${level.id}.png`), clip: at });
    return;
  }
  const crop = CROPS[level.id];
  if (!crop) throw new Error(`level ${level.number} (id ${level.id}) has no line in level-crops.ts`);
  const [x, y, width] = crop;
  const shape = isWide(chapter, level) ? 'wide' : 'tile';
  const shot = await page.screenshot({ clip: { x, y: at.y + y, width, height: width * SHAPE[shape] } });
  const { picture, drawing } = await page.evaluate(draw, { shot: shot.toString('base64'), width: WIDTH[shape], height: Math.round(WIDTH[shape] * SHAPE[shape]) });
  writeFileSync(join(folder, `${level.id}.jpg`), Buffer.from(picture, 'base64'));
  writeFileSync(join(folder, `${level.id}-line.png`), Buffer.from(drawing, 'base64'));
}

/** Runs in the browser. Makes the picture in its final size, and a pencil drawing of it: white lines on nothing, coloured by the app. */
async function draw({ shot, width, height }: { shot: string; width: number; height: number }) {
  const image = new Image();
  image.src = `data:image/png;base64,${shot}`;
  await image.decode();
  const canvas = new OffscreenCanvas(width, height);
  const c = canvas.getContext('2d', { willReadFrequently: true })!;
  const base64 = async (options: ImageEncodeOptions) => {
    const bytes = new Uint8Array(await (await canvas.convertToBlob(options)).arrayBuffer());
    let text = '';
    for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return btoa(text);
  };
  c.imageSmoothingQuality = 'high';
  c.drawImage(image, 0, 0, width, height);
  const picture = await base64({ type: 'image/jpeg', quality: 0.88 });
  c.filter = 'blur(1.1px)';
  c.drawImage(image, 0, 0, width, height);
  const { data } = c.getImageData(0, 0, width, height);
  const out = new ImageData(width, height);
  const at = (px: number, py: number, k: number) => data[(Math.min(height - 1, Math.max(0, py)) * width + Math.min(width - 1, Math.max(0, px))) * 4 + k];
  for (let py = 0; py < height; py++) for (let px = 0; px < width; px++) {
    let steep = 0;
    for (let k = 0; k < 3; k++) steep = Math.max(steep, Math.hypot(at(px + 1, py, k) - at(px - 1, py, k), at(px, py + 1, k) - at(px, py - 1, k)) / 510);
    const t = Math.min(1, Math.max(0, (steep - 0.05) / 0.06));
    const i = (py * width + px) * 4;
    out.data[i] = out.data[i + 1] = out.data[i + 2] = 255;
    out.data[i + 3] = Math.round((t * t * (3 - 2 * t) * 255) / 17) * 17; // sixteen steps are enough, and make a small file
  }
  c.putImageData(out, 0, 0);
  return { picture, drawing: await base64({ type: 'image/png' }) };
}

const wanted = (chapter: Chapter, level: Level) => (only.length ? only.includes(level.id) : boards || rest[0] === '--all' || made[level.id] !== looksOf(chapter, level));
const jobs = CHAPTERS.flatMap((chapter) => chapter.levels.filter((level) => wanted(chapter, level)).map((level) => ({ chapter, level })));
await Promise.all([0, 1].map(async () => {
  for (let job = jobs.shift(); job; job = jobs.shift()) {
    const page = await context.newPage(); // a new one each time: every level leaves its graphics behind
    page.setDefaultTimeout(120_000);
    await shoot(job.level, job.chapter, page);
    await page.close();
    if (boards) continue;
    made[job.level.id] = looksOf(job.chapter, job.level);
    write();
  }
}));
await browser.close();
close();

/** Notes what the pictures were made from, and lists them for the app. After each level, so that a run that was stopped can go on. */
function write() {
  const there = LEVELS.filter((l) => existsSync(join(folder, `${l.id}-line.png`)));
  writeFileSync(notes, `${JSON.stringify(Object.fromEntries(there.map(({ id }) => [id, made[id]])), null, 2)}\n`);
  const lines = there.map(({ id }) => `  ${id}: { real: require('../../assets/levels/${id}.jpg'), drawn: require('../../assets/levels/${id}-line.png') },\n`);
  writeFileSync(join(import.meta.dirname, '../src/ui/pictures.ts'), `/** Written by scripts/level-pictures.mts. A small picture of each level for the menu, by level id, and the same as a drawing while it is locked. */
export const PICTURES: Record<number, { real: number; drawn: number } | undefined> = {
${lines.join('')}};
`);
}
