import { StatusBar } from 'expo-status-bar';
import { memo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Level } from '../game/types';
import { label, LEVELS, type Chapter } from '../levels';
import { isOpen, upNext, type Best } from '../levels/progress';
import { Shelf } from './ChaptersScreen';
import { useFeedback } from './feedback';
import { Stars, TopBar } from './MenuParts';
import { PICTURES } from './pictures';
import { useSettings } from './settings';
import { C, FONT, FONT_SOFT, WALL } from './theme';

const LOCK = require('../../assets/menu/lock-mark.png');
const PLAY = require('../../assets/menu/play.png');
const PAPER = require('../../assets/menu/paper.png');
const PAPER_WIDE = require('../../assets/menu/paper-wide.png');
const EDGE = 20;
const GAP = 16;
const TILE = 224 / 260; // the shape of a picture, as in scripts/level-crops.ts
const WIDE = 190 / 390; // and of the last one of an odd number, which has a row of its own
const ROUND = 17; // how far the shadow of a sheet reaches, on each side

type Props = { chapter: Chapter; best: Best; onOpen: (level: number) => void; onBack: () => void };

/** The levels of one chapter: its shelf, and below it a sheet of paper for each level. */
export function ChapterScreen({ chapter, best, onOpen, onBack }: Props) {
  const { width } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  const { opened } = useSettings();
  const [past, setPast] = useState(false); // the shelf is out of sight, and the bar says the name
  const inner = Math.min(width, 820);
  const columns = width >= 700 ? 3 : 2;
  const room = inner - EDGE * 2;
  const tile = Math.floor((room - GAP * (columns - 1)) / columns);
  const next = LEVELS[upNext(best)];
  const alone = columns === 2 && chapter.levels.length % 2 === 1 ? chapter.levels.at(-1) : undefined;
  return (
    <View style={styles.fill}>
      <StatusBar style="dark" />
      <TopBar title={past ? chapter.name : undefined} onBack={onBack} />
      <ScrollView
        contentContainerStyle={{ paddingBottom: bottom + 24 }} scrollEventThrottle={32}
        onScroll={({ nativeEvent: { contentOffset: { y } } }) => { if (y > 110 !== past) setPast(!past); }}
      >
        <Shelf chapter={chapter} best={best} width={width} top />
        <View style={[styles.grid, { width: inner }]}>
          {chapter.levels.map((level) => (
            <Tile
              key={level.id} level={level} wide={level === alone} width={level === alone ? room : tile} stars={best[level.id]}
              open={isOpen(best, LEVELS.indexOf(level), opened)} next={level === next && best[level.id] !== level.stars.length} onOpen={onOpen}
            />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

type TileProps = {
  level: Level; width: number; wide: boolean;
  /** Most stars won here. Left out until the first win. */
  stars?: number;
  open: boolean;
  /** The level to play next. */
  next: boolean;
  onOpen: (level: number) => void;
};

const Tile = memo(function Tile({ level, width, wide, stars, open, next, onOpen }: TileProps) {
  const { id, number, name } = level;
  const feedback = useFeedback();
  const mark = label(level);
  const spoken = `Level ${mark}, ${name}. ${!open ? 'Locked. Win the level before it first' : stars === undefined ? (next ? 'Play this next' : 'Not won yet') : `${stars} of ${level.stars.length} stars`}`;
  const height = Math.round(width * (wide ? WIDE : TILE));
  const picture = PICTURES[id];
  return (
    <Pressable
      disabled={!open} accessibilityRole="button" accessibilityLabel={spoken} accessibilityState={{ disabled: !open }}
      onPress={() => { feedback.knock(0.25); onOpen(number); }} style={({ pressed }) => [{ width }, pressed && styles.down]}
    >
      <View style={{ width, height }}>
        <Image source={wide ? PAPER_WIDE : PAPER} style={{ position: 'absolute', left: -ROUND, top: -ROUND, width: width + 2 * ROUND, height: height + 2 * ROUND }} resizeMode="stretch" fadeDuration={0} />
        <Image source={open ? picture?.real : picture?.drawn} style={[styles.picture, !open && styles.drawn]} fadeDuration={0} />
        {next && <Image source={PLAY} style={styles.play} fadeDuration={0} />}
      </View>
      <Text style={[styles.name, !open && styles.dim]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.25}>{name}</Text>
      <View style={styles.row}>
        <Text style={styles.number} maxFontSizeMultiplier={1.25}>{mark}</Text>
        {!open && <Image source={LOCK} style={styles.lock} fadeDuration={0} />}
        {open && stars !== undefined && <Stars won={stars} of={level.stars.length} size={17} />}
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.sheet },
  grid: { alignSelf: 'center', paddingHorizontal: EDGE, paddingTop: 30, flexDirection: 'row', flexWrap: 'wrap', columnGap: GAP, rowGap: 22 },
  picture: { width: '100%', height: '100%', borderRadius: 3 },
  drawn: { tintColor: C.ink, opacity: 0.5 },
  lock: { width: 13, height: 15.5, tintColor: WALL.soft },
  play: { position: 'absolute', right: -4, bottom: -20, width: 52, height: 52 },
  down: { transform: [{ scale: 0.97 }] },
  name: { fontFamily: FONT, fontSize: 18, lineHeight: 22, marginTop: 9, color: C.ink },
  dim: { opacity: 0.55 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 20 },
  number: { fontFamily: FONT_SOFT, fontSize: 15, lineHeight: 20, color: WALL.soft, fontVariant: ['lining-nums'] },
});
