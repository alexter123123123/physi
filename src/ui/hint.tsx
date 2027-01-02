/** Where a tool goes, drawn on the board. */
import { Circle, Group, Path, Skia } from '@shopify/react-native-skia';
import { memo, useEffect, useMemo } from 'react';
import { ReduceMotion, useDerivedValue, useReducedMotion, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

import type { Spot, ToolKind } from '../game/types';
import { BELT, COPIER, STOVE } from '../game/shapes';
import { Balloon, Fan, Iron, OUTLINES, path, Plank, Trampoline } from './art';
import { Belt, Bomb, Copier, Magnet, Ring, Sizer, Stove } from './gadgets';
import type { Sheet } from './sprites';
import { C } from './theme';

const TURN_ARROWS = 'M-11 -5A12 12 0 0 1 10.5 -6M11 5A12 12 0 0 1 -10.5 6';
/** The ink line around each tool. Most are their outline. These have a shape that says more than a box. */
const LINES = {
  ...OUTLINES,
  ring: path('M-33 0A33 11 0 1 1 33 0A33 11 0 1 1 -33 0Z'),
  magnet: path('M-25 -20V-2A25 22 0 0 0 25 -2V-20H11V-3A11 9 0 0 1 -11 -3V-20Z'),
  copier: path('M-50 -9H-42V9H-50ZM42 -9H50V9H42ZM-42 0H-12.5M12.5 0H42M-12.5 0A12.5 12.5 0 1 1 12.5 0A12.5 12.5 0 1 1 -12.5 0Z'),
  sizer: path('M-42 -16.5A42 6.5 0 0 1 42 -16.5C18 -7 16.5 6 16.5 13V20H-16.5V13C-16.5 6 -18 -7 -42 -16.5Z'),
};
/** What these do happens on one side only: where a fan blows, a teleport lets things out and a plate is hot. */
const SIDES: Partial<Record<ToolKind, string>> = {
  fan: 'M24 0H50M42 -7L50 0L42 7',
  ring: 'M-29 -13L-32 -30M29 -13L32 -30M0 -16V-34M-7 -27L0 -34L7 -27',
  stove: 'M-34 -14q-6 -7 0 -14t0 -14M0 -14q-6 -7 0 -14t0 -14M34 -14q-6 -7 0 -14t0 -14',
};
const LOOSE_BELT = { x: 0, y: 0, width: BELT.tool };
const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;

type Props = { spot: Spot; kind: ToolKind; sheet: Sheet; /** A teleport of the second pair. */ second: boolean; /** From 0 to 1 as it settles onto the paper. */ arrive: SharedValue<number>; /** Whether the tool lies there: as it should, turned wrongly, or not at all. */ fit: 'yes' | 'turn' | 'no' };

/**
 * The tool as a pale drawing with an ink line and four brass corners around it. A tool is drawn as it is, not as a plain box, so that which way up can be seen:
 * a bowling ball and a balloon have the same outline, and a player once had the whole answer with the two swapped.
 * It goes when the tool lies there. When that is only turned wrongly, the line stays on top of it, with the arrows of the turning knob.
 */
export const HintSpot = memo(function HintSpot({ spot: { x, y, angle }, kind, sheet, second, arrive, fit }: Props) {
  const still = useReducedMotion();
  const right = useSharedValue(fit === 'yes' ? 1 : 0);
  useEffect(() => { right.value = withTiming(fit === 'yes' ? 1 : 0, { duration: 180, reduceMotion: ReduceMotion.Never }); }, [fit, right]);
  const opacity = useDerivedValue(() => arrive.value * (1 - right.value));
  const settle = useDerivedValue(() => [{ scale: still ? 1 : 1.2 - 0.2 * arrive.value }]);
  /** How far the corners are from the tool: they come in with the drawing and close when it is right. */
  const gap = useDerivedValue(() => (still ? 9 : 9 + 10 * (1 - arrive.value) - 8 * right.value));
  const box = useMemo(() => OUTLINES[kind].getBounds(), [kind]);
  const lines = useMemo(() => {
    const p = Skia.PathBuilder.Make().addPath(LINES[kind]);
    return (SIDES[kind] ? p.addPath(path(SIDES[kind])) : p).detach();
  }, [kind]);
  return (
    <Group transform={[{ translateX: x }, { translateY: y }]} opacity={opacity}>
      <Group transform={[{ rotate: (angle * Math.PI) / 180 }]}>
        <Group transform={settle}>
          {fit !== 'turn' && <Group opacity={0.5}><Picture kind={kind} sheet={sheet} second={second} /></Group>}
          <Path path={lines} style="stroke" strokeWidth={5} strokeCap="round" strokeJoin="round" color={C.slip} />
          <Path path={lines} style="stroke" strokeWidth={2} strokeCap="round" strokeJoin="round" color={C.ink} />
        </Group>
        {CORNERS.map(([sx, sy]) => <Corner key={`${sx}${sy}`} x={sx > 0 ? box.x + box.width : box.x} y={sy > 0 ? box.y + box.height : box.y} sx={sx} sy={sy} gap={gap} />)}
      </Group>
      {fit === 'turn' && (
        <>
          <Circle r={19} color={C.slip} />
          <Circle r={19} style="stroke" strokeWidth={2.4} color={C.ink} />
          <Path path={TURN_ARROWS} style="stroke" strokeWidth={2.8} strokeCap="round" color={C.ink} />
          <Path path="M14.5 -11V-2H5.5ZM-14.5 11V2H-5.5Z" color={C.ink} />
        </>
      )}
    </Group>
  );
});

function Corner({ x, y, sx, sy, gap }: { x: number; y: number; sx: number; sy: number; gap: SharedValue<number> }) {
  const transform = useDerivedValue(() => [{ translateX: x + sx * gap.value }, { translateY: y + sy * gap.value }, { scaleX: sx }, { scaleY: sy }]);
  return (
    <Group transform={transform}>
      <Path path="M-8 0H0V-8" style="stroke" strokeWidth={4} strokeCap="round" strokeJoin="round" color={C.brass[2]} />
      <Path path="M-8 0H0V-8" style="stroke" strokeWidth={1.8} strokeCap="round" strokeJoin="round" color={C.brass[0]} />
    </Group>
  );
}

function Picture({ kind, sheet, second }: { kind: ToolKind; sheet: Sheet; second: boolean }) {
  const still = useSharedValue(0);
  switch (kind) {
    case 'trampoline': return <Trampoline sag={still} />;
    case 'plank': return <Plank />;
    case 'iron': return <Iron turn={still} />;
    case 'balloon': return <Balloon />;
    case 'fan': return <Fan spin={still} />;
    case 'ring': return <Ring second={second} />;
    case 'belt': return <Belt sheet={sheet} spot={LOOSE_BELT} flow={still} />;
    case 'magnet': return <Magnet />;
    case 'copier': return <Copier width={COPIER.tool} />;
    case 'bomb': return <Bomb />;
    case 'sizer': return <Sizer />;
    case 'stove': return <Stove width={STOVE.tool} />;
  }
}
