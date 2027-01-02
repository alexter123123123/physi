/** Buttons and what they switch, belts, glass and teleports. Drawn in board units. */
import { Circle, DashPathEffect, Group, LinearGradient, Oval, Path, RadialGradient, RoundedRect, Skia, rect, vec } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { BELT, BOMB, BUTTON, COPIER, facing, GLASS_THICKNESS, MAGNET, RING, SHELF_THICKNESS, SIZER, STOVE } from '../game/shapes';
import type { Belt as BeltSpot, Button as ButtonSpot, Door as DoorSpot, Level, Point, Wood } from '../game/types';
import { BarShade, FLAKE, Metal } from './art';
import { Ridges } from './crowds';
import type { Sheet } from './sprites';
import { C } from './theme';

const rad = (deg = 0) => (deg * Math.PI) / 180;
const at = (p: Point & { angle?: number }) => [{ translateX: p.x }, { translateY: p.y }, { rotate: rad(p.angle) }];

type Many = SharedValue<number[]>;

/** A button and everything it switches share one colour and one pattern. That is what shows they belong together. */
const linkOf = (index: number) => C.links[index % C.links.length];

/** The pattern of a link: stripes, dots, crosses, arrows or dashes, for who does not see the colours. */
function marksOf(link: number, w: number, h: number, gap: number) {
  const p = Skia.PathBuilder.Make();
  const n = Math.max(1, Math.floor((w - 10) / gap));
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * gap;
    const a = h / 2 - 2.4;
    if (link % 5 === 0) p.moveTo(x - 3.5, a).lineTo(x + 3.5, -a);
    else if (link % 5 === 1) p.addCircle(x, 0, 0.9);
    else if (link % 5 === 2) p.moveTo(x - a, 0).lineTo(x + a, 0).moveTo(x, -a).lineTo(x, a);
    else if (link % 5 === 3) p.moveTo(x - 2, -a).lineTo(x + 2.5, 0).lineTo(x - 2, a);
    else p.moveTo(x - 3, 0).lineTo(x + 3, 0);
  }
  return p.detach();
}

export function Button({ level, spot, index, pressed }: { level: Level; spot: ButtonSpot; index: number; pressed: Many }) {
  const { width: w, base, cap } = BUTTON;
  const sink = useDerivedValue(() => [{ translateY: pressed.value[index] * (cap.height - 1.5) }]);
  const top = -base / 2 - cap.height;
  const { flip, cold } = level.buttons![index];
  const link = linkOf(index);
  const colors = flip ? C.flip : cold ? C.ice : link;
  const marks = useMemo(() => marksOf(index, w - 4, base + 1, 11), [base, index, w]);
  return (
    <>
      {(flip || cold) && <Sign level={level} index={index} pressed={pressed} />}
      <Group transform={at(spot)}>
        <BarShade x={-w / 2} y={top + 4} w={w} h={base + cap.height - 4} />
        <Group transform={sink}>
          <RoundedRect x={-cap.width / 2} y={top} width={cap.width} height={cap.height + 5} r={5}>
            <LinearGradient start={vec(0, top)} end={vec(0, top + cap.height + 4)} colors={colors} />
          </RoundedRect>
          <RoundedRect x={-cap.width / 2 + 5} y={top + 1.8} width={cap.width - 10} height={2} r={1} color="rgba(255,255,255,0.55)" />
        </Group>
        {flip ? <Metal x={-w / 2} y={-base / 2} w={w} h={base} r={2.5} /> : (
          <>
            <RoundedRect x={-w / 2} y={-base / 2} width={w} height={base} r={2.5} color={link[1]} />
            <Path path={marks} style="stroke" strokeWidth={2.4} strokeCap="round" color={PATTERN} />
          </>
        )}
      </Group>
    </>
  );
}

