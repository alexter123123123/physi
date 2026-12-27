/** Everything in the workshop, drawn in board units around its own centre. */
import {
  Circle, Group, LinearGradient, Oval, Path, RadialGradient, RoundedRect, Shadow, Skia, rrect, rect, vec,
} from '@shopify/react-native-skia';
import { memo } from 'react';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { BALL_RADIUS, SHELF_THICKNESS } from '../game/shapes';
import { C } from './theme';

const path = (d: string) => Skia.Path.MakeFromSVGString(d)!;

const Drop = () => <Shadow dx={2} dy={5} blur={4} color={C.shadow} />;

function Wood({ x, y, w, h, r = 2.5, shadow = false }: { x: number; y: number; w: number; h: number; r?: number; shadow?: boolean }) {
  return (
    <RoundedRect x={x} y={y} width={w} height={h} r={r}>
      <LinearGradient start={vec(0, y)} end={vec(0, y + h)} colors={C.oak} />
      {shadow && <Drop />}
    </RoundedRect>
  );
}

function Brass({ x, y, w, h, r }: { x: number; y: number; w: number; h: number; r: number }) {
  return (
    <RoundedRect x={x} y={y} width={w} height={h} r={r}>
      <LinearGradient start={vec(0, y)} end={vec(0, y + h)} colors={C.brass} />
    </RoundedRect>
  );
}

const Screw = ({ x }: { x: number }) => (
  <Group transform={[{ translateX: x }]}>
    <Brass x={-4} y={-4} w={8} h={8} r={4} />
    <Path path="M-2.4 -1.4L2.4 1.4" style="stroke" strokeWidth={1.1} color="#5d4212" />
  </Group>
);

export const Shelf = memo(function Shelf({ x, y, width }: { x: number; y: number; width: number }) {
  const w = width;
  return (
    <Group transform={[{ translateX: x }, { translateY: y }]}>
      <Wood x={-w / 2} y={-SHELF_THICKNESS / 2} w={w} h={SHELF_THICKNESS} shadow />
      <Path
        path={`M${-w / 2 + 6} -2.5Q0 -5 ${w / 2 - 6} -2M${-w / 2 + 10} 3Q0 1 ${w / 2 - 12} 4`}
        style="stroke" strokeWidth={1} color="rgba(123,74,32,0.55)"
      />
      <Screw x={-w / 2 + 9} />
      <Screw x={w / 2 - 9} />
    </Group>
  );
});

const basketShape = path('M-41 -26H41L34 34H-34Z');
const weave = Array.from({ length: 6 * 9 }, (_, i) => ({ r: Math.floor(i / 9), c: i % 9 }));

export const BasketBack = memo(function BasketBack({ x, y }: { x: number; y: number }) {
  return (
    <Group transform={[{ translateX: x }, { translateY: y }]}>
      <Path path={basketShape} color="#5b3a16"><Drop /></Path>
    </Group>
  );
});

/** Drawn over the ball, so a caught ball really drops inside. `sag` makes the basket dip on a catch. */
export function BasketFront({ x, y, sag }: { x: number; y: number; sag: SharedValue<number> }) {
  const transform = useDerivedValue(() => [
    { translateX: x }, { translateY: y + 34 }, { scaleY: 1 - sag.value }, { scaleX: 1 + sag.value * 0.6 }, { translateY: -34 },
  ]);
  return (
    <Group transform={transform}>
      <Path path={basketShape} color="#7d5222" />
      <Group clip={basketShape}>
        {weave.map(({ r, c }) => (
          <RoundedRect
            key={`${r}-${c}`} x={-42 + c * 9.4} y={-22 + r * 10} width={8.6} height={8.6} r={2.6}
            color={(r + c) % 2 ? '#d9a75f' : '#b57e3a'}
          />
        ))}
      </Group>
      <Wood x={-45} y={-32} w={90} h={10} r={5} />
    </Group>
  );
}

