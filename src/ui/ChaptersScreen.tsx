import { useFocusEffect, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CHAPTERS, label, LEVELS, range, type Chapter } from '../levels';
import { tally, upNext, type Best } from '../levels/progress';
import { useFeedback } from './feedback';
import { TopBar } from './MenuParts';
import { useSettings } from './settings';
import { C, FONT, FONT_SOFT, WALL } from './theme';

const LOCK = require('../../assets/menu/lock-mark.png');
const STAR = require('../../assets/menu/star.png');
const BALL = require('../../assets/menu/ball.png');
const BOARD = require('../../assets/menu/board.png');
const SHADE = require('../../assets/menu/shade.png');
const LIGHT = require('../../assets/menu/light.png');

/** The things on a chapter's shelf, by its label, and the same as a drawing while it is locked. Made by scripts/menu-stills.mts. */
const STILLS: Record<string, { real: number; drawn: number }> = {
  1: { real: require('../../assets/menu/still-1.png'), drawn: require('../../assets/menu/still-1-line.png') },
  2: { real: require('../../assets/menu/still-2.png'), drawn: require('../../assets/menu/still-2-line.png') },
  3: { real: require('../../assets/menu/still-3.png'), drawn: require('../../assets/menu/still-3-line.png') },
  4: { real: require('../../assets/menu/still-4.png'), drawn: require('../../assets/menu/still-4-line.png') },
  5: { real: require('../../assets/menu/still-5.png'), drawn: require('../../assets/menu/still-5-line.png') },
  6: { real: require('../../assets/menu/still-6.png'), drawn: require('../../assets/menu/still-6-line.png') },
  7: { real: require('../../assets/menu/still-7.png'), drawn: require('../../assets/menu/still-7-line.png') },
  X: { real: require('../../assets/menu/still-X.png'), drawn: require('../../assets/menu/still-X-line.png') },
};

/** Their size in points, and where the things in them stand. What is below hangs over the board: the shadow at their feet. */
const STILL = { width: 236, height: 172, foot: 160 };
const THICK = 14; // of a board
const BOARD_WIDTH = 1000; // of its picture. Each shelf shows another piece of it
const EDGE = 20;
const FALL = 560; // milliseconds from one shelf to the next, with the two small jumps after it

/** On an iPad the boards go from edge to edge and what is on them stays together. `k` is the size of everything. */
const sizes = (width: number) => {
  const inner = Math.min(width, 620);
  const k = inner / 428;
  return { inner, k, side: (width - inner) / 2, height: Math.round(STILL.foot * k) + THICK };
};

type Props = { best: Best; /** The chapter to show first: the one the player comes from. */ at?: number; onOpen: (chapter: number) => void; onBack: () => void };

/** One wall with a shelf for each chapter. The whole shelf is the button. Its levels are a page further. */
export function ChaptersScreen({ best, at, onOpen, onBack }: Props) {
  const list = useRef<ScrollViewInstance>(null);
  const { width } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  const here = CHAPTERS.findIndex((c) => c.levels.includes(LEVELS[upNext(best)]));
  const { height } = sizes(width);
  const from = at || here + 1;
  const ready = useRef({ room: 0, content: 0, from: 0 });

  // What the player came for is in sight. After that the page stays where the player leaves it.
  const show = (now: { room?: number; content?: number } = {}) => {
    Object.assign(ready.current, now);
    const { room, content, from: done } = ready.current;
    if (!room || !content || done === from) return;
    ready.current.from = from;
    if (!done ? from * height > room : at) list.current?.scrollTo({ y: (from - 1.7) * height, animated: false });
  };
  useEffect(() => show());

  return (
    <View style={styles.fill}>
      <StatusBar style="dark" />
      <TopBar title="Chapters" large onBack={onBack} />
      <ScrollView
        ref={list} contentContainerStyle={{ paddingBottom: bottom + 28 }}
        onLayout={(e) => show({ room: e.nativeEvent.layout.height })} onContentSizeChange={(_, content) => show({ content })}
      >
        {CHAPTERS.map((c, i) => <Shelf key={c.number} chapter={c} best={best} width={width} top={i === 0} here={i === here} onOpen={onOpen} />)}
      </ScrollView>
    </View>
  );
}

