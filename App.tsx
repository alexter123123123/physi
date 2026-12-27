import { ZillaSlab_700Bold } from '@expo-google-fonts/zilla-slab/700Bold';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { level1 } from './src/levels/level1';
import { GameScreen } from './src/ui/GameScreen';
import { C } from './src/ui/theme';

export default function App() {
  const [ready, error] = useFonts({ ZillaSlab_700Bold });
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        {ready || error ? <GameScreen level={level1} /> : <View style={styles.root} />}
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: C.sheet } });
