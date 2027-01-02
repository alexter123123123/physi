/**
 * The things on the shelves of the menu, drawn with the art of the game. Not a part of the app: menu-stills.mts shows this page once in a
 * browser and takes pictures of it. With `?bare` in the address there are no shadows and no lights, which is what the drawings are made from.
 */
import { BlurMask, Canvas, Circle, DashPathEffect, Group, LinearGradient, Oval, Paint, Path, RadialGradient, Rect, rect, RoundedRect, Shadow, vec } from '@shopify/react-native-skia';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';

import { Ball, BasketFront, BucketFront, FLAKE, Iron, path, SteelBall } from '../src/ui/art';
import { Tap } from '../src/ui/Flood';
import { Bomb, Magnet, Sizer, Stove } from '../src/ui/gadgets';
import { C } from '../src/ui/theme';

const BARE = typeof location !== 'undefined' && location.search.includes('bare');
const W = 236, H = 172; // the picture, in points
const F = 160; // where the feet stand
const deg = Math.PI / 180;
// One unit away from the shadows of the game itself. Those are left out here, because they are made of steps that show in this size.
const DARK = '44,36,19';

const At = ({ x, y, s = 1, sx, sy, r = 0, children }: { x: number; y: number; s?: number; sx?: number; sy?: number; r?: number; children: ReactNode }) => (
  <Group transform={[{ translateX: x }, { translateY: y }, { rotate: r * deg }, { scaleX: sx ?? s }, { scaleY: sy ?? s }]}>{children}</Group>
);
/** Where a thing touches the board: a dark line right under it, and a soft one that reaches to the right. */
const Foot = ({ x, w, k = 1 }: { x: number; w: number; k?: number }) => BARE ? null : (
  <Group>
    <Oval rect={rect(x - w / 2 - 2, F - 3.5, w + 14, 9)} color={`rgba(20,10,4,${0.42 * k})`}><BlurMask blur={3} style="normal" /></Oval>
    <Oval rect={rect(x - w * 0.42, F - 1.6, w * 0.84, 3.6)} color={`rgba(12,6,2,${0.62 * k})`}><BlurMask blur={1.1} style="normal" /></Oval>
  </Group>
);

/** A thing with one soft shadow on the wall behind it, whatever its shape. */
const Cast = ({ k = 1, children }: { k?: number; children: ReactNode }) => BARE ? <Group>{children}</Group> : (
  <Group layer={<Paint><Shadow dx={6 * k} dy={7 * k} blur={5 * k} color={`rgba(${DARK},0.36)`} /></Paint>}>{children}</Group>
);
/** Light that a glowing thing throws on the wall. */
const Glow = ({ x, y, r, color, sy = 1 }: { x: number; y: number; r: number; color: string; sy?: number }) => BARE ? null : (
  <At x={x} y={y} sx={1} sy={sy}><Circle r={r}><RadialGradient c={vec(0, 0)} r={r} colors={[`rgba(${color},0.5)`, `rgba(${color},0.22)`, `rgba(${color},0.06)`, `rgba(${color},0)`]} positions={[0, 0.4, 0.75, 1]} /></Circle></At>
);

function Tile({ x, h, lean = 0, plain, pips = [3, 2] }: { x: number; h: number; lean?: number; plain?: boolean; pips?: [number, number] }) {
  const w = h * 0.2;
  // It stands on its right corner when it leans to the right.
  const dot = (k: number, n: number) => {
    const spots: Record<number, [number, number][]> = { 1: [[0, 0]], 2: [[0, -1], [0, 1]], 3: [[0, -1.25], [0, 0], [0, 1.25]] };
    return spots[n].map(([a, b], i) => <Circle key={`${k}${i}`} cx={a} cy={k * h * 0.25 + b * h * 0.085} r={w * 0.13} color="#3a2c1c" />);
  };
  return (
    <Group transform={[{ translateX: x + w / 2 }, { translateY: F }, { rotate: lean * deg }, { translateX: -w / 2 }, { translateY: -h / 2 }]}>
      <RoundedRect x={-w / 2} y={-h / 2} width={w} height={h} r={w * 0.14}>
        <LinearGradient start={vec(-w / 2, 0)} end={vec(w / 2, 0)} colors={['#fffdf3', '#fbf1d8', '#dcc79d']} positions={[0, 0.55, 1]} />
      </RoundedRect>
      <Path path={`M${-w / 2 + 2} 0H${w / 2 - 2}`} style="stroke" strokeWidth={1.6} color="#4a3a28" />
      {!plain && dot(-1, pips[0])}{!plain && dot(1, pips[1])}
      <RoundedRect x={-w / 2} y={-h / 2} width={w} height={h} r={w * 0.14} style="stroke" strokeWidth={1.7} color="#4a3a28" />
    </Group>
  );
}

