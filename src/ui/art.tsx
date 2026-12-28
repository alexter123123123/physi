/** Everything in the workshop, drawn in board units around its own centre. */
import {
  Circle, DashPathEffect, Group, LinearGradient, Oval, Path, Points, RadialGradient, Rect, RoundedRect, Shadow, Skia, rect, vec,
} from '@shopify/react-native-skia';
import { memo } from 'react';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { BALL_RADIUS, BALLOON_RADIUS, BELT, BUCKET, FAN, FLAP_THICKNESS, GATE, IRON_RADIUS, LEVER, MARBLE_RADIUS, PLANK, RING, SEESAW, SHELF_THICKNESS } from '../game/shapes';
import type { Flap as FlapSpot, Hoist, Lever as LeverSpot, Seesaw as SeesawSpot, ToolKind, Wood as WoodPiece } from '../game/types';
import { C } from './theme';

export const path = (d: string) => Skia.Path.MakeFromSVGString(d)!;

/** A real blur. It is slow, so it is only for things that are drawn once, in the backdrop. */
const Drop = () => <Shadow dx={2} dy={5} blur={4} color={C.shadow} />;

/** Soft shadow under a round thing. No blur, so it can move in every frame at almost no cost. */
export function RoundShade({ r, x = 2, y = 5, color = C.shadow }: { r: number; x?: number; y?: number; color?: string }) {
  const far = r + 6;
  return (
    <Circle cx={x} cy={y} r={far}>
      <RadialGradient c={vec(x, y)} r={far} colors={[color, color, 'rgba(43,36,19,0)']} positions={[0, (r - 5) / far, 1]} />
    </Circle>
  );
}

/** The same for a board: a few faint layers, each a little larger. */
export const BarShade = ({ x, y, w, h, r = 3 }: { x: number; y: number; w: number; h: number; r?: number }) => (
  <>
    {[-1, 1.5, 4].map((m) => (
      <RoundedRect key={m} x={x + 2 - m} y={y + 5 - m} width={w + 2 * m} height={h + 2 * m} r={r + m + 1} color="rgba(43,36,19,0.13)" />
    ))}
  </>
);

function Wood({ x, y, w, h, r = 2.5, shadow = false }: { x: number; y: number; w: number; h: number; r?: number; shadow?: boolean }) {
  return (
    <>
      {shadow && <BarShade x={x} y={y} w={w} h={h} />}
      <RoundedRect x={x} y={y} width={w} height={h} r={r}>
        <LinearGradient start={vec(0, y)} end={vec(0, y + h)} colors={C.walnut} />
      </RoundedRect>
    </>
  );
}

export function Metal({ x, y, w, h, r }: { x: number; y: number; w: number; h: number; r: number }) {
  return (
    <RoundedRect x={x} y={y} width={w} height={h} r={r}>
      <LinearGradient start={vec(0, y)} end={vec(0, y + h)} colors={C.forged} />
    </RoundedRect>
  );
}

export const Screw = ({ x }: { x: number }) => (
  <Group transform={[{ translateX: x }]}>
    <Metal x={-4} y={-4} w={8} h={8} r={4} />
    <Path path="M-2.4 -1.4L2.4 1.4" style="stroke" strokeWidth={1.1} color="#22292e" />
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
        style="stroke" strokeWidth={1} color="rgba(28,13,6,0.5)"
      />
      <Screw x={-w / 2 + 9} />
      <Screw x={w / 2 - 9} />
    </Group>
  );
});

const basketShape = path('M-41 -26H41L34 34H-34Z');

