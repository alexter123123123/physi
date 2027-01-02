import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { test } from 'node:test';

import { CROPS, looksOf } from '../../scripts/level-crops';
import { CHAPTERS, LEVELS } from './index';
import { isOpen, isWon, starsFor, tally, upNext, withHelp, withWin, type Best } from './progress';

const upTo = (count: number, stars = 3): Best => Object.fromEntries(LEVELS.slice(0, count).map((l) => [l.id, stars]));
const open = (best: Best) => LEVELS.filter((_, i) => isOpen(best, i)).map((l) => l.number);

test('only level 1 is open at first', () => {
  assert.deepEqual(open({}), [1]);
  assert.equal(upNext({}), 0);
});

test('any win opens the next level and no other', () => {
  for (const stars of [0, 1, 3]) {
    assert.deepEqual(open(upTo(1, stars)), [1, 2]);
    assert.equal(upNext(upTo(1, stars)), 1);
  }
});

test('replaying an early level does not move the place to go on', () => {
  assert.equal(upNext({ ...upTo(3), [LEVELS[0].id]: 1 }), 3);
});

test('after the last level the game goes on with the missing stars', () => {
  assert.equal(upNext({ ...upTo(LEVELS.length), [LEVELS[6].id]: 2 }), 6);
  assert.equal(upNext(upTo(LEVELS.length)), LEVELS.length - 1);
});

test('stars saved before levels were removed still count, and removed levels do not', () => {
  const old: Best = Object.fromEntries(Array.from({ length: 45 }, (_, i) => [i + 1, 2])); // every level of the first 45 won
  const kept = (i: number) => CHAPTERS[i].levels.filter((l) => l.id <= 45).length;
  assert.equal(upNext(old), 0); // on to the new ones
  CHAPTERS.forEach((c, i) => assert.deepEqual(tally(old, c), { won: kept(i), stars: 2 * kept(i), of: 3 * c.levels.length, open: i < 4 }));
  LEVELS.forEach((l, i) => assert.ok(l.id > 45 ? isOpen(old, i) || LEVELS[i - 1].id > 45 : isOpen(old, i))); // nothing the player had closes again
});

test('a chapter opens when the one before it is finished', () => {
  const first = CHAPTERS[0].levels.length;
  assert.equal(tally(upTo(first - 1), CHAPTERS[1]).open, false);
  assert.equal(tally(upTo(first, 1), CHAPTERS[1]).open, true);
});

test('the menu has an up-to-date picture of every level', () => {
  const file = (name: string) => `${import.meta.dirname}/../../${name}`;
  const made: Record<string, string> = JSON.parse(readFileSync(file('assets/levels/made-from.json'), 'utf8'));
  for (const chapter of CHAPTERS) for (const level of chapter.levels) {
    const { id, name } = level;
    assert.ok(CROPS[id], `${name} (id ${id}) has no line in scripts/level-crops.ts`);
    for (const [picture, least] of [[`${id}.jpg`, 7_000], [`${id}-line.png`, 2_000]] as const) {
      const path = file(`assets/levels/${picture}`);
      assert.ok(existsSync(path) && statSync(path).size > least, `${name} has no picture, or an empty one (${picture}): run scripts/level-pictures.mts`);
    }
    assert.equal(made[id], looksOf(chapter, level), `${name} looks different now: run scripts/level-pictures.mts ${id}`);
  }
});

test('the switch in the settings opens everything and changes no stars', () => {
  assert.ok(LEVELS.every((_, i) => isOpen({}, i, true)));
  assert.deepEqual(CHAPTERS.map((c) => tally({}, c, true)), CHAPTERS.map((c) => ({ ...tally({}, c), open: true })));
});

test('each tip is one sentence on one line', () => {
  for (const { number, clue, idea } of LEVELS) {
    for (const tip of clue ? [clue, idea] : [idea]) {
      assert.ok(tip.length <= 45, `level ${number}: "${tip}" does not fit on one line`);
      assert.match(tip, /^[^.?!]+[.?!]$/, `level ${number}: "${tip}" is not one sentence`);
    }
  }
});

test('the lamp costs one star of the next win, and no more', () => {
  assert.deepEqual([3, 2, 1, 0].map((n) => starsFor(n, true)), [2, 1, 0, 0]);
  assert.equal(starsFor(3, false), 3);
  const [a, b] = LEVELS.map((l) => l.id);
  const start = { best: { [a]: 3 }, helped: [] };
  const helped = withHelp(withHelp(withHelp(start, a), b), b);
  assert.deepEqual(helped.helped, [a, b]);
  const won = withWin(withWin(helped, a, 2), b, 2);
  assert.deepEqual(won, { best: { [a]: 3, [b]: 2 }, helped: [] }, 'stars from before stay, and the price is paid');
  assert.equal(withWin(won, b, 3).best[b], 3, 'a win without the lamp gets the star back');
  assert.ok(isWon(withWin(start, b, 0).best, 1), 'a win without a star still counts');
});