const CR = 13;
const Crate = () => (
  <Group>
    <RoundedRect x={-CR} y={-CR} width={CR * 2} height={CR * 2} r={1.4}><LinearGradient start={vec(-CR, -CR)} end={vec(CR, CR)} colors={['#e6b878', '#b67f42']} /></RoundedRect>
    <Path path="M-8 -2.8H8M-8 2.8H8" style="stroke" strokeWidth={0.5} color="rgba(70,40,14,0.6)" />
    <Path path="M-8 8L8 -8" style="stroke" strokeWidth={5.2} color="#c08a4b" />
    <Path path="M-9.9 6.1L6.1 -9.9M-6.1 9.9L9.9 -6.1" style="stroke" strokeWidth={0.6} color="#5a3618" />
    <Path path="M-10.5 -10.5H10.5V10.5H-10.5Z" style="stroke" strokeWidth={5}><LinearGradient start={vec(-CR, -CR)} end={vec(CR, CR)} colors={['#d9a561', '#9a6431']} /></Path>
    <Path path="M-13 -13H13V13H-13ZM-8 -8H8V8H-8ZM-13 -8H-8M8 -8H13M-13 8H-8M8 8H13" style="stroke" strokeWidth={0.7} strokeJoin="round" color="#5a3618" />
    {[-10.5, 10.5].flatMap((a) => [-10.5, 10.5].map((b) => <Circle key={`${a}${b}`} cx={a} cy={b} r={0.85} color="#3b2410" />))}
  </Group>
);

const PUFFS = [[-5.6, -3.4, 5.9], [4.6, -5, 6.1], [6.2, 3.6, 5.6], [-1.2, 5.9, 5.9], [-6.8, 3, 4.9]] as const;
const Corn = ({ x, y, s = 1, r = 0 }: { x: number; y: number; s?: number; r?: number }) => (
  <At x={x} y={y} s={s} r={r}>
    {PUFFS.map(([a, b, c]) => <Circle key={a} cx={a} cy={b} r={c + 0.9} color="#a8834a" />)}
    {PUFFS.map(([a, b, c]) => <Circle key={a} cx={a} cy={b} r={c}><RadialGradient c={vec(a - c * 0.3, b - c * 0.4)} r={c * 1.5} colors={['#fffdf4', '#fbeecb', '#ecd193']} /></Circle>)}
    <Path path="M-3 1.5Q0 -2.5 3.2 1.2Q.6 4.6 -3 1.5Z" color="#d99a2e" />
  </At>
);

function First() {
  const still = useSharedValue([0]);
  const turn = useSharedValue(-18);
  const s = 1.84, b = 9 * s;
  const cx = 72, top = F - 46 * s;
  // A heap of steel balls: what is inside is seen through the wire, and five stand over the rim.
  const rows: [number, number][] = ([[-36, 62], [-12, 64], [12, 62], [36, 64], [-25, 41], [0, 43], [25, 41], [-37, 20], [-12, 21], [13, 20], [37, 21], [-25, 0], [0, 1], [25, 0], [-13, -21], [12, -21]] as const).map(([x, y]) => [x * 1.07, y * 1.07]);
  return (
    <>
      <Foot x={cx} w={116} />
      <Cast>
        <Rect x={cx - 59} y={top} width={118} height={F - top}><LinearGradient start={vec(cx - 59, 0)} end={vec(cx + 59, 0)} colors={['#3a454c', '#525f67', '#39444b']} /></Rect>
        {rows.map(([x, y], i) => <At key={i} x={cx + x} y={top + y} s={(b / 9) * 0.92}><SteelBall /></At>)}
        <Group transform={[{ translateX: cx }, { translateY: F - 23 * s }, { scale: s }]}><BucketFront hoist={{ bucket: { x: 0, y: 0 } } as never} sunk={still} index={0} /></Group>
      </Cast>
      <Foot x={164} w={54} k={1.1} />
      <Cast><At x={166} y={F - 41.4} s={1.88}><Iron turn={turn} /></At></Cast>
    </>
  );
}

