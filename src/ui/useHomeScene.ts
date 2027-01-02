import AsyncStorage from '@react-native-async-storage/async-storage';
import { useIsFocused, useNavigationContainerRef, usePathname } from 'expo-router';
import { useEffect, useState } from 'react';

import { takeScene, type Bag } from '../game/bag';
import { SCENES } from '../levels/home';
import { lightAt, type Light } from './HomeWall';
import { asked } from './homeTest';

/** What the home screen shows this time. `id` is another one each time. */
export type HomeScene = { id: number; scene: number; mirror: boolean; /** Which balls lie around: 0 to 2. */ set: number; light: Light };

const KEY = 'home-scenes';
const AFTER = 600; // milliseconds: the page that covers this one has arrived by then

let count = 0;
/** A level was open since the scene was last changed. This page sleeps while two others cover it, so it cannot keep count itself. */
let played = false;
let watching = false;

async function another(): Promise<HomeScene> {
  let bag: Bag | null = null;
  try { bag = JSON.parse((await AsyncStorage.getItem(KEY)) ?? 'null'); } catch { /* then it is a new bag */ }
  const next = takeScene(bag, SCENES.length);
  AsyncStorage.setItem(KEY, JSON.stringify(next.bag)).catch(() => {});
  return {
    id: ++count, scene: asked?.scene ?? next.scene, mirror: asked?.mirror ?? (bag !== null && Math.random() < 0.5),
    set: asked?.set ?? (bag === null ? 0 : Math.floor(Math.random() * 3)), light: lightAt(asked?.hour ?? new Date().getHours()),
  };
}

/**
 * Another scene at every start of the app, and after every visit to a level. It changes while another page covers this one, never
 * in sight. After a look at the settings or the list of levels, everything lies where it lay.
 */
export function useHomeScene(): HomeScene | null {
  const [now, setNow] = useState<HomeScene | null>(null);
  const root = useNavigationContainerRef();
  const path = usePathname();
  const shown = useIsFocused();
  const empty = now === null;

  useEffect(() => { if (empty) another().then(setNow); }, [empty]);
  useEffect(() => {
    if (watching) return;
    watching = true;
    root.addListener('state', () => { if (String((root.getCurrentRoute() as { name: string } | undefined)?.name).startsWith('level/')) played = true; });
  }, [root]);
  useEffect(() => {
    if (shown || path.startsWith('/level/')) return;
    const timer = setTimeout(() => {
      if (!played) return;
      played = false;
      another().then(setNow);
    }, AFTER);
    return () => clearTimeout(timer);
  }, [path, shown]);
  return now;
}
