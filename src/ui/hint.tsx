/** Help for a level that does not want to give way. */
import { Circle, DashPathEffect, Group, Path } from '@shopify/react-native-skia';
import { memo, useCallback, useEffect, useState } from 'react';
import { cancelAnimation, useDerivedValue, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';

import type { Level, Spot, ToolKind } from '../game/types';
import { COPIER, STOVE } from '../game/shapes';
import { Balloon, Iron, OUTLINES } from './art';
import { Copier, Magnet, Ring, Sizer, Stove } from './gadgets';
import { C } from './theme';
import { HELP_AFTER } from './useRun';

/** Help comes one step at a time: a clue, the idea, then where each tool goes. It stays until the player closes it or takes a tool. */
export function useHint(level: Level, misses: number, looking: boolean) {
  const words = level.clue ? [level.clue, level.idea] : [level.idea];
  const last = words.length + level.solution.length - 1;
  const [step, setStep] = useState(0);
  const [open, setOpen] = useState(false);
  return {
    offered: misses >= HELP_AFTER,
    open: open && looking,
    text: words[Math.min(step, words.length - 1)],
    /** Tools whose place is shown. */
    shown: Math.max(0, step - words.length + 1),
    /** What one more step would give. Null after the last one. */
    next: step >= last ? null : step < words.length - 1 ? 'words' as const : 'tool' as const,
    toggle: () => setOpen((now) => !now),
    close: useCallback(() => setOpen(false), []),
    /** Back to the first words, as if it had said nothing. */
    forget: useCallback(() => { setStep(0); setOpen(false); }, []),
    /** One step further. Where a tool goes can only be seen on the board, so then the card makes room. Says which tool it is, or -1. */
    more() {
      const to = Math.min(last, step + 1);
      setStep(to);
      if (to < words.length) return -1;
      setOpen(false);
      return to - words.length;
    },
  };
}

/** A small lamp in the header. It nods a few times when it arrives. `paid`: it has shown a tool, which costs a star. Then it wears a small "-1". */
export const Lamp = memo(function Lamp({ x, y, lit, paid }: { x: number; y: number; lit: boolean; paid: boolean }) {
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
      {paid && (
        <Group transform={[{ translateX: 11 }, { translateY: 8 }]}>
          <Circle r={8} color={C.ink} />
          <Path path="M-5 0H-1M1 -2.2L3.2 -4V4" style="stroke" strokeWidth={1.8} strokeCap="round" strokeJoin="round" color="#fffaf0" />
        </Group>
      )}
    </Group>
  );
});

const TURN_ARROWS = 'M-11 -5A12 12 0 0 1 10.5 -6M11 5A12 12 0 0 1 -10.5 6';

/**
 * Where a tool goes. Tools that look like a plain box, but have a front or a top, are drawn as they are, so that which way up can be seen.
 * So are tools with the outline of another one: a bowling ball and a balloon are the same circle, and a player once had the whole answer with the two swapped.
 * A tool that lies in its place but is turned wrongly covers all that. Then the outline goes on top of it, with the arrows of the turning knob.
 */
export const HintSpot = memo(function HintSpot({ spot: { x, y, angle }, kind, turn }: { spot: Spot; kind: ToolKind; turn: boolean }) {
  const still = useSharedValue(0);
  return (
    <Group transform={[{ translateX: x }, { translateY: y }]}>
      <Group transform={[{ rotate: (angle * Math.PI) / 180 }]}>
        <Path path={OUTLINES[kind]} color="rgba(255,197,63,0.3)" />
        <Group opacity={0.6}>
          {kind === 'ring' && <Ring />}
          {kind === 'magnet' && <Magnet />}
          {kind === 'sizer' && <Sizer />}
          {kind === 'stove' && <Stove width={STOVE.tool} />}
          {kind === 'copier' && <Copier width={COPIER.tool} />}
          {kind === 'iron' && <Iron turn={still} />}
          {kind === 'balloon' && <Balloon />}
        </Group>
        <Path path={OUTLINES[kind]} style="stroke" strokeWidth={2.4} strokeJoin="round" color={C.ink}><DashPathEffect intervals={[7, 5]} /></Path>
        {kind === 'fan' && <Path path="M24 0H50M42 -7L50 0L42 7" style="stroke" strokeWidth={2.4} strokeCap="round" strokeJoin="round" color={C.ink} />}
      </Group>
      {turn && (
        <>
          <Circle r={19} color="#fffaf0" />
          <Circle r={19} style="stroke" strokeWidth={2.4} color={C.ink} />
          <Path path={TURN_ARROWS} style="stroke" strokeWidth={2.8} strokeCap="round" color={C.ink} />
          <Path path="M14.5 -11V-2H5.5ZM-14.5 11V2H-5.5Z" color={C.ink} />
        </>
      )}
    </Group>
  );
});
