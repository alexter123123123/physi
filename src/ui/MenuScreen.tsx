import { Canvas } from '@shopify/react-native-skia';
import { StatusBar } from 'expo-status-bar';
import { memo, useEffect, useRef } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import { useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Level } from '../game/types';
import { CHAPTERS, LEVELS } from '../levels';
import { isOpen, upNext, type Best } from '../levels/progress';
import { PlayButton } from './GameScreen';
import { PICTURES } from './pictures';
import { C, FONT } from './theme';

const STAR = require('../../assets/menu/star.png');
const EMPTY = require('../../assets/menu/star-empty.png');
const LOCK = require('../../assets/menu/lock.png');

const EDGE = 16;
const GAP = 12;
const RATIO = 520 / 390; // of the level pictures
const LABEL = 46; // name and stars under a picture
const HEAD = 84;
const BENCH = 100;
const PLAY = { x: 46, y: 46, r: 36 };

type Props = { best: Best; onOpen: (at: number) => void };

export function MenuScreen({ best, onOpen }: Props) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const columns = width >= 700 ? 6 : 3;
  const tile = Math.floor((width - EDGE * 2 - GAP * (columns - 1)) / columns);
  const row = tile * RATIO + LABEL + GAP;
  const foot = Math.max(insets.bottom, 12);
  const next = upNext(best);
  const goOn = LEVELS[next];

  // Keep the level to play next in view, also after coming back from a level further on.
  const list = useRef<ScrollViewInstance>(null);
  let top = 0;
  let first = 0;
  for (const { levels } of CHAPTERS) {
    if (next < first + levels.length) {
      top += HEAD + Math.floor((next - first) / columns) * row;
      break;
    }
    top += HEAD + Math.ceil(levels.length / columns) * row;
    first += levels.length;
  }
  const room = height - insets.top - BENCH - foot;
  const from = Math.max(0, top - Math.max(HEAD, (room - row) / 2));
  useEffect(() => list.current?.scrollTo({ y: from, animated: false }), [from]);

  const pressed = useSharedValue(1);
  return (
    <View style={[styles.fill, { paddingTop: insets.top }]}>
      <StatusBar style="dark" />
      <ScrollView ref={list} contentOffset={{ x: 0, y: from }} contentContainerStyle={styles.list}>
        {CHAPTERS.map(({ name, levels }, c) => {
          const won = levels.reduce((n, l) => n + (best[l.number] ?? 0), 0);
          const all = levels.reduce((n, l) => n + l.stars.length, 0);
          const passed = `${levels.filter((l) => best[l.number] !== undefined).length} of ${levels.length} levels`;
          return (
            <View key={name}>
              <View style={styles.head} accessible accessibilityRole="header" accessibilityLabel={`Chapter ${c + 1}, ${name}. ${passed}, ${won} of ${all} stars`}>
                <View style={styles.fit}>
                  <Text style={styles.chapter} maxFontSizeMultiplier={1.2}>Chapter {c + 1}</Text>
                  <Text style={styles.name} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}>{name}</Text>
                </View>
                <View style={styles.tally}>
                  <Text style={styles.count} maxFontSizeMultiplier={1.2}>{passed}</Text>
                  <View style={styles.row}>
                    <Text style={styles.count} maxFontSizeMultiplier={1.2}>{won} of {all}</Text>
                    <Stars won={1} of={1} size={19} />
                  </View>
                </View>
              </View>
              <View style={styles.grid}>
                {levels.map((level) => {
                  const at = LEVELS.indexOf(level);
                  return (
                    <Tile
                      key={level.number} level={level} at={at} width={tile} stars={best[level.number]}
                      open={isOpen(best, at)} next={at === next} onOpen={onOpen}
                    />
                  );
                })}
              </View>
            </View>
          );
        })}
      </ScrollView>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Play level ${goOn.number}, ${goOn.name}`}
        onPressIn={() => { pressed.value = withTiming(0.92, { duration: 60 }); }}
        onPressOut={() => { pressed.value = withSpring(1, { mass: 1, damping: 9, stiffness: 320 }); }}
        onPress={() => onOpen(next)}
        style={[styles.bench, { height: BENCH + foot, paddingBottom: foot }]}
      >
        <Text style={styles.goOn} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}>{goOn.number}. {goOn.name}</Text>
        <Canvas style={styles.play}><PlayButton L={{ play: PLAY }} icon="edit" pressed={pressed} nudge={false} /></Canvas>
      </Pressable>
    </View>
  );
}

type TileProps = {
  level: Level; at: number; width: number;
  /** Most stars won here. Left out until the first win. */
  stars?: number;
  open: boolean;
  /** The level to play next. */
  next: boolean;
  onOpen: (at: number) => void;
};

const Tile = memo(function Tile({ level, at, width, stars, open, next, onOpen }: TileProps) {
  const { number, name } = level;
  const size = { width, height: width * RATIO };
  const label = !open ? `Level ${number}, locked` : `Level ${number}, ${name}. ${stars === undefined ? 'Not won yet' : `${stars} of ${level.stars.length} stars`}`;
  return (
    <Pressable
      disabled={!open} onPress={() => onOpen(at)} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !open, selected: next }}
      style={({ pressed }) => [{ width }, pressed && styles.down]}
    >
      <View style={[styles.card, size, !open && styles.shut, next && styles.next]}>
        {open ? <Image source={PICTURES[number]} style={styles.picture} fadeDuration={0} /> : <Image source={LOCK} style={styles.lock} fadeDuration={0} />}
      </View>
      <View style={styles.label}>
        <Text style={[styles.level, !open && styles.dim]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.1}>{open ? `${number}. ${name}` : number}</Text>
        {open && <Stars won={stars ?? 0} of={level.stars.length} size={18} />}
      </View>
    </Pressable>
  );
});

/** Plain images, because dozens of drawing surfaces would be heavy. */
const Stars = ({ won, of, size }: { won: number; of: number; size: number }) => (
  <View style={styles.stars}>
    {Array.from({ length: of }, (_, i) => <Image key={i} source={i < won ? STAR : EMPTY} style={{ width: size, height: size }} fadeDuration={0} />)}
  </View>
);

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.sheet },
  list: { paddingHorizontal: EDGE, paddingBottom: 12 },
  head: { height: HEAD, paddingBottom: 12, flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  fit: { flex: 1 },
  chapter: { fontFamily: FONT, fontSize: 15, color: C.red },
  name: { fontFamily: FONT, fontSize: 24, color: C.ink },
  tally: { alignItems: 'flex-end' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  count: { fontFamily: FONT, fontSize: 16, lineHeight: 22, color: C.ink },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  card: { borderRadius: 8, borderWidth: 2, borderColor: C.walnut[1], backgroundColor: C.sheet, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  next: { borderColor: C.red, borderWidth: 4 },
  shut: { borderColor: 'rgba(23,50,74,0.25)', borderStyle: 'dashed' },
  picture: { width: '100%', height: '100%' },
  stars: { flexDirection: 'row', gap: 2 },
  lock: { width: 40, height: 40 },
  down: { opacity: 0.7 },
  label: { height: LABEL, paddingTop: 5, alignItems: 'center' },
  level: { fontFamily: FONT, fontSize: 13.5, color: C.ink },
  dim: { opacity: 0.55 },
  bench: { backgroundColor: C.bench[1], borderTopWidth: 5, borderTopColor: '#8d6238', flexDirection: 'row', alignItems: 'center', paddingLeft: 24, paddingRight: 22, gap: 12 },
  goOn: { flex: 1, fontFamily: FONT, fontSize: 24, color: C.cream },
  play: { width: 92, height: 92 },
});
