/** The home screen's wall and all that is screwed to it. It is painted once for each scene, into one picture. */
import { BlurMask, Circle, Group, Image, LinearGradient, Path, RadialGradient, Rect, RoundedRect, Skia, useTexture, vec } from '@shopify/react-native-skia';
import { memo, useEffect, useMemo, useState } from 'react';
import { PixelRatio } from 'react-native';
import { useAnimatedReaction } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { BALL_RADIUS, IRON_RADIUS } from '../game/shapes';
import type { Plan, Room } from '../game/toy';
import { BOARD } from '../game/types';
import { GLASS } from '../levels/home';
import { BasketBack, Metal, Nail, path, SeesawStand, Shelf } from './art';
import type { Area } from './Board';
import { BOB } from './homeStamps';
import { C } from './theme';

/** The light in the workshop goes with the clock. */
export type Light = 'morning' | 'day' | 'evening';
export const lightAt = (hour: number): Light => (hour < 5 || hour >= 18 ? 'evening' : hour < 11 ? 'morning' : 'day');

const FLOOR = BOARD.height;
const MID = BOARD.width / 2;
const PAPER: Record<Light, string> = { morning: '#f0e6cf', day: C.sheet, evening: '#e6d3a8' };

const VIGNETTE = ['rgba(120,84,40,0)', 'rgba(120,84,40,0.02)', 'rgba(96,62,26,0.24)'];
const LAMP = ['rgba(255,214,130,0.5)', 'rgba(150,92,44,0.16)', 'rgba(48,24,20,0.78)'];

type Props = { name: string; plan: Plan; room: Room; area: Area; light: Light };

export const Wall = memo(function Wall({ scale, onReady, ...props }: Props & { scale: number; onReady: () => void }) {
  const { left, top, right, bottom } = props.area;
  const density = Math.min(PixelRatio.get(), 3) * scale;
  const size = useMemo(() => ({ width: Math.ceil((right - left) * density), height: Math.ceil((bottom - top) * density) }), [bottom, density, left, right, top]);
  const picture = useTexture(
    <Group transform={[{ scale: density }, { translateX: -left }, { translateY: -top }]}><Painting {...props} /></Group>,
    size, [size, props.plan, props.light],
  );
  const [ready, setReady] = useState(false);
  useAnimatedReaction(() => picture.value !== null, (is, was) => { if (is && !was) scheduleOnRN(setReady, true); });
  useEffect(() => { if (ready) onReady(); }, [onReady, ready]);
  if (!ready) return null;
  return <Image image={picture} x={left} y={top} width={right - left} height={bottom - top} fit="fill" />;
});

function Painting({ name, plan, room, area, light }: Props) {
  return (
    <Group>
      <Paper area={area} light={light} top={room.top} />
      <Gauge x={plan.bob} y={room.top} />
      {name === 'Top shelf' && <Rods plan={plan} top={room.top} />}
      {name === 'Ball pit' && <CrateBack plan={plan} top={room.top} />}
      {name === 'Hourglass' && <HourglassBack plan={plan} />}
      {name === 'Scales' && <Stand x={plan.boards![0].x} y={plan.boards![0].y} />}
      {plan.ropes?.map((r, i) => r.body === undefined && <Hook key={i} x={r.to.x} y={r.to.y} />)}
      {plan.boards?.map((b, i) => b.look === 'seesaw' && <SeesawStand key={i} x={b.x} y={b.y} side="left" />)}
      {plan.wood.map((w, i) => <Shelf key={i} {...w} />)}
      {plan.basket && <BasketBack {...plan.basket} />}
      {plan.pins?.map((p, i) => p.nail && (
        <Group key={i} transform={[{ translateX: plan.things[p.body].x }, { translateY: plan.things[p.body].y }]}><Nail r={plan.things[p.body].kind === 'iron' ? IRON_RADIUS : BALL_RADIUS} /></Group>
      ))}
      <Frame area={area} room={room} />
    </Group>
  );
}

const line = (draw: (p: ReturnType<typeof Skia.PathBuilder.Make>) => void) => { const p = Skia.PathBuilder.Make(); draw(p); return p.detach(); };