/** What a gravity or a frost button does. A button works once: then its sign is gone, and everybody can see that it is harmless. */
function Sign({ level, index, pressed }: { level: Level; index: number; pressed: Many }) {
  const spot = level.buttons![index];
  const n = facing(spot);
  const opacity = useDerivedValue(() => 1 - Math.min(1, pressed.value[index]));
  // In front of the button, or for frost behind it where a star is in the way.
  const far = spot.flip ? 32 : level.stars.some((s) => Math.hypot(s.x - spot.x - n.x * 34, s.y - spot.y - n.y * 34) < 34) ? -36 : 34;
  return (
    <Group transform={[{ translateX: spot.x + n.x * far }, { translateY: spot.y + n.y * far }]} opacity={opacity}>
      <Circle r={spot.flip ? 13 : 14} color={spot.flip ? 'rgba(111,74,156,0.16)' : 'rgba(75,147,184,0.2)'} />
      {spot.flip
        ? <Path path="M-4.5 8V-7M-9 -3L-4.5 -8L0 -3M4.5 -8V7M0 3L4.5 8L9 3" style="stroke" strokeWidth={2.2} strokeCap="round" strokeJoin="round" color="rgba(80,50,120,0.75)" />
        : <Path path={FLAKE} transform={[{ scale: 1.15 }]} style="stroke" strokeWidth={2} strokeCap="round" color="#2f7196" />}
    </Group>
  );
}

/** The outline of every board that can be there or not. */
export function Wiring({ level }: { level: Level }) {
  return (
    <>
      {level.doors?.map((d, i) => {
        const h = d.height ?? SHELF_THICKNESS;
        return (
          <Group key={i} transform={at(d)}>
            <RoundedRect x={-d.width / 2 + 1} y={-h / 2 + 1} width={d.width - 2} height={h - 2} r={3} color="rgba(255,255,255,0.35)" />
            <RoundedRect x={-d.width / 2 + 1} y={-h / 2 + 1} width={d.width - 2} height={h - 2} r={3} style="stroke" strokeWidth={1.8} color={linkOf(d.button)[1]}>
              <DashPathEffect intervals={[7, 6]} />
            </RoundedRect>
          </Group>
        );
      })}
    </>
  );
}

/** A board that a button takes away or puts there. */
export function Door({ spot, index, standing }: { spot: DoorSpot; index: number; standing: Many }) {
  const { width, height = SHELF_THICKNESS, button } = spot;
  const upright = height > width;
  const [w, h] = upright ? [height, width] : [width, height];
  const marks = useMemo(() => marksOf(button, w, h, 17), [button, h, w]);
  const opacity = useDerivedValue(() => standing.value[index]);
  const shades = linkOf(button);
  return (
    <Group transform={at({ ...spot, angle: (spot.angle ?? 0) + (upright ? 90 : 0) })} opacity={opacity}>
      <BarShade x={-w / 2} y={-h / 2} w={w} h={h} />
      <RoundedRect x={-w / 2} y={-h / 2} width={w} height={h} r={3}>
        <LinearGradient start={vec(0, -h / 2)} end={vec(0, h / 2)} colors={shades} />
      </RoundedRect>
      <Path path={marks} style="stroke" strokeWidth={3.2} strokeCap="round" strokeJoin="round" color={PATTERN} />
    </Group>
  );
}

const PATTERN = 'rgba(255,248,232,0.78)';
const ARROWS = 'M-4 -5L3 0L-4 5';

