import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Level } from '../game/types';
import { HomeMachine } from './HomeMachine';
import { Button } from './MenuParts';
import { C, FONT } from './theme';

type Props = {
  /** The level to go on with. */
  next: Level;
  /** Nothing has been won yet. */
  fresh: boolean;
  onPlay: () => void;
  onLevels: () => void;
  onSettings: () => void;
  onNewGame: () => void;
};

export function HomeScreen({ next, fresh, onPlay, onLevels, onSettings, onNewGame }: Props) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [asking, setAsking] = useState(false);
  const foot = Math.max(insets.bottom, 14);
  const bench = 74 + 54 + 12 + 40 + foot;
  const inner = { width: Math.min(width - 40, 460) };
  return (
    <View style={styles.fill}>
      <StatusBar style="dark" />
      <HomeMachine width={width} height={height - bench} />
      <Text style={[styles.name, { top: insets.top + Math.min(56, height * 0.045) }]} accessibilityRole="header" maxFontSizeMultiplier={1.1}>Physi</Text>
      <View style={[styles.bench, { height: bench, paddingBottom: foot }]}>
        <View style={[styles.buttons, inner]}>
          <Button look="main" label={fresh ? 'Play' : 'Continue'} detail={fresh ? undefined : `${next.number}. ${next.name}`} onPress={onPlay} />
          <View style={styles.row}>
            {!fresh && <View style={styles.each}><Button label="New game" onPress={() => setAsking(true)} /></View>}
            <View style={styles.each}><Button label="Levels" onPress={onLevels} /></View>
            <View style={styles.each}><Button label="Settings" onPress={onSettings} /></View>
          </View>
        </View>
      </View>
      {asking && (
        <View style={styles.dim} accessibilityViewIsModal>
          <View style={styles.card}>
            <Text style={styles.question} accessibilityRole="header" maxFontSizeMultiplier={1.2}>Start a new game?</Text>
            <Text style={styles.warning} maxFontSizeMultiplier={1.2}>All your stars go away, and you begin at level 1.</Text>
            <Button look="main" label="Keep my stars" onPress={() => setAsking(false)} />
            <Button look="plain" label="Start over" onPress={() => { setAsking(false); onNewGame(); }} />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.sheet },
  name: { position: 'absolute', left: 0, right: 0, textAlign: 'center', fontFamily: FONT, fontSize: 76, color: C.ink },
  bench: { backgroundColor: C.bench[1], borderTopWidth: 5, borderTopColor: '#8d6238', alignItems: 'center', justifyContent: 'center' },
  buttons: { gap: 12 },
  row: { flexDirection: 'row', gap: 10 },
  each: { flex: 1 },
  dim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(43,27,14,0.55)', alignItems: 'center', justifyContent: 'center' },
  card: { width: 330, backgroundColor: C.sheet, borderRadius: 18, borderWidth: 6, borderColor: C.walnut[1], padding: 18, gap: 12 },
  question: { fontFamily: FONT, fontSize: 27, color: C.ink, textAlign: 'center' },
  warning: { fontFamily: FONT, fontSize: 17, lineHeight: 23, color: C.ink, textAlign: 'center', marginBottom: 4 },
});
