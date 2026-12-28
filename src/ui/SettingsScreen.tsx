import { StatusBar } from 'expo-status-bar';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFeedback } from './feedback';
import { Button, TopBar } from './MenuParts';
import { useSettings, type Setting } from './settings';
import { C, FONT } from './theme';

const ROWS: { which: Setting; name: string; what: string }[] = [
  { which: 'sound', name: 'Sound', what: 'Bounces, bells and thuds' },
  { which: 'vibration', name: 'Vibration', what: 'Small taps when things touch' },
  { which: 'ghost', name: 'Ghost trail', what: 'Shows the path of your last try' },
  { which: 'all', name: 'Open all levels', what: 'To look around. Your stars stay as they are' },
  { which: 'speed', name: 'Show speed', what: 'Numbers that help to find out why a game stutters' },
  { which: 'debug', name: 'Debug mode', what: 'Opens all levels, notes how you play and asks how each level was' },
];

export function SettingsScreen({ onBack, onReport }: { onBack: () => void; onReport: () => void }) {
  const settings = useSettings();
  const feedback = useFeedback();
  const { bottom } = useSafeAreaInsets();
  return (
    <View style={styles.fill}>
      <StatusBar style="dark" />
      <TopBar title="Settings" onBack={onBack} />
      <ScrollView contentContainerStyle={{ paddingBottom: bottom + 16 }}>
      <View style={styles.list}>
        {ROWS.map(({ which, name, what }) => (
          <View key={which} style={styles.row}>
            <View style={styles.fit}>
              <Text style={styles.name} maxFontSizeMultiplier={1.3}>{name}</Text>
              <Text style={styles.what} maxFontSizeMultiplier={1.3}>{what}</Text>
            </View>
            <Switch
              accessibilityLabel={name} value={which === 'all' ? settings.opened : settings[which]} disabled={which === 'all' && settings.debug} trackColor={{ true: C.red, false: '#b9b5a6' }} thumbColor="#fff8ea" ios_backgroundColor="#b9b5a6"
              onValueChange={() => { settings.toggle(which); feedback.snap(); }}
            />
          </View>
        ))}
        {settings.debug && <View style={styles.report}><Button look="plain" label="My results" onPress={onReport} /></View>}
      </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.sheet },
  list: { marginHorizontal: 16, marginTop: 8, maxWidth: 560, borderRadius: 14, borderWidth: 3, borderColor: C.walnut[1], backgroundColor: '#f2eee1', paddingHorizontal: 16 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 76, gap: 12 },
  report: { paddingBottom: 16 },
  fit: { flex: 1 },
  name: { fontFamily: FONT, fontSize: 20, color: C.ink },
  what: { fontFamily: FONT, fontSize: 15, color: C.ink, opacity: 0.75 },
});