/** A belt that never stops. `flow` goes from 0 to 1 over and over. `turned` says how far its button is down. */
export function Belt({ sheet, spot, flow, pressed }: { sheet: Sheet; spot: BeltSpot; flow: SharedValue<number>; pressed?: Many }) {
  const { width: w, left = false, button } = spot;
  const h = BELT.thickness;
  const arrows = useMemo(() => {
    const n = Math.max(2, Math.floor((w - 70) / 34));
    return Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * 30);
  }, [w]);
  const way = useDerivedValue<number>(() => ((button !== undefined && pressed && pressed.value[button] > 0.5) === left ? 1 : -1));
  const face = useDerivedValue(() => [{ scaleX: way.value }]);
  return (
    <Group transform={at(spot)}>
      <BarShade x={-w / 2} y={-h / 2} w={w} h={h} r={h / 2} />
      <RoundedRect x={-w / 2} y={-h / 2} width={w} height={h} r={h / 2} color="#2f2927" />
      <RoundedRect x={-w / 2 + 5} y={-h / 2 + 5} width={w - 10} height={h - 10} r={h / 2 - 5} color="#6a5b53" />
      {button !== undefined && <RoundedRect x={-w / 2 + 1.5} y={-h / 2 + 1.5} width={w - 3} height={h - 3} r={h / 2} style="stroke" strokeWidth={3} color={linkOf(button)[0]} />}
      <Ridges sheet={sheet} width={w} flow={flow} way={way} />
      {[-1, 1].map((k) => (
        <Group key={k} transform={[{ translateX: k * (w / 2 - h / 2) }]}>
          {button !== undefined && <Circle r={h / 2 - 1} color={linkOf(button)[1]} />}
          <Circle r={6.5}><LinearGradient start={vec(0, -7)} end={vec(0, 7)} colors={C.forged} /></Circle>
          <Circle r={1.8} color="#22292e" />
        </Group>
      ))}
      <Group transform={face}>
        {arrows.map((x) => <Path key={x} path={ARROWS} transform={[{ translateX: x }]} style="stroke" strokeWidth={2.6} strokeCap="round" strokeJoin="round" color="#f6dc93" />)}
      </Group>
    </Group>
  );
}

const GRAVITY = 980;

/** A pane of glass, and the pieces it falls into. `broken` holds the seconds since it broke. */
export function Pane({ spot, index, broken }: { spot: Wood; index: number; broken: Many }) {
  const { width, height = GLASS_THICKNESS } = spot;
  const upright = height > width;
  const [w, h] = upright ? [height, width] : [width, height];
  const angle = (spot.angle ?? 0) + (upright ? 90 : 0);
  const pieces = useMemo(() => {
    const n = Math.max(6, Math.round(w / 11));
    const turn = rad(angle);
    return Array.from({ length: n }, (_, i) => {
      const x = ((i + 0.5) / n - 0.5) * w;
      const odd = Math.sin(i * 12.9 + w); // looks random, but is the same every time
      return { x: spot.x + x * Math.cos(turn), y: spot.y + x * Math.sin(turn), vx: (x / w) * 130 + odd * 45, vy: -60 - 70 * Math.abs(odd), spin: odd * 9, r: 6 + 3 * Math.abs(odd) };
    });
  }, [angle, spot, w]);
  const whole = useDerivedValue(() => (broken.value[index] > 0 ? 0 : 1));
  const shards = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    const t = broken.value[index];
    if (t > 0 && t < 0.88) for (const s of pieces) {
      const x = s.x + s.vx * t;
      const y = s.y + s.vy * t + 0.5 * GRAVITY * t * t;
      for (const [k, far] of [[0, 1], [2.2, 0.8], [4, 0.7]]) {
        const a = s.spin * t + s.x + k;
        const q = [x + Math.cos(a) * s.r * far, y + Math.sin(a) * s.r * far] as const;
        if (k) p.lineTo(q[0], q[1]); else p.moveTo(q[0], q[1]);
      }
      p.close();
    }
    return p.detach();
  });
  const fade = useDerivedValue(() => Math.max(0, 1 - broken.value[index] / 0.9));
  return (
    <>
      <Group transform={at({ ...spot, angle })} opacity={whole}>
        <BarShade x={-w / 2} y={-h / 2} w={w} h={h} r={2} />
        <RoundedRect x={-w / 2} y={-h / 2} width={w} height={h} r={2} color="rgba(168,221,240,0.88)" />
        <RoundedRect x={-w / 2 + 0.8} y={-h / 2 + 0.8} width={w - 1.6} height={h - 1.6} r={2} style="stroke" strokeWidth={1.6} color="#4f8aa6" />
        <Path path={`M${-w / 2 + 8} -1.5H${-w * 0.14}M${w * 0.02} 1.8H${w / 2 - 9}`} style="stroke" strokeWidth={2} strokeCap="round" color="rgba(255,255,255,0.95)" />
      </Group>
      <Group opacity={fade}>
        <Path path={shards} color="rgba(168,221,240,0.9)" />
        <Path path={shards} style="stroke" strokeWidth={1.2} strokeJoin="round" color="#4f8aa6" />
      </Group>
    </>
  );
}

