import { Canvas, Group } from '@shopify/react-native-skia';
import { useIsFocused } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  makeMutable, SensorType, useAnimatedReaction, useAnimatedSensor, useAnimatedStyle, useFrameCallback, useReducedMotion, useSharedValue, withSequence, withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { HOT } from '../game/shapes';
import { feel, makeTilt, swingBob, type Tilt } from '../game/tilt';
import { asleep, drag, grab, letGo, makeToy, runToy, type Plan, type Room, type Toy, type ToyEvent } from '../game/toy';
import { BOARD } from '../game/types';
import { planOf, SCENES } from '../levels/home';
import { BasketFront } from './art';
import { addPuff, Comet, makeEffects, Puffs, TAIL } from './effects';
import { useFeedback } from './feedback';
import { BOB, CORD, DOOR } from './homeStamps';
import { playSensor, type Reading } from './homeTest';
import { Front, Wall } from './HomeWall';
import { useSheet } from './sheet';
import { Sprites, type Put } from './sprites';
import { C } from './theme';
import type { HomeScene } from './useHomeScene';

const KNOCK_GAP = 0.08; // seconds between two sounds
const STEADY = 0.012; // see usePlayer
const WIDEST = 210; // board units from the middle to a wall. A wider screen gets posts at the sides
const LOW = 440; // the room is never lower than this, or the scenes do not fit
const ABOVE = 5; // points between the status bar or the Dynamic Island and the ceiling
const SHADE = 5.4; // how far a shadow falls
const RAD = Math.PI / 180;

/** What a body is stamped with. `turns` tells which stamps turn with it: a shine stays where it is. */
type Skin = { shade: string; stamps: string[]; turns: boolean[]; /** Where the middle of the picture is, seen from a board's pivot. */ off: number };

function skinsOf(plan: Plan, scene: number, set: number): Skin[] {
  const skin = (shade: string, stamps: string[], turns: boolean[] = [true], off = 0): Skin => ({ shade, stamps, turns, off });
  const colourful = set === 1 || SCENES[scene].name === 'Ball pit';
  return [
    ...plan.things.map((t, i) => {
      const tint = (t.tint ?? i) + set;
      switch (t.kind) {
        case 'letter': return skin('shBlock', [`letter${i}`]);
        case 'iron': return skin('shIron', ['hiron', 'holes', 'ironShine'], [false, true, false]);
        case 'bead': return skin('shBead', ['bead'], [false]);
        case 'tile': return skin('shTile', [`tile${Math.floor((t.tint ?? 0) / 3) % 7}`]);
        case 'crate': return skin('shCrate', ['hcrate']);
        case 'deck': return skin('shDeck', ['deck']);
        case 'balloon': return skin('shBalloon', [`silk${(t.tint ?? 0) % 5}`]);
        default: {
          const rubber = colourful ? tint % 5 : set === 2 && i % 2 ? 1 + (tint % 4) : 0;
          return rubber ? skin('shBall', [`rubber${rubber - 1}`, `stripe${rubber - 1}`, 'shine'], [false, true, false]) : skin('shBall', ['hball', 'seam', 'shine'], [false, true, false]);
        }
      }
    }),
    ...(plan.boards ?? []).map((b) => {
      if (b.look === 'seesaw') return skin('shSee', [b.high > -b.low ? 'seeR' : 'seeL']);
      return b.look === 'beam' ? skin('shBeam', ['beam']) : skin('shDoor', ['door'], [true], Math.sign(b.parts[0].x) * (DOOR / 2 - 1));
    }),
  ];
}

type Props = HomeScene & { width: number; height: number; safeTop: number };

/**
 * The home screen's toy: the name in wooden blocks and a small machine, all in one world. Anything loose can be picked up and
 * thrown, and the whole world follows the phone. The floor is at the bottom edge. All of it happens on the thread that draws, and
 * everything that moves is one stamp of many. Another scene is another copy of this component.
 */