/** Drawing paper, as in the levels, with the light of the day on it. */
function Paper({ area: { left, top, right, bottom }, light, top: ceiling }: { area: Area; light: Light; top: number }) {
  const grid = (gap: number) => line((p) => {
    for (let x = Math.ceil(left / gap) * gap; x <= right; x += gap) p.moveTo(x, top).lineTo(x, bottom);
    for (let y = Math.ceil(top / gap) * gap; y <= bottom; y += gap) p.moveTo(left, y).lineTo(right, y);
  });
  const box = { x: left, y: top, width: right - left, height: bottom - top };
  const far = Math.hypot(right - left, bottom - top);
  return (
    <>
      <Rect {...box} color={PAPER[light]} />
      <Path path={grid(20)} style="stroke" strokeWidth={0.7} color="rgba(111,147,168,0.2)" />
      <Path path={grid(100)} style="stroke" strokeWidth={0.9} color="rgba(77,122,148,0.3)" />
      {light === 'morning' && (
        // The sun comes through a window with four panes.
        <Group>
          {[0, 1].flatMap((i) => [0, 1].map((k) => {
            const [x, y] = [34 + i * 104 + k * 62, ceiling + 42 + k * 128 + i * 10];
            return <Path key={`${i}${k}`} path={`M${x} ${y}l92 10l56 116l-92 -10Z`} color="rgba(255,249,226,0.85)"><BlurMask blur={5} style="normal" /></Path>;
          }))}
          <Rect {...box}><LinearGradient start={vec(left, top)} end={vec(right, bottom)} colors={['rgba(255,226,160,0.28)', 'rgba(255,226,160,0)', 'rgba(150,110,70,0.16)']} /></Rect>
        </Group>
      )}
      <Rect {...box}>
        <RadialGradient c={vec(MID, ceiling + (bottom - ceiling) * 0.42)} r={far * 0.62} colors={light === 'evening' ? LAMP : VIGNETTE} positions={[0, 0.5, 1]} />
      </Rect>
    </>
  );
}

/** The posts at the sides of a wide screen, and the shadow of the ceiling. */
function Frame({ area, room }: { area: Area; room: Room }) {
  const wide = area.right - area.left;
  return (
    <>
      <Rect x={area.left} y={room.top} width={wide} height={16}><LinearGradient start={vec(0, room.top)} end={vec(0, room.top + 16)} colors={['rgba(43,27,14,0.38)', 'rgba(43,27,14,0)']} /></Rect>
      {[[area.left, room.left], [room.right, area.right]].map(([a, b], i) => b - a > 0.5 && (
        <Group key={i}>
          <Rect x={a} y={area.top} width={b - a} height={FLOOR - area.top} color="#2e1c0f" />
          <Rect x={i ? a : b - 4} y={room.top} width={4} height={FLOOR - room.top} color="#8d6238" />
        </Group>
      ))}
    </>
  );
}

/** The scale behind the plumb bob: a line for every 10 degrees. */
function Gauge({ x, y }: { x: number; y: number }) {
  const r = BOB + 7;
  const mark = (deg: number, long: number) => {
    const a = (deg * Math.PI) / 180;
    return [x + Math.sin(a) * r, y + Math.cos(a) * r, x + Math.sin(a) * (r + long), y + Math.cos(a) * (r + long)] as const;
  };
  const marks = line((p) => {
    for (let deg = -40; deg <= 40; deg += 10) { const [a, b, c, d] = mark(deg, deg % 20 ? 4 : 7); p.moveTo(a, b).lineTo(c, d); }
  });
  return (
    <>
      <Path path={marks} style="stroke" strokeWidth={1.3} strokeCap="round" color="rgba(23,50,74,0.42)" />
      <Path path={`M${x - 3} ${y + r + 13}H${x + 3}L${x} ${y + r + 9}Z`} color={C.red} />
      <Group transform={[{ translateX: x }, { translateY: y }]}><Metal x={-6} y={-1} w={12} h={4} r={1.5} /></Group>
    </>
  );
}

