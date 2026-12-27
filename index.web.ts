// Browser preview only: Skia needs its WebAssembly file loaded before any drawing code runs.
import { LoadSkiaWeb } from '@shopify/react-native-skia/lib/module/web';
import { registerRootComponent } from 'expo';

LoadSkiaWeb({ locateFile: (file: string) => `/${file}` }).then(() => {
  registerRootComponent(require('./App').default);
});
