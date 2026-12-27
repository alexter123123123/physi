import { Canvas, Group, Path, RoundedRect, Skia } from '@shopify/react-native-skia';
import { memo, useEffect, useMemo, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing, useAnimatedStyle, useDerivedValue, useReducedMotion, useSharedValue, withDelay, withSpring, withTiming, type SharedValue,
} from 'react-native-reanimated';

import type { Level } from '../game/types';
import { CHAPTERS } from '../levels';
import { StarShape } from './art';
import type { Feedback } from './feedback';
import { C, FONT } from './theme';

const PERFECT = ['A perfect run!', 'Not one star left behind!', 'The whole workshop is cheering!', 'Smooth as fresh paint!', 'What a machine!'];
const FIRST_STAR = 350; // milliseconds after the card appears
const STAR_GAP = 260;
const LASTS = 4.6; // seconds of confetti

type Props = { level: Level; got: number; feedback: Feedback; onNext?: () => void; onAgain: () => void; onMenu: () => void };

/** The party after a win: confetti, the stars one by one, and where to go next. */
export function WinCard({ level, got, feedback, onNext, onAgain, onMenu }: Props) {
  const { width } = useWindowDimensions();
  const still = useReducedMotion();
  const total = level.stars.length;
  const left = total - got;
  const c = CHAPTERS.findIndex(({ levels }) => levels.at(-1) === level);
  const following = c >= 0 ? CHAPTERS[c + 1] : undefined;

  useEffect(() => {
    if (still) return;
    const dings = Array.from({ length: got }, (_, i) => setTimeout(feedback.star, FIRST_STAR + i * STAR_GAP));
    return () => dings.forEach(clearTimeout);
  }, [feedback, got, still]);

  const show = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    show.value = withSpring(1, { mass: 1, damping: 15, stiffness: 210 });
  }, [show]);
  const dim = useAnimatedStyle(() => ({ opacity: Math.min(1, show.value) }));
  const rise = useAnimatedStyle(() => ({ opacity: Math.min(1, show.value * 1.5), transform: [{ scale: 0.8 + 0.2 * show.value }] }));

  const line = left === 0
    ? PERFECT[level.number % PERFECT.length]
    : left === 1 ? 'One star is still up there.' : `${left} stars are still up there.`;
  return (
    <View style={styles.fill} accessibilityViewIsModal>
      <Animated.View style={[styles.fill, styles.dim, dim]} />
      <View style={styles.middle} pointerEvents="box-none">
        <Animated.View style={[styles.card, { width: Math.min(width - 48, width >= 700 ? 440 : 350) }, rise]}>
          <View style={styles.stars} accessible accessibilityLabel={`${got} of ${total} stars`}>
            {level.stars.map((_, i) => <BigStar key={i} index={i} won={i < got} raised={i === 1} still={still} />)}
          </View>
          <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2} accessibilityRole="header">
            {c >= 0 ? `Chapter ${c + 1} complete!` : 'Congratulations!'}
          </Text>
          <Text style={styles.count} maxFontSizeMultiplier={1.2}>{got} of {total} stars</Text>
          <Text style={styles.line} maxFontSizeMultiplier={1.2}>
            {following ? `Next up: ${following.name}` : c >= 0 ? 'That was the last level so far.' : line}
          </Text>
          <Pressable accessibilityRole="button" onPress={onNext ?? onMenu} style={({ pressed }) => [styles.main, pressed && styles.down]}>
            <Text style={styles.mainText} maxFontSizeMultiplier={1.2}>{onNext ? 'Next level' : 'All levels'}</Text>
          </Pressable>
          <View style={styles.row}>
            <Side label="Replay" onPress={onAgain}>
              <Path path="M-6.5 -6.5A9.2 9.2 0 1 1 -6.5 6.5" style="stroke" strokeWidth={3} strokeCap="round" color={C.ink} />
              <Path path="M-12 -13V-2H-1Z" color={C.ink} />
            </Side>
            {onNext && (
              <Side label="Menu" onPress={onMenu}>
                {[-10, 2].flatMap((x) => [-10, 2].map((y) => <RoundedRect key={`${x} ${y}`} x={x} y={y} width={8} height={8} r={2} color={C.ink} />))}
              </Side>
            )}
          </View>
        </Animated.View>
      </View>
      {!still && <View style={styles.fill} pointerEvents="none"><Confetti count={30 + got * 30} /></View>}
    </View>
  );
}