function Rods({ plan, top }: { plan: Plan; top: number }) {
  const { x, y, width } = plan.wood[0];
  return (
    <>
      {[-1, 1].map((k) => {
        const at = x + k * (width / 2 - 12);
        return <Rect key={k} x={at - 2} y={top} width={4} height={y - top}><LinearGradient start={vec(at - 2, 0)} end={vec(at + 2, 0)} colors={C.steel} /></Rect>;
      })}
    </>
  );
}

const Hook = ({ x, y }: { x: number; y: number }) => (
  <Group transform={[{ translateX: x }, { translateY: y }]}>
    <Metal x={-7} y={-2} w={14} h={5} r={2} />
    <Circle cy={4} r={3.2} style="stroke" strokeWidth={1.8} color="#5b666d" />
  </Group>
);

function CrateBack({ plan, top }: { plan: Plan; top: number }) {
  const [l, r] = [plan.wood[0].x, plan.wood[1].x].sort((a, b) => a - b);
  const low = plan.boards![0].y;
  const slats = line((p) => { for (let y = low - 24; y > top; y -= 24) p.moveTo(l, y).lineTo(r, y); });
  return (
    <>
      <RoundedRect x={l + 3} y={top + 6} width={r - l} height={low - top} r={3} color="rgba(43,27,14,0.4)"><BlurMask blur={6} style="normal" /></RoundedRect>
      <Rect x={l} y={top} width={r - l} height={low - top}><LinearGradient start={vec(0, top)} end={vec(0, low)} colors={['#4a2e1a', '#6b452a']} /></Rect>
      <Path path={slats} style="stroke" strokeWidth={1.6} color="rgba(28,13,6,0.55)" />
    </>
  );
}

/** One half of the glass's outline around its middle, `grow` units outside the walls. */
function outline(x: number, y: number, grow: number) {
  const { half, tall, neck, side, throat } = GLASS;
  const [h, n] = [half + grow, neck + grow];
  return `M${x - h} ${y - tall}V${y - tall + side}L${x - n} ${y - throat}V${y + throat}L${x - h} ${y + tall - side}V${y + tall}H${x + h}V${y + tall - side}L${x + n} ${y + throat}V${y - throat}L${x + h} ${y - tall + side}V${y - tall}Z`;
}
const middleOf = (plan: Plan) => ({ x: plan.wood[0].x, y: (plan.wood[0].y + plan.wood[1].y) / 2 });

function HourglassBack({ plan }: { plan: Plan }) {
  const { x, y } = middleOf(plan);
  const { tall, half } = GLASS;
  return (
    <>
      {[-1, 1].map((k) => (
        <Group key={k}>
          <RoundedRect x={x + k * (half + 15) - 1} y={y - tall + 5} width={7} height={2 * tall} r={3} color="rgba(43,27,14,0.25)"><BlurMask blur={3} style="normal" /></RoundedRect>
          <RoundedRect x={x + k * (half + 15) - 3.5} y={y - tall - 2} width={7} height={2 * tall + 4} r={2}>
            <LinearGradient start={vec(x + k * (half + 15) - 3.5, 0)} end={vec(x + k * (half + 15) + 3.5, 0)} colors={['#a9792a', '#f6dc93', '#8a6420']} />
          </RoundedRect>
        </Group>
      ))}
      <Path path={outline(x + 4, y + 8, 4)} color="rgba(43,36,19,0.2)"><BlurMask blur={7} style="normal" /></Path>
      <Path path={outline(x, y, 4)} color="rgba(214,234,240,0.72)" />
      <Path path={outline(x, y, 4)} style="stroke" strokeWidth={8} strokeJoin="round" color="rgba(150,194,210,0.55)" />
      <Path path={outline(x, y, 7.4)} style="stroke" strokeWidth={1.1} strokeJoin="round" color="rgba(60,106,128,0.75)" />
      <Path path={outline(x, y, 0.6)} style="stroke" strokeWidth={0.9} strokeJoin="round" color="rgba(60,106,128,0.45)" />
    </>
  );
}

