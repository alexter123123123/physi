/** Debug mode's questions. Every answer is one tap, and all of it can be skipped. */
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Level } from '../game/types';
import { label } from '../levels';
import { FUN, HARD, MORE, REASONS, WORDS, type Say } from '../playtest/types';
import { useFeedback } from './feedback';
import { Button } from './MenuParts';
import { answer, useNotebook } from './notebook';
import { C, FONT } from './theme';

function Chip({ label, on, grow, onPress }: { label: string; on: boolean; grow?: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: on }} onPress={onPress}
      style={({ pressed }) => [styles.chip, grow && styles.grow, on && styles.on, pressed && styles.down]}
    >
      <Text style={[styles.chipText, on && styles.onText]} numberOfLines={1} maxFontSizeMultiplier={1.1}>{label}</Text>
    </Pressable>
  );
}

function Row({ name, list, value, onPick }: { name: string; list: readonly string[]; value?: number; onPick: (i: number) => void }) {
  return (
    <View>
      <Text style={styles.name} maxFontSizeMultiplier={1.2}>{name}</Text>
      <View style={styles.row}>{list.map((label, i) => <Chip key={label} label={label} on={value === i} grow onPress={() => onPick(i)} />)}</View>
    </View>
  );
}

const LEAVE = { next: 'Next level', menu: 'Levels', save: 'Save' };

type Props = { level: Level; to: keyof typeof LEAVE; onDone: () => void };

/** How was it? Starts with the answers from last time, if there are any. */
export function AskAfterWin({ level, to, onDone }: Props) {
  const { notes } = useNotebook();
  const [say, setSay] = useState<Say>(() => notes.says[level.id] ?? { words: [] });
  const feedback = useFeedback();
  const { top, bottom } = useSafeAreaInsets();
  const pick = (next: Partial<Say>) => {
    feedback.snap();
    setSay((s) => ({ ...s, ...next }));
  };
  const given = say.fun !== undefined || say.hard !== undefined || say.more !== undefined || say.words.length > 0 || !!say.text?.trim();
  return (
    <KeyboardAvoidingView style={styles.dim} behavior={Platform.OS === 'ios' ? 'padding' : undefined} accessibilityViewIsModal>
      <ScrollView contentContainerStyle={[styles.middle, { paddingTop: top + 8, paddingBottom: bottom + 8 }]} keyboardShouldPersistTaps="handled" bounces={false}>
        <View style={styles.card}>
          <Text style={styles.title} accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}>{label(level)}. {level.name}</Text>
          <Row name="How was it?" list={FUN} value={say.fun} onPick={(fun) => pick({ fun })} />
          <Row name="How hard?" list={HARD} value={say.hard} onPick={(hard) => pick({ hard })} />
          <Row name="More levels like this?" list={MORE} value={say.more} onPick={(more) => pick({ more })} />
          <View>
            <Text style={styles.name} maxFontSizeMultiplier={1.2}>Tap all that fit</Text>
            <View style={styles.wrap}>
              {WORDS.map((word) => {
                const on = say.words.includes(word);
                return <Chip key={word} label={word} on={on} onPress={() => pick({ words: on ? say.words.filter((w) => w !== word) : [...say.words, word] })} />;
              })}
            </View>
          </View>
          <TextInput
            value={say.text ?? ''} onChangeText={(text) => setSay((s) => ({ ...s, text }))} placeholder="Something else?" placeholderTextColor="rgba(23,50,74,0.6)"
            accessibilityLabel="Something else?" style={styles.input} maxFontSizeMultiplier={1.2} maxLength={400} returnKeyType="done" submitBehavior="blurAndSubmit"
          />
          <Button look={given ? 'main' : 'plain'} label={given ? LEAVE[to] : 'Skip'} onPress={() => {
            if (given) answer(level.id, { ...say, text: say.text?.trim() || undefined });
            onDone();
          }} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** Leaving without a win: one tap says why. */
export function AskWhy({ onDone, onBack }: { onDone: (why?: string) => void; onBack: () => void }) {
  return (
    <View style={[styles.dim, styles.middle]} accessibilityViewIsModal>
      <View style={styles.card}>
        <Text style={styles.title} accessibilityRole="header" maxFontSizeMultiplier={1.2}>Why are you leaving?</Text>
        {REASONS.map((why) => <Button key={why} look="plain" label={why} onPress={() => onDone(why)} />)}
        <Button look="main" label="Keep playing" onPress={onBack} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(43,27,14,0.72)' },
  middle: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
  card: { width: 350, backgroundColor: C.sheet, borderRadius: 18, borderWidth: 6, borderColor: C.walnut[1], padding: 14, gap: 10 },
  title: { fontFamily: FONT, fontSize: 24, color: C.ink, textAlign: 'center' },
  name: { fontFamily: FONT, fontSize: 16, color: C.ink, marginBottom: 5 },
  row: { flexDirection: 'row', gap: 6 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { minHeight: 44, borderRadius: 11, borderWidth: 2, borderColor: 'rgba(23,50,74,0.35)', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 9 },
  grow: { flexGrow: 1, paddingHorizontal: 4 },
  on: { backgroundColor: C.ink, borderColor: C.ink },
  chipText: { fontFamily: FONT, fontSize: 15, color: C.ink },
  onText: { color: C.sheet },
  down: { opacity: 0.6 },
  input: { fontFamily: FONT, fontSize: 16, color: C.ink, minHeight: 46, borderRadius: 11, borderWidth: 2, borderColor: 'rgba(23,50,74,0.35)', paddingHorizontal: 12, paddingVertical: 8, backgroundColor: '#f2eee1' },
});
