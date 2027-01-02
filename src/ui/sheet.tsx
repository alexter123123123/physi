/** Draws every small thing once, when the game starts. All screens stamp their copies from this one sheet. See `sprites.tsx`. */
import { Circle, Group, LinearGradient, Oval, Path, RadialGradient, Rect, rect, RoundedRect, useTexture, vec } from '@shopify/react-native-skia';
import { createContext, use, useMemo, type ReactElement, type ReactNode } from 'react';
import { Dimensions, PixelRatio } from 'react-native';

import { BALL_RADIUS, BALLOON_RADIUS, CORN, CRATE, DOMINO, IRON_RADIUS, MARBLE_RADIUS } from '../game/shapes';
import { BOARD } from '../game/types';
import { BALL_SEAM, BarShade, FINGERS, FLAKE, RoundShade, swirls } from './art';
import { HOME_CELLS, type Cell } from './homeStamps';
import { BIG, type Sheet, type Spot } from './sprites';
import { C } from './theme';

const blob = (r: number, color: string, soft = 0.8): Cell => ({
  w: r * 2 + 4, h: r * 2 + 4,
  art: <Circle r={r}><RadialGradient c={vec(0, 0)} r={r} colors={[color, color, color.replace(/[\d.]+\)$/, '0)')]} positions={[0, soft, 1]} /></Circle>,
});
const dash = (w: number, h: number, color: string): Cell => ({ w: w + 4, h: h + 4, art: <RoundedRect x={-w / 2} y={-h / 2} width={w} height={h} r={h / 2} color={color} /> });

const M = MARBLE_RADIUS;
/** The lumps of a piece of popcorn: x, y and radius of each. */
const PUFFS = [[-5.6, -3.4, 5.9], [4.6, -5, 6.1], [6.2, 3.6, 5.6], [-1.2, 5.9, 5.9], [-6.8, 3, 4.9]] as const;

