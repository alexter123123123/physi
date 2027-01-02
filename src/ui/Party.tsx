import { Atlas, Canvas, useImage, useRectBuffer, useRSXformBuffer } from '@shopify/react-native-skia';
import { memo, useEffect, useMemo, type ReactNode } from 'react';
import { Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, {
  cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring, withTiming,
} from 'react-native-reanimated';

import type { Level } from '../game/types';
import { CHAPTERS, label } from '../levels';
import type { Feedback } from './feedback';
import { C, FONT } from './theme';

const STAR = require('../../assets/menu/star-big.png');
const EMPTY = require('../../assets/menu/star-big-empty.png');
const REPLAY = require('../../assets/menu/replay.png');
const LIT = require('../../assets/menu/lamp-lit.png');
const DARK = require('../../assets/menu/lamp.png');
const LIGHT = require('../../assets/menu/lamp-light.png');
const RAYS = require('../../assets/menu/rays.png');

const PERFECT = ['A perfect run!', 'Not one star left behind!', 'The whole workshop is cheering!', 'Smooth as fresh paint!', 'What a machine!'];
const FIRST_STAR = 350; // milliseconds after the card appears
const STAR_GAP = 260;
const LASTS = 4.6; // seconds of confetti

/** `got` is what this win is worth, `caught` the stars of the run, `had` the most ever won here. `helped`: a star went for a tip, so the lamp sits in the first seat and the first star went into it. */
type Props = { open: boolean; level: Level; got: number; caught: number; had?: number; helped: boolean; feedback: Feedback; onNext?: () => void; onAgain: () => void; onMenu: () => void };

/**
 * The party after a win: confetti, the stars one by one, and where to go next.
 * It is built while the level is being played and waits, unseen, so it can start without a hitch.
 */
export const Party = memo(function Party({ open, level, got, caught, had = 0, helped, feedback, onNext, onAgain, onMenu }: Props) {
  const { width } = useWindowDimensions();
  const still = useReducedMotion();
  const total = level.stars.length;
  const left = total - got;
  const first = helped ? 1 : 0; // the seat of the first star
  const chapter = CHAPTERS.find((c) => c.levels.includes(level)); // none for a trial
  const last = !!chapter && chapter.levels.at(-1) === level;
  const following = last ? CHAPTERS[chapter.number] : undefined;

  useEffect(() => {
    if (still || !open) return;
    const dings = Array.from({ length: got }, (_, i) => setTimeout(feedback.star, FIRST_STAR + (i + first) * STAR_GAP));
    return () => dings.forEach(clearTimeout);
  }, [feedback, first, got, open, still]);

  const show = useSharedValue(0);
  useEffect(() => {
    show.value = !open ? 0 : still ? 1 : withSpring(1, { mass: 1, damping: 15, stiffness: 210 });
  }, [open, show, still]);
  const dim = useAnimatedStyle(() => ({ opacity: Math.min(1, show.value) }));
  const rise = useAnimatedStyle(() => ({ opacity: Math.min(1, show.value * 1.5), transform: [{ scale: 0.8 + 0.2 * show.value }] }));

  const line = helped && caught > 0
    ? had > got ? `Your best here is still ${had} ${had === 1 ? 'star' : 'stars'}.` : 'Win without the lamp for one more star.'
    : left === 0
    ? PERFECT[level.number % PERFECT.length]
    : left === 1 ? 'One star is still up there.' : `${left} stars are still up there.`;
  return (
    <View style={[styles.fill, !open && styles.away]} pointerEvents={open ? 'auto' : 'none'} aria-hidden={!open} accessibilityViewIsModal={open}>
      <Animated.View style={[styles.fill, styles.dim, dim]} />
      {!still && <Rays on={open && left === 0} />}
      <View style={styles.middle} pointerEvents={open ? 'box-none' : 'none'}>
        <Animated.View style={[styles.card, { width: Math.min(width - 48, width >= 700 ? 440 : 350) }, rise]}>
          <View style={styles.stars} accessible accessibilityLabel={`${got} of ${total} stars`}>
            {level.stars.map((_, i) => helped && i === 0 ? <BigLamp key={i} lit={caught > 0} /> : <BigStar key={i} index={i} won={open && i < got + first} raised={i === 1} still={still} />)}
          </View>
          <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2} accessibilityRole="header">
            {last ? `Chapter ${label(chapter)} complete!` : 'Congratulations!'}
          </Text>
          <Text style={styles.count} maxFontSizeMultiplier={1.2}>{got} of {total} stars</Text>
          <Text style={styles.line} maxFontSizeMultiplier={1.2}>
            {helped ? line : following ? `Next up: ${following.name}` : last ? 'That was the last level so far.' : line}
          </Text>
          <Pressable accessibilityRole="button" disabled={!open} onPress={onNext ?? onMenu} style={({ pressed }) => [styles.main, pressed && styles.down]}>
            <Text style={styles.mainText} maxFontSizeMultiplier={1.2}>{!onNext ? 'Levels' : following ? 'Next chapter' : 'Next level'}</Text>
          </Pressable>
          <View style={styles.row}>
            <Side label="Replay" open={open} onPress={onAgain}><Image source={REPLAY} style={styles.icon} fadeDuration={0} /></Side>
            {onNext && (
              <Side label="Levels" open={open} onPress={onMenu}>
                <View style={styles.squares}>{[0, 1, 2, 3].map((i) => <View key={i} style={styles.square} />)}</View>
              </Side>
            )}
          </View>
        </Animated.View>
      </View>
      {!still && <View style={styles.fill} pointerEvents="none"><Confetti on={open} count={open ? 30 + got * 30 : MOST} /></View>}
    </View>
  );
});

