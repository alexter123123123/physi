/** Makes the small signs on the home screen's buttons: node scripts/home-art.mjs (needs Playwright). */
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const folder = join(resolve(import.meta.dirname, '..'), 'assets/menu');
const CREAM = '#f3e3c4';
const line = `fill="none" stroke="${CREAM}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"`;

const SIGNS = {
  'sign-play': '<path d="M8.5 5.2Q8.5 3.6 9.9 4.4L19.4 10.7Q20.6 12 19.4 13.3L9.9 19.6Q8.5 20.4 8.5 18.8Z" fill="#a8321f"/>',
  'sign-levels': [[3.5, 3.5], [13.5, 3.5], [3.5, 13.5], [13.5, 13.5]].map(([x, y]) => `<rect x="${x}" y="${y}" width="7" height="7" rx="1.8" ${line}/>`).join(''),
  'sign-settings': `<path d="M3.5 7H12M18.5 7H20.5M3.5 17H5.5M12 17H20.5" ${line}/><circle cx="15.2" cy="7" r="2.9" ${line}/><circle cx="8.8" cy="17" r="2.9" ${line}/>`,
  'sign-new': `<path d="M6.2 7.2A8 8 0 1 1 4 12.6" ${line}/><path d="M5.6 2.8V7.6H10.4" ${line}/>`,
};

const browser = await chromium.launch();
for (const [name, body] of Object.entries(SIGNS)) {
  const page = await browser.newPage({ viewport: { width: 24, height: 24 }, deviceScaleFactor: 3 });
  await page.setContent(`<style>body{margin:0}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24">${body}</svg>`);
  await page.screenshot({ path: join(folder, `${name}.png`), omitBackground: true });
  await page.close();
}
await browser.close();
