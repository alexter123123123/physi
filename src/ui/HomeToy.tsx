import { Canvas, Group, Path } from '@shopify/react-native-skia';
import { useIsFocused } from 'expo-router';
import { memo, useCallback, useEffect, useMemo } from 'react';
import { Platform, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import {
  makeMutable, SensorType, useAnimatedReaction, useAnimatedSensor, useFrameCallback, useReducedMotion, useSharedValue, withSequence, withTiming, type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { BLOCK as ROWS, RATE, Recorder } from '../game/recorder';
import { HOT, seesawAngle } from '../game/shapes';
import { BLOCK, grab, letGo, LETTERS, makeToy, runToy, shelfOf, type Toy } from '../game/toy';
import { BOARD, type Level } from '../game/types';
import { HOME } from '../levels/home';
import { BasketFront, Seesaw } from './art';
import { Backdrop } from './Board';
import { addPuff, Comet, makeEffects, Puffs, TAIL } from './effects';
import { useFeedback } from './feedback';
import { useSheet } from './sheet';
import { Sprites, type Put } from './sprites';

const KNOCK_GAP = 0.09; // seconds between two sounds
const REST = 1.6; // seconds between two runs of the machine
const STEADY = 0.012; // see usePlayer

/** What the little machine does, worked out once: rows of ball x, y, angle, tilt, and the bowling ball's x, y and angle. */
type Film = { rows: Float32Array[]; size: number; loose: number; caught: number; end: number };
let film: Film | null = null;

/** Works the film out a little at a time, so nothing waits for it. */
function useFilm(on: boolean, play: SharedValue<Film | null>) {
  useEffect(() => {
    if (!on) return;
    if (film) { play.value = film; return; }
    const recorder = new Recorder(HOME, []);
    let timer = setTimeout(function work() {
      const until = performance.now() + 4;
      while (!recorder.done && performance.now() < until) recorder.work();
      if (!recorder.done) { timer = setTimeout(work, 12); return; }
      const { size, loose } = recorder.layout;
      film = { rows: recorder.blocks, size, loose, caught: recorder.decided, end: recorder.blocks.length * ROWS - 2 };
      play.value = film;
    }, 700);
    return () => clearTimeout(timer);
  }, [on, play]);
}

/**
 * The home screen's toy: the name in wooden blocks and a machine that runs by itself. Touch it to throw balls and blocks.
 * The floor is at the bottom edge. All of it happens on the thread that draws, and everything that moves is one stamp of many.
 */
export const HomeToy = memo(function HomeToy({ width, height, safeTop }: { width: number; height: number; safeTop: number }) {
  const scale = Math.min(width / BOARD.width, height / 360, 1.7);
  const left = (width / scale - BOARD.width) / -2;
  const area = useMemo(() => ({ left, right: left + width / scale, top: BOARD.height - height / scale, bottom: BOARD.height }), [height, left, scale, width]);
  const shelf = area.top + (safeTop + 24) / scale + BLOCK + 8;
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
  const play = useSharedValue<Film | null>(null);
  useFilm(shown && !calm, play);
  /** x, y, angle and size of the machine's ball, then of its bowling ball. */
  const parts = useMemo(() => makeMutable([HOME.ball.x, HOME.ball.y, 0, 1, HOME.irons![0].x, HOME.irons![0].y, 0, 1]), []);
  /** Counts the pictures, which tells the stamps to look again. */
  const beat = useSharedValue(0);
  const state = useMemo(() => makeMutable({ clock: 0, owed: 0, machine: 0, scored: false, knocked: 0, last: -1, tail: [] as number[] }), []);

  const { knock, star, pickUp } = feedback;
  const tick = useCallback(({ timeSincePreviousFrame }: { timeSincePreviousFrame: number | null }) => {
    'worklet';
    const s = state.value;
    s.owed += (timeSincePreviousFrame ?? 0) / 1000;
    if (s.owed < STEADY) return;
    const seconds = Math.min(0.05, s.owed);
    s.owed = 0;
    s.clock += seconds;
    fx.clock.value = s.clock;
    const score = () => {
      dip.value = withSequence(withTiming(0.1, { duration: 80 }), withTiming(0, { duration: 220 }));
      burst.value = withSequence(withTiming(0, { duration: 0 }), withTiming(1, { duration: 800 }));
    };

    const m = play.value;
    if (m) {
      s.machine += seconds;
      const row = Math.min(m.end, Math.max(0, (s.machine - REST) * RATE));
      const over = s.machine - REST - m.end / RATE;
      const at = Math.floor(row);
      const [a, b] = [m.rows[Math.floor(at / ROWS)], m.rows[Math.floor((at + 1) / ROWS)]];
      const [i, j] = [(at % ROWS) * m.size, ((at + 1) % ROWS) * m.size];
      const mix = (k: number) => a[i + k] + (b[j + k] - a[i + k]) * (row - at);
      const size = over > 0.5 ? Math.max(0, 1 - (over - 0.5) * 6) : Math.min(1, s.machine * 5);
      if (over < 0.8) parts.value = [mix(0), mix(1), mix(2), size, mix(m.loose), mix(m.loose + 1), (mix(m.loose + 2) * Math.PI) / 180, size];
      else { s.machine = 0; s.scored = false; }
      tilt.value = mix(3);
      if (!s.scored && row >= m.caught && s.machine > REST) { s.scored = true; score(); }
    }

    const t = toy.value;
    for (const e of runToy(t, seconds, lean.value, (tilt.value * Math.PI) / 180)) {
      if (e.type === 'score') { score(); scheduleOnRN(star); continue; }
      if (e.speed > 1.4) fx.puffs.value = addPuff(fx.puffs.value, { ...e.hit, kind: 'dust', power: Math.min(1.2, 0.35 + e.speed / 8), born: s.clock });
      if (s.clock - s.knocked < KNOCK_GAP) continue;
      s.knocked = s.clock;
      scheduleOnRN(knock, Math.min(0.7, e.speed / 9));
    }
    const newest = (t.next + t.guests.length - 1) % t.guests.length;
    const g = t.guests[newest];
    if (newest !== s.last || !g.there) s.tail = [];
    s.last = newest;
    if (g.there || fx.tail.value.length) {
      if (g.there) s.tail = [g.x, g.y, ...s.tail].slice(0, TAIL * 2);
      fx.tail.value = s.tail;
      fx.heat.value = Math.max(0, Math.min(1, (Math.hypot(g.vx, g.vy) / 100 - HOT + 0.6) / 0.6));
    }
    beat.value = s.clock;
  }, [beat, burst, dip, fx, knock, lean, parts, play, star, state, tilt, toy]);
  const { setActive } = useFrameCallback(tick, false);
  useEffect(() => {
    setActive(shown);
    return () => setActive(false);
  }, [setActive, shown, tick]);

  const gesture = useMemo(() => {
    const at = (e: { x: number; y: number }) => {
      'worklet';
      return { x: e.x / scale + area.left, y: Math.min(BOARD.height - 20, e.y / scale + area.top) };
    };
    return Gesture.Pan().minDistance(0).maxPointers(1)
      .onBegin((e) => {
        'worklet';
        grab(toy.value, at(e));
        scheduleOnRN(pickUp);
      })
      .onUpdate((e) => {
        'worklet';
        const { held } = toy.value;
        if (held) Object.assign(held, at(e));
      })
      .onFinalize((e) => {
        'worklet';
        letGo(toy.value, (e.velocityX ?? 0) / scale, (e.velocityY ?? 0) / scale);
      });
  }, [area, pickUp, scale, toy]);

  const drawMachine = useCallback((put: Put) => {
    'worklet';
    const [x, y, turn, size, ix, iy, iturn, isize] = parts.value;
    put('iron', ix, iy, 0, isize);
    put('holes', ix, iy, iturn, isize);
    put('ironShine', ix, iy, 0, isize);
    put('ball', x, y, 0, size);
    put('seam', x, y, turn, size);
    put('shine', x, y, 0, size);
  }, [parts]);
  const drawLetters = useCallback((put: Put) => {
    'worklet';
    if (beat.value < 0) return;
    toy.value.letters.forEach((l, i) => put(`letter${i}`, l.x, l.y, l.turn, 1));
  }, [beat, toy]);
  const drawGuests = useCallback((put: Put) => {
    'worklet';
    if (beat.value < 0) return;
    for (const g of toy.value.guests) {
      if (!g.there) continue;
      put('ball', g.x, g.y, 0, g.scale);
      put('seam', g.x, g.y, g.turn, g.scale);
      put('shine', g.x, g.y, 0, g.scale);
    }
  }, [beat, toy]);
  return (
    <GestureDetector gesture={gesture}>
      <View style={{ width, height }} accessible accessibilityRole="header" accessibilityLabel="Physi">
        <Canvas style={{ width, height }}>
          <Group transform={[{ scale }, { translateX: -area.left }, { translateY: -area.top }]}>
            <Backdrop level={level} area={area} scale={scale} claw={0} />
            <Path path={`M${BOARD.width / 2 - 168} ${area.top - 20}V${shelf - 8}M${BOARD.width / 2 + 168} ${area.top - 20}V${shelf - 8}`} style="stroke" strokeWidth={3.4} color="#7a5a33" />
            <Seesaw {...HOME.seesaw!} tilt={tilt} />
            <Sprites sheet={sheet} most={6} draw={drawMachine} />
            <Sprites sheet={sheet} most={LETTERS.length} draw={drawLetters} />
            <Comet sheet={sheet} fx={fx} />
            <Sprites sheet={sheet} most={18} draw={drawGuests} />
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
  useAnimatedReaction(() => Math.round(sensor.value.x * 2) / 2, (x) => { lean.value = Math.max(-7, Math.min(7, x)) * 100; });
  useEffect(() => () => { lean.value = 0; }, [lean]);
  return null;
}