/** A teleport around its own centre, facing up. The light in front of it shows which way things come out. A second pair is amber: what goes in at one colour comes out at the same. */
export function Ring({ second = false }: { second?: boolean }) {
  const { width: w, height: h, opening } = RING;
  return (
    <Group>
      <Path path={`M${-opening / 2} -4L${-opening / 2 - 5} -34H${opening / 2 + 5}L${opening / 2} -4Z`}>
        <LinearGradient start={vec(0, -4)} end={vec(0, -34)} colors={second ? ['rgba(240,160,48,0.55)', 'rgba(240,160,48,0)'] : ['rgba(64,154,214,0.5)', 'rgba(64,154,214,0)']} />
      </Path>
      <Oval rect={rect(-w / 2 + 2, -h / 2, w, h + 9)} color="rgba(43,36,19,0.22)" />
      <Oval rect={rect(-w / 2, -h / 2 - 3, w, h + 6)}><LinearGradient start={vec(0, -h / 2 - 3)} end={vec(0, h / 2 + 3)} colors={C.forged} /></Oval>
      <Oval rect={rect(-opening / 2, -h / 2, opening, h - 1)}><RadialGradient c={vec(0, 0)} r={opening / 2} colors={second ? C.portal2 : C.portal} /></Oval>
      <Path path="M-16 -1Q-4 -6 8 -2.5M16 0Q4 5 -9 1.8" style="stroke" strokeWidth={2} strokeCap="round" color="rgba(255,255,255,0.85)" />
    </Group>
  );
}

/** The light when something goes through. Without it a ball that is suddenly somewhere else is easy to lose. */
export function RingFlash({ flash, second = false }: { flash: SharedValue<number>; second?: boolean }) {
  const half = RING.opening / 2;
  return (
    <Group opacity={flash}>
      <Path path={`M${-half} -2L${-half - 12} -58H${half + 12}L${half} -2Z`}>
        <LinearGradient start={vec(0, -2)} end={vec(0, -58)} colors={['rgba(255,255,255,0.95)', second ? 'rgba(250,190,90,0)' : 'rgba(120,200,245,0)']} />
      </Path>
      <Oval rect={rect(-half, -RING.height / 2, half * 2, RING.height - 1)} color="#ffffff" />
    </Group>
  );
}

const U = 'M-25 -20V-2A25 22 0 0 0 25 -2V-20H11V-3A11 9 0 0 1 -11 -3V-20Z';

/** How far a magnet reaches, as faint lines in front of its poles. */
export function MagnetField() {
  return (
    <Path path="M-30 -58Q0 -84 30 -58M-46 -84Q0 -124 46 -84M-62 -112Q0 -164 62 -112" style="stroke" strokeWidth={2.4} strokeCap="round" color="rgba(176,53,34,0.28)">
      <DashPathEffect intervals={[9, 8]} />
    </Path>
  );
}

/** A horseshoe magnet around its own middle, pulling from above. */
export function Magnet() {
  const { width: w, height: h } = MAGNET;
  return (
    <Group>
      <Path path={U} transform={[{ translateX: 2 }, { translateY: 5 }]} color="rgba(43,36,19,0.3)" />
      <Path path={U}><LinearGradient start={vec(-w / 2, 0)} end={vec(w / 2, 0)} colors={C.magnet} /></Path>
      <Path path={`M${-w / 2} ${-h / 2}H-11V-8H${-w / 2}ZM11 ${-h / 2}H${w / 2}V-8H11Z`}><LinearGradient start={vec(0, -h / 2)} end={vec(0, -8)} colors={C.steel} /></Path>
      <Path path="M-19 -4A19 17 0 0 0 -4 13" style="stroke" strokeWidth={3} strokeCap="round" color="rgba(255,255,255,0.4)" />
      <Path path={U} style="stroke" strokeWidth={1.2} strokeJoin="round" color="#4a130a" />
    </Group>
  );
}

const TIMES_TWO = 'M-7 -3L-1.5 3M-1.5 -3L-7 3M2 -2.4A2.8 2.8 0 1 1 6.6 -0.4L1.8 4.4H7.6';