const RED = ['#f08a6c', '#c03d27', '#7f2011'];
/** A button that stands on the board, larger than in the game. */
const Push = ({ x, s, colors, pattern }: { x: number; s: number; colors: string[]; pattern?: boolean }) => (
  <At x={x} y={F - 4 * s} s={s}>
    <RoundedRect x={-18} y={-13} width={36} height={13} r={5}><LinearGradient start={vec(-18, -13)} end={vec(14, 2)} colors={colors} /></RoundedRect>
    <RoundedRect x={-13} y={-11.2} width={22} height={2.2} r={1.1} color="rgba(255,255,255,0.6)" />
    <RoundedRect x={-24} y={-4} width={48} height={8} r={2.5}><LinearGradient start={vec(0, -4)} end={vec(0, 4)} colors={pattern ? [colors[1], colors[2]] : C.forged} /></RoundedRect>
    {pattern && <Path path={[-2, -1, 0, 1, 2].map((k) => `M${k * 8.6 - 2.6} 2L${k * 8.6 + 2.6} -2`).join('')} style="stroke" strokeWidth={2.2} strokeCap="round" color="rgba(255,248,232,0.8)" />}
  </At>
);

function Chain() {
  // Each one leans on the next, from the smallest to the largest. `p` is the corner it turns around.
  const tiles = [{ h: 40, a: 52 }, { h: 56, a: 40 }, { h: 77, a: 28 }, { h: 104, a: 17 }, { h: 138, a: 7 }].map((t) => ({ ...t, w: t.h * 0.2, p: 0 }));
  tiles[0].p = 14;
  for (let i = 1; i < tiles.length; i++) {
    const [q, t] = [tiles[i - 1], tiles[i]];
    const [s, c] = [Math.sin(t.a * deg), Math.cos(t.a * deg)];
    const along = (q.h * Math.cos(q.a * deg) - t.w * s) / c;
    t.p = q.p + q.h * Math.sin(q.a * deg) + t.w * c - along * s + 0.8;
  }
  return (
    <>
      <Foot x={189} w={66} />
      <Cast><Push x={187} s={1.5} colors={RED} pattern /></Cast>
      {tiles.map((t, i) => <Foot key={i} x={t.p - t.w * 0.3} w={t.w * 1.2} />)}
      {[...tiles].reverse().map((t, i) => <Cast key={i}><Tile x={t.p - t.w} h={t.h} lean={t.a} pips={([[3, 2], [1, 3], [2, 2], [2, 1], [1, 2]] as [number, number][])[i]} /></Cast>)}
    </>
  );
}

/** The belt of the game, with its ridges drawn in. */
function Conveyor({ w }: { w: number }) {
  const h = 24, r = 10, x = w / 2 - 12;
  const long = 4 * x + 2 * Math.PI * r, n = Math.round(long / 10.5);
  const ridges = Array.from({ length: n }, (_, i) => {
    let at = ((i + 0.4) * long) / n;
    if (at < 2 * x) return [at - x, -r - 1, 0];
    at -= 2 * x;
    if (at < Math.PI * r) return [x + Math.sin(at / r) * (r + 1), -Math.cos(at / r) * (r + 1), at / r / deg];
    at -= Math.PI * r;
    if (at < 2 * x) return [x - at, r + 1, 0];
    at -= 2 * x;
    return [-x - Math.sin(at / r) * (r + 1), Math.cos(at / r) * (r + 1), at / r / deg];
  });
  return (
    <Group>
      <RoundedRect x={-w / 2} y={-h / 2} width={w} height={h} r={12}><LinearGradient start={vec(0, -12)} end={vec(0, 12)} colors={['#4a403c', '#26201e']} /></RoundedRect>
      <RoundedRect x={-w / 2 + 4.5} y={-h / 2 + 4.5} width={w - 9} height={h - 9} r={8}><LinearGradient start={vec(0, -8)} end={vec(0, 8)} colors={['#54463f', '#7d6c62']} /></RoundedRect>
      {ridges.map(([a, b, t], i) => <At key={i} x={a} y={b} r={t}><RoundedRect x={-2} y={-1.3} width={4} height={2.8} r={1} color="#8d7d73" /></At>)}
      {[-1, 1].map((k) => <At key={k} x={k * x} y={0}><Circle r={6.5}><LinearGradient start={vec(-4, -7)} end={vec(4, 7)} colors={['#b4bec4', '#5b666d', '#2f383e']} /></Circle><Circle r={1.9} color="#1d2327" /></At>)}
      {[-1, 0, 1].map((k) => <Path key={k} path="M-4 -5L3 0L-4 5" transform={[{ translateX: k * 20 }]} style="stroke" strokeWidth={2.8} strokeCap="round" strokeJoin="round" color="#f6dc93" />)}
    </Group>
  );
}