function Side({ label, open, onPress, children }: { label: string; open: boolean; onPress: () => void; children: ReactNode }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={!open} onPress={onPress} style={({ pressed }) => [styles.side, pressed && styles.down]}>
      {children}
      <Text style={styles.sideText} maxFontSizeMultiplier={1.2}>{label}</Text>
    </Pressable>
  );
}

/** Light behind the window, for a win with every star. It comes with the last star. */
function Rays({ on }: { on: boolean }) {
  const { width } = useWindowDimensions();
  const size = Math.min(1100, width * 2.1);
  const grow = useSharedValue(0);
  useEffect(() => {
    if (!on) return;
    grow.value = withDelay(FIRST_STAR + 2 * STAR_GAP + 120, withSpring(1, { mass: 1, damping: 13, stiffness: 120 }));
    return () => {
      cancelAnimation(grow);
      grow.value = 0;
    };
  }, [grow, on]);
  const style = useAnimatedStyle(() => ({ opacity: Math.min(1, grow.value), transform: [{ rotate: `${(1 - grow.value) * -40}deg` }, { scale: grow.value }] }));
  return (
    <View style={styles.middle} pointerEvents="none">
      <Animated.Image source={RAYS} style={[{ width: size, height: size }, style]} fadeDuration={0} />
    </View>
  );
}

/** In the seat of the star that went for a tip. */
const BigLamp = ({ lit }: { lit: boolean }) => (
  <View style={styles.star}>
    {lit && <Image source={LIGHT} style={styles.light} fadeDuration={0} />}
    <Image source={lit ? LIT : DARK} style={styles.lamp} fadeDuration={0} />
  </View>
);

/** Falls onto its place from close to the eye. */
function BigStar({ index, won, raised, still }: { index: number; won: boolean; raised: boolean; still: boolean }) {
  const pop = useSharedValue(0);
  useEffect(() => {
    pop.value = !won ? 0 : still ? 1 : withDelay(FIRST_STAR + index * STAR_GAP, withSpring(1, { mass: 1, damping: 9, stiffness: 260 }));
  }, [index, pop, still, won]);
  const style = useAnimatedStyle(() => ({ opacity: Math.min(1, pop.value * 4), transform: [{ rotate: `${(1 - pop.value) * -1.2}rad` }, { scale: 1 + (1 - pop.value) * 1.8 }] }));
  return (
    <View style={raised ? styles.raised : styles.star}>
      <Image source={EMPTY} style={styles.picture} fadeDuration={0} />
      <Animated.Image source={STAR} style={[styles.picture, style]} fadeDuration={0} />
    </View>
  );
}

const MOST = 120;
const SHEET = { colours: 5, frames: 8, cell: 48, paper: 42 }; // how assets/menu/confetti.png is laid out