/** Each is one kind of thing around its own middle, `w` by `h` board units with some air around it. */
const CELLS: Record<string, Cell> = {
  domino: {
    w: DOMINO.width * BIG + 6, h: DOMINO.height * BIG + 6,
    art: (
      <Group transform={[{ scale: BIG }]}>
        <Rect x={-DOMINO.width / 2} y={-DOMINO.height / 2} width={DOMINO.width} height={DOMINO.height} color="#fbf4e2" />
        <Path path={`M${-DOMINO.width / 2} ${-DOMINO.height / 2}h${DOMINO.width}v${DOMINO.height}h${-DOMINO.width}ZM${-DOMINO.width / 2} 0h${DOMINO.width}`} style="stroke" strokeWidth={1.5} strokeJoin="round" color="#4a3a28" />
      </Group>
    ),
  },
  dominoShade: { w: DOMINO.width * BIG + 6, h: DOMINO.height * BIG + 6, art: <Rect x={(-DOMINO.width * BIG) / 2} y={(-DOMINO.height * BIG) / 2} width={DOMINO.width * BIG} height={DOMINO.height * BIG} color="rgba(43,36,19,0.2)" /> },
  marble: {
    w: 28, h: 28,
    art: (
      <Group>
        <RoundShade r={M} x={1.5} y={3} color="rgba(43,36,19,0.3)" />
        <Circle r={M}><RadialGradient c={vec(-2.6, -3)} r={14} colors={['#f4f8fa', '#a9b5bc', '#56636b', '#262e33']} positions={[0, 0.32, 0.72, 1]} /></Circle>
        <Circle r={M - 0.5} style="stroke" strokeWidth={1.1} color="#262e33" />
        <Circle cx={-2.8} cy={-3.2} r={1.9} color="#ffffff" />
      </Group>
    ),
  },
  ball: {
    w: BALL_RADIUS * 2 + 26, h: BALL_RADIUS * 2 + 26,
    art: <Group><RoundShade r={BALL_RADIUS} /><Circle r={BALL_RADIUS}><RadialGradient c={vec(-4, -6)} r={24} colors={C.basketball} /></Circle></Group>,
  },
  seam: { w: 34, h: 34, art: <Path path={BALL_SEAM} style="stroke" strokeWidth={1.7} color="#4a2208" /> },
  shine: { w: 26, h: 26, art: <Oval rect={rect(-9, -10, 8, 5)} color="rgba(255,255,255,0.5)" /> },
  iron: {
    w: IRON_RADIUS * 2 + 26, h: IRON_RADIUS * 2 + 26,
    art: <Group><RoundShade r={IRON_RADIUS} /><Circle r={IRON_RADIUS}><RadialGradient c={vec(-6, -8)} r={36} colors={C.bowling} /></Circle></Group>,
  },
  holes: {
    w: 46, h: 46,
    art: (
      <Group>
        <Path path={swirls} style="stroke" strokeWidth={2.2} strokeCap="round" color="rgba(168,196,245,0.32)" />
        {FINGERS.map(([x, y, r]) => <Group key={x}><Circle cx={x} cy={y + 0.9} r={r} color="rgba(190,210,250,0.5)" /><Circle cx={x} cy={y} r={r} color="#070b1c" /></Group>)}
      </Group>
    ),
  },
  ironShine: { w: 36, h: 36, art: <Oval rect={rect(-14, -16, 11, 7)} color="rgba(255,255,255,0.6)" /> },
  streak: blob(12, 'rgba(224,118,31,0.13)', 0.5),
  glow: blob(46, 'rgba(255,150,40,0.5)', 0.1),
  flame: blob(17, 'rgba(226,72,26,1)', 0.86),
  fire: blob(11, 'rgba(255,197,63,1)', 0.8),
  drop: blob(13, 'rgba(255,255,255,1)', 0.05),
  grain: {
    w: 14, h: 14,
    art: (
      <Group>
        <Path path="M0 -5.2C3.4 -3.2 4.9 -.4 4.2 2C3.5 4.4 -3.5 4.4 -4.2 2C-4.9 -.4 -3.4 -3.2 0 -5.2Z"><LinearGradient start={vec(0, -5)} end={vec(0, 4)} colors={['#f9cf58', '#dd9620']} /></Path>
        <Path path="M0 -5.2C3.4 -3.2 4.9 -.4 4.2 2C3.5 4.4 -3.5 4.4 -4.2 2C-4.9 -.4 -3.4 -3.2 0 -5.2Z" style="stroke" strokeWidth={0.9} color="#8f5a10" />
        <Path path="M-1.8 -1.6Q-2.6 -.2 -2 1.2" style="stroke" strokeWidth={1.1} strokeCap="round" color="rgba(255,255,255,0.8)" />
      </Group>
    ),
  },
  popcorn: {
    w: CORN.big * 2 + 10, h: CORN.big * 2 + 10,
    art: (
      <Group>
        {PUFFS.map(([x, y, r]) => <Circle key={x} cx={x} cy={y} r={r + 0.9} color="#b99557" />)}
        {PUFFS.map(([x, y, r]) => <Circle key={x} cx={x} cy={y} r={r}><RadialGradient c={vec(x - r * 0.3, y - r * 0.4)} r={r * 1.5} colors={['#fffdf4', '#fbeecb', '#ecd193']} /></Circle>)}
        <Path path="M-3 1.5Q0 -2.5 3.2 1.2Q.6 4.6 -3 1.5Z" color="#d99a2e" />
        <Path path="M-6 -4.5Q-3.5 -7 -1.5 -5.4M4 -5Q6.6 -5.4 7.4 -2.8" style="stroke" strokeWidth={1.1} strokeCap="round" color="rgba(150,112,48,0.55)" />
      </Group>
    ),
  },
  flake: { w: 22, h: 22, art: <Group><Path path={FLAKE} style="stroke" strokeWidth={3.6} strokeCap="round" color="rgba(58,120,160,0.55)" /><Path path={FLAKE} style="stroke" strokeWidth={2} strokeCap="round" color="#f4fcff" /></Group> },
  smoke: blob(20, 'rgba(92,78,66,0.62)', 0.35),
  arrow: { w: 26, h: 34, art: <Path path="M0 -14L10 -2H4V13H-4V-2H-10Z" color="rgba(111,74,156,0.62)" /> },
  crate: {
    w: CRATE + 12, h: CRATE + 14,
    art: (
      <Group>
        <BarShade x={-CRATE / 2} y={-CRATE / 2} w={CRATE} h={CRATE} />
        <RoundedRect x={-CRATE / 2} y={-CRATE / 2} width={CRATE} height={CRATE} r={2}>
          <LinearGradient start={vec(0, -CRATE / 2)} end={vec(0, CRATE / 2)} colors={['#d9a866', '#b67f42']} />
        </RoundedRect>
        <Path path="M-8 -8L8 8" style="stroke" strokeWidth={5} color="#8a5a30" />
        <Path path="M-10.5 -10.5H10.5V10.5H-10.5Z" style="stroke" strokeWidth={4} color="#a06c38" />
        <Path path="M-13 -13H13V13H-13ZM-8 -8H8V8H-8Z" style="stroke" strokeWidth={1.1} color="#5a3618" />
      </Group>
    ),
  },
  balloon: {
    w: BALLOON_RADIUS * 2 + 14, h: BALLOON_RADIUS * 2 + 14,
    art: <Group><Circle r={BALLOON_RADIUS}><RadialGradient c={vec(-7, -8)} r={34} colors={C.balloon} /></Circle><Oval rect={rect(-13, -15, 10, 7)} color="rgba(255,255,255,0.6)" /></Group>,
  },
  dust: blob(5, 'rgba(134,100,62,0.5)', 0.6),
  spark: dash(13, 2.4, '#d9821a'),
  chip: dash(13, 2.4, '#5fa3c4'),
  brass: { w: 14, h: 14, art: <Circle r={5}><LinearGradient start={vec(0, -5)} end={vec(0, 5)} colors={C.brass} /></Circle> },
  mint: { w: 14, h: 14, art: <Circle r={5}><LinearGradient start={vec(0, -5)} end={vec(0, 5)} colors={C.funnel} /></Circle> },
  ridge: dash(4.5, 4, '#a3958a'),
  air0: dash(13, 2, 'rgba(47,111,150,0.75)'),
  air1: dash(13, 2, 'rgba(47,111,150,0.5)'),
  air2: dash(13, 2, 'rgba(47,111,150,0.3)'),
  air3: dash(13, 2, 'rgba(47,111,150,0.16)'),
  ...HOME_CELLS,
};

