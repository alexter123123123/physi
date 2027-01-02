/** What the scripts that take pictures of the game share: Playwright, and a small server for the web version of the game. */
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, join, resolve } from 'node:path';

/** @type {import('node:module').default} */
const require = createRequire(import.meta.url);
/** @type {any} */
export const { chromium } = require('playwright');

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm', '.png': 'image/png', '.jpg': 'image/jpeg' };

/** `change` rewrites the code of the game on its way to the browser, for what only a picture needs. */
export async function serve(/** @type {string} */ folder, /** @type {(code: string) => string} */ change) {
  const root = resolve(folder);
  const server = createServer((q, r) => {
    let file = join(root, decodeURIComponent((q.url ?? '/').split('?')[0]));
    if (!existsSync(file) || statSync(file).isDirectory()) file = join(root, 'index.html');
    r.writeHead(200, { 'content-type': TYPES[/** @type {keyof typeof TYPES} */ (extname(file))] ?? 'application/octet-stream' });
    if (file.endsWith('.js')) r.end(change(readFileSync(file, 'utf8')));
    else createReadStream(file).pipe(r);
  });
  await new Promise((ok) => server.listen(0, () => ok(undefined)));
  const address = server.address();
  return { url: `http://localhost:${typeof address === 'object' && address?.port}`, close: () => server.close() };
}