/** All paper comes from one small picture and is drawn in one go, so 120 pieces cost about as much as one. */
const Confetti = memo(function Confetti({ on, count }: { on: boolean; count: number }) {
  const { width, height } = useWindowDimensions();
  const paper = useImage(require('../../assets/menu/confetti.png'));
  const time = useSharedValue(0);
  useEffect(() => {
    if (!on) return;
    time.value = 0;
    time.value = withTiming(LASTS, { duration: LASTS * 1000, easing: Easing.linear });
    return () => {
      cancelAnimation(time);
      time.value = 0;
    };
  }, [on, time]);
  const bits = useMemo(() => Array.from({ length: MOST }, (_, i) => {
    const any = (n: number) => Math.abs(Math.sin((i + 1) * n) * 9301.7) % 1;
    return {
      x: width / 2 + (any(1.3) - 0.5) * 120, vx: (any(2.1) - 0.5) * width * 1.1, vy: -(0.12 + any(3.7) * 0.42) * height,
      fall: height * (0.3 + (i % SHEET.colours) * 0.025), spin: 3 + any(4.9) * 9, scale: (9 + any(5.3) * 6) / SHEET.paper,
    };
  }), [height, width]);
  const from = height * 0.42;
  const { cell, colours, frames } = SHEET;
  const transforms = useRSXformBuffer(MOST, (form, i) => {
    'worklet';
    const t = time.value;
    if (t === 0 || i >= count) {
      form.set(0, 0, -99, -99);
      return;
    }
    const b = bits[i];
    const drift = 1 - Math.exp(-1.6 * t); // the air slows them down
    const x = b.x + b.vx * drift + Math.sin(t * b.spin) * 8;
    const y = from + b.vy * drift + b.fall * (t - (1 - Math.exp(-2 * t)) / 2);
    const lean = Math.sin(t * b.spin * 0.4 + i) * 0.6;
    const c = Math.cos(lean) * b.scale;
    const s = Math.sin(lean) * b.scale;
    form.set(c, s, x - (c - s) * (cell / 2), y - (s + c) * (cell / 2));
  });
  const sprites = useRectBuffer(MOST, (r, i) => {
    'worklet';
    const turn = Math.floor(((time.value * bits[i].spin) / Math.PI) * frames) % frames; // turns over as it falls
    r.setXYWH(turn * cell, (i % colours) * cell, cell, cell);
  });
  return (
    <Canvas style={{ width, height }}>
      <Atlas image={paper} sprites={sprites} transforms={transforms} />
    </Canvas>
  );
});

const styles = StyleSheet.create({
  fill: { ...StyleSheet.absoluteFill },
  dim: { backgroundColor: 'rgba(43,27,14,0.55)' },
  middle: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: C.sheet, borderRadius: 18, borderWidth: 6, borderColor: C.walnut[1], padding: 18, paddingTop: 22, alignItems: 'center' },
  stars: { flexDirection: 'row', height: 96, alignItems: 'flex-end' },
  star: { width: 80, height: 80 },
  raised: { width: 80, height: 80, marginBottom: 14 },
  title: { fontFamily: FONT, fontSize: 31, color: C.ink, marginTop: 6 },
  count: { fontFamily: FONT, fontSize: 19, color: C.red, marginTop: 4 },
  line: { fontFamily: FONT, fontSize: 16, color: C.ink, marginTop: 4, marginHorizontal: -10, textAlign: 'center' }, // one line on the narrowest phone as well
  main: { alignSelf: 'stretch', minHeight: 60, marginTop: 18, borderRadius: 14, borderWidth: 3, borderColor: C.brass[1], backgroundColor: C.red, alignItems: 'center', justifyContent: 'center' },
  mainText: { fontFamily: FONT, fontSize: 23, color: '#fff3dd' },
  row: { alignSelf: 'stretch', flexDirection: 'row', gap: 10, marginTop: 10 },
  side: { flex: 1, minHeight: 50, borderRadius: 12, borderWidth: 2, borderColor: 'rgba(23,50,74,0.35)', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  sideText: { fontFamily: FONT, fontSize: 17, color: C.ink },
  icon: { width: 30, height: 30 },
  squares: { width: 24, height: 24, flexDirection: 'row', flexWrap: 'wrap', gap: 4, alignContent: 'center', justifyContent: 'center' },
  square: { width: 8, height: 8, borderRadius: 2, backgroundColor: C.ink },
  picture: { ...StyleSheet.absoluteFill, width: 80, height: 80 },
  lamp: { position: 'absolute', width: 57, height: 76, left: 11, top: 0 },
  light: { position: 'absolute', width: 124, height: 124, left: -22, top: -10 },
  /** Out of reach as well as unseen: in a browser, pictures inside still caught the finger. */
  away: { opacity: 0, transform: [{ translateX: 5000 }] },
  down: { opacity: 0.75 },
});
