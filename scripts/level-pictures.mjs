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

const COUNT = 24;
const folder = join(here, 'assets/levels');
mkdirSync(folder, { recursive: true });
const browser = await chromium.launch();
const best = Object.fromEntries(Array.from({ length: COUNT }, (_, i) => [i + 1, 3]));
const page = await browser.newPage({ viewport: { width: 390, height: 742 } }); // one board unit is one pixel here
await page.addInitScript((b) => localStorage.setItem('progress', JSON.stringify({ best: b })), best);
for (let n = 1; n <= COUNT; n++) {
  await page.goto(`http://localhost:${server.address().port}/level/${n}`);
  await page.getByLabel('Drop the ball').waitFor();
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(folder, `${n}.jpg`), type: 'jpeg', quality: 82, clip: { x: 0, y: 82, width: 390, height: 520 } });
}
await browser.close();
server.close();

const hash = (f) => createHash('sha1').update(readFileSync(join(here, 'src/levels', f))).digest('hex');
writeFileSync(join(folder, 'made-from.json'), `${JSON.stringify({ 'chapter1.ts': hash('chapter1.ts'), 'chapter2.ts': hash('chapter2.ts') }, null, 2)}\n`);
