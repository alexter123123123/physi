/**
 * Maps which setups win. Run: npm run check-level -- 2   (the level number, 1 if left out)
 * Rows are heights, columns are turns, with the tool straight under the ball. Add --full to count every spot too.
 */
import { canPlace, GRID, snapInside, TURN } from '../src/game/placement';
import { simulate } from '../src/game/sim';
import { BOARD, type Placed } from '../src/game/types';
import { LEVELS } from '../src/levels';

const number = Number(process.argv.slice(2).find((a) => !a.startsWith('--')) ?? 1);
const level = LEVELS.find((l) => l.number === number);
if (!level) throw new Error(`There is no level ${number}`);

const angles: number[] = [];
for (let a = -60; a <= 60; a += TURN) angles.push(a);

/** Stars if it wins, -1 if it misses, null if the tool cannot go there. */
const attempt = (x: number, y: number, angle: number) => {
  const tool: Placed = { id: 't', kind: 'trampoline', x, y, angle };
  const p = snapInside(tool, angle);
  if (p.x !== x || p.y !== y || !canPlace(level, [], tool)) return null;
  const r = simulate(level, [tool]);
  return { stars: r.result === 'win' ? r.stars : -1, time: r.time };
}

function tally(results: ({ stars: number; time: number } | null)[]) {
  const ran = results.filter((r) => r !== null);
  const wins = ran.filter((r) => r.stars >= 0);
  const by = [0, 1, 2, 3].map((n) => wins.filter((r) => r.stars === n).length);
  return `${wins.length} of ${ran.length} win (${((100 * wins.length) / ran.length).toFixed(1)}%). `
    + `0/1/2/3 stars: ${by.join(' / ')}. Longest run ${Math.max(...ran.map((r) => r.time)).toFixed(1)} s`;
}

console.log(`Level ${level.number}: ${level.name}\n0-3 = in the basket with that many stars, . = miss, blank = cannot go there\n`);
console.log('turn ' + angles.map((a) => String(a).padStart(4)).join(''));
const under = [];
for (let y = 0; y <= BOARD.height; y += GRID) {
  const row = angles.map((a) => attempt(level.ball.x, y, a));
  under.push(...row);
  if (row.some(Boolean)) {
    console.log(String(y).padStart(4) + ' ' + row.map((r) => (r === null ? ' ' : r.stars < 0 ? '.' : String(r.stars)).padStart(4)).join(''));
  }
}
console.log(`\nStraight under the ball: ${tally(under)}`);

if (process.argv.includes('--full')) {
  const all = [];
  for (const a of angles) for (let y = 0; y <= BOARD.height; y += GRID) for (let x = 0; x <= BOARD.width; x += GRID) all.push(attempt(x, y, a));
  console.log(`Everywhere: ${tally(all)}`);
}
