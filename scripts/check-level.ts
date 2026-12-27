/** Tries every legal spot for the level's one tool and maps the results. Run: npm run check-level */
import { canPlace, GRID, snapInside } from '../src/game/placement';
import { simulate } from '../src/game/sim';
import { BOARD, type Placed } from '../src/game/types';
import { level1 as level } from '../src/levels/level1';

const angle = level.tools[0].angle;
let tried = 0, wins = 0, perfect = 0, longest = 0;
const byStars = [0, 0, 0, 0];
console.log(`Level ${level.number}: ${level.name}\nEach cell is one trampoline spot. 0-3 = ball lands in basket with that many stars, . = miss\n`);
for (let y = 0; y <= BOARD.height; y += GRID) {
  let row = '';
  for (let x = 0; x <= BOARD.width; x += GRID) {
    const p = snapInside({ x, y }, angle);
    const tool: Placed = { id: 't', kind: 'trampoline', x, y, angle };
    if (p.x !== x || p.y !== y || !canPlace(level, [], tool)) { row += ' '; continue; }
    const r = simulate(level, [tool]);
    tried++; longest = Math.max(longest, r.time);
    if (r.result === 'win') { wins++; byStars[r.stars]++; if (r.stars === 3) perfect++; row += r.stars; } else row += '.';
  }
  if (row.trim()) console.log(String(y).padStart(4), row);
}
console.log(`\n${wins} of ${tried} spots win (${((wins / tried) * 100).toFixed(1)}%), ${perfect} with 3 stars. By stars: ${byStars.join(' / ')}. Longest run ${longest.toFixed(1)} s`);
