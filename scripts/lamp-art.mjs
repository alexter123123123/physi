/** Makes the lamp, unlit and lit, and its light: node scripts/lamp-art.mjs (needs Playwright). `src/ui/Tip.tsx` and the party show them. */
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const folder = process.argv[2] ?? join(resolve(import.meta.dirname, '..'), 'assets/menu');

// 30 wide and 40 high. It hangs on a nail at (15, 3), like the balls and balloons of the levels, and turns around it.
const GLASS = 'M11.9 15.6C11.9 19 5.2 20.4 5.2 27.6A9.8 9.8 0 0 0 24.8 27.6C24.8 20.4 18.1 19 18.1 15.6Z';
const WIRES = 'M13.9 20.4C13.5 22.6 11.4 23.4 10.6 25.6M16.1 20.4C16.5 22.6 18.6 23.4 19.4 25.6';
const COIL = 'M10.6 25.6C11.2 27.9 12.4 28.3 12.7 26.9S13.9 25 14.1 27.2S15.7 29 15.9 27.2S17 25.2 17.3 26.9S18.8 27.9 19.4 25.6';
const THREAD = 'M11.3 9.3H18.7C19.8 9.3 19.8 11.3 18.9 11.3C20 11.3 20 13.3 18.9 13.3C20 13.3 19.8 15.5 18.6 15.9L17.6 16.9H12.4L11.4 15.9C10.2 15.5 10 13.3 11.1 13.3C10 13.3 10 11.3 11.1 11.3C10.2 11.3 10.2 9.3 11.3 9.3Z';
const stops = (list) => list.map(([at, color, o = 1]) => `<stop offset="${at}" stop-color="${color}" stop-opacity="${o}"/>`).join('');

const lamp = (lit) => `
  <defs>
    <linearGradient id="brass" x1="0" x2="1" y1="0" y2="0">${stops([[0, '#7a5718'], [0.16, '#cf9f3f'], [0.34, '#fbe9b0'], [0.52, '#d9a944'], [0.84, '#94692a'], [1, '#b98a35']])}</linearGradient>
    <linearGradient id="black" x1="0" x2="1" y1="0" y2="0">${stops([[0, '#20180f'], [0.33, '#6d5a47'], [0.6, '#33271a'], [1, '#1a130b']])}</linearGradient>
    <radialGradient id="off" cx=".46" cy=".52" r=".58">${stops([[0, '#f8fbfb', 0.72], [0.62, '#dbe7ea', 0.8], [0.9, '#9fb6bf', 0.9], [1, '#7c98a4', 0.95]])}</radialGradient>
    <radialGradient id="on" cx=".5" cy=".58" r=".6">${stops([[0, '#fffef6'], [0.3, '#fff3b4'], [0.66, '#ffd65c'], [0.92, '#f8b02f'], [1, '#e8951c']])}</radialGradient>
    <radialGradient id="nail" cx=".35" cy=".3" r=".8">${stops([[0, '#a9b4ba'], [1, '#2f383e']])}</radialGradient>
    <linearGradient id="shine" x1="0" x2="0" y1="0" y2="1">${stops([[0, '#fff', 0.95], [1, '#fff', 0.35]])}</linearGradient>
  </defs>
  <path d="M15 3V7" stroke="#3a2a1a" stroke-width="1.3"/>
  <circle cx="15" cy="2.9" r="1.9" fill="url(#nail)" stroke="#22292e" stroke-width=".5"/>
  <path d="${GLASS}" fill="url(#${lit ? 'on' : 'off'})" stroke="${lit ? '#b3741a' : '#4f6a77'}" stroke-width=".9" stroke-linejoin="round"/>
  <path d="M13.1 16.4H16.9L16.3 20.6Q15 21.5 13.7 20.6Z" fill="${lit ? '#fff6cf' : '#eef4f5'}" fill-opacity=".8" stroke="${lit ? '#d99b32' : '#7f98a3'}" stroke-width=".5"/>
  <path d="${WIRES}" fill="none" stroke="${lit ? '#c07a1c' : '#56636b'}" stroke-width=".8" stroke-linecap="round"/>
  ${lit ? `<path d="${COIL}" fill="none" stroke="#ff8d12" stroke-width="2.6" stroke-linecap="round" opacity=".55"/>` : ''}
  <path d="${COIL}" fill="none" stroke="${lit ? '#fffdf0' : '#8f3f1c'}" stroke-width="${lit ? 1.3 : 1.05}" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M7.3 28.8C6.7 25.4 8.3 22.8 10.3 21.1C10.9 20.7 11.5 21.3 11 21.9C9.5 23.6 8.6 25.7 8.9 28.5C8.9 29.5 7.5 29.7 7.3 28.8Z" fill="url(#shine)"/>
  <path d="M21.9 31.4A7.9 7.9 0 0 1 17.6 35" fill="none" stroke="#fff" stroke-width=".9" stroke-linecap="round" opacity="${lit ? 0.6 : 0.75}"/>
  <path d="${THREAD}" fill="url(#brass)" stroke="#54390c" stroke-width=".8" stroke-linejoin="round"/>
  <path d="M11.2 11.3Q15 12.3 18.8 11.3M11.2 13.3Q15 14.3 18.8 13.3M11.5 15.7Q15 16.5 18.5 15.7" fill="none" stroke="#54390c" stroke-width=".65" opacity=".8"/>
  <path d="M12.6 9.3L13.2 7.2Q13.4 6.4 14.2 6.4H15.8Q16.6 6.4 16.8 7.2L17.4 9.3Z" fill="url(#black)" stroke="#1a130b" stroke-width=".6" stroke-linejoin="round"/>`;
const glow = `<defs><radialGradient id="g">${stops([[0, '#ffc53f', 0.75], [0.35, '#ffc53f', 0.42], [0.7, '#ffc53f', 0.12], [1, '#ffc53f', 0]])}</radialGradient></defs><circle cx="40" cy="40" r="40" fill="url(#g)"/>`;

const PICTURES = { lamp: [30, 40, 8, lamp(false)], 'lamp-lit': [30, 40, 8, lamp(true)], 'lamp-light': [80, 80, 2, glow] };

const browser = await chromium.launch();
for (const [name, [w, h, scale, body]] of Object.entries(PICTURES)) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
  await page.setContent(`<style>body{margin:0}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`);
  await page.screenshot({ path: join(folder, `${name}.png`), omitBackground: true });
  await page.close();
}
await browser.close();
