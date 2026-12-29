/** Turns the notes of debug mode into a table and a first opinion for every level: npx tsx scripts/playtest-report.ts notes.json */
import { readFileSync } from 'node:fs';

import { label, LEVELS } from '../src/levels';
import { deeds, summarize, time, words, type Summary } from '../src/playtest/summary';
import type { Notes } from '../src/playtest/types';

/** From 0 to 1, out of what the player said. Null without an answer. Wanting more counts as much as having had fun: see docs/11-playtesting.md. */
function liked({ say }: Summary): number | null {
  const parts = [...(say?.fun === undefined ? [] : [say.fun / 3]), ...(say?.more === undefined ? [] : [say.more / 2])];
  return parts.length ? parts.reduce((a, b) => a + b) / parts.length : null;
}

/** Signs in what the player did. They question or support the answers, they do not replace them. */
function signs(s: Summary): string[] {
  const n = s.say?.words ?? [];
  return [
    s.known && 'had won it before',
    s.won && s.tries === 1 && !s.hints && 'won at the first try',
    s.ideas >= 3 && 'tried many ideas',
    s.corrections >= 5 && 'much correcting of one idea',
    s.same >= 2 && `dropped the same setup again (${s.same})`,
    s.nearly >= 2 && `${s.nearly} near misses`,
    s.looked > 40 && `looked ${time(s.looked)} before the first drop`,
    s.hints > 0 && 'needed the lamp',
    s.own && 'found another answer than ours',
    s.again > 0 && 'played on after the win',
    s.won && s.stars < s.level.stars.length && s.again === 0 && 'left stars behind',
    s.left > 0 && `left without a win${s.left > 1 ? ` ${s.left} times` : ''}`,
    s.won && n.includes('Aha!') && 'aha moment',
  ].filter((x): x is string => !!x);
}

function opinion(s: Summary): string {
  if (!s.tries) return 'not played';
  if (!s.won) {
    const why = s.why.at(-1);
    return why === 'Boring' ? 'REMOVE or rebuild' : !why || why === 'Just a break' ? 'not finished' : 'STUCK, make it kinder';
  }
  const fun = liked(s);
  if (fun === null) return 'no answer yet';
  const hard = s.say?.hard ?? (s.tries === 1 ? 0 : s.hints || s.left || s.tries > 12 ? 2 : 1);
  const tune = hard === 0 ? ', make it trickier' : hard === 2 ? ', make it kinder' : '';
  if (fun >= 0.65) return `KEEP${tune}`;
  return fun < 0.35 ? 'REMOVE or rebuild' : `IMPROVE${tune}`;
}

for (const file of process.argv.slice(2)) {
  const notes: Notes = JSON.parse(readFileSync(file, 'utf8'));
  const all = LEVELS.flatMap((l) => summarize(l, notes) ?? []);
  console.log(`# ${file}: ${all.length} of ${LEVELS.length} levels opened\n\n| Level | Liked | Opinion | Did | Said | Signs |\n| --- | --- | --- | --- | --- | --- |`);
  for (const s of all) console.log(`| ${label(s.level)}. ${s.level.name} | ${liked(s)?.toFixed(2) ?? ''} | ${opinion(s)} | ${deeds(s)} | ${words(s)} | ${signs(s).join(', ')} |`);

  // One sitting ends when nothing is opened for 20 minutes. The level it ended on is where the pull was too weak.
  console.log('\n## Sittings\n');
  let begin = 0;
  notes.visits.forEach((v, i) => {
    const next = notes.visits[i + 1];
    if (next && next.from - (v.from + v.seconds * 1000) < 20 * 60_000) return;
    const part = notes.visits.slice(begin, i + 1);
    const level = LEVELS.find((l) => l.id === v.level);
    console.log(`- ${time(part.reduce((n, p) => n + p.seconds, 0))} of play, ${new Set(part.map((p) => p.level)).size} levels, ended at ${level ? `${label(level)}. ${level.name}` : 'a level that is gone'}`);
    begin = i + 1;
  });
}
