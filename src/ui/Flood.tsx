/** Water: one soft stamp for each drop, melted together into one body with a sharp edge. */
import { Atlas, ColorMatrix, Group, LinearGradient, notifyChange, Paint, Path, RoundedRect, Skia, vec, type SkRSXform } from '@shopify/react-native-skia';
import { memo, useMemo } from 'react';
import { makeMutable, useAnimatedReaction, useDerivedValue } from 'react-native-reanimated';

import type { Tap as TapSpot } from '../game/types';
import type { Sheet } from './sprites';
import { C } from './theme';
import type { Scene } from './usePlayer';

const AWAY = -9999;
/** Makes everything that is dense enough solid and the rest nothing. After that, solid water becomes see-through. */
const MELT = [0, 0, 0, 0, 0.16, 0, 0, 0, 0, 0.5, 0, 0, 0, 0, 0.78, 0, 0, 0, 11, -3.2];
/** The same for ice: almost white, with a clear edge, and less see-through. */
const FROZEN = [0, 0, 0, -0.36, 1.0, 0, 0, 0, -0.17, 1.02, 0, 0, 0, -0.04, 1.0, 0, 0, 0, 11, -3.2];
const CLEAR = [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0.62, 0];

export const Flood = memo(function Flood({ sheet: { image, spots, density }, water: { most, row, beat, ice } }: { sheet: Sheet; water: NonNullable<Scene['water']> }) {
  const { forms, cells, count, half } = useMemo(() => {
    const s = spots.drop;
    return {
      forms: makeMutable<SkRSXform[]>(Array.from({ length: most }, () => Skia.RSXform(1 / density, 0, AWAY, AWAY))),
      cells: Array.from({ length: most }, () => Skia.XYWHRect(s.x, s.y, s.w, s.h)),
      count: makeMutable({ now: 0 }),
      half: s.w / density / 2,
    };
  }, [density, most, spots]);
  useAnimatedReaction(() => beat.value, () => {
    const from = row.value;
    const to = forms.value;
    const n = from[0];
    const k = 1 / density;
    for (let i = 0; i < n; i++) to[i].set(k, 0, from[2 + i * 2] - half, from[3 + i * 2] - half);
    for (let i = n; i < count.value.now; i++) to[i].set(k, 0, AWAY, AWAY);
    count.value.now = n;
    notifyChange(forms);
  });
  const melt = useDerivedValue(() => MELT.map((m, i) => m + (FROZEN[i] - m) * ice.value));
  const clear = useDerivedValue(() => CLEAR.map((m, i) => (i === 18 ? m + 0.3 * ice.value : m)));
  return (
    <Group layer={<Paint><ColorMatrix matrix={clear}><ColorMatrix matrix={melt} /></ColorMatrix></Paint>}>
      <Atlas image={image} sprites={cells} transforms={forms} />
    </Group>
  );
});

/** The end of a pipe. `x`, `y` is the middle of its valve. It comes down from `top`, or out of the wall when that is close, which keeps what is above it in sight. */
export function Tap({ x, y, top, left }: TapSpot & { top: number; left: number }) {
  const beside = x < 60;
  return (
    <Group transform={[{ translateX: x }, { translateY: y }]}>
      {beside ? <RoundedRect x={left - x} y={-10} width={x - left} height={18} r={2}><LinearGradient start={vec(0, -10)} end={vec(0, 8)} colors={C.steel} /></RoundedRect> : (
        <>
          <RoundedRect x={-9} y={top - y} width={18} height={y - top} r={2}><LinearGradient start={vec(-9, 0)} end={vec(9, 0)} colors={C.steel} /></RoundedRect>
          <RoundedRect x={-14} y={top - y} width={28} height={9} r={2}><LinearGradient start={vec(-14, 0)} end={vec(14, 0)} colors={C.forged} /></RoundedRect>
        </>
      )}
      <RoundedRect x={-15} y={-14} width={30} height={26} r={4}><LinearGradient start={vec(-15, 0)} end={vec(15, 0)} colors={C.brass} /></RoundedRect>
      <RoundedRect x={-12} y={10} width={24} height={13} r={2}><LinearGradient start={vec(-12, 0)} end={vec(12, 0)} colors={C.forged} /></RoundedRect>
      <Path path="M0 -9C5 -3 7 0 7 3A7 7 0 0 1 -7 3C-7 0 -5 -3 0 -9Z" color="#2f7fb5" />
    </Group>
  );
}
