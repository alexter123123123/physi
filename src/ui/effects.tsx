/** What makes a run feel alive: fire, dust, sparks, slow motion and light. All of it is drawn without the help of React. */
import { Circle, Group, Path, RadialGradient, Rect, Skia, vec } from '@shopify/react-native-skia';
import { memo, useEffect, useMemo } from 'react';
import { Easing, makeMutable, useDerivedValue, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';

import { BALL_RADIUS } from '../game/shapes';
import type { Hit, Point } from '../game/types';
import { Ball, StarShape } from './art';
import type { Layout } from './layout';
import { C } from './theme';

type Kind = 'dust' | 'spark' | 'glass';
export type Puff = Hit & { kind: Kind; /** In seconds of the run. */ born: number; power: number };

const LIFE = 0.5; // seconds a puff lasts
const MOST = 8; // puffs at once

/** Everything the effects need to know. The player of a run fills in the first four, `useRun` the rest. */
export function makeEffects() {
  return {
    /** Seconds since the drop, as shown: it slows down together with the run. */
    clock: makeMutable(0),
    /** Where the basketball was in the last moments, newest first: x and y of each. */
    tail: makeMutable<number[]>([]),
    /** From 0 to 1: how close the ball is to being fast enough to break glass. */
    heat: makeMutable(0),
    /** From 0 to 1: the last moment, when the view moves in on the basket. */
    finale: makeMutable(0),
    puffs: makeMutable<Puff[]>([]),
    squash: { amount: makeMutable(0), angle: makeMutable(0) },
    shake: makeMutable(0),
  };
}

export type Effects = ReturnType<typeof makeEffects>;

/** The hands-on side of the effects, called when something happens in a run. */
export function useEffectsControl(fx: Effects) {
  const still = useReducedMotion();
  return useMemo(() => {
    let puffs: Puff[] = []; // a copy on this side, because reading a shared value makes both sides wait
    return {
      still,
      puff(kind: Kind, hit: Hit, power: number, born: number) {
        puffs = [...puffs.filter((p) => born - p.born < LIFE), { ...hit, kind, power, born }].slice(-MOST);
        fx.puffs.value = puffs;
      },
      /** Flattens the ball against what it hit. */
      squash(hit: Hit, speed: number) {
        fx.squash.angle.value = Math.atan2(hit.ny, hit.nx);
        fx.squash.amount.value = withSequence(withTiming(Math.min(0.3, speed * 0.045), { duration: 40 }), withSpring(0, { mass: 1, damping: 11, stiffness: 420 }));
      },
      shake(power: number) {
        if (still) return;
        fx.shake.value = withSequence(withTiming(power, { duration: 0 }), withTiming(0, { duration: 340, easing: Easing.linear }));
      },
      clear() {
        puffs = [];
        fx.puffs.value = puffs;
        fx.tail.value = [];
        fx.heat.value = 0;
        fx.finale.value = withTiming(0, { duration: 260 });
      },
    };
  }, [fx, still]);
}

export type EffectsControl = ReturnType<typeof useEffectsControl>;

const ZOOM = 0.32;

/** Slides the board under the camera, shakes it, and moves in on the basket at the end. */
export function useStage(cameraY: SharedValue<number>, fx: Effects, basket: Point) {
  const { x, y } = basket;
  return useDerivedValue(() => {
    const s = fx.shake.value;
    const zoom = 1 + ZOOM * fx.finale.value;
    return [
      { translateX: x + Math.sin(s * 6) * s },
      { translateY: y - cameraY.value + Math.cos(s * 7) * s * 0.7 },
      { scale: zoom },
      { translateX: -x },
      { translateY: -y },
    ];
  });
}

/** One long flame along the way the ball came, `width` wide at the ball and pointed at the end. */
function flame(tail: number[], width: number, flicker: number, clock: number) {
  'worklet';
  const p = Skia.PathBuilder.Make();
  const n = tail.length / 2;
  if (n < 3 || Math.hypot(tail[0] - tail[2 * n - 2], tail[1] - tail[2 * n - 1]) < BALL_RADIUS) return p.detach();
  const back: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const j = Math.min(i, n - 2);
    const dx = tail[2 * j] - tail[2 * j + 2];
    const dy = tail[2 * j + 1] - tail[2 * j + 3];
    const far = Math.hypot(dx, dy) || 1;
    const share = i / (n - 1);
    const w = width * (1 - share) ** 0.75;
    const lean = Math.sin(clock * 55 - i * 1.5) * flicker * share;
    const x = tail[2 * i] - (dy / far) * lean;
    const y = tail[2 * i + 1] + (dx / far) * lean;
    if (i) p.lineTo(x - (dy / far) * w, y + (dx / far) * w);
    else p.moveTo(x - (dy / far) * w, y + (dx / far) * w);
    back.push([x + (dy / far) * w, y - (dx / far) * w]);
  }
  for (let i = n - 1; i >= 0; i--) p.lineTo(back[i][0], back[i][1]);
  return p.close().detach();
}