/** The times two line around its own middle: two posts with a line of light in between. */
export function Copier({ width }: { width: number }) {
  const { post, height: h } = COPIER;
  const x = width / 2 - post;
  return (
    <Group>
      <RoundedRect x={-x} y={-6} width={2 * x} height={12} r={6} color="rgba(226,165,44,0.22)" />
      <Path path={`M${-x + 3} 0H${x - 3}`} style="stroke" strokeWidth={3.4} strokeCap="round" color="#e2a52c"><DashPathEffect intervals={[8, 7]} /></Path>
      {[-1, 1].map((k) => (
        <Group key={k} transform={[{ translateX: k * (x + post / 2) }]}>
          <BarShade x={-post / 2} y={-h / 2} w={post} h={h} />
          <RoundedRect x={-post / 2} y={-h / 2} width={post} height={h} r={2.5}><LinearGradient start={vec(0, -h / 2)} end={vec(0, h / 2)} colors={C.brass} /></RoundedRect>
        </Group>
      ))}
      <Circle r={12.5} color="#fff6dc" />
      <Circle r={12.5} style="stroke" strokeWidth={1.8} color={C.brass[2]} />
      <Path path={TIMES_TWO} transform={[{ scale: 1.12 }]} style="stroke" strokeWidth={2.2} strokeCap="round" strokeJoin="round" color="#5c3f0c" />
    </Group>
  );
}

const { width: W, height: H, post: P } = SIZER;

/** What holds the funnel: two turned iron posts with brass caps. They are the solid part. */
function Posts() {
  return [-1, 1].map((k) => (
    <Group key={k} transform={[{ translateX: k * (W / 2 - P / 2) }]}>
      <BarShade x={-P / 2} y={-H / 2} w={P} h={H} />
      <RoundedRect x={-P / 2} y={-H / 2} width={P} height={H} r={3}><LinearGradient start={vec(-P / 2, 0)} end={vec(P / 2, 0)} colors={C.forged} /></RoundedRect>
      {[-1, 1].map((e) => <RoundedRect key={e} x={-P / 2 - 0.6} y={e * (H / 2 - 2.6) - 2.6} width={P + 1.2} height={5.2} r={2}><LinearGradient start={vec(-P / 2, 0)} end={vec(P / 2, 0)} colors={C.brass} /></RoundedRect>)}
    </Group>
  ));
}

/** A funnel around its own middle, with its wide end up: a copper horn, green with age on the inside. */
export function Sizer() {
  const body = 'M-14.5 17C-14 6 -18 -7 -42 -16.5A42 6.4 0 0 0 42 -16.5C18 -7 14 6 14.5 17A14.5 3 0 0 1 -14.5 17Z';
  return (
    <Group>
      <Path path={body} transform={[{ translateX: 3 }, { translateY: 5 }]} color="rgba(43,36,19,0.25)" />
      <Path path="M-43 9C-32 9 -26 7 -16 8M43 9C32 9 26 7 16 8" style="stroke" strokeWidth={3.4} strokeCap="round" color="#39434a" />
      <Path path={body}><LinearGradient start={vec(-36, 0)} end={vec(36, 0)} colors={['#6a2f16', '#d98a56', '#ffe3c4', '#d07e49', '#8f4522', '#64290f', '#b0623a']} positions={[0, 0.2, 0.33, 0.47, 0.68, 0.86, 1]} /></Path>
      <Path path={body}><LinearGradient start={vec(0, -14)} end={vec(0, 18)} colors={['rgba(50,16,4,0.42)', 'rgba(50,16,4,0)', 'rgba(50,16,4,0.28)']} positions={[0, 0.45, 1]} /></Path>
      <Oval rect={rect(-42, -23, 84, 13)}><LinearGradient start={vec(0, -23)} end={vec(0, -10)} colors={['#11463b', '#2f8a72', '#7fd0b2']} /></Oval>
      <Oval rect={rect(-15, -19, 30, 6)}><RadialGradient c={vec(0, -16.5)} r={15} colors={['#04110f', '#0b2c26', 'rgba(17,70,59,0)']} /></Oval>
      <Oval rect={rect(-42, -23, 84, 13)} style="stroke" strokeWidth={2.8}><LinearGradient start={vec(-42, 0)} end={vec(42, 0)} colors={['#8f4522', '#ffd9b3', '#cf7f4c', '#f4c49c', '#8f4522']} /></Oval>
      <RoundedRect x={-16.5} y={13} width={33} height={7} r={3}><LinearGradient start={vec(-16, 0)} end={vec(16, 0)} colors={['#8a6420', '#fbe9b4', '#cf9f3f', '#8a6420']} /></RoundedRect>
      <Posts />
    </Group>
  );
}

