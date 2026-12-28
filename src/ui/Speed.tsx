import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { makeMutable, useFrameCallback } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

const EVERY = 1000; // milliseconds between two readings

/**
 * A small label for finding out why a phone stutters: pictures a second, the longest wait for one, and the longest time the
 * thread with the game's logic was busy, all within the last second. It is off unless the player switches it on in the settings.
 */
export function Speed() {
  const { top } = useSafeAreaInsets();
  const [text, setText] = useState('…');
  const busy = useRef(0);
  const seen = useMemo(() => makeMutable({ since: 0, count: 0, worst: 0 }), []);
  const show = useCallback((rate: number, worst: number) => {
    setText(`${rate} a second · longest ${worst} ms · logic ${Math.round(busy.current)} ms`);
    busy.current = 0;
  }, []);
  useFrameCallback(({ timeSincePreviousFrame }) => {
    const s = seen.value;
    const took = timeSincePreviousFrame ?? 0;
    s.since += took;
    s.count++;
    s.worst = Math.max(s.worst, took);
    if (s.since < EVERY) return;
    scheduleOnRN(show, Math.round((s.count * 1000) / s.since), Math.round(s.worst));
    s.since = s.count = s.worst = 0;
  });
  useEffect(() => {
    let before = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      busy.current = Math.max(busy.current, now - before - 16);
      before = now;
    }, 16);
    return () => clearInterval(timer);
  }, []);
  return <View pointerEvents="none" style={[styles.label, { top: Math.max(0, top - 14) }]}><Text style={styles.text} allowFontScaling={false}>{text}</Text></View>;
}

const styles = StyleSheet.create({
  label: { position: 'absolute', alignSelf: 'center', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, backgroundColor: 'rgba(0,0,0,0.75)' },
  text: { color: '#fff', fontSize: 11, fontVariant: ['tabular-nums'] },
});