/** A streak behind the ball that turns into fire when the ball is fast enough to break glass. */
export const Comet = memo(function Comet({ fx, ball }: { fx: Effects; ball: Record<'x' | 'y', SharedValue<number>> }) {
  const { tail, heat, clock } = fx;
  const streak = useDerivedValue(() => flame(tail.value, 11, 0, 0));
  const outer = useDerivedValue(() => (heat.value > 0.01 ? flame(tail.value, 17, 9, clock.value) : flame([], 0, 0, 0)));
  const inner = useDerivedValue(() => (heat.value > 0.01 ? flame(tail.value.slice(0, 14), 11, 5, clock.value * 1.3) : flame([], 0, 0, 0)));
  const embers = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    const all = tail.value;
    if (heat.value > 0.3) for (let i = 4; i < all.length / 2; i += 2) {
      const t = clock.value * 9 + i;
      p.addCircle(all[2 * i] + Math.sin(t * 1.7) * 13, all[2 * i + 1] - Math.abs(Math.sin(t)) * 14, 1.1 + 1.2 * Math.abs(Math.cos(t)));
    }
    return p.detach();
  });
  const cool = useDerivedValue(() => 0.32 * (1 - heat.value));
  const glow = useDerivedValue(() => [{ translateX: ball.x.value }, { translateY: ball.y.value }]);
  return (
    <>
      <Path path={streak} color="#e0761f" opacity={cool} />
      <Group opacity={heat}>
        <Circle r={46} transform={glow}><RadialGradient c={vec(0, 0)} r={46} colors={['rgba(255,150,40,0.75)', 'rgba(255,150,40,0.25)', 'rgba(255,150,40,0)']} positions={[0, 0.55, 1]} /></Circle>
        <Path path={outer} color="#e2481a" />
        <Path path={inner} color="#ffc53f" />
        <Path path={embers} color="#e2481a" />
      </Group>
    </>
  );
});

/** Dust from wood, sparks from iron, chips from glass. */
export const Puffs = memo(function Puffs({ fx }: { fx: Effects }) {
  const { puffs, clock } = fx;
  const dust = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    if (puffs.value.length) for (const { kind, x, y, nx, ny, born, power } of puffs.value) {
      const t = (clock.value - born) / LIFE;
      if (kind !== 'dust' || t <= 0 || t >= 1) continue;
      const out = 1 - (1 - t) ** 3;
      for (let j = 0; j < 8; j++) {
        const along = (j % 2 ? 1 : -1) * (9 + j * 5) * power * out;
        const up = (3 + ((j * 7) % 5) * 3) * power * out;
        p.addCircle(x - ny * along + nx * up, y + nx * along + ny * up, (2.4 + (j % 3) * 1.3) * power * Math.sin(Math.PI * Math.sqrt(t)));
      }
    }
    return p.detach();
  });
  const rays = (of: Kind) => {
    'worklet';
    const p = Skia.PathBuilder.Make();
    if (puffs.value.length) for (const { kind, x, y, nx, ny, born, power } of puffs.value) {
      const t = clock.value - born;
      if (kind !== of || t <= 0 || t >= LIFE) continue;
      const n = of === 'glass' ? 16 : 9;
      const facing = Math.atan2(ny, nx);
      const open = of === 'glass' ? 2 * Math.PI : 2.5;
      for (let j = 0; j < n; j++) {
        const a = facing + ((j + 0.5) / n - 0.5) * open;
        const speed = (150 + ((j * 53) % 90)) * power;
        const at = (s: number) => [x + Math.cos(a) * speed * s, y + Math.sin(a) * speed * s + 330 * s * s] as const;
        const [from, to] = [at(Math.max(0, t - 0.045 * (1 - t / LIFE))), at(t)];
        p.moveTo(from[0], from[1]).lineTo(to[0], to[1]);
      }
    }
    return p.detach();
  };
  const sparks = useDerivedValue(() => rays('spark'));
  const chips = useDerivedValue(() => rays('glass'));
  return (
    <>
      <Path path={dust} color="rgba(134,100,62,0.5)" />
      <Path path={sparks} style="stroke" strokeWidth={2.4} strokeCap="round" color="#d9821a" />
      <Path path={chips} style="stroke" strokeWidth={2.4} strokeCap="round" color="#5fa3c4" />
    </>
  );
});