export const HomeToy = memo(function HomeToy({ scene, mirror, set, light, width, height, safeTop }: Props) {
  const scale = Math.min(width / BOARD.width, (height - safeTop - ABOVE) / LOW);
  const half = width / scale / 2;
  const area = useMemo(() => ({ left: BOARD.width / 2 - half, right: BOARD.width / 2 + half, top: BOARD.height - height / scale, bottom: BOARD.height }), [half, height, scale]);
  const room = useMemo<Room>(() => ({ left: Math.max(area.left, BOARD.width / 2 - WIDEST), right: Math.min(area.right, BOARD.width / 2 + WIDEST), top: area.top + (safeTop + ABOVE) / scale }), [area, safeTop, scale]);
  const plan = useMemo(() => planOf(scene, room, mirror), [mirror, room, scene]);
  const { name } = SCENES[scene];

  const calm = useReducedMotion();
  const shown = useIsFocused();
  const feedback = useFeedback();
  const sheet = useSheet();
  const toy = useMemo(() => makeMutable<Toy>(makeToy(plan, room, calm)), [calm, plan, room]);
  const tilt = useMemo(() => makeMutable<Tilt>(makeTilt()), []);
  const reading = useMemo<Reading>(() => ({ x: makeMutable(0), y: makeMutable(0) }), []);
  const fx = useMemo(() => makeEffects(), []);
  const dip = useSharedValue(0);
  const burst = useSharedValue(0);
  /** Counts the pictures, which tells the stamps to look again. The plumb bob has its own, because it also moves when all else lies still. */
  const beat = useSharedValue(0);
  const bobs = useSharedValue(0);
  const state = useMemo(() => makeMutable({ clock: 0, owed: 0, knocked: 0, loud: 0, idle: 0, ball: -1, tail: [] as number[] }), []);

  // Everything appears at once, and the world begins a moment later.
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  const there = useSharedValue(0);
  useEffect(() => { if (ready) there.value = withTiming(1, { duration: 320 }); }, [ready, there]);
  const fade = useAnimatedStyle(() => ({ opacity: there.value }));
  useEffect(() => { if (!calm) playSensor(reading); }, [calm, reading]);

  const { bounce, tumble, knock, star, pickUp, tick: click } = feedback;
  const heap = name === 'Ball pit';
  const hear = useCallback((e: ToyEvent & { type: 'hit' }) => {
    const loud = Math.min(1, e.speed / 9);
    if (e.what === 'ball') (heap ? tumble : bounce)(Math.min(0.7, loud));
    else if (e.what === 'iron') knock(Math.min(1, e.speed / 6));
    else if (e.what === 'tile' || e.what === 'bead' || e.what === 'balloon') click(Math.min(0.6, e.speed / 6));
    else knock(Math.min(0.7, loud));
  }, [bounce, click, heap, knock, tumble]);

  const tick = useCallback(({ timeSincePreviousFrame }: { timeSincePreviousFrame: number | null }) => {
    'worklet';
    if (there.value < 1) return;
    const s = state.value;
    s.owed += (timeSincePreviousFrame ?? 0) / 1000;
    if (s.owed < STEADY) return;
    let seconds = Math.min(0.05, s.owed);
    s.owed = 0;
    // A picture that is nearly on time is on time. Otherwise now and then one has a step more or less, and the world limps.
    const steps = Math.round(seconds * 120) / 120;
    if (Math.abs(seconds - steps) < 0.0025) seconds = steps;
    s.clock += seconds;

    const t = toy.value;
    const down = tilt.value;
    feel(down, reading.x.value, reading.y.value, seconds);
    if (swingBob(down, seconds)) bobs.value = s.clock;
    const events = runToy(t, seconds, down.gx, down.gy);
    let loudest: (ToyEvent & { type: 'hit' }) | null = null;
    for (let i = 0; i < events.length; i++) {
      const e = events[i];
      if (e.type === 'score') {
        dip.value = withSequence(withTiming(0.1, { duration: 80 }), withTiming(0, { duration: 220 }));
        burst.value = withSequence(withTiming(0, { duration: 0 }), withTiming(1, { duration: 800 }));
        scheduleOnRN(star);
        continue;
      }
      if (!loudest || e.speed > loudest.speed) loudest = e;
    }
    if (loudest && loudest.speed > 1) {
      const e = loudest;
      const small = e.what === 'bead' || e.what === 'tile' || e.what === 'balloon';
      if (e.speed > 2 && !e.edge && !small) fx.puffs.value = addPuff(fx.puffs.value, { ...e.hit, kind: 'dust', power: Math.min(1.2, 0.3 + e.speed / 10), born: s.clock });
      // A heap is heard as one: a gap after each sound, unless the next one is clearly harder.
      const since = s.clock - s.knocked;
      if (since > KNOCK_GAP || (since > 0.03 && e.speed > s.loud * 1.7)) {
        s.knocked = s.clock;
        s.loud = e.speed;
        scheduleOnRN(hear, e);
      }
    }
    s.idle = asleep(t) ? s.idle + seconds : 0;
    if (s.idle > 1) return; // all is still, so there is nothing to draw
    fx.clock.value = s.clock;

    // The fastest ball draws the streak.
    let ball = -1;
    let best = 0;
    for (let i = 0; i < t.loose; i++) {
      if (t.kinds[i] !== 'ball') continue;
      const b = t.bodies[i];
      const speed = Math.sqrt(b.vx * b.vx + b.vy * b.vy) / 100 + (i === s.ball ? 1 : 0);
      if (speed > best) { best = speed; ball = i; }
    }
    if (ball >= 0) {
      if (ball !== s.ball) { s.tail = []; best += 1; }
      s.ball = ball;
      const old = s.tail;
      const tail = [t.bodies[ball].x, t.bodies[ball].y];
      for (let i = 0; i < old.length && i < TAIL * 2 - 2; i++) tail.push(old[i]);
      s.tail = tail;
      fx.tail.value = tail;
      // Everything falls harder here than in a level, so it takes more to catch fire.
      fx.heat.value = Math.max(0, Math.min(1, (best - 1 - HOT * 1.5 + 0.6) / 0.6));
    }
    beat.value = s.clock;
  }, [beat, bobs, burst, dip, fx, hear, reading, star, state, there, tilt, toy]);
  const { setActive } = useFrameCallback(tick, false);
  useEffect(() => {
    setActive(shown && ready);
    return () => setActive(false);
  }, [ready, setActive, shown, tick]);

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

  const skins = useMemo(() => skinsOf(plan, scene, set), [plan, scene, set]);
  const bolts = useMemo(() => (plan.pins ?? []).map((p) => (p.bolt ? { x: p.bolt.x, y: p.bolt.y, turn: p.bolt.turn * RAD } : null)), [plan]);
  const hinges = useMemo(() => (plan.boards ?? []).map((b) => (b.look === 'beam' ? 'hinge' : 'screw')), [plan]);
  const most = useMemo(() => skins.reduce((n, s) => n + 1 + s.stamps.length, 0) + bolts.length + hinges.length + (plan.ropes ?? []).reduce((n, r) => n + Math.ceil(r.long / (CORD / 2)) + 1, 0), [bolts, hinges, plan, skins]);
  const { left, right, top } = room;
  const draw = useCallback((put: Put) => {
    'worklet';
    if (beat.value < 0) return;
    const { bodies, lines, loose, moving, pins } = toy.value;
    const way = tilt.value.counts * RAD;
    const slant = Math.max(-0.6, Math.min(0.6, way)); // what is screwed to the wall has its shadow painted, so the others may not turn far
    const sx = SHADE * Math.sin(slant);
    const sy = SHADE * Math.cos(slant);
    for (let i = 0; i < moving; i++) {
      const b = bodies[i];
      const off = skins[i].off;
      put(skins[i].shade, b.x + off * Math.cos(b.turn) + sx, b.y + off * Math.sin(b.turn) + sy, b.turn, 1);
    }
    for (let i = loose; i < moving; i++) {
      const b = bodies[i];
      const off = skins[i].off;
      put(skins[i].stamps[0], b.x + off * Math.cos(b.turn), b.y + off * Math.sin(b.turn), b.turn, 1);
      put(hinges[i - loose], b.x, b.y, 0, 1);
    }
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i];
      // A loose rope hangs in a bow.
      const a = bodies[l.from];
      const o = bodies[l.to];
      const x1 = a.x + l.ax * Math.cos(a.turn) - l.ay * Math.sin(a.turn);
      const y1 = a.y + l.ax * Math.sin(a.turn) + l.ay * Math.cos(a.turn);
      const x2 = o.x + l.bx * Math.cos(o.turn) - l.by * Math.sin(o.turn);
      const y2 = o.y + l.bx * Math.sin(o.turn) + l.by * Math.cos(o.turn);
      const far = Math.hypot(x2 - x1, y2 - y1);
      const bow = far < l.long - 2 ? Math.sqrt(0.375 * (l.long * l.long - far * far)) * 2 : 0;
      const n = Math.ceil(l.long / (bow ? CORD / 2 : CORD - 4)); // in a bow the pieces at the ends are longer
      let px = x1;
      let py = y1;
      for (let k = 1; k <= n; k++) {
        const u = k / n;
        const h = bow * 2 * u * (1 - u);
        const qx = Math.min(right - 2, Math.max(left + 2, x1 + (x2 - x1) * u + Math.sin(way) * h));
        const qy = Math.min(BOARD.height - 2, Math.max(top, y1 + (y2 - y1) * u + Math.cos(way) * h));
        put('cord', (px + qx) / 2, (py + qy) / 2, Math.atan2(qy - py, qx - px), 1);
        px = qx;
        py = qy;
      }
    }
    for (let i = loose - 1; i >= 0; i--) {
      const b = bodies[i];
      const { stamps, turns } = skins[i];
      for (let k = 0; k < stamps.length; k++) put(stamps[k], b.x, b.y, turns[k] ? b.turn : 0, 1);
    }
    for (let i = 0; i < bolts.length; i++) {
      const at = bolts[i];
      if (at) put('bolt', at.x, at.y, at.turn + (pins[i].on ? 0 : Math.PI / 2), 1);
    }
  }, [beat, bolts, hinges, left, right, skins, tilt, top, toy]);

  const hangs = plan.bob;
  const drawBob = useCallback((put: Put) => {
    'worklet';
    if (bobs.value < 0) return;
    const a = tilt.value.bob;
    const x = hangs + Math.sin(a) * (BOB / 2);
    const y = room.top + Math.cos(a) * (BOB / 2);
    put('shBob', x + 2 * Math.sin(a) + 1.5, y + 4, -a, 1);
    put('bob', x, y, -a, 1);
  }, [bobs, hangs, room, tilt]);

  return (
    <GestureDetector gesture={gesture}>
      <View style={{ width, height }} accessible accessibilityRole="header" accessibilityLabel="Physi">
        <Animated.View style={[styles.fill, fade]}>
          <Canvas style={{ width, height }}>
            <Group transform={[{ scale }, { translateX: -area.left }, { translateY: -area.top }]}>
              <Wall name={name} plan={plan} room={room} area={area} light={light} scale={scale} onReady={onReady} />
              <Sprites sheet={sheet} most={2} draw={drawBob} />
              <Comet sheet={sheet} fx={fx} />
              <Sprites sheet={sheet} most={most} draw={draw} />
              {plan.basket && <BasketFront {...plan.basket} sag={dip} />}
              <Puffs sheet={sheet} fx={fx} basket={plan.basket ?? NOWHERE} burst={burst} />
              <Front name={name} plan={plan} area={area} light={light} top={room.top} />
            </Group>
          </Canvas>
        </Animated.View>
        {shown && !calm && Platform.OS === 'ios' && <Sensor to={reading} />}
      </View>
    </GestureDetector>
  );
});

const NOWHERE = { x: -999, y: -999 };

/** Feels where down is. `GRAVITY` is the clean signal: the phone's own movements are taken out. */
function Sensor({ to: { x, y } }: { to: Reading }) {
  const { sensor } = useAnimatedSensor(SensorType.GRAVITY, { interval: 16 });
  useAnimatedReaction(() => sensor.value, (now) => {
    x.value = now.x;
    y.value = now.y;
  });
  return null;
}

const styles = StyleSheet.create({ fill: { flex: 1, backgroundColor: C.dark } });
