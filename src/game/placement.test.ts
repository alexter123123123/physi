import assert from 'node:assert/strict';
import { test } from 'node:test';

import { LEVELS } from '../levels';
import { canPlace, snapInside } from './placement';
import { airLanes, FAN, windbreaks } from './shapes';
import { BOARD } from './types';

test('tools stay on the board and off the basket', () => {
  const p = snapInside({ x: -100, y: BOARD.height + 100 }, 'plank', 45);
  assert.ok(p.x === 0 && p.y < BOARD.height); // half of it may stick out at the side, none of it below
  const ball = snapInside({ x: -100, y: -100 }, 'iron', 0);
  assert.ok(ball.x >= 20 && ball.y >= 20); // a ball stays inside
  const { basket } = LEVELS[0];
  assert.equal(canPlace(LEVELS[0], [], { id: 't', kind: 'plank', x: basket.x, y: basket.y, angle: 0 }), false);
});

test('a plank stops the air behind it', () => {
  const fan = { x: 100, y: 200, angle: 0 };
  assert.deepEqual(airLanes(fan, []), FAN.lanes.map(() => FAN.reach));
  const plank = { id: 't', kind: 'plank' as const, x: 180, y: 200, angle: -90 };
  assert.ok(airLanes(fan, windbreaks({ wood: [] }, [plank])).every((r) => r > 50 && r < 60));
});

test('a tool cannot be placed on the moving parts of a machine', () => {
  for (const level of LEVELS) {
    const parts = [
      ...(level.levers ?? []),
      ...(level.flaps ?? []).map((f) => ({ x: f.x + f.length / 2, y: f.y })),
      ...(level.balloons ?? []), ...(level.irons ?? []), ...(level.marbles ?? []),
      ...(level.dominoes ?? []).map((d) => ({ x: d.x, y: d.y - 10 })),
      ...(level.hoists ?? []).flatMap((h) => [h.bucket, h.gate]),
    ];
    for (const { x, y } of parts) assert.equal(canPlace(level, [], { id: 't', kind: 'plank', x, y, angle: 0 }), false, `level ${level.number} at ${x}, ${y}`);
  }
});