function Stand({ x, y }: { x: number; y: number }) {
  const legs = path(`M${x - 7} ${y}H${x + 7}L${x + 52} ${FLOOR}H${x + 36}L${x} ${y + 34}L${x - 36} ${FLOOR}H${x - 52}Z`);
  return (
    <>
      <Group transform={[{ translateX: 3 }, { translateY: 6 }]}><Path path={legs} color="rgba(43,36,19,0.3)"><BlurMask blur={5} style="normal" /></Path></Group>
      <RoundedRect x={x - 30} y={y + 100} width={60} height={9} r={2}><LinearGradient start={vec(0, y + 100)} end={vec(0, y + 109)} colors={C.walnut} /></RoundedRect>
      <Path path={legs}><LinearGradient start={vec(x - 52, 0)} end={vec(x + 52, 0)} colors={['#8a5a3a', '#6b4128', '#4e2e1d']} /></Path>
    </>
  );
}

/** The beam everything lands on when the phone is upside down. Ropes end behind it. */
function Ceiling({ area, top }: { area: Area; top: number }) {
  const wide = area.right - area.left;
  return (
    <>
      <Rect x={area.left} y={area.top} width={wide} height={top - area.top}><LinearGradient start={vec(0, area.top)} end={vec(0, top)} colors={['#24160b', '#3a2413']} /></Rect>
      <Rect x={area.left} y={top - 5} width={wide} height={5}><LinearGradient start={vec(0, top - 5)} end={vec(0, top)} colors={['#a3703f', '#6b4128']} /></Rect>
    </>
  );
}

/** What stands in front of the loose things. */
export const Front = memo(function Front({ name, plan, area, light, top }: { name: string; plan: Plan; area: Area; light: Light; top: number }) {
  const box = { x: area.left, y: area.top, width: area.right - area.left, height: area.bottom - area.top };
  return (
    <>
      <Ceiling area={area} top={top} />
      {name === 'Hourglass' && <GlassFront {...middleOf(plan)} />}
      {name === 'Ball pit' && <CrateFront plan={plan} top={top} />}
      {light === 'evening' && (
        // The lamp lights the things as well as the wall. Plain colour over everything, which costs next to nothing.
        <Rect {...box}>
          <RadialGradient c={vec(MID, top + (FLOOR - top) * 0.34)} r={(FLOOR - top) * 0.95} colors={['rgba(255,196,104,0.12)', 'rgba(140,76,34,0.08)', 'rgba(60,26,20,0.26)']} positions={[0, 0.45, 1]} />
        </Rect>
      )}
    </>
  );
});

function GlassFront({ x, y }: { x: number; y: number }) {
  const { half, tall, side } = GLASS;
  const shine = path([-1, 1].map((k) => {
    const [a, b] = [y + k * (tall - 12), y + k * (tall - side - 2)];
    return `M${x - half + 9} ${a}V${b}L${x - half + 30} ${b - k * 21}`;
  }).join(''));
  return (
    <>
      <Path path={shine} style="stroke" strokeWidth={5} strokeCap="round" strokeJoin="round" color="rgba(255,255,255,0.5)" />
      <Path path={`M${x + half - 8} ${y - tall + 14}v22M${x + half - 8} ${y + tall - 44}v28`} style="stroke" strokeWidth={2.4} strokeCap="round" color="rgba(255,255,255,0.45)" />
    </>
  );
}

function CrateFront({ plan, top }: { plan: Plan; top: number }) {
  const [l, r] = [plan.wood[0].x, plan.wood[1].x].sort((a, b) => a - b);
  const low = plan.boards![0].y;
  const bars = path([0.3, 0.72].map((k) => `M${l} ${top + (low - top) * k}H${r}`).join(''));
  return (
    <>
      <Path path={bars} style="stroke" strokeWidth={4.4} color="#39444b" />
      <Group transform={[{ translateY: -0.8 }]}><Path path={bars} style="stroke" strokeWidth={1.4} color="rgba(226,236,241,0.75)" /></Group>
      {[l, r].flatMap((x) => [0.3, 0.72].map((k) => <Group key={`${x}${k}`} transform={[{ translateX: x }, { translateY: top + (low - top) * k }]}><Metal x={-4} y={-6} w={8} h={12} r={2} /></Group>))}
    </>
  );
}
