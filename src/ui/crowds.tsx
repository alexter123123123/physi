/** Everything that comes in numbers: dominoes, small steel balls, the ridges of a belt and the lines of moving air. */
import { memo, useCallback } from 'react';
import type { SharedValue } from 'react-native-reanimated';

import { GRAIN, TWIN } from '../game/recorder';
import { BELT, CORN, DOMINO, FAN, type Wind } from '../game/shapes';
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

/** What the times two lines have made. `twins` holds the kind, x, y, angle and size of each, one after the other. */
export const Twins = memo(function Twins({ sheet, twins }: { sheet: Sheet; twins: SharedValue<number[]> }) {
  const draw = useCallback((put: Put) => {
    'worklet';
    const all = twins.value;
    for (let i = 0; i < all.length; i += TWIN) {
      const kind = COPY_KINDS[all[i]];
      const size = all[i + 4];
      const x = all[i + 1];
      const y = all[i + 2];
      put(kind, x, y, 0, size);
      if (kind === 'ball') { put('seam', x, y, all[i + 3], size); put('shine', x, y, 0, size); }
      if (kind === 'iron') { put('holes', x, y, all[i + 3], size); put('ironShine', x, y, 0, size); }
    }
  }, [twins]);
  return <Sprites sheet={sheet} most={COPIES + 12} draw={draw} />;
});

/** Popcorn. `corn` holds x, y, angle and radius of each, and `most` how many there can be. A grain that has started to pop is popcorn. */
export const Popcorn = memo(function Popcorn({ sheet, corn, most }: { sheet: Sheet; corn: SharedValue<number[]>; most: number }) {
  const draw = useCallback((put: Put) => {
    'worklet';
    const all = corn.value;
    for (let i = 0; i < all.length; i += GRAIN) {
      const r = all[i + 3];
      if (r < CORN.small * 1.2) put('grain', all[i], all[i + 1], all[i + 2] + i, 1);
      else put('popcorn', all[i], all[i + 1], all[i + 2] + i, r / CORN.big);
    }
  }, [corn]);
  return <Sprites sheet={sheet} most={most} draw={draw} />;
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

/** The fan's air, one line of dashes for each lane. A line ends where something solid stops the air, and doors come and go. */
export const Air = memo(function Air({ sheet, wind, flow, standing, broken }: { sheet: Sheet; wind: Wind; flow: SharedValue<number>; standing: SharedValue<number[]>; broken: SharedValue<number[]> }) {
  const { reach, doors, panes } = wind;
  const draw = useCallback((put: Put) => {
    'worklet';
    for (let lane = 0; lane < reach.length; lane++) {
      let end = reach[lane];
      for (let i = 0; i < doors.length; i++) if (standing.value[doors[i].index] > 0.5) end = Math.min(end, doors[i].reach[lane]);
      for (let i = 0; i < panes.length; i++) if (!broken.value[panes[i].index]) end = Math.min(end, panes[i].reach[lane]);
      for (let far = 8 + flow.value * GAP; far < end - 5; far += GAP) put(`air${Math.min(3, Math.floor((far / FAN.reach) * 4))}`, FAN.depth / 2 + far, FAN.lanes[lane], 0, 1);
    }
  }, [broken, doors, flow, panes, reach, standing]);
  return <Sprites sheet={sheet} most={FAN.lanes.length * Math.ceil(FAN.reach / GAP)} draw={draw} />;
});