/** A teleport that stands on its rim, seen a little from the side. */
function Portal({ x, h }: { x: number; h: number }) {
  const rx = h * 0.27, ry = h / 2;
  const cy = F - ry;
  return (
    <Group transform={[{ translateX: x }, { translateY: cy }]}>
      <Oval rect={rect(-rx + 5, -ry + 1, rx * 2, ry * 2 - 2)} color="#22292e" />
      <Oval rect={rect(-rx, -ry, rx * 2, ry * 2)}><LinearGradient start={vec(-rx, -ry)} end={vec(rx, ry)} colors={['#c3ccd1', '#7b878e', '#3d474d', '#272e33']} positions={[0, 0.3, 0.7, 1]} /></Oval>
      <Oval rect={rect(-rx + 7, -ry + 9, rx * 2 - 14, ry * 2 - 18)}><RadialGradient c={vec(-3, -6)} r={ry * 0.82} colors={['#f2fcff', '#8fd3f7', '#2f86c8', '#12386c']} positions={[0, 0.28, 0.66, 1]} /></Oval>
      <Path path={`M${-rx * 0.28} ${-ry * 0.5}C${rx * 0.5} ${-ry * 0.5} ${rx * 0.45} ${ry * 0.05} 0 ${ry * 0.02}M${rx * 0.2} ${ry * 0.52}C${-rx * 0.5} ${ry * 0.5} ${-rx * 0.5} ${-ry * 0.02} ${-rx * 0.06} ${-ry * 0.1}`} style="stroke" strokeWidth={2.6} strokeCap="round" color="rgba(255,255,255,0.85)" />
      <Oval rect={rect(-rx + 7, -ry + 9, rx * 2 - 14, ry * 2 - 18)} style="stroke" strokeWidth={1.6} color="#16283c" />
      <Oval rect={rect(-rx, -ry, rx * 2, ry * 2)} style="stroke" strokeWidth={1.2} color="#1f262b" />
      {[-0.82, 0.82].flatMap((a) => [-1, 1].map((k) => { const t = (k * (90 - Math.abs(a) * 60)) * deg; return <Circle key={`${a}${k}`} cx={Math.sin(t) * (rx - 3.4) * Math.sign(a) * k} cy={-Math.cos(t) * (ry - 4.4) * k * Math.sign(a)} r={1.7} color="#20272b" />; }))}
    </Group>
  );
}

function Belts() {
  return (
    <>
      <Glow x={160} y={88} r={92} color="88,178,232" sy={0.86} />
      <Foot x={165} w={46} />
      <Cast><Portal x={170} h={136} /></Cast>
      <Foot x={72} w={122} />
      <Cast>
        <At x={78} y={F - 20.4} s={1.7}><Conveyor w={84} /></At>
        <At x={84} y={F - 40.8 - 23} s={2.4}><SteelBall /></At>
      </Cast>
    </>
  );
}

