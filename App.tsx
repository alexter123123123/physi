import { ZillaSlab_700Bold } from '@expo-google-fonts/zilla-slab/700Bold';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { LEVELS } from './src/levels';
import { GameScreen } from './src/ui/GameScreen';
import { C } from './src/ui/theme';
import { useProgress } from './src/ui/useProgress';

export default function App() {
  const [ready, error] = useFonts({ ZillaSlab_700Bold });
  const { progress, open, won } = useProgress();
  const at = progress?.at ?? 0;
  const level = LEVELS[at];
  const done = progress?.best[level.number] !== undefined;
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        {(ready || error) && progress ? (
          <GameScreen
            key={level.number}
            level={level}
            done={done}
            onWon={won}
            onBack={at > 0 ? () => open(at - 1) : undefined}
            onNext={at < LEVELS.length - 1 ? () => open(at + 1) : undefined}
            nextOpen={done || at < (progress?.reached ?? 0)}
          />
        ) : (
          <View style={styles.root} />
        )}
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: C.sheet } });
