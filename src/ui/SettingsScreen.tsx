import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Switch, Text, View } from 'react-native';

import { useFeedback } from './feedback';
import { TopBar } from './MenuParts';
import { useSettings, type Setting } from './settings';
import { C, FONT } from './theme';

const ROWS: { which: Setting; name: string; what: string }[] = [
  { which: 'sound', name: 'Sound', what: 'Bounces, bells and thuds' },
  { which: 'vibration', name: 'Vibration', what: 'Small taps when things touch' },
  { which: 'ghost', name: 'Ghost trail', what: 'Shows the path of your last try' },
  { which: 'all', name: 'Open all levels', what: 'To look around. Your stars stay as they are' },
  { which: 'speed', name: 'Show speed', what: 'Numbers that help to find out why a game stutters' },
];

export function SettingsScreen({ onBack }: { onBack: () => void }) {
  const settings = useSettings();
  const feedback = useFeedback();
  return (
    <View style={styles.fill}>
      <StatusBar style="dark" />
      <TopBar title="Settings" onBack={onBack} />
      <View style={styles.list}>
        {ROWS.map(({ which, name, what }) => (
          <View key={which} style={styles.row}>
            <View style={styles.fit}>
              <Text style={styles.name} maxFontSizeMultiplier={1.3}>{name}</Text>
              <Text style={styles.what} maxFontSizeMultiplier={1.3}>{what}</Text>
            </View>
            <Switch
              accessibilityLabel={name} value={settings[which]} trackColor={{ true: C.red, false: '#b9b5a6' }} thumbColor="#fff8ea" ios_backgroundColor="#b9b5a6"
              onValueChange={() => { settings.toggle(which); feedback.snap(); }}
            />
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.sheet },
  list: { marginHorizontal: 16, marginTop: 8, maxWidth: 560, borderRadius: 14, borderWidth: 3, borderColor: C.walnut[1], backgroundColor: '#f2eee1', paddingHorizontal: 16 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 76, gap: 12 },
  fit: { flex: 1 },
  name: { fontFamily: FONT, fontSize: 20, color: C.ink },
  what: { fontFamily: FONT, fontSize: 15, color: C.ink, opacity: 0.75 },
});
