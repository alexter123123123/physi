import { Canvas, Group, LinearGradient, RoundedRect, vec } from '@shopify/react-native-skia';
import { useIsFocused } from 'expo-router';
import { memo, useCallback, useEffect, useMemo } from 'react';
import { Platform, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import {
  makeMutable, SensorType, useAnimatedReaction, useAnimatedSensor, useFrameCallback, useReducedMotion, useSharedValue, withSequence, withTiming, type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { HOT, seesawAngle } from '../game/shapes';
import { asleep, BALLS, BLOCK, BODIES, drag, grab, letGo, LETTERS, makeToy, runToy, SHELF, shelfOf, type Toy } from '../game/toy';
import { BOARD, type Level } from '../game/types';
import { HOME } from '../levels/home';
import { BasketFront, Seesaw } from './art';
import { Backdrop } from './Board';
import { addPuff, Comet, makeEffects, Puffs, TAIL } from './effects';
import { useFeedback } from './feedback';
import { useSheet } from './sheet';
import { Sprites, type Put } from './sprites';
import { C } from './theme';

const KNOCK_GAP = 0.07; // seconds between two sounds
const STEADY = 0.012; // see usePlayer
const UPRIGHT = 2; // a phone in a hand is never quite straight. Up to here, in m/s², nothing rolls

/**
 * The home screen's toy: the name in wooden blocks, three basketballs, a bowling ball, a seesaw and a barrel, all in one world.
 * Anything loose can be picked up and thrown. The floor is at the bottom edge. All of it happens on the thread that draws, and
 * everything that moves is one stamp of many.
 */
export const HomeToy = memo(function HomeToy({ width, height, safeTop }: { width: number; height: number; safeTop: number }) {
  const scale = Math.min(width / BOARD.width, height / 360, 1.7);
  const left = (width / scale - BOARD.width) / -2;
  const area = useMemo(() => ({ left, right: left + width / scale, top: BOARD.height - height / scale, bottom: BOARD.height }), [height, left, scale, width]);
  const shelf = area.top + (safeTop + 26) / scale + BLOCK + 8;
  const level = useMemo<Level>(() => ({ ...HOME, wood: [...HOME.wood, shelfOf(shelf)] }), [shelf]);

  const calm = useReducedMotion();
  const shown = useIsFocused();
  const feedback = useFeedback();
  const sheet = useSheet();
  const toy = useMemo(() => makeMutable<Toy>(makeToy(shelf, area, calm)), [area, calm, shelf]);
  const lean = useSharedValue(0);
  const fx = useMemo(() => makeEffects(), []);
  const dip = useSharedValue(0);
  const burst = useSharedValue(0);
  const tilt = useSharedValue(seesawAngle(HOME.seesaw!));
  /** Counts the pictures, which tells the stamps to look again. */
  const beat = useSharedValue(0);
  const state = useMemo(() => makeMutable({ clock: 0, owed: 0, knocked: 0, idle: 0, ball: BODIES.balls as number, tail: [] as number[] }), []);

  // Nobody sees the page while another one covers it. That is the moment to put everything back.
  useEffect(() => {
    if (shown) return;
    const timer = setTimeout(() => { toy.value = { ...makeToy(shelf, area, true), lets: calm ? Infinity : 1.6 }; }, 700);
    return () => clearTimeout(timer);
  }, [area, calm, shelf, shown, toy]);

  const { bounce, knock, star, pickUp } = feedback;
  const tick = useCallback(({ timeSincePreviousFrame }: { timeSincePreviousFrame: number | null }) => {
    'worklet';
    const s = state.value;
    s.owed += (timeSincePreviousFrame ?? 0) / 1000;
    if (s.owed < STEADY) return;
    const seconds = Math.min(0.05, s.owed);
    s.owed = 0;
    s.clock += seconds;

    const t = toy.value;
    for (const e of runToy(t, seconds, lean.value)) {
      if (e.type === 'score') {
        dip.value = withSequence(withTiming(0.1, { duration: 80 }), withTiming(0, { duration: 220 }));
        burst.value = withSequence(withTiming(0, { duration: 0 }), withTiming(1, { duration: 800 }));
        scheduleOnRN(star);
        continue;
      }
      if (e.speed > 1.4 && !e.edge) fx.puffs.value = addPuff(fx.puffs.value, { ...e.hit, kind: 'dust', power: Math.min(1.2, 0.35 + e.speed / 8), born: s.clock });
      if (s.clock - s.knocked < KNOCK_GAP) continue;
      s.knocked = s.clock;
      scheduleOnRN(e.what === 'ball' ? bounce : knock, Math.min(e.what === 'iron' ? 1 : 0.7, e.speed / (e.what === 'iron' ? 5 : 9)));
    }
    s.idle = asleep(t) ? s.idle + seconds : 0;
    if (s.idle > 1) return; // all is still, so there is nothing to draw
    fx.clock.value = s.clock;
    tilt.value = (t.bodies[BODIES.seesaw].turn * 180) / Math.PI;

    // The fastest basketball draws the streak.
    const speed = (i: number) => Math.hypot(t.bodies[i].vx, t.bodies[i].vy) / 100;
    let ball = s.ball;
    for (let i = BODIES.balls; i < BODIES.iron; i++) if (speed(i) > speed(ball) + 1) ball = i;
    if (ball !== s.ball) s.tail = [];
    s.ball = ball;
    s.tail = [t.bodies[ball].x, t.bodies[ball].y, ...s.tail].slice(0, TAIL * 2);
    fx.tail.value = s.tail;
    fx.heat.value = Math.max(0, Math.min(1, (speed(ball) - HOT + 0.6) / 0.6));
    beat.value = s.clock;
  }, [beat, bounce, burst, dip, fx, knock, lean, star, state, tilt, toy]);
  const { setActive } = useFrameCallback(tick, false);
  useEffect(() => {
    setActive(shown);
    return () => setActive(false);
  }, [setActive, shown, tick]);

  const gesture = useMemo(() => {
    const at = (e: { x: number; y: number }) => {
      'worklet';
      return { x: e.x / scale + area.left, y: e.y / scale + area.top };
    };
    return Gesture.Pan().minDistance(0).maxPointers(1)
      .onBegin((e) => {
        'worklet';
        if (grab(toy.value, at(e)) >= 0) scheduleOnRN(pickUp);
      })
      .onUpdate((e) => {
        'worklet';
        drag(toy.value, at(e));
      })
      .onFinalize(() => {
        'worklet';
        letGo(toy.value);
      });
  }, [area, pickUp, scale, toy]);

  const draw = useCallback((put: Put) => {
    'worklet';
    if (beat.value < 0) return;
    const { bodies } = toy.value;
    for (let i = BODIES.balls; i < BODIES.iron; i++) {
      const { x, y, turn } = bodies[i];
      put('ball', x, y, 0, 1);
      put('seam', x, y, turn, 1);
      put('shine', x, y, 0, 1);
    }
    const { x, y, turn } = bodies[BODIES.iron];
    put('iron', x, y, 0, 1);
    put('holes', x, y, turn, 1);
    put('ironShine', x, y, 0, 1);
    for (let i = 0; i < LETTERS.length; i++) put(`letter${i}`, bodies[i].x, bodies[i].y, bodies[i].turn, 1);
  }, [beat, toy]);
  return (
    <GestureDetector gesture={gesture}>
      <View style={{ width, height }} accessible accessibilityRole="header" accessibilityLabel="Physi">
        <Canvas style={{ width, height }}>
          <Group transform={[{ scale }, { translateX: -area.left }, { translateY: -area.top }]}>
            <Backdrop level={level} area={area} scale={scale} claw={0} />
            {[-1, 1].map((k) => (
              <RoundedRect key={k} x={BOARD.width / 2 + k * (SHELF / 2 - 14) - 2.5} y={area.top - 20} width={5} height={shelf - area.top + 14} r={1}>
                <LinearGradient start={vec(BOARD.width / 2 + k * (SHELF / 2 - 14) - 2.5, 0)} end={vec(BOARD.width / 2 + k * (SHELF / 2 - 14) + 2.5, 0)} colors={C.steel} />
              </RoundedRect>
            ))}
            <Seesaw {...HOME.seesaw!} tilt={tilt} />
            <Comet sheet={sheet} fx={fx} />
            <Sprites sheet={sheet} most={(BALLS + 1) * 3 + LETTERS.length} draw={draw} />
            <BasketFront {...HOME.basket} sag={dip} />
            <Puffs sheet={sheet} fx={fx} basket={HOME.basket} burst={burst} />
          </Group>
        </Canvas>
        {shown && !calm && Platform.OS === 'ios' && <Lean lean={lean} />}
      </View>
    </GestureDetector>
  );
});

/** Things roll to the side to which the phone is tilted. */
function Lean({ lean }: { lean: SharedValue<number> }) {
  const { sensor } = useAnimatedSensor(SensorType.GRAVITY, { interval: 60 });
  useAnimatedReaction(() => Math.round(sensor.value.x * 2) / 2, (x) => { lean.value = Math.sign(x) * Math.min(6, Math.max(0, Math.abs(x) - UPRIGHT)) * 100; });
  useEffect(() => () => { lean.value = 0; }, [lean]);
  return null;
}
