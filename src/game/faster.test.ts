import assert from 'node:assert/strict';
import { test } from 'node:test';

import { LEVELS } from '../levels';
import { Recorder } from './recorder';
import type { Placed } from './types';

/** Plays a run to its end: with the short cut, or with Planck as it comes. */
function play(number: number, spots: readonly Placed[], short: boolean) {
  const recorder = new Recorder(LEVELS.find((l) => l.number === number)!, spots);
  const { world } = (recorder as unknown as { sim: { world: { m_solver: object } } }).sim;
  assert.ok(Object.hasOwn(world.m_solver, 'solveWorldTOI'), 'Planck has changed: the short cut does not take hold');
  if (!short) delete (world.m_solver as { solveWorldTOI?: unknown }).solveWorldTOI;
  while (!recorder.done) recorder.work();
  return recorder;
}

const solved = (number: number): Placed[] => {
  const l = LEVELS.find((q) => q.number === number)!;
  return l.solution.map((s, i) => ({ ...s, id: `${l.tools[i].kind}-${i}`, kind: l.tools[i].kind }));
};

const BOARDS: [string, number, Placed[]][] = [
  ['a heap of copies', 51, solved(51)],
  ['a crowd of marbles', 19, solved(19)],
  ['gravity that turns over', 49, solved(49)],
  // The round ends of a belt sit beside the middle of the belt. The short cut once took them for a ball there.
  ['a ball on the end of a belt', 17, [{ id: 'belt-0', kind: 'belt', x: 70, y: 350, angle: 305 }, { id: 'plank-1', kind: 'plank', x: 80, y: 470, angle: 290 }]],
  ['a belt below a funnel', 52, [{ id: 'sizer-1', kind: 'sizer', x: 210, y: 230, angle: 195 }, { id: 'ring-2', kind: 'ring', x: 330, y: 440, angle: 0 }, { id: 'ring-3', kind: 'ring', x: 160, y: 530, angle: 70 }]],
];

for (const [what, number, spots] of BOARDS) {
  test(`the short cut changes nothing: ${what}`, () => {
    const a = play(number, spots, true);
    const b = play(number, spots, false);
    assert.equal(a.result, b.result);
    assert.equal(a.decided, b.decided);
    assert.deepEqual(a.events, b.events);
    assert.deepEqual(a.blocks, b.blocks);
  });
}