export const BasketBack = memo(function BasketBack({ x, y }: { x: number; y: number }) {
  return (
    <Group transform={[{ translateX: x }, { translateY: y }]}>
      <Path path={basketShape} color="#2c170d"><Drop /></Path>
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
      <Group clip={basketShape}>
        <Path path={basketShape}>
          <LinearGradient start={vec(-40, 0)} end={vec(40, 0)} colors={['#5a3422', '#a06a44', '#4a2a1a']} />
        </Path>
        <Path path="M-30 -30L-24 40M-15 -30L-12 40M0 -30V40M15 -30L12 40M30 -30L24 40" style="stroke" strokeWidth={1.6} color="rgba(30,14,6,0.6)" />
        <Path path="M-45 -14H45V-7H-45ZM-45 16H45V23H-45Z" color="#4b555b" />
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
      <Metal x={-9} y={claw - 5} w={18} h={8} r={2} />
    </Group>
  );
});

type BallProps = Record<'x' | 'y' | 'angle' | 'scale', SharedValue<number>> & {
  /** How flat the ball is, and which way it is pushed. */
  squash?: Record<'amount' | 'angle', SharedValue<number>>;
};

/** Ball. The highlight stays put while the seam turns, so spin reads clearly. */
export function Ball({ x, y, angle, scale, squash }: BallProps) {
  const move = useDerivedValue(() => {
    const flat = squash ? squash.amount.value : 0;
    const way = squash ? squash.angle.value : 0;
    return [
      { translateX: x.value }, { translateY: y.value }, { scale: scale.value },
      { rotate: way }, { translateX: -flat * BALL_RADIUS }, { scaleX: 1 - flat }, { scaleY: 1 + flat * 0.7 }, { rotate: -way },
    ];
  });
  const spin = useDerivedValue(() => [{ rotate: angle.value }]);
  return (
    <Group transform={move}>
      <RoundShade r={BALL_RADIUS} />
      <Circle r={BALL_RADIUS}>
        <RadialGradient c={vec(-4, -6)} r={24} colors={C.basketball} />
      </Circle>
      <Group transform={spin}>
        <Path path="M-14.4 0H14.4M0 -14.4V14.4M-9.6 -11.2Q-1.5 0 -9.6 11.2M9.6 -11.2Q1.5 0 9.6 11.2" style="stroke" strokeWidth={1.7} color="#4a2208" />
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
      <Group transform={[{ translateX: 2 }, { translateY: 5 }]}>
        <Path path={mat} style="stroke" strokeWidth={10} strokeCap="round" color="rgba(43,36,19,0.25)" />
      </Group>
      <Path path={mat} style="stroke" strokeWidth={9} strokeCap="round" color={C.leather[1]} />
      <Group transform={[{ translateY: -2.6 }]}>
        <Path path={mat} style="stroke" strokeWidth={3} strokeCap="round" color={C.leather[0]} />
      </Group>
      <Metal x={-46} y={-6.5} w={9} h={12} r={2} />
      <Metal x={37} y={-6.5} w={9} h={12} r={2} />
    </Group>
  );
}

/** The player's plank: iron ends and straps, so it does not look like the fixed shelves. */
export function Plank() {
  const { length: l, thickness: t } = PLANK;
  return (
    <Group>
      <Wood x={-l / 2} y={-t / 2} w={l} h={t} shadow />
      <Path path="M-38 -2.5Q0 -5 38 -2M-34 3Q0 1 36 3.5" style="stroke" strokeWidth={1} color="rgba(28,13,6,0.5)" />
      <Metal x={-22} y={-t / 2 - 1} w={6} h={t + 2} r={1} />
      <Metal x={16} y={-t / 2 - 1} w={6} h={t + 2} r={1} />
      <Metal x={-l / 2} y={-t / 2} w={9} h={t} r={2} />
      <Metal x={l / 2 - 9} y={-t / 2} w={9} h={t} r={2} />
    </Group>
  );
}

const swirls = path('M-19 3Q-10 -3 -4 5T12 14M-15 12Q-8 9 -3 17M-6 -19Q-1 -12 -9 -7M13 -15Q20 -8 18 2');
const FINGERS = [[2.5, -8.5, 2.9], [11, -5.5, 2.9], [4.6, 2.2, 3.3]] as const;

