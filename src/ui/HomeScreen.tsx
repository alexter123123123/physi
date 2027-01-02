import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View, useWindowDimensions, type ImageSourcePropType } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Level } from '../game/types';
import { label } from '../levels';
import { asked } from './homeTest';
import { HomeToy } from './HomeToy';
import { C, FONT } from './theme';
import { useHomeScene } from './useHomeScene';

const SIGN = {
  play: require('../../assets/menu/sign-play.png'), levels: require('../../assets/menu/sign-levels.png'),
  settings: require('../../assets/menu/sign-settings.png'), fresh: require('../../assets/menu/sign-new.png'),
};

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

/** The wall with today's machine, and the bench it stands on. The bench is where the thumb is. */
export function HomeScreen({ next, fresh, onPlay, onLevels, onSettings, onNewGame }: Props) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const scene = useHomeScene();
  const [asking, setAsking] = useState(false);
  const above = asked?.above ?? insets.top;
  const foot = Math.max((asked?.below ?? insets.bottom) - 4, 14);
  const bench = LIP + 16 + MAIN + 12 + SMALL + foot;
  return (
    <View style={styles.fill}>
      <StatusBar style="light" />
      <View style={{ width, height: height - bench }}>
        {scene && <HomeToy key={scene.id} {...scene} width={width} height={height - bench} safeTop={above} />}
      </View>
      <View style={[styles.bench, { height: bench, paddingBottom: foot }]}>
        <View style={styles.lip}><View style={styles.edge} /></View>
        <View style={[styles.buttons, { width: Math.min(width - 40, 460) }]}>
          <Main label={fresh ? 'Play' : 'Continue'} detail={fresh ? undefined : `${label(next)}. ${next.name}`} onPress={onPlay} />
          <View style={styles.row}>
            <Small label="Levels" sign={SIGN.levels} onPress={onLevels} />
            <Small label="Settings" sign={SIGN.settings} onPress={onSettings} />
            {!fresh && <Small label="New game" sign={SIGN.fresh} onPress={() => setAsking(true)} />}
          </View>
        </View>
      </View>
      {asking && (
        <View style={styles.dim} accessibilityViewIsModal>
          <View style={styles.card}>
            <Text style={styles.question} accessibilityRole="header" maxFontSizeMultiplier={1.2}>Start a new game?</Text>
            <Text style={styles.warning} maxFontSizeMultiplier={1.2}>All your stars go away, and you begin at level 1.</Text>
            <Pressable accessibilityRole="button" onPress={() => setAsking(false)} style={({ pressed }) => [styles.safe, pressed && styles.pressed]}>
              <Text style={styles.safeText} maxFontSizeMultiplier={1.2}>Keep my stars</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => { setAsking(false); onNewGame(); }} style={({ pressed }) => [styles.over, pressed && styles.pressed]}>
              <Text style={styles.overText} maxFontSizeMultiplier={1.2}>Start over</Text>
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}

/** The one big button. Nothing else on the page is red. */
function Main({ label, detail, onPress }: { label: string; detail?: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={detail ? `${label}. ${detail}` : label} onPress={onPress} style={({ pressed }) => [styles.main, pressed && styles.pressed]}>
      <View style={styles.words}>
        <Text style={styles.big} numberOfLines={1} maxFontSizeMultiplier={1.1}>{label}</Text>
        {detail && <Text style={styles.detail} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} maxFontSizeMultiplier={1.1}>{detail}</Text>}
      </View>
      <View style={styles.disc}><Image source={SIGN.play} style={styles.play} fadeDuration={0} /></View>
    </Pressable>
  );
}

function Small({ label, sign, onPress }: { label: string; sign: ImageSourcePropType; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.small, pressed && styles.pressed]}>
      <Image source={sign} style={styles.sign} fadeDuration={0} />
      <Text style={styles.name} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.1}>{label}</Text>
    </Pressable>
  );
}

const LIP = 13;
const MAIN = 72;
const SMALL = 64;

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.dark },
  bench: { backgroundColor: C.dark, alignItems: 'center' },
  lip: { alignSelf: 'stretch', height: LIP, marginBottom: 16, backgroundColor: '#7d4f2c', borderBottomWidth: 3, borderBottomColor: '#1a0f07' },
  edge: { height: 2, backgroundColor: '#c58f57' },
  buttons: { gap: 12 },
  row: { flexDirection: 'row', gap: 10 },
  main: { height: MAIN, borderRadius: 20, backgroundColor: '#b53a25', flexDirection: 'row', alignItems: 'center', paddingLeft: 22, paddingRight: 13, gap: 12, boxShadow: 'inset 0px 1.5px 0px rgba(255,214,180,0.35), inset 0px -3px 0px rgba(70,14,4,0.35)' },
  words: { flex: 1 },
  big: { fontFamily: FONT, fontSize: 26, lineHeight: 30, color: '#fff3dd' },
  detail: { fontFamily: FONT, fontSize: 16, lineHeight: 20, color: '#f8d9c0' },
  disc: { width: 46, height: 46, borderRadius: 23, backgroundColor: '#fff3dd', alignItems: 'center', justifyContent: 'center' },
  play: { width: 26, height: 26 },
  small: { flex: 1, height: SMALL, borderRadius: 16, backgroundColor: 'rgba(255,229,190,0.1)', alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 6 },
  sign: { width: 22, height: 22 },
  name: { fontFamily: FONT, fontSize: 15, lineHeight: 19, color: C.cream },
  pressed: { transform: [{ scale: 0.97 }], opacity: 0.85 },
  dim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(28,16,8,0.66)', alignItems: 'center', justifyContent: 'center' },
  card: { width: 322, backgroundColor: C.sheet, borderRadius: 26, padding: 22, paddingBottom: 12 },
  question: { fontFamily: FONT, fontSize: 27, color: C.ink, textAlign: 'center' },
  warning: { fontFamily: FONT, fontSize: 17, lineHeight: 23, color: C.ink, textAlign: 'center', marginTop: 8, marginBottom: 20 },
  safe: { height: 60, borderRadius: 18, backgroundColor: '#b53a25', alignItems: 'center', justifyContent: 'center' },
  safeText: { fontFamily: FONT, fontSize: 21, color: '#fff3dd' },
  over: { height: 52, alignItems: 'center', justifyContent: 'center' },
  overText: { fontFamily: FONT, fontSize: 17, color: C.ink },
});
