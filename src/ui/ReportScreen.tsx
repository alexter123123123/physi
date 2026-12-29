import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Level } from '../game/types';
import { CHAPTERS, label, LEVELS } from '../levels';
import { asText, deeds, summarize, words } from '../playtest/summary';
import { AskAfterWin } from './Ask';
import { Button, TopBar } from './MenuParts';
import { send, useNotebook } from './notebook';
import { C, FONT } from './theme';

/** What debug mode has noted, level by level. A tap on a level adds or changes the answers. */
export function ReportScreen({ onBack }: { onBack: () => void }) {
  const { notes, sent, waiting } = useNotebook();
  const { bottom } = useSafeAreaInsets();
  const [open, setOpen] = useState<Level | null>(null);
  useEffect(() => { void send(); }, []);
  const known = new Map(LEVELS.flatMap((level) => {
    const s = summarize(level, notes);
    return s ? [[level, s] as const] : [];
  }));
  const played = [...known.values()].filter((s) => s.tries).length;
  return (
    <View style={styles.fill}>
      <StatusBar style="dark" />
      <TopBar title="My results" onBack={onBack} />
      <ScrollView contentContainerStyle={[styles.list, { paddingBottom: bottom + 16 }]}>
        <Text style={styles.text} maxFontSizeMultiplier={1.3}>
          {played ? `You tried ${played} of ${LEVELS.length} levels. Tap a level to say more about it.` : 'Nothing here yet. Play a level and come back.'}
        </Text>
        {played > 0 && (
          <>
            <Text style={styles.state} maxFontSizeMultiplier={1.3}>
              {sent && !waiting ? `Sent at ${new Date(sent).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.` : 'Saved on this phone. It is sent when the game can reach its computer.'}
            </Text>
            <Button look="plain" label="Share as text" onPress={() => { Share.share({ message: asText(LEVELS, notes) }).catch(() => {}); }} />
          </>
        )}
        {CHAPTERS.map((chapter) => chapter.levels.some((l) => known.has(l)) && (
          <View key={chapter.number} style={styles.chapter}>
            <Text style={styles.over} accessibilityRole="header" maxFontSizeMultiplier={1.3}>{label(chapter)}. {chapter.name}</Text>
            {chapter.levels.map((level) => {
              const s = known.get(level);
              if (!s) return null;
              const said = words(s);
              return (
                <Pressable key={level.id} accessibilityRole="button" onPress={() => setOpen(level)} style={({ pressed }) => [styles.level, pressed && styles.down]}>
                  <Text style={styles.name} maxFontSizeMultiplier={1.3}>{label(level)}. {level.name}</Text>
                  <Text style={styles.text} maxFontSizeMultiplier={1.3}>{deeds(s)}</Text>
                  {!!said && <Text style={styles.said} maxFontSizeMultiplier={1.3}>{said}</Text>}
                </Pressable>
              );
            })}
          </View>
        ))}
      </ScrollView>
      {open && <AskAfterWin level={open} to="save" onDone={() => setOpen(null)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.sheet },
  list: { paddingHorizontal: 16, paddingTop: 8, gap: 10, maxWidth: 592 },
  chapter: { borderRadius: 14, borderWidth: 3, borderColor: C.walnut[1], backgroundColor: '#f2eee1', paddingHorizontal: 14, paddingVertical: 10 },
  over: { fontFamily: FONT, fontSize: 16, color: C.red },
  level: { minHeight: 48, paddingVertical: 8 },
  name: { fontFamily: FONT, fontSize: 18, color: C.ink },
  text: { fontFamily: FONT, fontSize: 15, lineHeight: 20, color: C.ink },
  state: { fontFamily: FONT, fontSize: 15, lineHeight: 20, color: C.ink, opacity: 0.75 },
  said: { fontFamily: FONT, fontSize: 15, lineHeight: 20, color: C.red },
  down: { opacity: 0.6 },
});
