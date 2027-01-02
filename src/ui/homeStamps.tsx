/** What the home screen stamps, next to what the levels use: everything loose without its shadow, and the shadows by themselves, because there they move. */
import { Circle, Group, LinearGradient, Oval, Path, RadialGradient, rect, RoundedRect, vec } from '@shopify/react-native-skia';
import type { ReactElement } from 'react';

import { BALL_RADIUS, BALLOON_RADIUS, CRATE, IRON_RADIUS, SEESAW } from '../game/shapes';
import { BEAD, BLOCK, DECK, LETTERS, TILE } from '../game/toy';
import { Metal, path, Screw } from './art';
import { C } from './theme';

export type Cell = { w: number; h: number; art: ReactElement };

/** Balls of rubber next to the basketball: light, colour and dark of each, and its stripe. */
const RUBBER = [['#9bd0f2', '#2f7fb8', '#17466e', '#f4ead2'], ['#ffe08a', '#e0a526', '#8f5f0c', '#fff6df'], ['#b6dfa0', '#4f9440', '#26521e', '#f4ead2'], ['#f3957c', '#c03a24', '#6f190d', '#f8ecd4']];
/** From the first domino to the last. */
const ROW = [['#e0654b', '#b03a22'], ['#f0934a', '#cc6418'], ['#f6c65a', '#d3982a'], ['#a9cf82', '#6d9f48'], ['#7cc4c0', '#3d8f8c'], ['#86b5e0', '#3d74ad'], ['#b79bd6', '#77529f']];
const SILK = [['#ffb59c', '#d6492f', '#8c1f0f'], ['#ffe49a', '#e5a928', '#94630d'], ['#bfe6a9', '#58a047', '#2a5c20'], ['#a9dbf7', '#3c8fc9', '#1d5a86'], ['#d5bdee', '#8459b4', '#4b2c70']];

/** Length of a piece of cord. Longer ones are laid end to end. */
export const CORD = 26;
/** How far below the ceiling the plumb bob's tip hangs. */
export const BOB = 72;

const SHADE = 'rgba(43,36,19,0.34)';
const CLEAR = 'rgba(43,36,19,0)';
const roundShade = (r: number): Cell => ({
  w: 2 * r + 12, h: 2 * r + 12,
  art: <Circle r={r + 4}><RadialGradient c={vec(0, 0)} r={r + 4} colors={[SHADE, SHADE, CLEAR]} positions={[0, (r - 5) / (r + 4), 1]} /></Circle>,
});
const boxShade = (w: number, h: number, r = 3): Cell => ({
  w: w + 12, h: h + 12,
  art: <Group>{[-1.5, 1, 3.5].map((m) => <RoundedRect key={m} x={-w / 2 - m} y={-h / 2 - m} width={w + 2 * m} height={h + 2 * m} r={r + m + 1.5} color="rgba(43,36,19,0.12)" />)}</Group>,
});
const round = (r: number, colors: readonly string[]): ReactElement => <Circle r={r}><RadialGradient c={vec(-r * 0.27, -r * 0.4)} r={r * 1.6} colors={[...colors]} /></Circle>;

/** A board with its grain, as wide as it likes. */
function Board({ w, h, light = false }: { w: number; h: number; light?: boolean }) {
  return (
    <Group>
      <RoundedRect x={-w / 2} y={-h / 2} width={w} height={h} r={2.5}>
        <LinearGradient start={vec(0, -h / 2)} end={vec(0, h / 2)} colors={light ? ['#dcab6a', '#b57d41', '#8d5a2b'] : C.walnut} />
      </RoundedRect>
      <Path
        path={`M${-w / 2 + 6} ${-h * 0.14}Q0 ${-h * 0.34} ${w / 2 - 6} ${-h * 0.1}M${-w / 2 + 12} ${h * 0.24}Q0 ${h * 0.05} ${w / 2 - 16} ${h * 0.28}`}
        style="stroke" strokeWidth={1} color={light ? 'rgba(96,54,20,0.45)' : 'rgba(28,13,6,0.5)'}
      />
      <RoundedRect x={-w / 2 + 1} y={-h / 2 + 0.6} width={w - 2} height={1.2} r={0.6} color="rgba(255,236,200,0.28)" />
    </Group>
  );
}

const see = (k: 1 | -1): Cell => {
  const { arm, thickness: t, cup } = SEESAW;
  return {
    w: arm * 2 + 8, h: 2 * (t / 2 + cup.height) + 6,
    art: (
      <Group>
        {[arm - 3, arm - cup.width].map((end) => <RoundedRect key={end} x={k * end - 3} y={-t / 2 - cup.height} width={6} height={cup.height + 2} r={2} color="#8f5a2b" />)}
        <Board w={arm * 2} h={t} />
      </Group>
    ),
  };
};

