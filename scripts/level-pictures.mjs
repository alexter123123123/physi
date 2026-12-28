/**
 * Takes the small pictures in the menu from the real game. Run it after a level or its art changes:
 *   npx expo export -p web --output-dir <folder>   (with canvaskit.wasm copied into it)
 *   node scripts/level-pictures.mjs <folder>       (needs Playwright)
 */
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
const ids = ['chapter1.ts', 'chapter2.ts', 'chapter3.ts', 'chapter4.ts'].flatMap((f) => [...readFileSync(join(here, 'src/levels', f), 'utf8').matchAll(/^    id: (\d+),$/gm)].map((m) => Number(m[1])));
/** The part of a level that stands for its chapter, on the card in the menu. */
const COVERS = [{ chapter: 1, id: 12, y: 412 }, { chapter: 2, id: 21, y: 176 }, { chapter: 3, id: 28, y: 226 }, { chapter: 4, id: 39, y: 322 }];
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
    await page.waitForTimeout(900);
    const clip = { x: 0, width: 390 };
    await page.screenshot({ path: join(folder, `${id}.jpg`), type: 'jpeg', quality: 72, clip: { ...clip, y: 82, height: 520 } });
    for (const c of COVERS) if (c.id === id) await page.screenshot({ path: join(folder, `chapter-${c.chapter}.jpg`), type: 'jpeg', quality: 80, clip: { ...clip, y: c.y, height: 180 } });
  }
};
const all = ids.map((id, i) => [id, i + 1]);
await Promise.all([0, 1, 2].map((k) => shoot(all.filter((_, i) => i % 3 === k))));
await browser.close();
server.close();

const hash = (f) => createHash('sha1').update(readFileSync(join(here, 'src/levels', f))).digest('hex');
writeFileSync(join(folder, 'made-from.json'), `${JSON.stringify({ 'chapter1.ts': hash('chapter1.ts'), 'chapter2.ts': hash('chapter2.ts'), 'chapter3.ts': hash('chapter3.ts'), 'chapter4.ts': hash('chapter4.ts') }, null, 2)}\n`);
