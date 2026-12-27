/**
 * Measures levels. Run: npm run check-level           (all levels, about a minute)
 *                       npm run check-level -- 5      (one level, with a map)
 * For each tool, the others stay in their proven spot while this one is tried everywhere.
 */
import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';

import { canPlace, snapInside } from '../src/game/placement';
import { canTurn } from '../src/game/shapes';
import { simulate } from '../src/game/sim';
import { BOARD, type Level, type Placed, type Spot } from '../src/game/types';
import { LEVELS } from '../src/levels';

const put = (level: Level, spots: readonly Spot[]): Placed[] => spots.map((s, i) => ({ ...s, id: `t${i}`, kind: level.tools[i].kind }));
const steps = (lo: number, hi: number, by: number) => Array.from({ length: Math.floor((hi - lo) / by) + 1 }, (_, i) => lo + i * by);

function measure(level: Level, map: boolean) {
  const base = put(level, level.solution);
  const nothing = simulate(level, []).result;
  const best = simulate(level, base);
  const bait = level.bait ? simulate(level, put(level, level.bait)).result : '-';
  console.log(`${level.number}. ${level.name}: solution ${best.result} ${best.stars}/3 in ${best.time.toFixed(1)}s, empty ${nothing}, bait ${bait}`);

  level.tools.forEach(({ kind }, i) => {
    const others = base.filter((_, j) => j !== i);
    const angles = canTurn(kind) ? (map ? [level.solution[i].angle] : steps(-90, 75, 15).map((a) => a + (level.solution[i].angle % 15))) : [0];
    const grid = map ? 10 : 20;
    const byStars = [0, 0, 0, 0];
    let tried = 0;
    const rows: string[] = [];
    for (let y = level.solution[i].y % grid; y <= BOARD.height; y += grid) {
      let row = '';
      for (let x = level.solution[i].x % grid; x <= BOARD.width; x += grid) {
        for (const angle of angles) {
          const tool: Placed = { id: `t${i}`, kind, x, y, angle };
          const p = snapInside(tool, kind, angle);
          if (p.x !== x || p.y !== y || !canPlace(level, others, tool)) { row += ' '; continue; }
          tried++;
          const r = simulate(level, [...others, tool]);
          if (r.result === 'win') byStars[r.stars]++;
          row += r.result === 'win' ? r.stars : '.';
        }
      }
      if (row.trim()) rows.push(String(y).padStart(4) + ' ' + row);
    }
    const wins = byStars.reduce((a, b) => a + b);
    console.log(`   ${kind}: ${wins} of ${tried} spots win (${((100 * wins) / tried).toFixed(1)}%), 0/1/2/3 stars ${byStars.join('/')}`);
    if (map) console.log(`   at ${level.solution[i].angle} degrees, one column per 10 units:\n${rows.join('\n')}`);
  });
}

const arg = process.argv.slice(2).find((a) => !a.startsWith('--'));
if (arg) {
  const level = LEVELS.find((l) => l.number === Number(arg));
  if (!level) throw new Error(`There is no level ${arg}`);
  measure(level, !process.argv.includes('--brief'));
} else {
  // One process per level, a few at a time.
  const queue = LEVELS.map((l) => l.number);
  const reports: Record<number, string> = {};
  const work = async (): Promise<void> => {
    const n = queue.shift();
    if (n === undefined) return;
    reports[n] = await new Promise<string>((done) => {
      let out = '';
      const child = spawn('npx', ['tsx', __filename, String(n), '--brief']);
      child.stdout.on('data', (d) => { out += d; });
      child.stderr.on('data', (d) => { out += d; });
      child.on('close', () => done(out));
    });
    return work();
  };
  Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, work)).then(() => {
    LEVELS.forEach((l) => process.stdout.write(reports[l.number]));
  });
}