/** Bowling ball around its own centre. The shine stays put while the swirls and finger holes turn. */
export function Iron({ turn }: { turn: SharedValue<number> }) {
  const spin = useDerivedValue(() => [{ rotate: (turn.value * Math.PI) / 180 }]);
  return (
    <Group>
      <RoundShade r={IRON_RADIUS} />
      <Circle r={IRON_RADIUS}>
        <RadialGradient c={vec(-6, -8)} r={36} colors={C.bowling} />
      </Circle>
      <Group transform={spin}>
        <Path path={swirls} style="stroke" strokeWidth={2.2} strokeCap="round" color="rgba(168,196,245,0.32)" />
        {FINGERS.map(([x, y, r]) => (
          <Group key={x}>
            <Circle cx={x} cy={y + 0.9} r={r} color="rgba(190,210,250,0.5)" />
            <Circle cx={x} cy={y} r={r} color="#070b1c" />
          </Group>
        ))}
      </Group>
      <Oval rect={rect(-14, -16, 11, 7)} color="rgba(255,255,255,0.6)" />
    </Group>
  );
}

/** The nail a ball hangs from until the drop. Drawn around the ball's centre. */
export const Nail = ({ r = IRON_RADIUS }: { r?: number }) => (
  <Group>
    <Path path={`M0 ${-r - 9}V${-r + 1}`} style="stroke" strokeWidth={2.4} color="#22292e" />
    <Metal x={-4.5} y={-r - 15} w={9} h={9} r={4.5} />
  </Group>
);

/** A single small steel ball that starts a chain. It looks like the ones that come in dozens. */
export const SteelBall = () => (
  <Group>
    <RoundShade r={MARBLE_RADIUS} />
    <Circle r={MARBLE_RADIUS}>
      <RadialGradient c={vec(-2.6, -3)} r={14} colors={['#f4f8fa', '#a9b5bc', '#56636b', '#262e33']} positions={[0, 0.32, 0.72, 1]} />
    </Circle>
    <Circle r={MARBLE_RADIUS - 0.5} style="stroke" strokeWidth={1.1} color="#262e33" />
    <Circle cx={-2.8} cy={-3.2} r={1.9} color="#ffffff" />
  </Group>
);

const BR = BALLOON_RADIUS;

/** Balloon around its own centre. Its string stays untied after the drop. */
export const Balloon = () => (
  <Group>
    <Path path={`M0 ${BR + 5}Q5 ${BR + 11} 0 ${BR + 17}`} style="stroke" strokeWidth={1.6} strokeCap="round" color="#7a5a33" />
    <Path path={`M0 ${BR - 2}L5 ${BR + 6}H-5Z`} color={C.balloon[2]} />
    <RoundShade r={BR} y={4} color="rgba(43,36,19,0.3)" />
    <Circle r={BR}>
      <RadialGradient c={vec(-6, -8)} r={36} colors={C.balloon} />
    </Circle>
    <Oval rect={rect(-14, -15, 9, 12)} color="rgba(255,255,255,0.5)" />
  </Group>
);

/** The string and peg that hold a balloon down until the drop. Drawn around the balloon's centre. */
export const Peg = () => (
  <Group>
    <Path path={`M0 ${BR + 5}V${BR + 20}`} style="stroke" strokeWidth={1.8} color="#7a5a33" />
    <Metal x={-4.5} y={BR + 17} w={9} h={9} r={4.5} />
  </Group>
);

