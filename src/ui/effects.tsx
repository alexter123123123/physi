/** What makes a run feel alive: fire, dust and sparks. All of it is stamped from ready-made pictures, without the help of React. */
import { Circle, Group, Path } from '@shopify/react-native-skia';
import { memo, useCallback, useEffect, useMemo } from 'react';
import { Easing, makeMutable, useDerivedValue, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';

import { BALL_RADIUS } from '../game/shapes';
import type { Hit, Point } from '../game/types';
import { Ball, StarShape } from './art';
import type { Layout } from './layout';
import { Sprites, type Put, type Sheet } from './sprites';
import { C } from './theme';

type Kind = 'dust' | 'spark' | 'glass' | 'twin' | 'blast' | 'flip' | 'frost' | 'grow' | 'shrink';
export type Puff = Hit & { kind: Kind; /** In seconds of the run. */ born: number; power: number };

const LIFE = 0.5; // seconds a puff lasts
const LONG = 0.95; // the same for a blast and for gravity turning over
const MOST = 6; // puffs at once
export const TAIL = 11; // places behind the ball that are remembered

/** Everything the effects need to know. The player of a run fills in the first three, `useRun` the rest. */
export function makeEffects() {
  return {
    /** Seconds since the drop, as shown. */
    clock: makeMutable(0),
    /** Where the basketball was in the last moments, newest first: x and y of each. */
    tail: makeMutable<number[]>([]),
    /** From 0 to 1: how close the ball is to being fast enough to break glass. */
    heat: makeMutable(0),
    puffs: makeMutable<Puff[]>([]),
    /** Shakes the board after a blast, from 1 down to 0. */
    jolt: makeMutable(0),
    squash: { amount: makeMutable(0), angle: makeMutable(0) },
  };
}

export type Effects = ReturnType<typeof makeEffects>;

/** Adds a puff and forgets the old ones. */
export function addPuff(puffs: readonly Puff[], puff: Puff): Puff[] {
  'worklet';
  return [...puffs.filter((p) => puff.born - p.born < LONG), puff].slice(-MOST);
}

/** The hands-on side of the effects, called when something happens in a run. */
export function useEffectsControl(fx: Effects) {
  const still = useReducedMotion();
  return useMemo(() => {
    let puffs: Puff[] = []; // a copy on this side, because reading a shared value makes both sides wait
    return {
      puff(kind: Kind, hit: Hit, power: number, born: number) {
        puffs = addPuff(puffs, { ...hit, kind, power, born });
        fx.puffs.value = puffs;
      },
      /** Flattens the ball against what it hit. */
      squash(hit: Hit, speed: number) {
        fx.squash.angle.value = Math.atan2(hit.ny, hit.nx);
        fx.squash.amount.value = withSequence(withTiming(Math.min(0.3, speed * 0.045), { duration: 40 }), withSpring(0, { mass: 1, damping: 11, stiffness: 420 }));
      },
      shake() {
        if (!still) fx.jolt.value = withSequence(withTiming(1, { duration: 0 }), withTiming(0, { duration: 420, easing: Easing.linear }));
      },
      clear() {
        puffs = [];
        fx.puffs.value = puffs;
        fx.tail.value = [];
        fx.heat.value = 0;
      },
    };
  }, [fx, still]);
}

/** A streak behind the ball that turns into fire when the ball is fast enough to break glass. */
export const Comet = memo(function Comet({ sheet, fx }: { sheet: Sheet; fx: Effects }) {
  const { tail, heat, clock } = fx;
  const draw = useCallback((put: Put) => {
    'worklet';
    const all = tail.value;
    const n = all.length / 2;
    const now = clock.value;
    if (n < 3 || Math.hypot(all[0] - all[2 * n - 2], all[1] - all[2 * n - 1]) < BALL_RADIUS) return;
    const hot = heat.value;
    const steps = (n - 1) * 2; // a copy at each place and one halfway to the next
    const lay = (kind: string, until: number, size: number, flicker: number) => {
      for (let i = until; i > 0; i--) {
        const a = Math.floor(i / 2);
        const b = Math.ceil(i / 2);
        const share = i / until;
        const lean = Math.sin(now * 55 - i * 0.8) * flicker * share;
        put(kind, (all[2 * a] + all[2 * b]) / 2 + lean, (all[2 * a + 1] + all[2 * b + 1]) / 2 + Math.cos(now * 47 - i) * flicker * share * 0.5, 0, size * (1 - share) ** 0.7);
      }
    };
    if (hot < 0.95) lay('streak', steps, 1 - hot * 0.6, 0);
    if (hot < 0.05) return;
    put('glow', all[0], all[1], 0, hot);
    lay('flame', steps, hot, 8);
    lay('fire', Math.floor(steps * 0.55), hot, 4);
    for (let i = 3; i < n; i += 2) {
      const t = now * 9 + i;
      put('flame', all[2 * i] + Math.sin(t * 1.7) * 15, all[2 * i + 1] - Math.abs(Math.sin(t)) * 14, 0, hot * (0.07 + 0.08 * Math.abs(Math.cos(t))));
    }
  }, [clock, heat, tail]);
  return <Sprites sheet={sheet} most={TAIL * 6} draw={draw} />;
});

const BRASS = Array.from({ length: 20 }, (_, i) => ({ a: Math.PI * (1.04 + (i / 19) * 0.92), r: 0.55 + 0.45 * Math.abs(Math.sin(i * 7.3)) }));

/** Dust from wood, sparks from iron, chips from glass, and a fountain of brass from the basket. `burst` goes from 0 to 1 after a catch. */
export const Puffs = memo(function Puffs({ sheet, fx, basket, burst }: { sheet: Sheet; fx: Effects; basket: Point; burst: SharedValue<number> }) {
  const { puffs, clock } = fx;
  const draw = useCallback((put: Put) => {
    'worklet';
    const now = clock.value;
    for (const { kind, x, y, nx, ny, born, power } of puffs.value) {
      const t = (now - born) / (kind === 'blast' || kind === 'flip' || kind === 'frost' ? LONG : LIFE);
      if (t <= 0 || t >= 1) continue;
      if (kind === 'blast') {
        const out = 1 - (1 - t) ** 4;
        if (t < 0.3) put('glow', x, y, 0, 3.2 * (1 - t / 0.3));
        for (let j = 0; j < 11; j++) {
          const a = j * 2.4;
          const far = (18 + ((j * 37) % 52)) * out;
          put('smoke', x + Math.cos(a) * far, y + Math.sin(a) * far - 34 * t * t, a, (1 + (j % 3) * 0.45) * Math.sin(Math.PI * Math.min(1, t * 1.15) ** 0.45));
        }
        if (t < 0.5) for (let j = 0; j < 9; j++) {
          const a = j * 0.7 + 0.3;
          const far = (12 + ((j * 29) % 40)) * out;
          put(j % 2 ? 'flame' : 'fire', x + Math.cos(a) * far, y + Math.sin(a) * far, 0, 2 * (1 - t * 2) ** 0.7);
        }
        const s = t * LONG;
        for (let j = 0; j < 12; j++) {
          const a = (j / 12) * 2 * Math.PI + 0.2;
          const speed = 260 + ((j * 67) % 180);
          put('spark', x + Math.cos(a) * speed * s, y + Math.sin(a) * speed * s + 300 * s * s, a, 1.2 * (1 - t));
        }
        continue;
      }
      if (kind === 'flip') {
        // Arrows rush past, the way everything falls from now on.
        for (let j = 0; j < 24; j++) {
          const from = ((j * 0.27) % 1) * 0.35;
          const go = Math.max(0, Math.min(1, (t - from) / 0.65));
          put('arrow', 24 + ((j * 131) % 347), y + ny * (go * 760 - 380), ny < 0 ? 0 : Math.PI, 1.5 * Math.sin(Math.PI * go));
        }
        continue;
      }
      if (kind === 'frost') {
        // Snowflakes all over the view, out from the button.
        const out = 1 - (1 - t) ** 2;
        for (let j = 0; j < 26; j++) {
          const a = j * 2.4;
          const far = (30 + ((j * 83) % 260)) * out;
          put('flake', x + Math.cos(a) * far, y + Math.sin(a) * far + 26 * t * t, a + t * (j % 2 ? 1.6 : -1.6), (0.7 + (j % 3) * 0.35) * Math.sin(Math.PI * t ** 0.6));
        }
        continue;
      }
      if (kind === 'grow' || kind === 'shrink') {
        // Dots that fly apart, or come together.
        const far = kind === 'grow' ? 14 + 30 * Math.sqrt(t) : 44 - 34 * Math.sqrt(t);
        for (let j = 0; j < 9; j++) {
          const a = (j / 9) * 2 * Math.PI + 0.3;
          put('mint', x + Math.cos(a) * far, y + Math.sin(a) * far, 0, 0.9 * (1 - t));
        }
        continue;
      }
      if (kind === 'twin') {
        for (let j = 0; j < 6; j++) {
          const a = (j / 6) * 2 * Math.PI;
          put('brass', x + Math.cos(a) * 26 * Math.sqrt(t), y + Math.sin(a) * 26 * Math.sqrt(t), 0, 0.7 * (1 - t));
        }
        continue;
      }
      if (kind === 'dust') {
        const out = 1 - (1 - t) ** 3;
        const size = power * Math.sin(Math.PI * Math.sqrt(t));
        for (let j = 0; j < 7; j++) {
          const along = (j % 2 ? 1 : -1) * (9 + j * 5) * power * out;
          const up = (3 + ((j * 7) % 5) * 3) * power * out;
          put('dust', x - ny * along + nx * up, y + nx * along + ny * up, 0, (0.5 + (j % 3) * 0.3) * size);
        }
        continue;
      }
      const glass = kind === 'glass';
      const n = glass ? 14 : 8;
      const facing = Math.atan2(ny, nx);
      const s = t * LIFE;
      for (let j = 0; j < n; j++) {
        const a = facing + ((j + 0.5) / n - 0.5) * (glass ? 2 * Math.PI : 2.5);
        const speed = (150 + ((j * 53) % 90)) * power;
        const [vx, vy] = [Math.cos(a) * speed, Math.sin(a) * speed];
        put(glass ? 'chip' : 'spark', x + vx * s, y + vy * s + 330 * s * s, Math.atan2(vy + 660 * s, vx), 1 - t);
      }
    }
    const b = burst.value;
    if (b <= 0 || b >= 1) return;
    const far = 170 * (1 - (1 - b) ** 3);
    for (const p of BRASS) put('brass', basket.x + Math.cos(p.a) * far * p.r, basket.y - 34 + Math.sin(p.a) * far * p.r + 90 * b * b, 0, 1 - b * b);
  }, [basket, burst, clock, puffs]);
  const r = useDerivedValue(() => 30 + 140 * (1 - (1 - burst.value) ** 3));
  const wide = useDerivedValue(() => 12 * (1 - burst.value));
  const opacity = useDerivedValue(() => (burst.value <= 0 ? 0 : 1 - burst.value));
  return (
    <>
      <Circle cx={basket.x} cy={basket.y - 20} r={r} style="stroke" strokeWidth={wide} color="#f6dc93" opacity={opacity} />
      <Sprites sheet={sheet} most={110} draw={draw} />
    </>
  );
});

const SHOWN = [{ scale: 1 }];
const HIDDEN = [{ scale: 0 }];

type StarProps = Point & { taken: SharedValue<number> };

/** On the board until it is taken. */
export const BoardStar = memo(function BoardStar({ x, y, taken }: StarProps) {
  const transform = useDerivedValue(() => (taken.value > 0 ? HIDDEN : SHOWN));
  return <Group transform={[{ translateX: x }, { translateY: y }]}><Group transform={transform}><StarShape size={13} /></Group></Group>;
});

/** A taken star flies to the next free seat in the header. */
export const FlyingStar = memo(function FlyingStar({ x, y, taken, seat, seats, seatY, cameraY }: StarProps & { /** Which one it gets. */ seat: SharedValue<number>; /** How far across each one is. */ seats: readonly number[]; seatY: number; cameraY: SharedValue<number> }) {
  const transform = useDerivedValue(() => {
    const t = taken.value;
    if (t <= 0 || t >= 1) return HIDDEN;
    const to = { x: seats[seat.value], y: seatY };
    const go = Math.max(0, (t - 0.25) / 0.75) ** 2;
    const pop = Math.min(1, t / 0.25);
    const from = y - cameraY.value;
    return [
      { translateX: x + (to.x - x) * go + Math.sin(go * Math.PI) * (x < to.x ? -26 : 26) },
      { translateY: from + (to.y - from) * go },
      { rotate: go * 2 * Math.PI },
      { scale: (1 + 1.1 * Math.sin((pop * Math.PI) / 2)) * (1 - go) + 0.9 * go },
    ];
  });
  return <Group transform={transform}><StarShape size={13} /></Group>;
});

/** A seat in the header: an outline, or a star. `lent` is how far its star is away as the price of a tip, which leaves a dot, and `lamp` how far the lamp has taken the seat. */
export const HeaderStar = memo(function HeaderStar({ x, y, taken, lent, lamp }: StarProps & { lent?: SharedValue<number>; lamp?: SharedValue<number> }) {
  const there = useDerivedValue(() => (taken.value >= 0.97 ? 1 : 0));
  const pop = useDerivedValue(() => withSpring(there.value, { mass: 1, damping: 9, stiffness: 300 }) as number);
  const free = useDerivedValue(() => 1 - Math.max(0, Math.min(1, lamp ? lamp.value * 2 : 0)));
  const gone = useDerivedValue(() => (lent ? Math.min(1, lent.value * 4) : 0));
  const full = useDerivedValue(() => there.value * free.value);
  const empty = useDerivedValue(() => (1 - there.value) * free.value * (1 - gone.value));
  const dot = useDerivedValue(() => free.value * gone.value);
  const transform = useDerivedValue(() => [{ scale: 0.4 + 0.6 * pop.value }]);
  const back = useDerivedValue(() => [{ scale: lamp ? 1 - 0.6 * lamp.value : 1 }]);
  return (
    <Group transform={[{ translateX: x }, { translateY: y }]}>
      <Group opacity={empty} transform={back}><StarShape size={11} outline={C.ink} /></Group>
      {lent && <Circle r={2.4} color={C.ink} opacity={dot} />}
      <Group opacity={full} transform={transform}><StarShape size={11} /></Group>
    </Group>
  );
});

/** Brass dust where the star of a tip lands on the board. `go` runs from 0 to 1. */
export const StarDust = memo(function StarDust({ sheet, at, go }: { sheet: Sheet; at?: Point; go: SharedValue<number> }) {
  const draw = useCallback((put: Put) => {
    'worklet';
    const t = go.value;
    if (!at || t <= 0 || t >= 1) return;
    const out = 1 - (1 - t) ** 3;
    for (let j = 0; j < 14; j++) {
      const a = j * 2.4;
      const far = (20 + ((j * 37) % 34)) * out;
      put('brass', at.x + Math.cos(a) * far, at.y + Math.sin(a) * far + 30 * t * t, 0, (0.55 + (j % 3) * 0.2) * (1 - t) ** 0.8);
    }
  }, [at, go]);
  return <Sprites sheet={sheet} most={14} draw={draw} />;
});

const UP = 'M0 -9L10 4H-10Z';

/** Shows where the ball is while it is above the top of the screen. */
export const SkyMarker = memo(function SkyMarker({ ball, sky, cameraY }: { ball: Record<'x' | 'y' | 'angle' | 'scale', SharedValue<number>>; sky: number; cameraY: SharedValue<number> }) {
  const above = useDerivedValue(() => Math.max(-1, sky - 26 + cameraY.value - ball.y.value));
  const opacity = useDerivedValue(() => Math.max(0, Math.min(1, above.value / 14)));
  const transform = useDerivedValue(() => (above.value <= 0 ? HIDDEN : [{ translateX: Math.max(26, Math.min(364, ball.x.value)) }, { translateY: sky + 34 }, { scale: Math.max(0.55, 1 - above.value / 500) }]));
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

/**
 * A level opens like an old film: a dark screen with a hole that grows around the ball. It waits, dark, until `ready`:
 * everything heavy happens before the first movement, never during it.
 */
export const Iris = memo(function Iris({ L, at, ready }: { L: Pick<Layout, 'left' | 'top' | 'right' | 'bottom'>; at: Point; ready: boolean }) {
  const still = useReducedMotion();
  const open = useSharedValue(0);
  useEffect(() => {
    if (!ready) return;
    open.value = still ? 1 : withSequence(
      withTiming(0.13, { duration: 230, easing: Easing.out(Easing.back(2)) }), withDelay(90, withTiming(1, { duration: 380, easing: Easing.in(Easing.quad) })),
    );
  }, [open, ready, still]);
  const far = Math.hypot(Math.max(at.x - L.left, L.right - at.x), Math.max(at.y - L.top, L.bottom - at.y)) + 20;
  // One very thick ring is all the darkness there is, also while it is closed. Cutting a hole into a full screen would be slow.
  const wide = far + 40;
  const dark = useDerivedValue(() => far * open.value + wide / 2);
  const rim = useDerivedValue(() => far * open.value);
  const thin = useDerivedValue(() => Math.min(7, far * open.value));
  const opacity = useDerivedValue(() => (open.value < 1 ? 1 : 0));
  return (
    <>
      <Circle cx={at.x} cy={at.y} r={dark} opacity={opacity} style="stroke" strokeWidth={wide} color={C.dark} />
      <Circle cx={at.x} cy={at.y} r={rim} opacity={opacity} style="stroke" strokeWidth={thin} color={C.brass[1]} />
    </>
  );
});