export const BEAM = { width: 316, height: 12 } as const;
export const DOOR = 124;

/** The letters of the title font, 52 high around their own middle. */
const GLYPHS: Record<(typeof LETTERS)[number], string> = {
  P: 'M21.8-9Q21.8-.2 16 4.2Q10.2 8.6 2.5 8.6L-5.5 8.6L-5.5 16.9L2.5 16.9L2.5 26L-21.8 26L-21.8 16.9L-16.2 16.9L-16.2-16.9L-21.8-16.9L-21.8-26L2-26Q11.7-26 16.8-21.4Q21.8-16.9 21.8-9ZM10.3-8.9Q10.3-12.7 8.2-14.8Q6-16.9 .7-16.9L-5.5-16.9L-5.5-.5L.5-.5Q6-.5 8.2-2.8Q10.3-5.1 10.3-8.9Z',
  H: 'M27.3 16.9L27.3 26L5.4 26L5.4 16.9L11 16.9L11 4.2L-11 4.2L-11 16.9L-5.4 16.9L-5.4 26L-27.3 26L-27.3 16.9L-21.7 16.9L-21.7-16.9L-27.3-16.9L-27.3-26L-5.4-26L-5.4-16.9L-11-16.9L-11-4.9L11-4.9L11-16.9L5.4-16.9L5.4-26L27.3-26L27.3-16.9L21.7-16.9L21.7 16.9Z',
  Y: 'M25.3-26L25.3-16.9L20.8-16.9L5.7 5.7L5.7 16.9L14.2 16.9L14.2 26L-13 26L-13 16.9L-5 16.9L-5 5.6L-20.6-16.9L-25.3-16.9L-25.3-26L-3.8-26L-3.8-16.9L-8.1-16.9L.6-3.8L1.1-3.8L9.8-16.9L4.8-16.9L4.8-26Z',
  S: 'M19.6 10.2Q19.6 18.3 14.2 22.6Q8.7 26.8-.8 26.8Q-6.1 26.8-11.3 25.4Q-16.6 24.1-19.6 21.4L-18 8.5L-9.4 9.3L-9.5 15.6Q-6.8 17-4.9 17.3Q-3 17.6-1.6 17.6Q2.6 17.6 5.4 16.5Q8.1 15.4 8.1 11.5Q8.1 7.2 4.9 5.7Q1.7 4.2-2.6 3.4Q-6.4 2.8-10.2 1.6Q-14 .3-16.6-2.5Q-19.1-5.4-19.1-11Q-19.1-19.7-13.2-23.2Q-7.3-26.8-.2-26.8Q4.9-26.8 9.5-25.2Q14.2-23.7 16.6-21L17.1-9.8L8.6-9L7.8-15Q5.8-16.4 3.8-16.9Q1.8-17.4-.2-17.4Q-3.4-17.4-5.5-16.2Q-7.6-15.1-7.6-12.3Q-7.6-9-4.9-7.8Q-2.2-6.5 1.4-5.7Q4.6-5 8.8-3.9Q13.1-2.7 16.4 .4Q19.6 3.6 19.6 10.2Z',
  I: 'M11 16.9L11 26L-11 26L-11 16.9L-5.4 16.9L-5.4-16.9L-11-16.9L-11-26L11-26L11-16.9L5.4-16.9L5.4 16.9Z',
};
const shapes = LETTERS.map((l) => path(GLYPHS[l]));
const GRAIN = 'M-22 -18Q-6 -22 22 -17M-23 19Q2 15 23 20M-23 2Q-19 0 -15 2';

function Block({ letter }: { letter: number }) {
  const h = BLOCK / 2;
  return (
    <Group>
      <RoundedRect x={-h} y={-h} width={BLOCK} height={BLOCK} r={4.5} color="#3a2015" />
      <RoundedRect x={-h + 1.5} y={-h + 1.5} width={BLOCK - 3} height={BLOCK - 3} r={3.5}>
        <LinearGradient start={vec(0, -h)} end={vec(0, h)} colors={['#96623f', '#734729', '#4b2b1c']} />
      </RoundedRect>
      <Path path={GRAIN} style="stroke" strokeWidth={1.1} strokeCap="round" color="rgba(28,13,6,0.4)" />
      <RoundedRect x={-h + 5} y={-h + 5} width={BLOCK - 10} height={BLOCK - 10} r={3} style="stroke" strokeWidth={1.2} color="rgba(246,220,147,0.42)" />
      <Path path={shapes[letter]} transform={[{ translateY: 1.8 }, { scale: 0.72 }]} color="rgba(28,13,6,0.6)" />
      <Path path={shapes[letter]} transform={[{ scale: 0.72 }]} color="#fbecc9" />
    </Group>
  );
}

