import type { ReactNode } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { C, FONT } from './theme';

const STAR = require('../../assets/menu/star.png');
const EMPTY = require('../../assets/menu/star-empty.png');

/** The bar on top of every menu page: back on the left, the name, and something small on the right. */
export function TopBar({ title, over, onBack, children }: { title: string; over?: string; onBack: () => void; children?: ReactNode }) {
  const { top } = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingTop: top }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} style={({ pressed }) => [styles.back, pressed && styles.down]}>
        <View style={styles.arrow} />
      </Pressable>
      <View style={styles.fit} accessible accessibilityRole="header">
        {over && <Text style={styles.over} maxFontSizeMultiplier={1.2}>{over}</Text>}
        <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}>{title}</Text>
      </View>
      {children}
    </View>
  );
}

type ButtonProps = { label: string; detail?: string; look?: 'main' | 'wood' | 'plain'; onPress: () => void };

export function Button({ label, detail, look = 'wood', onPress }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={detail ? `${label}. ${detail}` : label} onPress={onPress}
      style={({ pressed }) => [styles.button, styles[look], pressed && styles.pressed]}
    >
      <Text style={[styles.label, look === 'main' && styles.big, look === 'plain' && styles.dark]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}>{label}</Text>
      {detail && <Text style={styles.detail} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}>{detail}</Text>}
    </Pressable>
  );
}

/** Plain images, because dozens of drawing surfaces would be heavy. */
export const Stars = ({ won, of, size }: { won: number; of: number; size: number }) => (
  <View style={styles.stars}>
    {Array.from({ length: of }, (_, i) => <Image key={i} source={i < won ? STAR : EMPTY} style={{ width: size, height: size }} fadeDuration={0} />)}
  </View>
);

/** "14 of 24" and a star. */
export const StarCount = ({ won, of }: { won: number; of: number }) => (
  <View style={styles.tally} accessible accessibilityLabel={`${won} of ${of} stars`}>
    <Text style={styles.count} maxFontSizeMultiplier={1.2}>{won} of {of}</Text>
    <Stars won={1} of={1} size={20} />
  </View>
);

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', paddingRight: 16, paddingBottom: 6, gap: 2 },
  back: { width: 48, height: 52, alignItems: 'center', justifyContent: 'center' },
  arrow: { width: 13, height: 13, marginLeft: 6, borderLeftWidth: 3.5, borderBottomWidth: 3.5, borderColor: C.ink, transform: [{ rotate: '45deg' }] },
  fit: { flex: 1, marginRight: 10 },
  over: { fontFamily: FONT, fontSize: 15, color: C.red },
  title: { fontFamily: FONT, fontSize: 23, color: C.ink },
  button: { minHeight: 54, borderRadius: 13, borderWidth: 2, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, paddingVertical: 6 },
  main: { minHeight: 74, borderWidth: 3, borderColor: C.brass[1], backgroundColor: C.red },
  wood: { borderColor: 'rgba(246,220,147,0.35)', backgroundColor: 'rgba(30,17,8,0.45)' },
  plain: { borderColor: 'rgba(23,50,74,0.35)' },
  label: { fontFamily: FONT, fontSize: 17, color: C.cream },
  big: { fontSize: 27, color: '#fff3dd' },
  dark: { color: C.ink },
  detail: { fontFamily: FONT, fontSize: 16, color: '#f6dcc0' },
  pressed: { transform: [{ scale: 0.97 }], opacity: 0.85 },
  down: { opacity: 0.6 },
  stars: { flexDirection: 'row', gap: 2 },
  tally: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  count: { fontFamily: FONT, fontSize: 17, color: C.ink },
});
