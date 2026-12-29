/**
 * Takes the small pictures in the menu from the real game. Run it after a level or its art changes:
 *   npx expo export -p web --output-dir <folder>   (with canvaskit.wasm copied into it)
 *   node scripts/level-pictures.mjs <folder>       (needs Playwright)
 */
import { Buffer } from 'node:buffer';
import { createHash } from 'node:crypto';
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, join, resolve } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = resolve(process.argv[2]);
const here = resolve(import.meta.dirname, '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm' };
const server = createServer((q, r) => {
  let file = join(root, decodeURIComponent(q.url.split('?')[0]));
  if (!existsSync(file) || statSync(file).isDirectory()) file = join(root, 'index.html');
  r.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).pipe(r);
});
await new Promise((ok) => server.listen(0, ok));

// Level ids in playing order, read from the level files themselves.
const FILES = [1, 2, 3, 4, 5, 6, 7, 'X'].map((n) => `chapter${n}.ts`);
const ids = FILES.flatMap((f) => [...readFileSync(join(here, 'src/levels', f), 'utf8').matchAll(/^    id: (\d+),$/gm)].map((m) => Number(m[1])));
/** The part of a level that stands for its chapter, on the card in the menu: a square, 180 wide. */
const COVERS = [{ chapter: 1, id: 46, y: 112 }, { chapter: 2, id: 24, y: 176 }, { chapter: 3, id: 49, y: 230 }, { chapter: 4, id: 61, x: 0, y: 92 }, { chapter: 5, id: 65, y: 90 }, { chapter: 6, id: 80, x: 195, y: 325 }, { chapter: 7, id: 69, y: 318 }, { chapter: 'X', id: 85, x: 160, y: 90 }];
/** A picture of the bare curtain is about 6 kB, one of a level more than 40. */
const EMPTY = 20_000;
const folder = join(here, 'assets/levels');
mkdirSync(folder, { recursive: true });
const browser = await chromium.launch();
const best = Object.fromEntries(ids.map((id) => [id, 3]));
const context = await browser.newContext({ viewport: { width: 390, height: 742 }, deviceScaleFactor: 2, reducedMotion: 'reduce' }); // one board unit is one point here
await context.addInitScript((b) => localStorage.setItem('progress', JSON.stringify({ best: b })), best);
const shoot = async (mine) => {
  const page = await context.newPage();
  for (const [id, number] of mine) {
    await page.goto(`http://localhost:${server.address().port}/level/${number}`);
    await page.getByLabel('Drop the ball').waitFor();
    const clip = { x: 0, width: 390 };
    // The level starts behind a dark curtain. It is gone when there is something to see and two pictures in a row are the same.
    let picture = Buffer.alloc(0);
    for (let tries = 0, same = false; !same || picture.length < EMPTY; tries++) {
      if (tries > 30) throw new Error(`level ${number} (id ${id}) stays dark`);
      await page.waitForTimeout(400);
      const next = await page.screenshot({ type: 'jpeg', quality: 72, clip: { ...clip, y: 82, height: 520 } });
      same = next.equals(picture);
      picture = next;
    }
    writeFileSync(join(folder, `${id}.jpg`), picture);
    for (const c of COVERS) if (c.id === id) await page.screenshot({ path: join(folder, `chapter-${c.chapter}.jpg`), type: 'jpeg', quality: 80, clip: { x: c.x ?? 105, y: c.y, width: 180, height: 180 } });
  }
};
const all = ids.map((id, i) => [id, i + 1]);
await Promise.all([0, 1, 2].map((k) => shoot(all.filter((_, i) => i % 3 === k))));
await browser.close();
server.close();

const hash = (f) => createHash('sha1').update(readFileSync(join(here, 'src/levels', f))).digest('hex');
writeFileSync(join(folder, 'made-from.json'), `${JSON.stringify(Object.fromEntries(FILES.map((f) => [f, hash(f)])), null, 2)}\n`);