function Side({ label, onPress, children }: { label: string; onPress: () => void; children: ReactNode }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.side, pressed && styles.down]}>
      <Canvas style={styles.icon}><Group transform={[{ translateX: 15 }, { translateY: 15 }]}>{children}</Group></Canvas>
      <Text style={styles.sideText} maxFontSizeMultiplier={1.2}>{label}</Text>
    </Pressable>
  );
}

function BigStar({ index, won, raised, still }: { index: number; won: boolean; raised: boolean; still: boolean }) {
  const pop = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    pop.value = withDelay(FIRST_STAR + index * STAR_GAP, withSpring(1, { mass: 1, damping: 9, stiffness: 260 }));
  }, [index, pop]);
  const transform = useDerivedValue(() => [{ translateX: 40 }, { translateY: 42 }, { rotate: (1 - pop.value) * -1.2 }, { scale: pop.value }]);
  return (
    <Canvas style={raised ? styles.raised : styles.star}>
      <Group transform={[{ translateX: 40 }, { translateY: 42 }]}><StarShape size={29} outline="rgba(23,50,74,0.35)" /></Group>
      {won && <Group transform={transform}><StarShape size={30} /></Group>}
    </Canvas>
  );
}

const COLOURS = [C.redLight, C.brass[0], C.balloon[0], '#7fb56c', C.cream];

const Confetti = memo(function Confetti({ count }: { count: number }) {
  const { width, height } = useWindowDimensions();
  const time = useSharedValue(0);
  useEffect(() => {
    time.value = withTiming(LASTS, { duration: LASTS * 1000, easing: Easing.linear });
  }, [time]);
  const bits = useMemo(() => Array.from({ length: count }, (_, i) => {
    const any = (n: number) => Math.abs(Math.sin((i + 1) * n) * 9301.7) % 1;
    return { x: width / 2 + (any(1.3) - 0.5) * 120, vx: (any(2.1) - 0.5) * width * 1.1, vy: -(0.12 + any(3.7) * 0.42) * height, spin: 3 + any(4.9) * 9, size: 9 + any(5.3) * 6 };
  }), [count, height, width]);
  return (
    <Canvas style={{ width, height }}>
      {COLOURS.map((color, i) => <Bits key={color} bits={bits.filter((_, n) => n % COLOURS.length === i)} color={color} from={height * 0.42} fall={height * (0.3 + i * 0.025)} time={time} />)}
    </Canvas>
  );
});

type Bit = { x: number; vx: number; vy: number; spin: number; size: number };

/** All bits of one colour in a single shape, so the party stays cheap to draw. */
function Bits({ bits, color, from, fall, time }: { bits: Bit[]; color: string; from: number; fall: number; time: SharedValue<number> }) {
  const shape = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    const t = time.value;
    const drift = 1 - Math.exp(-1.6 * t); // the air slows them down
    for (const b of bits) {
      const x = b.x + b.vx * drift + Math.sin(t * b.spin) * 8;
      const y = from + b.vy * drift + fall * (t - (1 - Math.exp(-2 * t)) / 2);
      const w = b.size;
      const h = b.size * 0.6 * Math.cos(t * b.spin); // turns over as it falls
      p.moveTo(x - w / 2, y - h / 2).lineTo(x + w / 2, y - h / 3).lineTo(x + w / 2, y + h / 2).lineTo(x - w / 2, y + h / 3).close();
    }
    return p.detach();
  });
  return <Path path={shape} color={color} />;
}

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
  line: { fontFamily: FONT, fontSize: 16, color: C.ink, marginTop: 4, textAlign: 'center' },
  main: { alignSelf: 'stretch', minHeight: 60, marginTop: 18, borderRadius: 14, borderWidth: 3, borderColor: C.brass[1], backgroundColor: C.red, alignItems: 'center', justifyContent: 'center' },
  mainText: { fontFamily: FONT, fontSize: 23, color: '#fff3dd' },
  row: { alignSelf: 'stretch', flexDirection: 'row', gap: 10, marginTop: 10 },
  side: { flex: 1, minHeight: 50, borderRadius: 12, borderWidth: 2, borderColor: 'rgba(23,50,74,0.35)', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  sideText: { fontFamily: FONT, fontSize: 17, color: C.ink },
  icon: { width: 30, height: 30 },
  down: { opacity: 0.75 },
});
