import { Platform } from 'react-native';
import { makeMutable, type SharedValue } from 'react-native-reanimated';

/**
 * Only for the version in a browser, which has no sensor: `/?scene=3&tilt=12&mirror=1&hour=21&set=1` opens one scene,
 * `&above=59&below=34` leaves room for an iPhone's island and its bar, and
 * `physi.tilt(25)` in the browser's console tilts it. On a phone this is `null`, and nobody looks at it again.
 */
type Asked = { scene?: number; mirror?: boolean; hour?: number; set?: number; above?: number; below?: number; tilt: number };

function read(): Asked | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const all = new URLSearchParams(window.location.search);
  const number = (key: string) => (all.has(key) ? Number(all.get(key)) : undefined);
  const scene = number('scene');
  return { scene: scene && scene - 1, mirror: all.has('mirror') ? all.get('mirror') === '1' : undefined, hour: number('hour'), set: number('set'), above: number('above'), below: number('below'), tilt: number('tilt') ?? 0 };
}

export const asked = read();

/** What the phone's sensor says, in m/s²: to the right and to the top of the phone. Nothing says 0. */
export type Reading = { x: SharedValue<number>; y: SharedValue<number> };

/** Lets the browser's console play the sensor. */
export function playSensor({ x, y }: Reading) {
  if (!asked) return;
  const tilt = (degrees: number) => {
    x.value = 9.81 * Math.sin((degrees * Math.PI) / 180);
    y.value = -9.81 * Math.cos((degrees * Math.PI) / 180);
  };
  (window as unknown as { physi: { tilt: typeof tilt } }).physi = { tilt };
  if (asked.tilt) tilt(asked.tilt);
}