const TWO = 'M-7 -3L-1.5 3M-1.5 -3L-7 3M2 -2.4A2.8 2.8 0 1 1 6.6 -0.4L1.8 4.4H7.6';
function Magnets() {
  const [l, r, y] = [134, 206, F - 42];
  return (
    <>
      <Glow x={170} y={y} r={56} color="240,180,60" sy={0.8} />
      <Foot x={60} w={62} />
      <Cast>
        <At x={62} y={F - 62} s={2.9}><SteelBall /></At>
        <At x={62} y={F - 46} s={2.3}><Magnet /></At>
      </Cast>
      <Foot x={l} w={18} /><Foot x={r} w={18} />
      <Cast>
        <RoundedRect x={l} y={y - 8} width={r - l} height={16} r={8} color="rgba(232,170,48,0.34)" />
        <Path path={`M${l + 8} ${y}H${r - 6}`} style="stroke" strokeWidth={5} strokeCap="round" color="#e9a928"><DashPathEffect intervals={[9, 9]} /></Path>
        {[l, r].map((x) => (
          <Group key={x}>
            <RoundedRect x={x - 6} y={F - 62} width={12} height={60} r={3}><LinearGradient start={vec(x - 6, 0)} end={vec(x + 6, 0)} colors={['#a87a2a', '#fbe9b4', '#cf9f3f', '#7a5718']} /></RoundedRect>
            {[F - 66, F - 7].map((v) => <RoundedRect key={v} x={x - 9} y={v} width={18} height={7} r={2.5}><LinearGradient start={vec(x - 9, 0)} end={vec(x + 9, 0)} colors={['#8a6420', '#fff3c9', '#cf9f3f', '#6d4d14']} /></RoundedRect>)}
          </Group>
        ))}
        <At x={(l + r) / 2} y={y} s={1.86}>
          <Circle r={12.5}><RadialGradient c={vec(-4, -5)} r={20} colors={['#fffdf2', '#fff2cf', '#edd59a']} /></Circle>
          <Circle r={12.5} style="stroke" strokeWidth={2}><LinearGradient start={vec(-10, -10)} end={vec(10, 10)} colors={['#e9c670', '#8a6420']} /></Circle>
          <Path path={TWO} transform={[{ scale: 1.16 }]} style="stroke" strokeWidth={2.3} strokeCap="round" strokeJoin="round" color="#5c3f0c" />
        </At>
      </Cast>
    </>
  );
}

function Upside() {
  const sag = useSharedValue(0);
  // Here the board is above: the heavy things stand on its underside, and the balloon lies on the board below. y = 0 is the board above.
  const top = (x: number, w: number) => !BARE && <Oval key={x} rect={rect(x - w / 2, -4, w + 8, 9)} color="rgba(12,6,2,0.55)"><BlurMask blur={2.4} style="normal" /></Oval>;
  return (
    <>
      <Cast><At x={66} y={0} s={1.8}><Group transform={[{ translateY: 34 }]}><BasketFront x={0} y={0} upside sag={sag} /></Group></At></Cast>
      <Cast>
        <Group transform={[{ translateY: F }, { scaleY: -1 }]}><Push x={161} s={1.62} colors={C.flip} /></Group>
        <At x={162} y={28 + 24} s={1.86}><Crate /></At>
      </Cast>
      {top(62, 78)}{top(160, 66)}
      <Foot x={112} w={30} />
      <Cast>
        <Path path={`M142 ${F - 9}C158 ${F - 2} 166 ${F - 9} 176 ${F - 1.5}S196 ${F - 3} 204 ${F - 1}`} style="stroke" strokeWidth={2} strokeCap="round" color="#7a5a33" />
        <At x={114} y={F - 30} s={1.36}>
          <At x={0} y={0} r={-52}><Path path="M-3 20L-6 28.5Q0 26 6 28.5L3 20Z" color={C.balloon[2]} /></At>
          <Circle r={22}><RadialGradient c={vec(-6, -8)} r={36} colors={['#b4def5', ...C.balloon]} positions={[0, 0.24, 0.62, 1]} /></Circle>
          <At x={-9} y={-9.5} r={42}><Oval rect={rect(-4, -6, 8, 11)} color="rgba(255,255,255,0.62)" /></At>
        </At>
      </Cast>
    </>
  );
}