const BR = BALLOON_RADIUS;
const numbered = (name: string, n: number, make: (i: number) => Cell) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`${name}${i}`, make(i)]));

export const HOME_CELLS: Record<string, Cell> = {
  shBlock: boxShade(BLOCK, BLOCK, 4), shTile: boxShade(TILE.width, TILE.height, 2), shCrate: boxShade(CRATE, CRATE, 2), shDeck: boxShade(288, DECK), shSee: boxShade(SEESAW.arm * 2, SEESAW.thickness),
  shBeam: boxShade(BEAM.width, BEAM.height), shDoor: boxShade(DOOR, 10), shBall: roundShade(BALL_RADIUS), shIron: roundShade(IRON_RADIUS), shBead: roundShade(BEAD), shBalloon: roundShade(BR),
  ...numbered('letter', LETTERS.length, (i) => ({ w: BLOCK + 2, h: BLOCK + 2, art: <Block letter={i} /> })),
  hball: { w: 32, h: 32, art: round(BALL_RADIUS, C.basketball) },
  ...numbered('rubber', RUBBER.length, (i) => ({ w: 32, h: 32, art: round(BALL_RADIUS, RUBBER[i].slice(0, 3)) })),
  ...numbered('stripe', RUBBER.length, (i) => ({
    w: 32, h: 32,
    art: (
      <Group>
        <Path path="M-14.2 -4.6Q0 -9.4 14.2 -4.6Q15.4 0 14.2 4.6Q0 -0.4 -14.2 4.6Q-15.4 0 -14.2 -4.6Z" color={RUBBER[i][3]} opacity={0.92} />
        <Circle cx={0} cy={9.4} r={2.1} color={RUBBER[i][3]} opacity={0.92} />
      </Group>
    ),
  })),
  hiron: { w: 46, h: 46, art: <Circle r={IRON_RADIUS}><RadialGradient c={vec(-6, -8)} r={36} colors={C.bowling} /></Circle> },
  bead: {
    w: 18, h: 18,
    art: (
      <Group>
        <Circle r={BEAD}><RadialGradient c={vec(-2.4, -3)} r={13} colors={['#fff3c4', '#eebb45', '#b27a17', '#6e4708']} positions={[0, 0.35, 0.75, 1]} /></Circle>
        <Circle cx={-2.6} cy={-3.1} r={1.6} color="#fffdf2" />
      </Group>
    ),
  },
  ...numbered('tile', ROW.length, (i) => ({
    w: TILE.width + 2, h: TILE.height + 2,
    art: (
      <Group>
        <RoundedRect x={-TILE.width / 2} y={-TILE.height / 2} width={TILE.width} height={TILE.height} r={2.5}><LinearGradient start={vec(0, -TILE.height / 2)} end={vec(0, TILE.height / 2)} colors={ROW[i]} /></RoundedRect>
        <RoundedRect x={-TILE.width / 2 + 1.6} y={-TILE.height / 2 + 2} width={1.8} height={TILE.height - 4} r={0.9} color="rgba(255,255,255,0.38)" />
        {[-8, 0, 8].map((y) => <Circle key={y} cx={0.9} cy={y} r={1.5} color="rgba(40,22,8,0.45)" />)}
      </Group>
    ),
  })),
  hcrate: {
    w: CRATE + 2, h: CRATE + 2,
    art: (
      <Group>
        <RoundedRect x={-CRATE / 2} y={-CRATE / 2} width={CRATE} height={CRATE} r={2}><LinearGradient start={vec(0, -CRATE / 2)} end={vec(0, CRATE / 2)} colors={['#e0b16f', '#ba8446']} /></RoundedRect>
        <Path path="M-8 -8L8 8" style="stroke" strokeWidth={5} color="#8f5f33" />
        <Path path="M-10.5 -10.5H10.5V10.5H-10.5Z" style="stroke" strokeWidth={4} color="#a8743e" />
        <Path path="M-12.5 -12.5H12.5V12.5H-12.5ZM-8 -8H8V8H-8Z" style="stroke" strokeWidth={1} color="#5f3a1b" />
      </Group>
    ),
  },
  ...numbered('silk', SILK.length, (i) => ({
    w: BR * 2 + 4, h: BR * 2 + 20,
    art: (
      <Group>
        <Path path={`M0 ${BR - 2}L5 ${BR + 6}H-5Z`} color={SILK[i][2]} />
        <Path path={`M0 ${-BR}C${BR * 0.62} ${-BR} ${BR} ${-BR * 0.5} ${BR} ${-1}C${BR} ${BR * 0.58} ${BR * 0.42} ${BR} 0 ${BR + 1}C${-BR * 0.42} ${BR} ${-BR} ${BR * 0.58} ${-BR} ${-1}C${-BR} ${-BR * 0.5} ${-BR * 0.62} ${-BR} 0 ${-BR}Z`}>
          <RadialGradient c={vec(-7, -9)} r={36} colors={SILK[i]} />
        </Path>
        <Oval rect={rect(-14, -15, 8, 12)} color="rgba(255,255,255,0.55)" />
      </Group>
    ),
  })),
  deck: {
    w: 290, h: DECK + 2,
    art: <Group><Board w={288} h={DECK} light />{[-1, 1].map((k) => <Metal key={k} x={k * 138 - 6} y={-DECK / 2} w={12} h={DECK} r={2} />)}</Group>,
  },
  seeR: see(1), seeL: see(-1),
  beam: {
    w: BEAM.width + 4, h: BEAM.height + 16,
    art: <Group>{[-1, 1].map((k) => <RoundedRect key={k} x={k * (BEAM.width / 2 - 4) - 4} y={-BEAM.height / 2} width={8} height={BEAM.height + 6} r={2} color="#8f5a2b" />)}<Board w={BEAM.width} h={BEAM.height} /></Group>,
  },
  door: {
    w: DOOR + 2, h: 12,
    art: <Group><Board w={DOOR} h={10} light />{[-0.32, 0.32].map((k) => <Metal key={k} x={k * DOOR - 4} y={-5} w={8} h={10} r={1} />)}</Group>,
  },
  hinge: {
    w: 24, h: 24,
    art: <Group><Circle r={10}><LinearGradient start={vec(0, -10)} end={vec(0, 10)} colors={C.brass} /></Circle><Circle r={9.4} style="stroke" strokeWidth={1.1} color="#6b4a12" /><Screw x={0} /></Group>,
  },
  screw: { w: 12, h: 12, art: <Screw x={0} /> },
  /** A little brass bolt that holds something until the show begins. It points up. */
  bolt: {
    w: 12, h: 26,
    art: (
      <Group>
        <RoundedRect x={-2.6} y={-11} width={5.2} height={16} r={2.6}><LinearGradient start={vec(-2.6, 0)} end={vec(2.6, 0)} colors={C.brass} /></RoundedRect>
        <Circle cy={6} r={4.6}><LinearGradient start={vec(0, 1.5)} end={vec(0, 10.5)} colors={C.brass} /></Circle>
        <Circle cy={6} r={4.4} style="stroke" strokeWidth={0.9} color="#6b4a12" />
      </Group>
    ),
  },
  cord: {
    w: CORD + 2, h: 5,
    art: (
      <Group>
        <RoundedRect x={-CORD / 2} y={-1.3} width={CORD} height={2.6} r={1.3} color="#8a6a3c" />
        <RoundedRect x={-CORD / 2 + 0.6} y={-1} width={CORD - 1.2} height={0.9} r={0.45} color="rgba(255,238,200,0.5)" />
      </Group>
    ),
  },
  shBob: { w: 30, h: BOB + 8, art: <Group transform={[{ translateY: -BOB / 2 }]}><RoundedRect x={-1} y={0} width={2} height={BOB - 24} r={1} color="rgba(43,36,19,0.2)" /><Path path={`M-8 ${BOB - 24}H8L1 ${BOB}H-1Z`} color="rgba(43,36,19,0.24)" /></Group> },
  /** The plumb bob on its cord, around the middle between the ceiling and its tip. */
  bob: {
    w: 30, h: BOB + 8,
    art: (
      <Group transform={[{ translateY: -BOB / 2 }]}>
        <RoundedRect x={-0.9} y={0} width={1.8} height={BOB - 28} r={0.9} color="#6d5430" />
        <RoundedRect x={-3.5} y={BOB - 32} width={7} height={6} r={2}><LinearGradient start={vec(-3.5, 0)} end={vec(3.5, 0)} colors={['#fbe6a6', '#cf9f3f', '#7d5a1c']} /></RoundedRect>
        <Path path={`M-8.5 ${BOB - 25}Q-8.5 ${BOB - 27} -6 ${BOB - 27}H6Q8.5 ${BOB - 27} 8.5 ${BOB - 25}Q7.5 ${BOB - 14} 0.8 ${BOB}H-0.8Q-7.5 ${BOB - 14} -8.5 ${BOB - 25}Z`}>
          <LinearGradient start={vec(-8.5, 0)} end={vec(8.5, 0)} colors={['#a9792a', '#fbe6a6', '#d9a947', '#7d5a1c']} positions={[0, 0.3, 0.6, 1]} />
        </Path>
      </Group>
    ),
  },
};
