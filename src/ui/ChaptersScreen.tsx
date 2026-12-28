import { StatusBar } from 'expo-status-bar';
import { Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CHAPTERS, type Chapter } from '../levels';
import { tally, type Best } from '../levels/progress';
import { StarCount, TopBar } from './MenuParts';
import { CHAPTER_PICTURES } from './pictures';
import { useSettings } from './settings';
import { C, FONT } from './theme';

const LOCK = require('../../assets/menu/lock.png');
const EDGE = 16;
const GAP = 16;

type Props = { best: Best; onOpen: (chapter: number) => void; onBack: () => void };

/** One card for each chapter. The levels are a page further. */
export function ChaptersScreen({ best, onOpen, onBack }: Props) {
  const { width } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  const columns = width >= 700 ? 2 : 1;
  const card = (width - EDGE * 2 - GAP * (columns - 1)) / columns;
  return (
    <View style={styles.fill}>
      <StatusBar style="dark" />
      <TopBar title="Chapters" onBack={onBack} />
      <ScrollView contentContainerStyle={[styles.list, { paddingBottom: bottom + EDGE }]}>
        {CHAPTERS.map((c, i) => (
          <Animated.View key={c.number} entering={FadeInDown.delay(i * 70).duration(280)}><Card chapter={c} best={best} width={card} onOpen={onOpen} /></Animated.View>
        ))}
      </ScrollView>
    </View>
  );
}

function Card({ chapter, best, width, onOpen }: { chapter: Chapter; best: Best; width: number; onOpen: (chapter: number) => void }) {
  const { number, name, levels } = chapter;
  const { won, stars, of, open } = tally(best, chapter, useSettings().all);
  const label = `Chapter ${number}, ${name}. ${open ? `${won} of ${levels.length} levels, ${stars} of ${of} stars` : `Locked. Finish chapter ${number - 1} first`}`;
  return (
    <Pressable
      disabled={!open} onPress={() => onOpen(number)} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !open }}
      style={({ pressed }) => [styles.card, { width }, pressed && styles.down]}
    >
      <View style={{ height: width * 0.46 }}>
        <Image source={CHAPTER_PICTURES[number]} style={[styles.picture, !open && styles.faint]} resizeMode="cover" fadeDuration={0} />
        {!open && <View style={styles.middle}><View style={styles.badge}><Image source={LOCK} style={styles.lock} fadeDuration={0} /></View></View>}
      </View>
      <View style={styles.text}>
        <Text style={styles.chapter} maxFontSizeMultiplier={1.2}>Chapter {number}</Text>
        <Text style={styles.name} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}>{name}</Text>
        {open ? (
          <>
            <View style={styles.row}>
              <Text style={styles.count} maxFontSizeMultiplier={1.2}>{won} of {levels.length} levels</Text>
              <StarCount won={stars} of={of} />
            </View>
            <View style={styles.track}><View style={[styles.done, { width: `${(won / levels.length) * 100}%` }]} /></View>
          </>
        ) : <Text style={styles.count} maxFontSizeMultiplier={1.2}>Opens after chapter {number - 1}</Text>}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.sheet },
  list: { paddingHorizontal: EDGE, paddingTop: 4, gap: GAP, flexDirection: 'row', flexWrap: 'wrap' },
  card: { borderRadius: 14, borderWidth: 3, borderColor: C.walnut[1], backgroundColor: '#f2eee1', overflow: 'hidden' },
  picture: { width: '100%', height: '100%' },
  faint: { opacity: 0.3 },
  middle: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  badge: { width: 76, height: 76, borderRadius: 38, backgroundColor: C.sheet, borderWidth: 2, borderColor: 'rgba(23,50,74,0.25)', alignItems: 'center', justifyContent: 'center' },
  lock: { width: 46, height: 46 },
  text: { padding: 14, paddingTop: 10, borderTopWidth: 3, borderTopColor: C.walnut[1] },
  chapter: { fontFamily: FONT, fontSize: 15, color: C.red },
  name: { fontFamily: FONT, fontSize: 25, color: C.ink },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  count: { fontFamily: FONT, fontSize: 17, lineHeight: 24, color: C.ink },
  track: { height: 8, borderRadius: 4, backgroundColor: 'rgba(23,50,74,0.16)', marginTop: 8, overflow: 'hidden' },
  done: { height: 8, borderRadius: 4, backgroundColor: C.brass[1] },
  down: { opacity: 0.75 },
});