export const Dropper = memo(function Dropper({ x, y, top }: { x: number; y: number; top: number }) {
  const claw = y - BALL_RADIUS - 13;
  return (
    <Group transform={[{ translateX: x }]}>
      <RoundedRect x={-3} y={top} width={6} height={claw - top + 2} r={0}>
        <LinearGradient start={vec(-3, 0)} end={vec(3, 0)} colors={C.steel} />
        <Drop />
      </RoundedRect>
      <Path
        path={`M-19 ${claw + 21}Q-20 ${claw + 1} 0 ${claw}Q20 ${claw + 1} 19 ${claw + 21}`}
        style="stroke" strokeWidth={5} strokeCap="round" color="#75838c"
      />
      <Brass x={-9} y={claw - 5} w={18} h={8} r={2} />
    </Group>
  );
});

/** Ball. The highlight stays put while the seam turns, so spin reads clearly. */
export function Ball({ x, y, angle, scale }: Record<'x' | 'y' | 'angle' | 'scale', SharedValue<number>>) {
  const move = useDerivedValue(() => [{ translateX: x.value }, { translateY: y.value }, { scale: scale.value }]);
  const spin = useDerivedValue(() => [{ rotate: angle.value }]);
  return (
    <Group transform={move}>
      <Circle r={BALL_RADIUS}>
        <RadialGradient c={vec(-4, -6)} r={24} colors={C.rubber} />
        <Drop />
      </Circle>
      <Group transform={spin}>
        <Path path="M-14 -4Q0 5 14 -4" style="stroke" strokeWidth={1.7} color="rgba(107,27,14,0.75)" />
        <Path path="M-9 -11.5Q0 -6 9 -11.5" style="stroke" strokeWidth={1.4} color="rgba(107,27,14,0.5)" />
      </Group>
      <Oval rect={rect(-9, -10, 8, 5)} color="rgba(255,255,255,0.5)" />
    </Group>
  );
}

const springPath = (x: number) => {
  let d = `M${x - 6} 3`;
  for (let i = 1; i <= 6; i++) d += `L${x + (i % 2 ? 6 : -6)} ${3 + i * 3.8}`;
  return path(d);
};
const springs = [springPath(-24), springPath(24)];

/** `sag` bends the mat downward as the ball lands on it. */
export function Trampoline({ sag }: { sag: SharedValue<number> }) {
  const mat = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    p.moveTo(-40, -0.5);
    p.quadTo(0, -0.5 + sag.value * 2, 40, -0.5);
    return p.detach();
  });
  return (
    <Group>
      {springs.map((s, i) => (
        <Path key={i} path={s} style="stroke" strokeWidth={2.6} strokeJoin="round" strokeCap="round" color="#66757f" />
      ))}
      <Wood x={-40} y={25} w={80} h={8} r={2} shadow />
      <Path path={mat} style="stroke" strokeWidth={9} strokeCap="round" color={C.red}><Drop /></Path>
      <Group transform={[{ translateY: -2.6 }]}>
        <Path path={mat} style="stroke" strokeWidth={3} strokeCap="round" color={C.redLight} />
      </Group>
      <Brass x={-46} y={-6.5} w={9} h={12} r={2} />
      <Brass x={37} y={-6.5} w={9} h={12} r={2} />
    </Group>
  );
}

/** Flat silhouette, used for the first-time demo and the "can't go here" tint. */
export const trampolineOutline = path('M-46 -6H46V5H-46ZM-34 5L-40 33H40L34 5');

const starPath = (() => {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.48 : 1;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    d += `${i ? 'L' : 'M'}${(r * Math.cos(a)).toFixed(4)} ${(r * Math.sin(a)).toFixed(4)}`;
  }
  return path(d + 'Z');
})();

export function StarShape({ size, outline }: { size: number; outline?: string }) {
  return (
    <Group transform={[{ scale: size }]}>
      {outline ? (
        <Path path={starPath} style="stroke" strokeJoin="round" strokeWidth={1.6 / size} color={outline} />
      ) : (
        <>
          <Path path={starPath}>
            <LinearGradient start={vec(0, -1)} end={vec(0, 1)} colors={C.brass} />
          </Path>
          <Path path={starPath} style="stroke" strokeJoin="round" strokeWidth={1.4 / size} color="#7a5718" />
        </>
      )}
    </Group>
  );
}

export const slotRect = (x: number, y: number, w: number, h: number) => rrect(rect(x, y, w, h), 8, 8);