function Water() {
  const l = 10, r = 140, top = F - 78, water = F - 56;
  const wave = `M${l + 3} ${water}q10.5 -5 21 0t21 0t21 0t21 0t21 0t${r - l - 111} 0`;
  return (
    <>
      <Foot x={76} w={126} />
      <Cast>
        {/* the back of the glass, the water, then the front */}
        <RoundedRect x={l} y={top} width={r - l} height={F - top} r={5} color="#d5ecf4" />
        <Path path={`M44 52H56V${water + 14}H44Z`}><LinearGradient start={vec(44, 0)} end={vec(56, 0)} colors={['#4ba3d8', '#c8ecfb', '#3f97cf']} /></Path>
        <Path path={`${wave}V${F - 7}q0 5 -5 5H${l + 8}q-5 0 -5 -5Z`}><LinearGradient start={vec(0, water)} end={vec(0, F)} colors={['#63bbe8', '#2c84c3', '#175592']} /></Path>
        <Path path={wave} style="stroke" strokeWidth={2.6} strokeCap="round" color="rgba(240,251,255,0.95)" />
        <Path path={`M36 ${water + 1}q14 -9 28 0`} style="stroke" strokeWidth={3} strokeCap="round" color="#ffffff" />
        {[[44, 30, 3.6], [57, 22, 2.4], [51, 41, 2.4], [102, 30, 2.8], [96, 18, 2]].map(([x, y, c]) => <Circle key={x} cx={x} cy={F - y} r={c} style="stroke" strokeWidth={1.3} color="rgba(226,247,255,0.8)" />)}
        <RoundedRect x={l + 1.6} y={top + 1.6} width={r - l - 3.2} height={F - top - 3.2} r={4} style="stroke" strokeWidth={3.4} color="rgba(190,230,244,0.9)" />
        <RoundedRect x={l} y={top} width={r - l} height={F - top} r={5} style="stroke" strokeWidth={1.4} color="#3f7896" />
        <Path path={`M${l + 10} ${top + 12}V${F - 16}M${l + 16} ${top + 12}V${top + 36}`} style="stroke" strokeWidth={3} strokeCap="round" color="rgba(255,255,255,0.8)" />
      </Cast>
      <Cast><At x={50} y={32} s={1.16}><Group transform={[{ translateX: -100 }]}><Tap x={100} y={0} top={-27.6} left={0} drops={0} /></Group></At></Cast>
      <Foot x={168} w={66} />
      <Cast>
        <At x={132} y={F - 69.5} s={1.1}>
          <Path path={ice}><LinearGradient start={vec(4, 0)} end={vec(60, 64)} colors={['#ffffff', '#e2f4fc', '#a9dbf1', '#78bde0']} /></Path>
          <Path path="M10 12L24 8M10 18L16 16M52 54L58 42M44 56L58 30" style="stroke" strokeWidth={2.4} strokeCap="round" color="rgba(255,255,255,0.95)" />
          <Path path={FLAKE} transform={[{ translateX: 33 }, { translateY: 32 }, { scale: 2.1 }]} style="stroke" strokeWidth={1.6} strokeCap="round" color="#3f8fbb" />
          <Path path={ice} style="stroke" strokeWidth={1.5} color="#4b93b8" />
        </At>
      </Cast>
    </>
  );
}

function Heat() {
  const heap: [number, number, number][] = [[-50, 0, 0.95], [50, 0, 0.95], [-29, 0, 1.1], [0, 4, 1.1], [28, 1, 1.1], [-41, -15, 1], [41, -15, 1], [-17, -17, 1.15], [13, -16, 1.1], [-29, -32, 1.05], [28, -32, 1.05], [0, -34, 1.15], [-14, -49, 1], [13, -50, 1.05], [1, -63, 0.95]];
  const cx = 112, k = 1.46, y = F - 24 - 20 * k, rim = y - 16.5 * k;
  return (
    <>
      <Glow x={cx} y={F - 26} r={104} color="244,110,30" sy={0.62} />
      <Foot x={cx} w={150} />
      <Cast>
        <At x={cx} y={F - 12} s={1.7}><Stove width={96} /></At>
        <At x={cx} y={y} s={k}><Sizer /></At>
        <Group clip={path(`M0 -40H220V${rim}H${cx + 42 * k}A${42 * k} ${6.5 * k} 0 0 1 ${cx - 42 * k} ${rim}H0Z`)}>{heap.map(([a, b, s], i) => <Corn key={i} x={cx + a} y={rim - 2 + b} s={s * 1.06} r={i * 67} />)}</Group>
        <Path path={`M${cx + 42 * k} ${rim}A${42 * k} ${6.5 * k} 0 0 1 ${cx - 42 * k} ${rim}`} style="stroke" strokeWidth={4.4} strokeCap="round"><LinearGradient start={vec(cx - 62, 0)} end={vec(cx + 62, 0)} colors={['#8f4522', '#ffd9b3', '#cf7f4c', '#f4c49c', '#8f4522']} /></Path>
      </Cast>
      <Foot x={20} w={16} k={0.8} />
      <Cast k={0.6}><Corn x={20} y={F - 12} s={0.98} r={40} /></Cast>
    </>
  );
}

