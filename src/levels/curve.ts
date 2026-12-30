import type { Level, LevelPlan } from '../game/types';

/** How hard each level is, by id, and which version of the level that was measured on. Made by scripts/measure-levels.ts. */
export type Curve = Record<number, { bits: number; of: string }>;

/** Changes when anything changes that makes a level harder or easier. Names, hints, stars and what the view follows do not. */
export function fingerprint(level: Level) {
  const { number: _, name: _name, clue: _clue, idea: _idea, stars: _stars, bait: _bait, demo: _demo, late: _late, ...rest } = level;
  let hash = 0;
  for (const c of JSON.stringify(rest)) hash = (Math.imul(hash, 31) + c.charCodeAt(0)) | 0;
  return (hash >>> 0).toString(36);
}

/** The kinds of things in a level: what is in the scene, and what the player gets. Wood and basketballs do not count. */
export function objects(level: LevelPlan) {
  const has: [string, unknown][] = [
    ['bowling ball', level.irons?.some((i) => !i.small) || level.tools.some((t) => t.kind === 'iron')],
    ['steel balls', level.marbles || level.irons?.some((i) => i.small)],
    ['bucket', level.hoists], ['seesaw', level.seesaw || level.levers], ['flap', level.flaps], ['dominoes', level.dominoes], ['crates', level.crates],
    ['glass', level.panes], ['button', level.buttons?.some((b) => !b.flip && !b.cold)], ['gravity', level.buttons?.some((b) => b.flip)],
    ['frost', level.buttons?.some((b) => b.cold)], ['water', level.taps || level.pools], ['popcorn', level.corn],
    ['fan', level.fans], ['balloon', level.balloons], ['teleport', level.rings], ['belt', level.belts], ['magnet', level.magnets],
    ['times two', level.copiers], ['dynamite', level.bombs], ['funnel', level.sizers], ['hot plate', level.stoves],
  ];
  const names: Partial<Record<LevelPlan['tools'][number]['kind'], string>> = {
    trampoline: 'trampoline', plank: 'plank', fan: 'fan', balloon: 'balloon', ring: 'teleport', belt: 'belt', magnet: 'magnet', copier: 'times two', bomb: 'dynamite',
    sizer: 'funnel', stove: 'hot plate',
  };
  return new Set([...has.filter(([, there]) => there).map(([name]) => name), ...level.tools.flatMap((t) => names[t.kind] ?? [])]);
}
