import { StatusBar } from 'expo-status-bar';
import { memo } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Level } from '../game/types';
import { LEVELS, type Chapter } from '../levels';
import { isOpen, tally, upNext, type Best } from '../levels/progress';
import { StarCount, Stars, TopBar } from './MenuParts';
import { PICTURES } from './pictures';
import { useSettings } from './settings';
import { C, FONT } from './theme';

const LOCK = require('../../assets/menu/lock.png');
const EDGE = 16;
const GAP = 12;
const RATIO = 520 / 390; // of the level pictures

type Props = { chapter: Chapter; best: Best; onOpen: (level: number) => void; onBack: () => void };

/** The levels of one chapter. */
export function ChapterScreen({ chapter, best, onOpen, onBack }: Props) {
  const { width } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  const columns = width >= 700 ? 5 : 3;
  const tile = Math.floor((width - EDGE * 2 - GAP * (columns - 1)) / columns);
  const next = LEVELS[upNext(best)];
  const { stars, of } = tally(best, chapter);
  const { opened } = useSettings();
  return (
    <View style={styles.fill}>
      <StatusBar style="dark" />
      <TopBar over={`Chapter ${chapter.number}, levels ${chapter.levels[0].number} to ${chapter.levels[chapter.levels.length - 1].number}`} title={chapter.name} onBack={onBack}><StarCount won={stars} of={of} /></TopBar>
      <ScrollView contentContainerStyle={[styles.grid, { paddingBottom: bottom + EDGE }]}>
        {chapter.levels.map((level) => (
          <Tile key={level.id} level={level} width={tile} stars={best[level.id]} open={isOpen(best, LEVELS.indexOf(level), opened)} next={level === next} onOpen={onOpen} />
        ))}
      </ScrollView>
    </View>
  );
}

type TileProps = {
  level: Level; width: number;
  /** Most stars won here. Left out until the first win. */
  stars?: number;
  open: boolean;
  /** The level to play next. */
  next: boolean;
  onOpen: (level: number) => void;
};

const Tile = memo(function Tile({ level, width, stars, open, next, onOpen }: TileProps) {
  const { id, number, name } = level;
  const label = !open ? `Level ${number}, locked` : `Level ${number}, ${name}. ${stars === undefined ? 'Not won yet' : `${stars} of ${level.stars.length} stars`}`;
  return (
    <Pressable
      disabled={!open} onPress={() => onOpen(number)} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !open, selected: next }}
      style={({ pressed }) => [{ width }, pressed && styles.down]}
    >
      <View style={[styles.card, { width, height: width * RATIO }, !open && styles.shut, next && styles.next]}>
        {open ? <Image source={PICTURES[id]} style={styles.picture} fadeDuration={0} /> : <Image source={LOCK} style={styles.lock} fadeDuration={0} />}
        <View style={[styles.tag, next && styles.red]}><Text style={styles.number} maxFontSizeMultiplier={1.1}>{number}</Text></View>
      </View>
      <View style={styles.label}>
        <Text style={[styles.level, !open && styles.dim]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.1}>{open ? name : 'Locked'}</Text>
        {open && <Stars won={stars ?? 0} of={level.stars.length} size={18} />}
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.sheet },
  grid: { paddingHorizontal: EDGE, paddingTop: 8, flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  card: { borderRadius: 8, borderWidth: 2, borderColor: C.walnut[1], backgroundColor: C.sheet, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  next: { borderColor: C.red, borderWidth: 4 },
  shut: { borderColor: 'rgba(23,50,74,0.25)', borderStyle: 'dashed' },
  tag: { position: 'absolute', left: 0, top: 0, minWidth: 34, height: 32, paddingHorizontal: 6, borderBottomRightRadius: 9, backgroundColor: C.walnut[1], alignItems: 'center', justifyContent: 'center' },
  red: { backgroundColor: C.red },
  number: { fontFamily: FONT, fontSize: 20, lineHeight: 24, color: '#fff3dd' },
  picture: { width: '100%', height: '100%' },
  lock: { width: 40, height: 40 },
  down: { opacity: 0.7 },
  label: { height: 48, paddingTop: 5, alignItems: 'center' },
  level: { fontFamily: FONT, fontSize: 14, color: C.ink },
  dim: { opacity: 0.55 },
});
