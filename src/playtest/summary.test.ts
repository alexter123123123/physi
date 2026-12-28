import assert from 'node:assert/strict';
import { test } from 'node:test';

import { LEVELS } from '../levels';
import { apart, ideas } from './ideas';
import { asText, deeds, summarize, words } from './summary';
import type { Notes, Put, Try, Visit } from './types';

const at = (x: number, y: number, angle = 0, tool = 0): Put => [tool, x, y, angle];

test('a small correction is the same idea, another place or another lean is a new one', () => {
  const plank = ['plank'];
  assert.ok(apart([at(100, 200, 20)], [at(120, 210, 30)], plank) < 1);
  assert.ok(apart([at(100, 200, 20)], [at(300, 200, 20)], plank) >= 1);
  assert.ok(apart([at(100, 200, 10)], [at(100, 200, -10)], plank) >= 1, 'leans the other way');
  assert.ok(apart([at(100, 200, 170)], [at(100, 200, -10)], plank) < 1, 'a plank looks the same upside down');
  assert.ok(apart([at(100, 200, 170)], [at(100, 200, -10)], ['fan']) >= 1, 'a fan does not');
  assert.ok(apart([at(100, 200, 0)], [at(100, 200, 90)], ['iron']) < 1, 'a ball has no direction');
  assert.equal(apart([], [at(100, 200)], plank), Infinity);
  assert.equal(apart([], [], plank), 0);
});

test('two tools of one kind may swap places', () => {
  const a = [at(100, 200, 20, 0), at(300, 200, -20, 1)];
  const b = [at(300, 200, -20, 0), at(100, 200, 20, 1)];
  assert.ok(apart(a, b, ['plank', 'plank']) < 1);
  assert.ok(apart(a, b, ['plank', 'belt']) >= 1);
});

test('ideas are numbered, may wander, and can be taken up again', () => {
  const tries = [[at(100, 200)], [at(140, 200)], [at(180, 200)], [at(180, 400)], [at(190, 200)]];
  assert.deepEqual(ideas(tries, ['plank']), [0, 0, 0, 1, 0]);
});

const level = LEVELS[0];
const go = (put: Put[], more: Partial<Try> = {}): Try => ({ at: 0, ran: 2, end: 'miss', stars: 0, near: 200, put, ...more });
const stay = (tries: Try[], more: Partial<Visit> = {}): Visit => ({ level: level.id, tools: level.tools.map((t) => t.kind), from: 0, tries, hints: 0, seconds: 60, ...more });
const answer: Put[] = level.solution.map((s, i) => [i, s.x, s.y, s.angle]);
const book = (visits: Visit[], says: Notes['says'] = {}): Notes => ({ id: 'test', visits, says });

test('counts until the first win, over several visits', () => {
  const far = at(answer[0][1] > 195 ? 60 : 330, 100, 0);
  const s = summarize(level, book([
    stay([go([far], { at: 12 }), go([far], { near: 40 })], { to: 'menu', why: 'Too hard', hints: 1 }),
    stay([go(answer, { at: 5, end: 'win', stars: 3 }), go([far]), go(answer, { end: 'win', stars: 3 })], { to: 'next', wait: 2, had: undefined }),
  ], { [level.id]: { fun: 2, hard: 0, more: 2, words: ['Aha!'], text: 'nice' } }))!;
  assert.deepEqual(
    { ...s, level: 0, say: 0 },
    { level: 0, say: 0, visits: 2, won: true, known: false, tries: 3, ideas: 2, corrections: 1, same: 1, nearly: 1, looked: 12, seconds: 67, hints: 1, stars: 3, own: false, again: 2, left: 1, why: ['Too hard'], wentOn: true, wait: 2 },
  );
  assert.equal(deeds(s), '3 tries · 2 ideas · 67 s · 1 hint · 3 stars · 2 more after the win');
  assert.equal(words(s), 'Fun · Too easy · More like this: yes · Aha! · “nice” · Left: too hard');
});

test('an answer of their own is noticed, and nothing is made up for a level nobody opened', () => {
  const other: Put[] = answer.map(([i, x, y, a]) => [i, x > 195 ? x - 150 : x + 150, y, a]);
  assert.equal(summarize(level, book([stay([go(other, { end: 'win', stars: 1 })])]))!.own, true);
  assert.equal(summarize(LEVELS[1], book([stay([])])), null);
  assert.equal(deeds(summarize(level, book([stay([])]))!), 'Looked at it, no try yet');
  assert.match(asText(LEVELS, book([stay([go(answer, { end: 'win', stars: 3 })])])), /^1\. .*: 1 try · 1 idea · 2 s · 3 stars$/);
});