/** Fan around its own centre, blowing to its right. `spin` is a share of a full turn. */
export function Fan({ spin, fixed = false }: { spin: SharedValue<number>; fixed?: boolean }) {
  const { depth: d, height: h } = FAN;
  const blade = useDerivedValue(() => [{ scaleY: Math.cos(spin.value * 2 * Math.PI) }]);
  const other = useDerivedValue(() => [{ scaleY: Math.sin(spin.value * 2 * Math.PI) }]);
  return (
    <Group>
      <BarShade x={-d / 2} y={-13} w={20} h={26} r={6} />
      <RoundedRect x={-d / 2} y={-13} width={20} height={26} r={6}>
        <LinearGradient start={vec(0, -13)} end={vec(0, 13)} colors={C.steel} />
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

export const SeesawStand = ({ x, y }: SeesawSpot) => (
  <Group transform={[{ translateX: x }, { translateY: y }]}>
    <Path path={`M-5 -4H5L20 ${SEESAW.stand}H-20Z`}>
      <LinearGradient start={vec(0, 0)} end={vec(0, SEESAW.stand)} colors={C.forged} />
      <Drop />
    </Path>
  </Group>
);

/** The board of a seesaw, with a cup for the ball on one end. `tilt` is in degrees. */
export function Seesaw({ x, y, side, tilt }: SeesawSpot & { tilt: SharedValue<number> }) {
  const { arm, thickness: t, cup } = SEESAW;
  const k = side === 'left' ? -1 : 1;
  const swing = useDerivedValue(() => [{ rotate: (tilt.value * Math.PI) / 180 }]);
  return (
    <Group transform={[{ translateX: x }, { translateY: y }]}>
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

const Hinge = ({ r }: { r: number }) => (
  <Group>
    <RoundShade r={r} />
    <Circle r={r}>
      <LinearGradient start={vec(0, -r)} end={vec(0, r)} colors={C.forged} />
    </Circle>
    <Screw x={0} />
  </Group>
);

type Turning = { turned: SharedValue<number[]>; index: number };

/** A board on a pivot. Its painted ends tell it apart from the fixed shelves. `turned` holds the angle of every moving board, in radians. */
export function Lever({ x, y, rest, turned, index }: LeverSpot & Turning) {
  const { arm, thickness: t, stop } = LEVER;
  const swing = useDerivedValue(() => [{ rotate: turned.value[index] }]);
  const low = rest > 0 ? 1 : -1;
  return (
    <Group transform={[{ translateX: x }, { translateY: y }]}>
      <Group transform={swing}>
        <RoundedRect x={low * (arm - 3) - 3} y={-t / 2 - stop} width={6} height={stop + 2} r={2} color="#8f5a2b" />
        <Wood x={-arm} y={-t / 2} w={arm * 2} h={t} shadow />
        <RoundedRect x={-arm} y={-t / 2} width={16} height={t} r={2.5} color={C.red} />
        <RoundedRect x={arm - 16} y={-t / 2} width={16} height={t} r={2.5} color={C.red} />
      </Group>
      <Hinge r={10} />
    </Group>
  );
}

/** A shelf that hangs on a hinge at one end, with its loose end painted. */
export function Flap({ x, y, length, turned, index }: FlapSpot & Turning) {
  const t = FLAP_THICKNESS;
  const w = Math.abs(length);
  const swing = useDerivedValue(() => [{ rotate: turned.value[index] }]);
  const from = Math.min(0, length);
  return (
    <Group transform={[{ translateX: x }, { translateY: y }]}>
      <Group transform={swing}>
        <Wood x={from} y={-t / 2} w={w} h={t} shadow />
        <RoundedRect x={length > 0 ? length - 16 : length} y={-t / 2} width={16} height={t} r={2.5} color={C.red} />
      </Group>
      <Hinge r={9} />
    </Group>
  );
}

/** All dominoes in one go. `tiles` holds x, y and angle of each, one after the other, and `sizes` its width and height. */
export function Dominoes({ tiles, sizes }: { tiles: SharedValue<number[]>; sizes: number[] }) {
  const shape = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    const all = tiles.value;
    for (let i = 0; i < all.length; i += 3) {
      const c = Math.cos(all[i + 2]);
      const s = Math.sin(all[i + 2]);
      const w = sizes[(i / 3) * 2];
      const h = sizes[(i / 3) * 2 + 1];
      const at = (x: number, y: number) => [all[i] + x * c - y * s, all[i + 1] + x * s + y * c] as const;
      const [a, b, d, e] = [at(-w / 2, -h / 2), at(w / 2, -h / 2), at(w / 2, h / 2), at(-w / 2, h / 2)];
      const [l, r] = [at(-w / 2, 0), at(w / 2, 0)];
      p.moveTo(a[0], a[1]).lineTo(b[0], b[1]).lineTo(d[0], d[1]).lineTo(e[0], e[1]).close();
      p.moveTo(l[0], l[1]).lineTo(r[0], r[1]);
    }
    return p.detach();
  });
  return (
    <Group>
      <Group transform={[{ translateX: 2 }, { translateY: 4 }]}><Path path={shape} color="rgba(43,36,19,0.2)" /></Group>
      <Path path={shape} color="#fbf4e2" />
      <Path path={shape} style="stroke" strokeWidth={1.6} strokeJoin="round" color="#4a3a28" />
    </Group>
  );
}

/** All small steel balls in one go: five layers of fat dots, so dozens of them cost almost nothing. */
export function Marbles({ beads }: { beads: SharedValue<number[]> }) {
  const r = MARBLE_RADIUS;
  return (
    <Group>
      <Dots beads={beads} size={r * 2 + 2} dx={1.5} dy={3} color="rgba(43,36,19,0.22)" />
      <Dots beads={beads} size={r * 2 + 0.2} color="#262e33" />
      <Dots beads={beads} size={r * 2 - 2} color="#5d6a72" />
      <Dots beads={beads} size={r * 1.42} dx={-1.1} dy={-1.3} color="#8f9ca4" />
      <Dots beads={beads} size={r * 0.86} dx={-2} dy={-2.3} color="#c9d3d8" />
      <Dots beads={beads} size={3.6} dx={-2.8} dy={-3.2} color="#ffffff" />
    </Group>
  );
}

type DotsProps = { beads: SharedValue<number[]>; size: number; color: string; dx?: number; dy?: number };

function Dots({ beads, size, color, dx = 0, dy = 0 }: DotsProps) {
  const points = useDerivedValue(() => {
    const all = beads.value;
    const out = [];
    for (let i = 0; i < all.length; i += 3) out.push(vec(all[i] + dx, all[i + 1] + dy));
    return out;
  });
  return <Points points={points} mode="points" style="stroke" strokeWidth={size} strokeCap="round" color={color} />;
}

const Pulley = ({ x, y }: { x: number; y: number }) => (
  <Group transform={[{ translateX: x }, { translateY: y }]}>
    <RoundShade r={11} />
    <Circle r={11}>
      <LinearGradient start={vec(0, -11)} end={vec(0, 11)} colors={C.forged} />
    </Circle>
    <Circle r={7} style="stroke" strokeWidth={1.4} color="rgba(93,66,18,0.7)" />
    <Screw x={0} />
  </Group>
);

type Rig = { hoist: Hoist; sunk: SharedValue<number[]>; index: number };

/** Rope, pulleys, gate and the inside of the bucket: everything behind the balls. */
export function HoistBack({ hoist: { bucket, gate, pulleys }, sunk, index }: Rig) {
  const { width: w, height: h } = BUCKET;
  const side = Math.sign(bucket.x - gate.x);
  const rope = useDerivedValue(() => {
    const s = sunk.value[index];
    const p = Skia.PathBuilder.Make();
    const top = pulleys - 9;
    p.moveTo(gate.x, gate.y - GATE.height / 2 - s).lineTo(gate.x, pulleys).lineTo(gate.x + side * 9, top);
    p.lineTo(bucket.x - side * 9, top).lineTo(bucket.x, pulleys).lineTo(bucket.x, bucket.y - h / 2 - 20 + s);
    p.lineTo(bucket.x - w / 2 + 3, bucket.y - h / 2 + 3 + s).moveTo(bucket.x, bucket.y - h / 2 - 20 + s).lineTo(bucket.x + w / 2 - 3, bucket.y - h / 2 + 3 + s);
    return p.detach();
  });
  const lift = useDerivedValue(() => [{ translateX: gate.x }, { translateY: gate.y - sunk.value[index] }]);
  const sink = useDerivedValue(() => [{ translateX: bucket.x }, { translateY: bucket.y + sunk.value[index] }]);
  return (
    <Group>
      <Path path={rope} style="stroke" strokeWidth={2.6} strokeJoin="round" color="#7a5a33" />
      <Pulley x={gate.x + side * 9} y={pulleys} />
      <Pulley x={bucket.x - side * 9} y={pulleys} />
      <Group transform={lift}>
        <BarShade x={-GATE.width / 2} y={-GATE.height / 2} w={GATE.width} h={GATE.height} />
        <RoundedRect x={-GATE.width / 2} y={-GATE.height / 2} width={GATE.width} height={GATE.height} r={2}>
          <LinearGradient start={vec(-GATE.width / 2, 0)} end={vec(GATE.width / 2, 0)} colors={C.steel} />
        </RoundedRect>
        <Path path={`M${-GATE.width / 2} -30H${GATE.width / 2}M${-GATE.width / 2} 30H${GATE.width / 2}`} style="stroke" strokeWidth={2} color="#5b6870" />
      </Group>
      <Group transform={sink}>
        <BarShade x={-w / 2} y={-h / 2} w={w} h={h} />
        <Rect x={-w / 2} y={-h / 2} width={w} height={h} color="#4a565e" />
      </Group>
    </Group>
  );
}

/** The bucket's front: a wire side, so the player can see how full it is. */
export function BucketFront({ hoist: { bucket }, sunk, index }: Rig) {
  const { width: w, height: h, wall } = BUCKET;
  const sink = useDerivedValue(() => [{ translateX: bucket.x }, { translateY: bucket.y + sunk.value[index] }]);
  const [l, r, top, floor] = [-w / 2 + wall, w / 2 - wall, -h / 2, h / 2 - 8];
  const frame = path(`M${-w / 2} ${top}H${l}V${floor}H${r}V${top}H${w / 2}V${h / 2}H${-w / 2}Z`);
  return (
    <Group transform={sink}>
      <Path path={`M${l} ${top + 14}H${r}M${l} ${top + 26}H${r}M-14 ${top + 14}V${floor}M0 ${top + 14}V${floor}M14 ${top + 14}V${floor}`} style="stroke" strokeWidth={1.3} color="rgba(214,223,228,0.75)" />
      <Path path={frame}>
        <LinearGradient start={vec(-w / 2, 0)} end={vec(w / 2, 0)} colors={['#aab6bd', '#dfe6ea', '#76858f']} />
      </Path>
      <Path path={frame} style="stroke" strokeWidth={1.2} color="#5b6870" />
    </Group>
  );
}

/** Flat silhouette, used for the first-time demo and the "can't go here" tint. */
export const trampolineOutline = path('M-46 -6H46V5H-46ZM-34 5L-40 33H40L34 5');

/** Silhouette of each tool, for the "can't go here" tint. */
export const OUTLINES: Record<ToolKind, ReturnType<typeof path>> = {
  trampoline: trampolineOutline,
  plank: path(`M${-PLANK.length / 2} ${-PLANK.thickness / 2}H${PLANK.length / 2}V${PLANK.thickness / 2}H${-PLANK.length / 2}Z`),
  balloon: path(`M${-BR} 0A${BR} ${BR} 0 1 1 ${BR} 0A${BR} ${BR} 0 1 1 ${-BR} 0Z`),
  iron: path(`M${-IRON_RADIUS} 0A${IRON_RADIUS} ${IRON_RADIUS} 0 1 1 ${IRON_RADIUS} 0A${IRON_RADIUS} ${IRON_RADIUS} 0 1 1 ${-IRON_RADIUS} 0Z`),
  ring: path(`M${-RING.width / 2} ${-RING.height / 2}H${RING.width / 2}V${RING.height / 2}H${-RING.width / 2}Z`),
  belt: path(`M${-BELT.tool / 2} ${-BELT.thickness / 2}H${BELT.tool / 2}V${BELT.thickness / 2}H${-BELT.tool / 2}Z`),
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