const WIDE = 1440; // pixels. The widest thing is a beam of 320 units

const { spots: SPOTS, density: DENSITY, size: SIZE, art: ART } = (() => {
  const { width, height } = Dimensions.get('window');
  const density = Math.min(PixelRatio.get(), 3) * Math.min(2.1, Math.max(1, Math.min(width, height) / BOARD.width));
  const spots: Record<string, Spot> = {};
  const all: ReactElement[] = [];
  let [x, y, row] = [0, 0, 0];
  // The tallest first, so that the rows are full.
  for (const [name, cell] of Object.entries(CELLS).sort((a, b) => b[1].h - a[1].h)) {
    const [w, h] = [Math.ceil(cell.w * density) + 2, Math.ceil(cell.h * density) + 2];
    if (x + w > WIDE) { x = 0; y += row; row = 0; }
    spots[name] = { x, y, w, h };
    all.push(<Group key={name} transform={[{ translateX: x + w / 2 }, { translateY: y + h / 2 }, { scale: density }]}>{cell.art}</Group>);
    x += w;
    row = Math.max(row, h);
  }
  return { spots, density, size: { width: WIDE, height: y + row }, art: <Group>{all}</Group> };
})();

const Context = createContext<Sheet | null>(null);

export function SheetProvider({ children }: { children: ReactNode }) {
  const image = useTexture(ART, SIZE);
  return <Context value={useMemo(() => ({ image, spots: SPOTS, density: DENSITY }), [image])}>{children}</Context>;
}

export const useSheet = () => use(Context)!;
