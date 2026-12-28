import { StatusBar } from 'expo-status-bar';
import { useRef } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Level } from '../game/types';
import { CHAPTERS, LEVELS, type Chapter } from '../levels';
import { isOpen, tally, upNext, type Best } from '../levels/progress';
import { StarCount, Stars, TopBar } from './MenuParts';
import { CHAPTER_PICTURES } from './pictures';
import { useSettings } from './settings';
import { C, FONT } from './theme';

const LOCK = require('../../assets/menu/lock.png');
const EDGE = 16;
const GAP = 16;

type Opens = { onOpen: (chapter: number) => void; onPlay: (level: number) => void };
type Props = Opens & { best: Best; /** The chapter to show first: the one the player comes from. */ at?: number; onBack: () => void; onWater: () => void };

/** One card for each chapter, with a button for every level in it. The levels with their pictures are a page further. */
export function ChaptersScreen({ best, at, onOpen, onPlay, onBack, onWater }: Props) {
  const list = useRef<ScrollViewInstance>(null);
  const { width } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  const columns = width >= 700 ? 2 : 1;
  const card = (width - EDGE * 2 - GAP * (columns - 1)) / columns;
  return (
    <View style={styles.fill}>
      <StatusBar style="dark" />
      <TopBar title="Chapters" onBack={onBack} />
      <ScrollView ref={list} contentContainerStyle={[styles.list, { paddingBottom: bottom + EDGE }]}>
        {CHAPTERS.map((c) => (
          <View key={c.number} onLayout={c.number === at ? (e) => list.current?.scrollTo({ y: e.nativeEvent.layout.y - EDGE, animated: false }) : undefined}>
            <Card chapter={c} best={best} width={card} onOpen={onOpen} onPlay={onPlay} />
          </View>
        ))}
        <Pressable onPress={onWater} accessibilityRole="button" style={({ pressed }) => [styles.water, { width: card }, pressed && styles.down]}>
          <Text style={[styles.name, styles.light]} maxFontSizeMultiplier={1.2}>Try the water</Text>
          <Text style={[styles.count, styles.light]} maxFontSizeMultiplier={1.2}>A test for chapter 6</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const COLUMNS = 6;
const SPACE = 7;

function Card({ chapter, best, width, onOpen, onPlay }: Opens & { chapter: Chapter; best: Best; width: number }) {
  const { number, name, levels } = chapter;
  const { opened } = useSettings();
  const { won, stars, of, open } = tally(best, chapter, opened);
  const range = `Levels ${levels[0].number} to ${levels[levels.length - 1].number}`;
  const label = `Chapter ${number}, ${name}. ${range}. ${open ? `${won} of ${levels.length} won, ${stars} of ${of} stars` : `Locked. Finish chapter ${number - 1} first`}`;
  const next = LEVELS[upNext(best)];
  const chip = Math.floor((width - 6 - 24 - SPACE * (COLUMNS - 1)) / COLUMNS);
  return (
    <View style={[styles.card, { width }]}>
      <Pressable
        disabled={!open} onPress={() => onOpen(number)} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !open }}
        style={({ pressed }) => [styles.head, pressed && styles.down]}
      >
        <View style={styles.window}>
          <Image source={CHAPTER_PICTURES[number]} style={[styles.picture, !open && styles.faint]} resizeMode="cover" fadeDuration={0} />
          {!open && <View style={styles.middle}><Image source={LOCK} style={styles.lock} fadeDuration={0} /></View>}
        </View>
        <View style={styles.text}>
          <Text style={styles.chapter} maxFontSizeMultiplier={1.2}>Chapter {number}</Text>
          <Text style={styles.name} numberOfLines={2} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}>{name}</Text>
          <View style={styles.row}>
            <Text style={styles.count} maxFontSizeMultiplier={1.2}>{range}</Text>
            {open && <StarCount won={stars} of={of} />}
          </View>
        </View>
      </Pressable>
      <View style={styles.chips}>
        {levels.map((l) => <Chip key={l.id} level={l} size={chip} stars={best[l.id]} open={isOpen(best, LEVELS.indexOf(l), opened)} next={l === next} onPlay={onPlay} />)}
      </View>
    </View>
  );
}

type ChipProps = Pick<Opens, 'onPlay'> & { level: Level; size: number; stars?: number; open: boolean; next: boolean };

/** A level as a number. The one to play next is red. */
function Chip({ level: { number, name, stars: all }, size, stars, open, next, onPlay }: ChipProps) {
  const label = !open ? `Level ${number}, locked` : `Play level ${number}, ${name}. ${stars === undefined ? 'Not won yet' : `${stars} of ${all.length} stars`}`;
  return (
    <Pressable
      disabled={!open} onPress={() => onPlay(number)} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !open, selected: next }}
      style={({ pressed }) => [styles.chip, { width: size }, stars !== undefined && styles.won, next && styles.next, !open && styles.shut, pressed && styles.down]}
    >
      <Text style={[styles.number, next && styles.light, !open && styles.dim]} maxFontSizeMultiplier={1.1}>{number}</Text>
      {open && <Stars won={stars ?? 0} of={all.length} size={Math.min(12, Math.floor((size - 12) / 3))} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.sheet },
  list: { paddingHorizontal: EDGE, paddingTop: 4, gap: GAP, flexDirection: 'row', flexWrap: 'wrap' },
  card: { borderRadius: 14, borderWidth: 3, borderColor: C.walnut[1], backgroundColor: '#f2eee1', overflow: 'hidden' },
  water: { borderRadius: 14, backgroundColor: '#22618f', paddingHorizontal: 16, paddingVertical: 12 },
  head: { flexDirection: 'row' },
  window: { width: 104, height: 104, borderRightWidth: 3, borderBottomWidth: 3, borderColor: C.walnut[1], borderBottomRightRadius: 10, overflow: 'hidden' },
  picture: { width: '100%', height: '100%' },
  faint: { opacity: 0.3 },
  middle: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  lock: { width: 46, height: 46 },
  text: { flex: 1, paddingHorizontal: 12, paddingTop: 7 },
  chapter: { fontFamily: FONT, fontSize: 15, color: C.red },
  name: { fontFamily: FONT, fontSize: 23, lineHeight: 26, color: C.ink },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 8, marginTop: 3 },
  count: { fontFamily: FONT, fontSize: 17, lineHeight: 24, color: C.ink },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACE, padding: 12, paddingTop: 11 },
  chip: { height: 54, borderRadius: 10, borderWidth: 2, borderColor: 'rgba(23,50,74,0.35)', alignItems: 'center', justifyContent: 'center' },
  won: { borderColor: C.brass[1], backgroundColor: 'rgba(246,220,147,0.45)' },
  next: { borderColor: C.red, backgroundColor: C.red },
  shut: { borderColor: 'rgba(23,50,74,0.2)', borderStyle: 'dashed', backgroundColor: 'transparent' },
  number: { fontFamily: FONT, fontSize: 21, lineHeight: 25, color: C.ink },
  light: { color: '#fff3dd' },
  dim: { opacity: 0.45 },
  down: { opacity: 0.75 },
});
