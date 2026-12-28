/** Everything that comes in numbers: dominoes, small steel balls, the ridges of a belt and the lines of moving air. */
import { memo, useCallback } from 'react';
import type { SharedValue } from 'react-native-reanimated';

import { BELT, DOMINO, FAN } from '../game/shapes';
import { COPIES, COPY_KINDS } from '../game/sim';
import { BIG, Sprites, type Put, type Sheet } from './sprites';

/** `tiles` holds x, y and angle of each, one after the other, and `heights` how tall each one is. A crate has height 0. */
export const Dominoes = memo(function Dominoes({ sheet, tiles, heights }: { sheet: Sheet; tiles: SharedValue<number[]>; heights: number[] }) {
  const draw = useCallback((put: Put) => {
    'worklet';
    const all = tiles.value;
    for (let i = 0; i < heights.length; i++) if (heights[i]) put('dominoShade', all[i * 3] + 2, all[i * 3 + 1] + 4, all[i * 3 + 2], heights[i] / DOMINO.height / BIG);
    for (let i = 0; i < heights.length; i++) put(heights[i] ? 'domino' : 'crate', all[i * 3], all[i * 3 + 1], all[i * 3 + 2], heights[i] ? heights[i] / DOMINO.height / BIG : 1);
  }, [heights, tiles]);
  return <Sprites sheet={sheet} most={heights.length * 2} draw={draw} />;
});

/** The light on them stays put while they roll, so their angle does not matter. */
export const Marbles = memo(function Marbles({ sheet, beads, count }: { sheet: Sheet; beads: SharedValue<number[]>; count: number }) {
  const draw = useCallback((put: Put) => {
    'worklet';
    const all = beads.value;
    for (let i = 0; i < count; i++) put('marble', all[i * 3], all[i * 3 + 1], 0, 1);
  }, [beads, count]);
  return <Sprites sheet={sheet} most={count} draw={draw} />;
});

/** What the times two lines have made. `twins` holds the kind, x, y and angle of each, one after the other. */
export const Twins = memo(function Twins({ sheet, twins }: { sheet: Sheet; twins: SharedValue<number[]> }) {
  const draw = useCallback((put: Put) => {
    'worklet';
    const all = twins.value;
    for (let i = 0; i < all.length; i += 4) {
      const kind = COPY_KINDS[all[i]];
      const x = all[i + 1];
      const y = all[i + 2];
      put(kind, x, y, 0, 1);
      if (kind === 'ball') { put('seam', x, y, all[i + 3], 1); put('shine', x, y, 0, 1); }
      if (kind === 'iron') { put('holes', x, y, all[i + 3], 1); put('ironShine', x, y, 0, 1); }
    }
  }, [twins]);
  return <Sprites sheet={sheet} most={COPIES + 12} draw={draw} />;
});

const RIDGE = 23; // units between two ridges, about
const PASSES = 4; // how many ridges go by in one round of `flow`, which makes the belt look as fast as it is

/** The ridges that travel around a belt. `way` is 1 when its top goes to the right and -1 when it goes to the left. */
export const Ridges = memo(function Ridges({ sheet, width, flow, way }: { sheet: Sheet; width: number; flow: SharedValue<number>; way: SharedValue<number> }) {
  const h = BELT.thickness;
  const r = h / 2 - 2;
  const x = width / 2 - h / 2;
  const long = 4 * x + 2 * Math.PI * r;
  const n = Math.round(long / RIDGE);
  const draw = useCallback((put: Put) => {
    'worklet';
    const half = Math.PI * r;
    for (let i = 0; i < n; i++) {
      let at = (((i + way.value * flow.value * PASSES) * long) / n + long) % long;
      if (at < 2 * x) { put('ridge', at - x, -r, 0, 1); continue; }
      at -= 2 * x;
      if (at < half) { put('ridge', x + Math.sin(at / r) * r, -Math.cos(at / r) * r, at / r, 1); continue; }
      at -= half;
      if (at < 2 * x) { put('ridge', x - at, r, 0, 1); continue; }
      at -= 2 * x;
      put('ridge', -x - Math.sin(at / r) * r, Math.cos(at / r) * r, at / r, 1);
    }
  }, [flow, long, n, r, way, x]);
  return <Sprites sheet={sheet} most={n} draw={draw} />;
});

const GAP = 24; // units between two dashes of air

/** The fan's air, one line of dashes for each lane. A line ends where something solid stops the air. */
export const Air = memo(function Air({ sheet, reach, flow }: { sheet: Sheet; reach: number[]; flow: SharedValue<number> }) {
  const draw = useCallback((put: Put) => {
    'worklet';
    for (let lane = 0; lane < reach.length; lane++) {
      for (let far = 8 + flow.value * GAP; far < reach[lane] - 5; far += GAP) put(`air${Math.min(3, Math.floor((far / FAN.reach) * 4))}`, FAN.depth / 2 + far, FAN.lanes[lane], 0, 1);
    }
  }, [flow, reach]);
  return <Sprites sheet={sheet} most={FAN.lanes.length * Math.ceil(FAN.reach / GAP)} draw={draw} />;
});
