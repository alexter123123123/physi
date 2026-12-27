import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, use, useCallback, useEffect, useMemo, useState } from 'react';

import type { Best } from '../levels/progress';

const KEY = 'progress';

type Saved = {
  best: Best;
  /** Nothing has been won or opened on this phone yet. */
  fresh: boolean;
  /** A level is on screen. */
  begin: () => void;
  won: (number: number, stars: number) => void;
};

/** What has been won, remembered between launches. Null while it is being read. */
export function useSavedProgress(): Saved | null {
  const [best, setBest] = useState<Best | null>(null);
  const [fresh, setFresh] = useState(false);

  useEffect(() => {
    const start = (saved: Best) => {
      setFresh(!Object.keys(saved).length);
      setBest(saved);
    };
    AsyncStorage.getItem(KEY).then((saved) => start((saved && JSON.parse(saved).best) || {})).catch(() => start({}));
  }, []);

  useEffect(() => {
    if (best) AsyncStorage.setItem(KEY, JSON.stringify({ best })).catch(() => {});
  }, [best]);

  const begin = useCallback(() => setFresh(false), []);
  const won = useCallback((number: number, stars: number) => {
    setBest((b) => b && { ...b, [number]: Math.max(stars, b[number] ?? 0) });
  }, []);

  return useMemo(() => best && { best, fresh, begin, won }, [begin, best, fresh, won]);
}

export const ProgressContext = createContext<Saved | null>(null);

export const useProgress = () => use(ProgressContext)!;