type ShelfProps = Pick<Props, 'best'> & {
  /** Left out on the chapter's own page, where its shelf is the head. */
  onOpen?: (chapter: number) => void;
  chapter: Chapter; width: number;
  /** Nothing above it. */
  top: boolean;
  /** The next level to play is in here: the ball lies on the board. */
  here?: boolean;
};

export function Shelf({ chapter, best, width, top, here = false, onOpen }: ShelfProps) {
  const { number, name, levels } = chapter;
  const { opened } = useSettings();
  const feedback = useFeedback();
  const { won, stars, of, open } = tally(best, chapter, opened);
  const before = CHAPTERS[number - 2]?.name;
  const spoken = `Chapter ${label(chapter)}, ${name}. ${range(chapter)}. ${open ? `${won} of ${levels.length} won, ${stars} of ${of} stars${here ? '. Play on here' : ''}` : `Locked. Finish ${before} first`}`;
  const { inner, side, k, height } = sizes(width);
  const cut = name.lastIndexOf(' ');
  const size = Math.round(inner / 14.9);
  const still = STILLS[label(chapter)];

  const lift = useSharedValue(0);
  const hop = useAnimatedStyle(() => ({ transform: [{ translateY: lift.value }] }));
  return (
    <Pressable
      disabled={!open || !onOpen} accessibilityRole={onOpen ? 'button' : 'header'} accessibilityLabel={spoken} accessibilityState={onOpen && { disabled: !open }}
      onPressIn={() => lift.set(withTiming(-7, { duration: 90, easing: Easing.out(Easing.quad) }))}
      onPressOut={() => lift.set(withTiming(0, { duration: 260, easing: Easing.bounce }))}
      onPress={() => { feedback.knock(0.35); onOpen?.(number); }}
      style={{ width, height }}
    >
      <Image source={LIGHT} style={[styles.light, { right: side - 50, width: 330 * k, height: 220 * k }, !open && styles.dim]} resizeMode="stretch" fadeDuration={0} />
      {!top && <Image source={SHADE} style={styles.shade} resizeMode="stretch" fadeDuration={0} />}
      <View style={styles.cut}><Image source={BOARD} style={[styles.board, { left: -((number * 217) % (BOARD_WIDTH - Math.min(width, 950))) }]} fadeDuration={0} /></View>
      <Animated.View style={[styles.still, { width: STILL.width * k, height: STILL.height * k, right: side - 8 * k }, hop]}>
        <Image source={open ? still?.real : still?.drawn} style={[styles.fit, !open && styles.drawn]} fadeDuration={0} />
      </Animated.View>
      {here && open && <Here key={number} chapter={chapter} best={best} from={-height} left={width - side - STILL.width * k - 26 - 8 * k} />}
      <View style={[styles.text, { left: side + EDGE }]}>
        <Text style={[styles.name, { fontSize: size, lineHeight: size + 1 }, !open && styles.dim]} maxFontSizeMultiplier={1.05}>{name.slice(0, cut)}{'\n'}{name.slice(cut + 1)}</Text>
        {open && stars > 0 && (
          <View style={styles.row}>
            <Image source={STAR} style={styles.star} fadeDuration={0} />
            <Text style={[styles.count, stars === of && styles.all]} maxFontSizeMultiplier={1.15}>{stars === of ? `All ${of}` : `${stars} of ${of}`}</Text>
          </View>
        )}
        {!open && <View style={styles.row}><Image source={LOCK} style={styles.lock} fadeDuration={0} /></View>}
      </View>
    </Pressable>
  );
}

