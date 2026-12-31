/**
 * Measures how hard every level is, in bits, and writes src/levels/curve.json. Run after any change to a level:
 *   npm run measure-levels             (only the levels that changed)
 *   npm run measure-levels -- all      (everything, about twenty minutes)
 * For each tool, with the others where the answer has them, random spots and angles all over the board are tried. If one in 8 wins,
 * that tool is worth 3 bits: as many yes or no questions as it takes to find one. A level is the sum of its tools.
 * What the numbers are for: docs/14-difficulty.md.
 */
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join } from 'node:path';

import { canTurn } from '../src/game/shapes';
import { simulate } from '../src/game/sim';
import { BOARD, levelHeight, type Spot } from '../src/game/types';
import { label, LEVELS } from '../src/levels';
import { legal, put } from '../src/levels/check';
import { fingerprint, type Curve } from '../src/levels/curve';

/** Enough wins for half a bit of noise, or this many seconds. Lakes are slow, so there are always at least this many tries. */
const WINS = 25;
const SECONDS = 80;
const TRIES = 600;
const file = join(__dirname, '../src/levels/curve.json');

function share(id: number, tool: number) {
  const level = LEVELS.find((l) => l.id === id)!;
  let seed = id * 100 + tool;
  const random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
  const spot = (): Spot => ({
    x: Math.round(random() * (BOARD.width / 10)) * 10, y: Math.round(random() * (levelHeight(level) / 10)) * 10,
    angle: canTurn(level.tools[tool].kind) ? Math.floor(random() * 72) * 5 - 180 : 0,
  });
  let [tried, won] = [0, 0];
  for (const end = Date.now() + SECONDS * 1000; won < WINS && (Date.now() < end || tried < TRIES);) {
    const placed = put(level, level.solution.map((s, i) => (i === tool ? spot() : s)));
    if (!legal(level, placed)) continue;
    tried++;
    if (simulate(level, placed).result === 'win') won++;
  }
  return (won + 0.5) / (tried + 1);
}

const [first, second] = process.argv.slice(2);
if (second) {
  console.log(share(Number(first), Number(second)));
} else {
  const old: Curve = JSON.parse(readFileSync(file, 'utf8'));
  const todo = LEVELS.filter((l) => first === 'all' || old[l.id]?.of !== fingerprint(l));
  const jobs = todo.flatMap((l) => l.tools.map((_, tool) => ({ id: l.id, tool })));
  const shares: Record<number, number[]> = {};
  const work = async (): Promise<void> => {
    const job = jobs.shift();
    if (!job) return;
    const out = await new Promise<string>((done) => {
      let text = '';
      const child = spawn('npx', ['tsx', __filename, String(job.id), String(job.tool)]);
      child.stdout.on('data', (d) => { text += d; });
      child.on('close', () => done(text));
    });
    (shares[job.id] ??= [])[job.tool] = Number(out);
    return work();
  };
  Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, work)).then(() => {
    const curve: Curve = Object.fromEntries(LEVELS.map((l) => {
      const now = shares[l.id];
      return [l.id, now ? { bits: Math.round(now.reduce((n, s) => n + Math.log2(1 / s), 0) * 10) / 10, of: fingerprint(l) } : old[l.id]];
    }));
    writeFileSync(file, `{\n${LEVELS.map((l) => `  "${l.id}": ${JSON.stringify(curve[l.id])}`).join(',\n')}\n}\n`);
    for (const l of LEVELS) console.log(`${label(l)}. ${l.name}: ${curve[l.id].bits}`);
  });
}