/** How far the heat of a plate reaches, also through wood. */
export function Heat({ width }: { width: number }) {
  const { height: h, reach } = STOVE;
  const [x, top] = [width / 2 + 4, -h / 2 - reach + 26];
  return (
    <Group>
      <Path path={`M${-x} ${-h / 2}V${top}H${x}V${-h / 2}Z`}><LinearGradient start={vec(0, -h / 2)} end={vec(0, top)} colors={['rgba(240,96,28,0.36)', 'rgba(240,96,28,0)']} /></Path>
      <Path path={[-0.32, 0, 0.32].map((k) => `M${k * width} -16q-7 -9 0 -18t0 -18`).join('')} style="stroke" strokeWidth={3} strokeCap="round" color="rgba(214,78,20,0.42)" />
    </Group>
  );
}

/** A hot plate around its own middle: dark iron with a glowing top. */
export function Stove({ width: w }: { width: number }) {
  const h = STOVE.height;
  return (
    <Group>
      <BarShade x={-w / 2} y={-h / 2} w={w} h={h} />
      <RoundedRect x={-w / 2} y={-h / 2} width={w} height={h} r={3}><LinearGradient start={vec(0, -h / 2)} end={vec(0, h / 2)} colors={C.forged} /></RoundedRect>
      <RoundedRect x={-w / 2 + 2} y={-h / 2} width={w - 4} height={5} r={2.5}><LinearGradient start={vec(0, -h / 2)} end={vec(0, -h / 2 + 5)} colors={['#ffd27a', '#f0601c']} /></RoundedRect>
      {[-1, 1].map((k) => <Circle key={k} cx={k * (w / 2 - 9)} cy={2.6} r={2} color="#141a1e" />)}
      <Path path={`M${-w / 2 + 18} 2.8H${w / 2 - 18}`} style="stroke" strokeWidth={1.6} strokeCap="round" color="#ff8a3c"><DashPathEffect intervals={[7, 5]} /></Path>
    </Group>
  );
}

/** A box of dynamite: three sticks, a strap and a short fuse. `gone` is 1 once it went off. */
export function Bomb({ gone }: { gone?: SharedValue<number> }) {
  const s = BOMB.size;
  const opacity = useDerivedValue(() => 1 - (gone ? gone.value : 0));
  return (
    <Group opacity={opacity}>
      <BarShade x={-s / 2} y={-s / 2} w={s} h={s} r={4} />
      <Path path="M0 -17C1 -25 9 -21 10 -28" style="stroke" strokeWidth={2} strokeCap="round" color="#5b4630" />
      <Circle cx={10} cy={-29} r={2.6} color="#ffc53f" />
      {[-1, 0, 1].map((k) => (
        <RoundedRect key={k} x={k * 11.4 - 5.6} y={-s / 2} width={11.2} height={s} r={3.4}>
          <LinearGradient start={vec(k * 11.4 - 5.6, 0)} end={vec(k * 11.4 + 5.6, 0)} colors={['#e8705a', '#c23a26', '#7c1d11']} />
        </RoundedRect>
      ))}
      <RoundedRect x={-s / 2} y={-6} width={s} height={12} r={1.5} color="#2c2320" />
      <Path path="M-12 -3H-5M-8.5 -3V3.4M-2.6 3.4V-3L2.6 3.4V-3M5 -3H12M8.5 -3V3.4" style="stroke" strokeWidth={1.7} strokeCap="round" strokeJoin="round" color="#f6dc93" />
    </Group>
  );
}
