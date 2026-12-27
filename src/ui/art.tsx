/** Everything in the workshop, drawn in board units around its own centre. */
import {
  Circle, DashPathEffect, Group, LinearGradient, Oval, Path, RadialGradient, RoundedRect, Shadow, Skia, rrect, rect, vec,
} from '@shopify/react-native-skia';
import { memo } from 'react';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { BALL_RADIUS, FAN, IRON_RADIUS, PLANK, SEESAW, SHELF_THICKNESS } from '../game/shapes';
import type { Seesaw as SeesawSpot, ToolKind, Wood as WoodPiece } from '../game/types';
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

/** Fixed wood: a shelf, a slope, or a wall when it is taller than it is wide. */
export const Shelf = memo(function Shelf({ x, y, width, height = SHELF_THICKNESS, angle = 0 }: WoodPiece) {
  const wall = height > width;
  const w = wall ? height : width;
  const h = wall ? width : height;
  return (
    <Group transform={[{ translateX: x }, { translateY: y }, { rotate: ((angle + (wall ? 90 : 0)) * Math.PI) / 180 }]}>
      <Wood x={-w / 2} y={-h / 2} w={w} h={h} shadow />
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

/** The player's plank: brass ends, so it does not look like the fixed shelves. */
export function Plank() {
  const { length: l, thickness: t } = PLANK;
  return (
    <Group>
      <Wood x={-l / 2} y={-t / 2} w={l} h={t} shadow />
      <Path path="M-38 -2.5Q0 -5 38 -2M-34 3Q0 1 36 3.5" style="stroke" strokeWidth={1} color="rgba(123,74,32,0.55)" />
      <Brass x={-l / 2} y={-t / 2} w={9} h={t} r={2} />
      <Brass x={l / 2 - 9} y={-t / 2} w={9} h={t} r={2} />
    </Group>
  );
}

/** Iron ball around its own centre. The shine stays put while the bolt marks turn. */
export function Iron({ turn }: { turn: SharedValue<number> }) {
  const spin = useDerivedValue(() => [{ rotate: (turn.value * Math.PI) / 180 }]);
  return (
    <Group>
      <Circle r={IRON_RADIUS}>
        <RadialGradient c={vec(-6, -8)} r={36} colors={C.iron} />
        <Drop />
      </Circle>
      <Group transform={spin}>
        <Circle r={13} style="stroke" strokeWidth={1.6} color="rgba(15,20,24,0.55)" />
        {[0, 90, 180, 270].map((a) => (
          <Circle key={a} cx={13 * Math.cos((a * Math.PI) / 180)} cy={13 * Math.sin((a * Math.PI) / 180)} r={2.4} color="#98a5ad" />
        ))}
      </Group>
      <Oval rect={rect(-13, -16, 11, 7)} color="rgba(255,255,255,0.32)" />
    </Group>
  );
}

/** The nail an iron ball hangs from until the drop. Drawn around the ball's centre. */
export const Nail = () => (
  <Group>
    <Path path={`M0 ${-IRON_RADIUS - 9}V${-IRON_RADIUS + 1}`} style="stroke" strokeWidth={2.4} color="#5d4212" />
    <Brass x={-4.5} y={-IRON_RADIUS - 15} w={9} h={9} r={4.5} />
  </Group>
);

/** Fan around its own centre, blowing to its right. `spin` is a share of a full turn. */
export function Fan({ spin, fixed = false }: { spin: SharedValue<number>; fixed?: boolean }) {
  const { depth: d, height: h } = FAN;
  const blade = useDerivedValue(() => [{ scaleY: Math.cos(spin.value * 2 * Math.PI) }]);
  const other = useDerivedValue(() => [{ scaleY: Math.sin(spin.value * 2 * Math.PI) }]);
  return (
    <Group>
      <RoundedRect x={-d / 2} y={-13} width={20} height={26} r={6}>
        <LinearGradient start={vec(0, -13)} end={vec(0, 13)} colors={C.steel} />
        <Drop />
      </RoundedRect>
      {fixed && <Group transform={[{ translateX: -8 }]}><Screw x={0} /></Group>}
      <Group transform={[{ translateX: 8 }]}>
        <Group transform={blade}><RoundedRect x={-3} y={-25} width={6} height={50} r={3} color={C.red} /></Group>
        <Group transform={other}><RoundedRect x={-3} y={-25} width={6} height={50} r={3} color={C.redLight} /></Group>
      </Group>
      <RoundedRect x={2} y={-h / 2 + 1} width={d / 2 - 3} height={h - 2} r={5} style="stroke" strokeWidth={2.4} color="#66757f" />
      <Path path={`M${d / 2 - 1} -18H3M${d / 2 - 1} -6H3M${d / 2 - 1} 6H3M${d / 2 - 1} 18H3`} style="stroke" strokeWidth={1.2} color="rgba(70,84,93,0.7)" />
    </Group>
  );
}

/** The fan's air, one line for each lane. A line ends where something solid stops the air. */
export function Air({ reach, flow }: { reach: number[]; flow: SharedValue<number> }) {
  const lines = path(reach.map((r, i) => `M${FAN.depth / 2 + 4} ${FAN.lanes[i]}H${FAN.depth / 2 + Math.max(5, r)}`).join(''));
  const phase = useDerivedValue(() => -flow.value * 24);
  return (
    <Path path={lines} style="stroke" strokeWidth={2} strokeCap="round">
      <LinearGradient start={vec(FAN.depth / 2, 0)} end={vec(FAN.depth / 2 + FAN.reach, 0)} colors={['rgba(47,111,150,0.8)', 'rgba(47,111,150,0.12)']} />
      <DashPathEffect intervals={[13, 11]} phase={phase} />
    </Path>
  );
}

/** Seesaw with a cup for the ball on one end. `tilt` is in degrees. */
export function Seesaw({ x, y, side, tilt }: SeesawSpot & { tilt: SharedValue<number> }) {
  const { arm, thickness: t, cup, stand } = SEESAW;
  const k = side === 'left' ? -1 : 1;
  const swing = useDerivedValue(() => [{ rotate: (tilt.value * Math.PI) / 180 }]);
  return (
    <Group transform={[{ translateX: x }, { translateY: y }]}>
      <Path path={`M-5 -4H5L20 ${stand}H-20Z`}>
        <LinearGradient start={vec(0, 0)} end={vec(0, stand)} colors={C.brass} />
        <Drop />
      </Path>
      <Group transform={swing}>
        {[arm - 3, arm - cup.width].map((end) => (
          <RoundedRect key={end} x={k * end - 3} y={-t / 2 - cup.height} width={6} height={cup.height + 2} r={2} color="#8f5a2b" />
        ))}
        <Wood x={-arm} y={-t / 2} w={arm * 2} h={t} shadow />
      </Group>
      <Screw x={0} />
    </Group>
  );
}

/** Flat silhouette, used for the first-time demo and the "can't go here" tint. */
export const trampolineOutline = path('M-46 -6H46V5H-46ZM-34 5L-40 33H40L34 5');

/** Silhouette of each tool, for the "can't go here" tint. */
export const OUTLINES: Record<ToolKind, ReturnType<typeof path>> = {
  trampoline: trampolineOutline,
  plank: path(`M${-PLANK.length / 2} ${-PLANK.thickness / 2}H${PLANK.length / 2}V${PLANK.thickness / 2}H${-PLANK.length / 2}Z`),
  iron: path(`M${-IRON_RADIUS} 0A${IRON_RADIUS} ${IRON_RADIUS} 0 1 1 ${IRON_RADIUS} 0A${IRON_RADIUS} ${IRON_RADIUS} 0 1 1 ${-IRON_RADIUS} 0Z`),
  fan: path(`M${-FAN.depth / 2} ${-FAN.height / 2}H${FAN.depth / 2}V${FAN.height / 2}H${-FAN.depth / 2}Z`),
};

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