let lies = 0; // the chapter on whose shelf the ball was seen last. It does not matter after the app is closed

/** The ball of the player. When a chapter has just been finished, it falls from that shelf to the next one: once, and only while somebody looks. */
function Here({ chapter: { number, levels }, best, from, left }: { chapter: Chapter; best: Best; from: number; left: number }) {
  const feedback = useFeedback();
  const still = useReducedMotion();
  const [moves] = useState(() => !still && number > 1 && lies !== number && best[levels[0].id] === undefined && best[CHAPTERS[number - 2].levels[0].id] !== undefined);
  const y = useSharedValue(moves ? from : 0);
  const falls = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));

  useFocusEffect(useCallback(() => {
    if (!moves || lies === number) {
      lies = number;
      return;
    }
    let knock = 0;
    const start = setTimeout(() => {
      lies = number;
      y.set(withSequence(
        withTiming(0, { duration: FALL * 0.62, easing: Easing.in(Easing.quad) }),
        withTiming(-9, { duration: FALL * 0.13, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: FALL * 0.13, easing: Easing.in(Easing.quad) }),
        withTiming(-2, { duration: FALL * 0.06 }), withTiming(0, { duration: FALL * 0.06 }),
      ));
      knock = setTimeout(() => feedback.knock(0.6), FALL * 0.62) as unknown as number;
    }, 650); // the page has slid in
    return () => { clearTimeout(start); clearTimeout(knock); };
  }, [feedback, moves, number, y]));

  return <Animated.Image source={BALL} style={[styles.ball, { left }, falls]} fadeDuration={0} />;
}

/**
 * The pictures of the shelves, out of sight on the home page, so that the phone has unpacked them when the player gets to the shelves.
 * They wait until the home page has come to rest, and come one at a time.
 */
export function ShelvesAhead({ best }: Pick<Props, 'best'>) {
  const { width } = useWindowDimensions();
  const { opened } = useSettings();
  const shown = useIsFocused();
  const [count, setCount] = useState(0);
  const { k } = sizes(width);
  useEffect(() => {
    if (!shown || count > CHAPTERS.length) return;
    const next = setTimeout(() => setCount(count + 1), count ? 200 : 4500);
    return () => clearTimeout(next);
  }, [count, shown]);
  return (
    <View style={styles.ahead} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {CHAPTERS.slice(0, count).map((c) => {
        const still = STILLS[label(c)];
        return <Image key={c.number} source={tally(best, c, opened).open ? still?.real : still?.drawn} style={{ position: 'absolute', width: STILL.width * k, height: STILL.height * k }} fadeDuration={0} />;
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.sheet },
  light: { position: 'absolute', top: -20, tintColor: WALL.light },
  shade: { position: 'absolute', left: 0, right: 0, top: 0, width: '100%', height: 20 },
  cut: { position: 'absolute', left: 0, right: 0, bottom: 0, height: THICK, overflow: 'hidden' },
  board: { width: BOARD_WIDTH, height: THICK },
  still: { position: 'absolute', top: 0 },
  fit: { width: '100%', height: '100%' },
  drawn: { tintColor: C.ink, opacity: 0.62 },
  ball: { position: 'absolute', bottom: THICK - 12, width: 44, height: 44 },
  text: { position: 'absolute', bottom: THICK + 14 },
  name: { fontFamily: FONT, letterSpacing: -0.2, color: C.ink },
  dim: { opacity: 0.55 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 7, minHeight: 21 },
  star: { width: 19, height: 19, marginTop: -2 },
  lock: { width: 16, height: 19, tintColor: WALL.soft },
  count: { fontFamily: FONT_SOFT, fontSize: 17, lineHeight: 21, color: WALL.soft, fontVariant: ['lining-nums'] },
  all: { color: WALL.gold },
  ahead: { position: 'absolute', left: 0, top: 0, width: 1, height: 1, overflow: 'hidden', opacity: 0 },
});