type OnBoard = { L: Pick<Layout, 'left' | 'top' | 'right' | 'bottom'>; cameraY: SharedValue<number> };

/** The lights go down around the basket in the last moment. */
export const Spotlight = memo(function Spotlight({ L, cameraY, finale, basket: { x, y } }: OnBoard & { finale: SharedValue<number>; basket: Point }) {
  const at = useDerivedValue(() => vec(x, y - cameraY.value - 10));
  const opacity = useDerivedValue(() => finale.value * 0.72);
  return (
    <Rect x={L.left} y={L.top} width={L.right - L.left} height={L.bottom - L.top} opacity={opacity}>
      <RadialGradient c={at} r={430} colors={['rgba(28,16,6,0)', 'rgba(28,16,6,0)', 'rgba(28,16,6,1)']} positions={[0, 0.2, 1]} />
    </Rect>
  );
});

const RAYS = (() => {
  const n = 14;
  const p = Skia.PathBuilder.Make();
  for (let i = 0; i < n; i++) {
    const [a, b] = [-0.3, 0.3].map((k) => ((i + k) / n) * 2 * Math.PI);
    p.moveTo(0, 0).lineTo(Math.cos(a) * 230, Math.sin(a) * 230).lineTo(Math.cos(b) * 230, Math.sin(b) * 230).close();
  }
  return p.detach();
})();
const SPARKS = Array.from({ length: 26 }, (_, i) => ({ a: Math.PI * (1.04 + (i / 25) * 0.92), r: 0.55 + 0.45 * Math.abs(Math.sin(i * 7.3)) }));

/** Rays of light behind the basket after a catch, but not over the shelf it stands on. `progress` goes from 0 to 1. */
export const WinRays = memo(function WinRays({ at, progress }: { at: Point; progress: SharedValue<number> }) {
  const transform = useDerivedValue(() => [
    { translateX: at.x }, { translateY: at.y - 20 }, { rotate: progress.value * 0.6 }, { scale: 0.25 + 1.1 * (1 - (1 - progress.value) ** 3) },
  ]);
  const opacity = useDerivedValue(() => (progress.value <= 0 ? 0 : (1 - progress.value) * 0.95));
  return (
    <Group clip={Skia.XYWHRect(at.x - 400, at.y - 500, 800, 533)}>
      <Group transform={transform} opacity={opacity}>
        <Path path={RAYS}><RadialGradient c={vec(0, 0)} r={230} colors={['#ffd978', 'rgba(255,205,96,0.75)', 'rgba(255,205,96,0)']} positions={[0, 0.4, 1]} /></Path>
      </Group>
    </Group>
  );
});

/** A ring and a fountain of brass. */
export const Burst = memo(function Burst({ at, progress }: { at: Point; progress: SharedValue<number> }) {
  const path = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    const t = progress.value;
    if (t <= 0 || t >= 1) return p.detach();
    const far = 170 * (1 - (1 - t) ** 3);
    for (const s of SPARKS) p.addCircle(at.x + Math.cos(s.a) * far * s.r, at.y - 34 + Math.sin(s.a) * far * s.r + 90 * t * t, 4.4 * (1 - t * t));
    return p.detach();
  });
  const r = useDerivedValue(() => 30 + 140 * (1 - (1 - progress.value) ** 3));
  const wide = useDerivedValue(() => 12 * (1 - progress.value));
  const opacity = useDerivedValue(() => (progress.value <= 0 ? 0 : 1 - progress.value));
  return (
    <>
      <Circle cx={at.x} cy={at.y - 20} r={r} style="stroke" strokeWidth={wide} color="#f6dc93" opacity={opacity} />
      <Path path={path} color="#cf9f3f" />
    </>
  );
});

type StarProps = Point & { taken: SharedValue<number> };

/** On the board until it is taken. */
export const BoardStar = memo(function BoardStar({ x, y, taken }: StarProps) {
  const transform = useDerivedValue(() => [{ translateX: x }, { translateY: y }, { scale: taken.value > 0 ? 0 : 1 }]);
  return <Group transform={transform}><StarShape size={13} /></Group>;
});

