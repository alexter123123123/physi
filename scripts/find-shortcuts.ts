/**
 * Looks for ways to win a level without all of its tools, the way a player finds them: put a tool in the way of something that moves,
 * see what changes, and go on from there.
 *   npm run find-shortcuts -- 82          (level id, one minute on four processor cores)
 *   npm run find-shortcuts -- 82 240      (seconds)
 */
import { spawn } from 'node:child_process';

import { canTurn } from '../src/game/shapes';
import { GRID, TURN } from '../src/game/placement';
import { Sim } from '../src/game/sim';
import { BOARD, levelHeight, type Level, type Spot } from '../src/game/types';
import { LEVELS } from '../src/levels';
import { legal } from '../src/levels/check';

type Use = Spot & { tool: number };
type Run = { uses: Use[]; won: boolean; stars: number; events: string[]; path: { x: number; y: number }[]; sign: string };

const place = (level: Level, uses: Use[]) => uses.map(({ tool, x, y, angle }) => ({ id: `t${tool}`, kind: level.tools[tool].kind, x, y, angle }));

function play(level: Level, uses: Use[]): Run | null {
  const placed = place(level, uses);
  if (!legal(level, placed)) return null;
  const sim = new Sim(level, placed);
  const events: string[] = [];
  const path: Run['path'] = [];
  let next = 0;
  while (sim.result === 'running') {
    for (const e of sim.step()) {
      if (!['press', 'flip', 'boom', 'smash', 'size', 'pop', 'freeze', 'double', 'warp', 'open', 'star'].includes(e.type)) continue;
      const name = 'index' in e ? `${e.type}${e.index}` : e.type;
      if (!events.includes(name)) events.push(name);
    }
    if (sim.time < next) continue;
    next += 0.12;
    // The ball counts double: what stands in its way matters most.
    path.push(sim.ball, sim.ball, ...sim.loose, ...sim.copies.slice(0, 4), ...sim.marbles.slice(0, 2));
  }
  const cell = (v: number) => Math.round(v / 70);
  const sign = [[...events].sort().join(), sim.sunk.map((s) => (s > 40 ? 1 : 0)).join(''), cell(sim.ball.x), cell(sim.ball.y)].join('|');
  return { uses, won: sim.result === 'win', stars: sim.stars.filter(Boolean).length, events, path: path.filter((p) => p.x > 0 && p.x < BOARD.width && p.y > 0 && p.y < levelHeight(level)), sign };
}

function hunt(level: Level, seconds: number, seed: number) {
  const random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
  const pick = <T>(list: readonly T[]) => list[Math.floor(random() * list.length)];
  const grid = (v: number) => Math.round(v / GRID) * GRID;
  const about = (spread: number) => (random() - 0.5) * 2 * spread;
  const known = new Map<string, Run[]>();
  const wins = new Map<string, Run & { count: number }>();
  const first = play(level, [])!;
  known.set(first.sign, [first]);
  let runs = 0;

  const aim = (tool: number, from: Run): Use => {
    const at = random() < 0.85 && from.path.length ? pick(from.path) : { x: random() * BOARD.width, y: random() * levelHeight(level) };
    return { tool, x: grid(at.x + about(50)), y: grid(at.y + about(50)), angle: canTurn(level.tools[tool].kind) ? Math.round((random() * 360 - 180) / 15) * 15 : 0 };
  };
  const change = (from: Run): Use[] => {
    const { uses } = from;
    const free = level.tools.map((_, i) => i).filter((i) => uses.every((u) => u.tool !== i));
    const dice = random();
    if (!uses.length || (dice < 0.5 && free.length)) return [...uses, aim(pick(free), from)];
    const one = Math.floor(random() * uses.length);
    if (dice < 0.85) {
      return uses.map((u, i) => (i !== one ? u : { ...u, x: grid(u.x + about(30)), y: grid(u.y + about(30)), angle: canTurn(level.tools[u.tool].kind) ? u.angle + Math.round(about(4)) * TURN : 0 }));
    }
    return dice < 0.93 ? uses.filter((_, i) => i !== one) : uses.map((u, i) => (i === one ? aim(u.tool, from) : u));
  };

  for (const end = Date.now() + seconds * 1000; Date.now() < end;) {
    const run = play(level, change(pick(pick([...known.values()]))));
    if (!run) continue;
    runs++;
    const alike = known.get(run.sign);
    if (!alike) known.set(run.sign, [run]);
    else if (alike.length < 6) alike.push(run);
    else alike[Math.floor(random() * 6)] = run;
    if (!run.won) continue;
    // Which tools does this win really need?
    let least = run;
    for (const u of run.uses) {
      const less = play(level, least.uses.filter((o) => o.tool !== u.tool));
      runs++;
      if (less?.won) least = less;
    }
    const kinds = least.uses.map((u) => level.tools[u.tool].kind).sort().join('+') || 'nothing';
    const key = `${least.uses.length < level.tools.length ? 'SHORT' : 'full'} ${kinds} ${least.events.filter((e) => !e.startsWith('star')).sort().join(',')}`;
    const had = wins.get(key);
    if (!had) wins.set(key, { ...least, count: 1 });
    else had.count++;
  }
  return { runs, seen: known.size, wins: [...wins].map(([key, { uses, count, stars }]) => ({ key, count, stars, uses: uses.map((u) => [u.tool, u.x, u.y, u.angle].join()).join(';') })) };
}

const [id, seconds = '60', seed] = process.argv.slice(2);
const level = LEVELS.find((l) => l.id === Number(id))!;
if (seed) {
  console.log(JSON.stringify(hunt(level, Number(seconds), Number(seed))));
} else {
  type Found = ReturnType<typeof hunt>;
  Promise.all([1, 2, 3, 4].map((n) => new Promise<Found>((done) => {
    let text = '';
    const child = spawn('npx', ['tsx', __filename, id, seconds, String(n)]);
    child.stdout.on('data', (d) => { text += d; });
    child.on('close', () => done(JSON.parse(text)));
  }))).then((all) => {
    const wins = new Map<string, Found['wins'][number]>();
    for (const w of all.flatMap((a) => a.wins)) {
      const had = wins.get(w.key);
      if (had) had.count += w.count; else wins.set(w.key, w);
    }
    const list = [...wins.values()].sort((a, b) => b.count - a.count);
    const short = list.filter((w) => w.key.startsWith('SHORT'));
    console.log(`${level.name}: ${all.reduce((n, a) => n + a.runs, 0)} runs, ${short.reduce((n, w) => n + w.count, 0)} wins without all tools, ${list.filter((w) => !short.includes(w)).reduce((n, w) => n + w.count, 0)} with`);
    for (const w of [...short.slice(0, 8), ...list.filter((o) => !short.includes(o)).slice(0, 4)]) console.log(`  ${w.count}x ${w.key} | ${w.stars} stars | ${w.uses}`);
    process.exitCode = short.length ? 1 : 0;
  });
}
