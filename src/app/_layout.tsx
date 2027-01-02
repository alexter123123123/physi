import { ZillaSlab_600SemiBold } from '@expo-google-fonts/zilla-slab/600SemiBold';
import { ZillaSlab_700Bold } from '@expo-google-fonts/zilla-slab/700Bold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { FeedbackProvider } from '../ui/feedback';
import { SettingsProvider, useSettings } from '../ui/settings';
import { SheetProvider } from '../ui/sheet';
import { Speed } from '../ui/Speed';
import { C } from '../ui/theme';
import { ProgressContext, useSavedProgress } from '../ui/useProgress';

export default function Layout() {
  const [ready, error] = useFonts({ ZillaSlab_600SemiBold, ZillaSlab_700Bold });
  const saved = useSavedProgress();
  if (!(ready || error) || !saved) return <View style={styles.root} />;
  return (
    <GestureHandlerRootView style={styles.root}>
      <ProgressContext value={saved}>
        <SettingsProvider>
          <FeedbackProvider>
            <SheetProvider>
              <Stack screenOptions={{ headerShown: false, contentStyle: styles.root }}>
                {/* A swipe from the edge would leave the level while a tool is being dragged there. */}
                <Stack.Screen name="level/[number]" options={{ gestureEnabled: false, animation: 'fade', contentStyle: styles.dark }} />
              </Stack>
              <SpeedIfWanted />
            </SheetProvider>
          </FeedbackProvider>
        </SettingsProvider>
      </ProgressContext>
    </GestureHandlerRootView>
  );
}

const SpeedIfWanted = () => useSettings().speed && <Speed />;

const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: C.sheet }, dark: { flex: 1, backgroundColor: C.dark } });
