/** Help for a level that does not want to give way: first the idea in words, then where the tools go, one by one. */
import { Circle, DashPathEffect, Group, Path } from '@shopify/react-native-skia';
import { memo, useEffect, useState } from 'react';
import { cancelAnimation, useDerivedValue, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';

import type { Level, Spot, ToolKind } from '../game/types';
import { OUTLINES } from './art';
import { C } from './theme';

const AFTER = 3; // misses
const READ = 9000; // milliseconds the words stay

/** `shown` is how many tools the player has asked to see. */
export function useHint(level: Level, misses: number, looking: boolean) {
  const [taps, setTaps] = useState(0);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const later = setTimeout(() => setOpen(false), READ);
    return () => clearTimeout(later);
  }, [open, taps]);
  return {
    offered: misses >= AFTER,
    open: open && looking,
    shown: Math.max(0, Math.min(taps - 1, level.solution.length)),
    /** Shows the words, and with another tap while they are there also the next tool. Says which one is new, or -1. */
    more() {
      const next = open || !taps ? taps + 1 : taps;
      setTaps(next);
      setOpen(true);
      return next > taps ? next - 2 : -1;
    },
  };
}

/** A small lamp in the header. It nods a few times when it arrives. */
export const Lamp = memo(function Lamp({ x, y, lit }: { x: number; y: number; lit: boolean }) {
  const still = useReducedMotion();
  const sway = useSharedValue(0);
  useEffect(() => {
    if (still) return;
    sway.value = withDelay(700, withRepeat(withSequence(withTiming(0.3, { duration: 110 }), withTiming(-0.3, { duration: 200 }), withTiming(0, { duration: 110 }), withDelay(700, withTiming(0, { duration: 0 }))), 3));
    return () => cancelAnimation(sway);
  }, [still, sway]);
  const transform = useDerivedValue(() => [{ translateX: x }, { translateY: y - 2 }, { rotate: sway.value }]);
  return (
    <Group transform={transform}>
      {lit && <Circle r={16} color="rgba(255,197,63,0.4)" />}
      <Path path="M-4 7C-4 3 -9 1 -9 -4A9 9 0 0 1 9 -4C9 1 4 3 4 7Z" color="#ffd25e" />
      <Path path="M-4 7C-4 3 -9 1 -9 -4A9 9 0 0 1 9 -4C9 1 4 3 4 7ZM-3.5 10.5H3.5M-2 14H2" style="stroke" strokeWidth={2} strokeCap="round" strokeJoin="round" color={C.ink} />
    </Group>
  );
});

/** Where a tool goes. A bowling ball has no direction; for the rest the dashed shape shows how far it is turned. */
export const HintSpot = memo(function HintSpot({ spot: { x, y, angle }, kind }: { spot: Spot; kind: ToolKind }) {
  return (
    <Group transform={[{ translateX: x }, { translateY: y }, { rotate: (angle * Math.PI) / 180 }]}>
      <Path path={OUTLINES[kind]} color="rgba(255,197,63,0.3)" />
      <Path path={OUTLINES[kind]} style="stroke" strokeWidth={2.4} strokeJoin="round" color={C.ink}><DashPathEffect intervals={[7, 5]} /></Path>
      {kind === 'fan' && <Path path="M24 0H50M42 -7L50 0L42 7" style="stroke" strokeWidth={2.4} strokeCap="round" strokeJoin="round" color={C.ink} />}
    </Group>
  );
});