/** A taken star flies to its place in the header. */
export const FlyingStar = memo(function FlyingStar({ x, y, taken, to, cameraY }: StarProps & { to: Point; cameraY: SharedValue<number> }) {
  const transform = useDerivedValue(() => {
    const t = taken.value;
    const go = Math.max(0, (t - 0.25) / 0.75) ** 2;
    const pop = Math.min(1, t / 0.25);
    const from = y - cameraY.value;
    return [
      { translateX: x + (to.x - x) * go + Math.sin(go * Math.PI) * (x < to.x ? -26 : 26) },
      { translateY: from + (to.y - from) * go },
      { rotate: go * 2 * Math.PI },
      { scale: t <= 0 || t >= 1 ? 0 : (1 + 1.1 * Math.sin((pop * Math.PI) / 2)) * (1 - go) + 0.9 * go },
    ];
  });
  return <Group transform={transform}><StarShape size={13} /></Group>;
});

export const HeaderStar = memo(function HeaderStar({ x, y, taken }: StarProps) {
  const there = useDerivedValue(() => (taken.value >= 0.97 ? 1 : 0));
  const pop = useDerivedValue(() => withSpring(there.value, { mass: 1, damping: 9, stiffness: 300 }) as number);
  const empty = useDerivedValue(() => 1 - there.value);
  const transform = useDerivedValue(() => [{ scale: 0.4 + 0.6 * pop.value }]);
  return (
    <Group transform={[{ translateX: x }, { translateY: y }]}>
      <Group opacity={empty}><StarShape size={11} outline={C.ink} /></Group>
      <Group opacity={there} transform={transform}><StarShape size={11} /></Group>
    </Group>
  );
});

const UP = 'M0 -9L10 4H-10Z';

/** Shows where the ball is while it is above the top of the screen. */
export const SkyMarker = memo(function SkyMarker({ ball, sky, cameraY }: { ball: Record<'x' | 'y' | 'angle' | 'scale', SharedValue<number>>; sky: number; cameraY: SharedValue<number> }) {
  const above = useDerivedValue(() => sky - 26 + cameraY.value - ball.y.value);
  const opacity = useDerivedValue(() => Math.max(0, Math.min(1, above.value / 14)));
  const transform = useDerivedValue(() => [{ translateX: Math.max(26, Math.min(364, ball.x.value)) }, { translateY: sky + 34 }, { scale: Math.max(0.55, 1 - Math.max(0, above.value) / 500) }]);
  const zero = useSharedValue(0);
  const one = useSharedValue(1);
  return (
    <Group transform={transform} opacity={opacity}>
      <Circle r={24} color="rgba(243,227,196,0.94)" />
      <Circle r={24} style="stroke" strokeWidth={2} color={C.ink} />
      <Ball x={zero} y={zero} angle={ball.angle} scale={one} />
      <Path path={UP} transform={[{ translateY: -27 }]} color={C.ink} />
    </Group>
  );
});

/** A level opens like an old film: a dark screen with a hole that grows around the ball. */
export const Iris = memo(function Iris({ L, at }: { L: Pick<Layout, 'left' | 'top' | 'right' | 'bottom'>; at: Point }) {
  const still = useReducedMotion();
  const open = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    open.value = withDelay(80, withSequence(
      withTiming(0.13, { duration: 230, easing: Easing.out(Easing.back(2)) }), withDelay(90, withTiming(1, { duration: 380, easing: Easing.in(Easing.quad) })),
    ));
  }, [open]);
  const far = Math.hypot(Math.max(at.x - L.left, L.right - at.x), Math.max(at.y - L.top, L.bottom - at.y)) + 20;
  const dark = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    if (open.value < 1) p.addRect(Skia.XYWHRect(L.left - 2, L.top - 2, L.right - L.left + 4, L.bottom - L.top + 4)).addCircle(at.x, at.y, Math.max(0.1, far * open.value));
    return p.detach();
  });
  const rim = useDerivedValue(() => far * open.value);
  const opacity = useDerivedValue(() => (open.value < 1 ? 1 : 0));
  return (
    <>
      <Path path={dark} fillType="evenOdd" color="#2b1b0e" />
      <Circle cx={at.x} cy={at.y} r={rim} opacity={opacity} style="stroke" strokeWidth={7} color={C.brass[1]} />
    </>
  );
});
