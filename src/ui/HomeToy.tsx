import { Canvas, Group, LinearGradient, Path, RoundedRect, vec } from '@shopify/react-native-skia';
import { useIsFocused } from 'expo-router';
import { memo, useEffect, useMemo, type ReactNode } from 'react';
import { Platform, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { SensorType, useAnimatedReaction, useAnimatedSensor, useDerivedValue, useReducedMotion, useSharedValue, withSequence, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { HOT } from '../game/shapes';
import { BLOCK, GUESTS, LETTERS, shelfOf, Toy } from '../game/toy';
import { BOARD, type Level, type Point } from '../game/types';
import { HOME } from '../levels/home';
import { Ball, BarShade, BasketFront, Iron, path, Seesaw } from './art';
import { Backdrop } from './Board';
import { Burst, Comet, makeEffects, Puffs, useEffectsControl, WinRays } from './effects';
import { useFeedback } from './feedback';
import { C } from './theme';

type Rows = SharedValue<number[]>;

/** The letters of the title font, 52 high around their own middle. */
const GLYPHS: Record<(typeof LETTERS)[number], string> = {
  P: 'M21.8-9Q21.8-.2 16 4.2Q10.2 8.6 2.5 8.6L-5.5 8.6L-5.5 16.9L2.5 16.9L2.5 26L-21.8 26L-21.8 16.9L-16.2 16.9L-16.2-16.9L-21.8-16.9L-21.8-26L2-26Q11.7-26 16.8-21.4Q21.8-16.9 21.8-9ZM10.3-8.9Q10.3-12.7 8.2-14.8Q6-16.9 .7-16.9L-5.5-16.9L-5.5-.5L.5-.5Q6-.5 8.2-2.8Q10.3-5.1 10.3-8.9Z',
  H: 'M27.3 16.9L27.3 26L5.4 26L5.4 16.9L11 16.9L11 4.2L-11 4.2L-11 16.9L-5.4 16.9L-5.4 26L-27.3 26L-27.3 16.9L-21.7 16.9L-21.7-16.9L-27.3-16.9L-27.3-26L-5.4-26L-5.4-16.9L-11-16.9L-11-4.9L11-4.9L11-16.9L5.4-16.9L5.4-26L27.3-26L27.3-16.9L21.7-16.9L21.7 16.9Z',
  Y: 'M25.3-26L25.3-16.9L20.8-16.9L5.7 5.7L5.7 16.9L14.2 16.9L14.2 26L-13 26L-13 16.9L-5 16.9L-5 5.6L-20.6-16.9L-25.3-16.9L-25.3-26L-3.8-26L-3.8-16.9L-8.1-16.9L.6-3.8L1.1-3.8L9.8-16.9L4.8-16.9L4.8-26Z',
  S: 'M19.6 10.2Q19.6 18.3 14.2 22.6Q8.7 26.8-.8 26.8Q-6.1 26.8-11.3 25.4Q-16.6 24.1-19.6 21.4L-18 8.5L-9.4 9.3L-9.5 15.6Q-6.8 17-4.9 17.3Q-3 17.6-1.6 17.6Q2.6 17.6 5.4 16.5Q8.1 15.4 8.1 11.5Q8.1 7.2 4.9 5.7Q1.7 4.2-2.6 3.4Q-6.4 2.8-10.2 1.6Q-14 .3-16.6-2.5Q-19.1-5.4-19.1-11Q-19.1-19.7-13.2-23.2Q-7.3-26.8-.2-26.8Q4.9-26.8 9.5-25.2Q14.2-23.7 16.6-21L17.1-9.8L8.6-9L7.8-15Q5.8-16.4 3.8-16.9Q1.8-17.4-.2-17.4Q-3.4-17.4-5.5-16.2Q-7.6-15.1-7.6-12.3Q-7.6-9-4.9-7.8Q-2.2-6.5 1.4-5.7Q4.6-5 8.8-3.9Q13.1-2.7 16.4 .4Q19.6 3.6 19.6 10.2Z',
  I: 'M11 16.9L11 26L-11 26L-11 16.9L-5.4 16.9L-5.4-16.9L-11-16.9L-11-26L11-26L11-16.9L5.4-16.9L5.4 16.9Z',
};
const shapes = LETTERS.map((l) => path(GLYPHS[l]));
const GRAIN = 'M-24 -19Q-6 -23 24 -18M-25 21Q2 17 25 22M-25 2Q-20 0 -16 2';

const KNOCK_GAP = 70; // milliseconds between two sounds

/** The home screen's toy: the name in wooden blocks and a machine that runs by itself. Touch it to throw balls and blocks. The floor is at the bottom edge. */
export const HomeToy = memo(function HomeToy({ width, height, safeTop }: { width: number; height: number; safeTop: number }) {
  const scale = Math.min(width / BOARD.width, height / 360, 1.7);
  const left = (width / scale - BOARD.width) / -2;
  const area = useMemo(() => ({ left, right: left + width / scale, top: BOARD.height - height / scale, bottom: BOARD.height }), [height, left, scale, width]);
  const shelf = area.top + (safeTop + 24) / scale + BLOCK + 8;
  const level = useMemo<Level>(() => ({ ...HOME, wood: [...HOME.wood, shelfOf(shelf)] }), [shelf]);

  const calm = useReducedMotion();
  const shown = useIsFocused();
  const feedback = useFeedback();
  const toy = useMemo(() => new Toy(shelf, area, calm), [area, calm, shelf]);
  const rows = useSharedValue<number[]>(useMemo(() => toy.write(), [toy]));
  const fx = useMemo(() => makeEffects(), []);
  const show = useEffectsControl(fx);
  const dip = useSharedValue(0);
  const burst = useSharedValue(0);
  const rays = useSharedValue(0);
  const flying = { x: useDerivedValue(() => fx.tail.value[0] ?? -999), y: useDerivedValue(() => fx.tail.value[1] ?? -999) };
  const thrown = useMemo(() => ({ index: -1, tail: [] as number[] }), []);

  useEffect(() => {
    if (!shown) return;
    let before = performance.now();
    let clock = 0;
    let knocked = 0;
    let frame = requestAnimationFrame(function next(now) {
      const seconds = Math.min(0.05, Math.max(0, (now - before) / 1000));
      before = now;
      clock += seconds;
      for (const e of toy.run(seconds)) {
        if (e.type === 'score') {
          dip.value = withSequence(withTiming(0.1, { duration: 80 }), withTiming(0, { duration: 220 }));
          burst.value = withSequence(withTiming(0, { duration: 0 }), withTiming(1, { duration: 800 }));
          if (!e.byHand) continue;
          rays.value = withSequence(withTiming(0, { duration: 0 }), withTiming(1, { duration: 1000 }));
          feedback.star();
          continue;
        }
        if (e.speed > 1.4) show.puff(e.what === 'iron' ? 'spark' : 'dust', e.hit, Math.min(1.2, 0.35 + e.speed / 8), clock);
        if (e.what === 'letter' && e.speed > 3.5) show.shake(Math.min(4, e.speed / 2));
        if (!e.byHand || now - knocked < KNOCK_GAP) continue; // the machine works without a sound
        knocked = now;
        feedback.knock(Math.min(0.7, e.speed / 9));
      }
      const all = toy.write();
      rows.value = all;
      fx.clock.value = clock;
      if (thrown.index >= 0) {
        const k = (LETTERS.length + thrown.index) * 4;
        const fresh = [all[k], all[k + 1], ...thrown.tail];
        const speed = thrown.tail.length ? Math.hypot(fresh[0] - fresh[2], fresh[1] - fresh[3]) / 100 / Math.max(0.004, seconds) : 0;
        thrown.tail = all[k + 3] > 0.5 ? fresh.slice(0, 20) : [];
        fx.tail.value = thrown.tail;
        fx.heat.value = Math.max(0, Math.min(1, (speed - HOT + 0.6) / 0.6));
      }
      frame = requestAnimationFrame(next);
    });
    return () => cancelAnimationFrame(frame);
  }, [burst, dip, feedback, fx, rays, rows, show, shown, thrown, toy]);

  const gesture = useMemo(() => {
    const at = (e: Point) => ({ x: e.x / scale + area.left, y: Math.min(BOARD.height - 20, e.y / scale + area.top) });
    return Gesture.Pan().runOnJS(true).minDistance(0).maxPointers(1)
      .onBegin((e) => {
        const letter = toy.grab(at(e)) === 'letter';
        thrown.index = letter ? -1 : toy.latest;
        thrown.tail = [];
        fx.tail.value = [];
        fx.heat.value = 0;
        feedback.pickUp();
      })
      .onUpdate((e) => toy.drag(at(e)))
      .onFinalize((e) => toy.release(e.velocityX / scale, e.velocityY / scale));
  }, [area, feedback, fx, scale, thrown, toy]);

  const stage = useDerivedValue(() => {
    const s = fx.shake.value;
    return [{ scale }, { translateX: -area.left + Math.sin(s * 6) * s }, { translateY: -area.top + Math.cos(s * 7) * s * 0.7 }];
  });
  const tilt = useDerivedValue(() => rows.value[rows.value.length - 1]);
  const machine = (LETTERS.length + GUESTS) * 4;
  return (
    <GestureDetector gesture={gesture}>
      <View style={{ width, height }} accessible accessibilityRole="header" accessibilityLabel="Physi">
        <Canvas style={{ width, height }}>
          <Group transform={stage}>
            <Backdrop level={level} area={area} scale={scale} claw={0} />
            <Path path={`M${BOARD.width / 2 - 168} ${area.top - 20}V${shelf - 8}M${BOARD.width / 2 + 168} ${area.top - 20}V${shelf - 8}`} style="stroke" strokeWidth={3.4} color="#7a5a33" />
            <WinRays at={HOME.basket} progress={rays} />
            <Seesaw {...HOME.seesaw!} tilt={tilt} />
            <Thing rows={rows} from={machine + 4}><StillIron /></Thing>
            <RowBall rows={rows} from={machine} />
            {LETTERS.map((l, i) => <Thing key={l} rows={rows} from={i * 4}><Block letter={i} /></Thing>)}
            <Comet fx={fx} ball={flying} />
            {Array.from({ length: GUESTS }, (_, i) => <RowBall key={i} rows={rows} from={(LETTERS.length + i) * 4} />)}
            <BasketFront {...HOME.basket} sag={dip} />
            <Puffs fx={fx} />
            <Burst at={HOME.basket} progress={burst} />
          </Group>
        </Canvas>
        {shown && !calm && Platform.OS === 'ios' && <Lean toy={toy} />}
      </View>
    </GestureDetector>
  );
});

/** Things roll to the side to which the phone is tilted. */
function Lean({ toy }: { toy: Toy }) {
  const { sensor } = useAnimatedSensor(SensorType.GRAVITY, { interval: 60 });
  const { lean } = toy; // only this may go to the other thread: a whole world of physics cannot be copied there
  useAnimatedReaction(() => Math.round(sensor.value.x * 2) / 2, (x, was) => { if (x !== was) scheduleOnRN(lean, x); });
  useEffect(() => () => lean(0), [lean]);
  return null;
}

/** Something that is drawn around its own middle, at the place that stands in `rows` from `from` on. */
function Thing({ rows, from, children }: { rows: Rows; from: number; children: ReactNode }) {
  const transform = useDerivedValue(() => {
    const [x, y, angle, size] = rows.value.slice(from, from + 4);
    return [{ translateX: x }, { translateY: y }, { rotate: angle }, { scale: size }];
  });
  return <Group transform={transform}>{children}</Group>;
}

function RowBall({ rows, from }: { rows: Rows; from: number }) {
  const x = useDerivedValue(() => rows.value[from]);
  const y = useDerivedValue(() => rows.value[from + 1]);
  const angle = useDerivedValue(() => rows.value[from + 2]);
  const scale = useDerivedValue(() => rows.value[from + 3]);
  return <Ball x={x} y={y} angle={angle} scale={scale} />;
}

function StillIron() {
  return <Iron turn={useSharedValue(0)} />;
}

const Block = memo(function Block({ letter }: { letter: number }) {
  const h = BLOCK / 2;
  return (
    <Group>
      <BarShade x={-h} y={-h} w={BLOCK} h={BLOCK} r={7} />
      <RoundedRect x={-h} y={-h} width={BLOCK} height={BLOCK} r={7} color="#3a2015" />
      <RoundedRect x={-h + 1.5} y={-h + 1.5} width={BLOCK - 3} height={BLOCK - 3} r={6}>
        <LinearGradient start={vec(0, -h)} end={vec(0, h)} colors={C.walnut} />
      </RoundedRect>
      <Path path={GRAIN} style="stroke" strokeWidth={1.1} strokeCap="round" color="rgba(28,13,6,0.45)" />
      <RoundedRect x={-h + 5} y={-h + 5} width={BLOCK - 10} height={BLOCK - 10} r={4} style="stroke" strokeWidth={1.2} color="rgba(246,220,147,0.4)" />
      <Path path={shapes[letter]} transform={[{ translateY: 1.8 }, { scale: 0.78 }]} color="rgba(28,13,6,0.6)" />
      <Path path={shapes[letter]} transform={[{ scale: 0.78 }]} color="#f8e7c1" />
    </Group>
  );
});