function Impossible() {
  const turn = useSharedValue(-10);
  const s = 1.86, half = 13 * s * Math.SQRT2;
  const cx = 90;
  return (
    <>
      <Foot x={cx} w={16} />
      <Cast>
        <At x={cx} y={F - half} s={s} r={45}><Crate /></At>
        <Group transform={[{ translateY: -half * 2 + 1 }, { translateX: cx - 3.4 }]}><Tile x={0} h={34} plain /></Group>
        <At x={cx} y={F - half * 2 - 33 - 24.2} s={1.1}><Iron turn={turn} /></At>
      </Cast>
      <Foot x={168} w={56} />
      <Glow x={186} y={F - 81} r={18} color="255,190,60" />
      <Cast><At x={168} y={F - 30} s={1.76}><Bomb /></At></Cast>
    </>
  );
}

const ice = 'M4 6Q4 2 8 2L60 0Q64 0 64 4L66 58Q66 62 62 62L5 64Q1 64 1 60Z';
/** The ball of the player. It marks where to go on. 44 by 44, and its foot is at 32. */
function Here() {
  const v = useSharedValue(1), o = useSharedValue(0), a = useSharedValue(0.5);
  return (
    <Group transform={[{ translateX: 0 }, { translateY: 32 - F }]}>
      <Foot x={19} w={20} />
      <Cast k={0.6}><Group transform={[{ translateX: 20 }, { translateY: F - 15 }]}><Ball x={o} y={o} angle={a} scale={v} /></Group></Cast>
    </Group>
  );
}

/** The red button that starts a run, as a sign. 52 by 52. */
const Play = () => (
  <Group transform={[{ translateX: 25 }, { translateY: 24 }]}>
    <Circle cx={2} cy={4} r={19} color={`rgba(${DARK},0.5)`}><BlurMask blur={3.5} style="normal" /></Circle>
    <Circle r={20}><LinearGradient start={vec(-12, -18)} end={vec(12, 18)} colors={['#fbe9b4', '#cf9f3f', '#8a6420']} /></Circle>
    <Circle r={16.6} color="#6e1c10" />
    <Circle r={16}><RadialGradient c={vec(-4, -7)} r={26} colors={['#cf4a33', '#a8321f', '#8a2415']} /></Circle>
    <Path path="M-5 -7.4Q-5 -9 -3.5 -8.1L8 -1Q9.4 0 8 1L-3.5 8.1Q-5 9 -5 7.4Z" color="#fff3dd" />
  </Group>
);

/** One long board, 1400 wide. Its top edge is at 0 and its shadow reaches below. */
function Plank() {
  const grain = (seed: number) => { let d = ''; for (let x = -20 - seed * 90; x < 1400; x += 250 + ((seed * 73 + x) % 90)) d += `M${x} ${3 + seed * 3.1}q60 ${-1.6 + seed * 0.7} 120 0t${80 + seed * 17} ${0.5 - seed * 0.3}`; return d; };
  return (
    <Group>
      <Rect x={0} y={0} width={1400} height={14}><LinearGradient start={vec(0, 0)} end={vec(0, 14)} colors={['#a06d47', '#855637', '#68402a', '#43261a']} positions={[0, 0.16, 0.6, 1]} /></Rect>
      {[0, 1, 2, 3].map((i) => <Path key={i} path={grain(i)} style="stroke" strokeWidth={0.9} strokeCap="round" color="rgba(28,13,6,0.42)" />)}
      <Rect x={0} y={0} width={1400} height={1.1} color="rgba(255,226,184,0.5)" />
      <Rect x={0} y={13.2} width={1400} height={0.8} color="rgba(20,9,3,0.6)" />
    </Group>
  );
}

const SCENES = [First, Chain, Belts, Magnets, Upside, Water, Heat, Impossible];

export default function Stills() {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', width: W * 4, backgroundColor: 'transparent' }}>
      {SCENES.map((S, i) => <View key={i} testID={`s${i + 1}`} style={{ width: W, height: H }}><Canvas style={{ width: W, height: H }}><S /></Canvas></View>)}
      <View testID="ball" style={{ width: 44, height: 44 }}><Canvas style={{ width: 44, height: 44 }}><Here /></Canvas></View>
      <View testID="play" style={{ width: 52, height: 52 }}><Canvas style={{ width: 52, height: 52 }}><Play /></Canvas></View>
      <View testID="board" style={{ width: 1000, height: 14 }}><Canvas style={{ width: 1000, height: 14 }}><Plank /></Canvas></View>
    </View>
  );
}
