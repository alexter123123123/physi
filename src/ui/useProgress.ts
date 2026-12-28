import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, startTransition, use, useCallback, useEffect, useMemo, useState } from 'react';

import type { Best } from '../levels/progress';

const KEY = 'progress';

type Saved = {
  best: Best;
  won: (id: number, stars: number) => void;
  /** A new game: forgets everything that was won. */
  clear: () => void;
};

/** What has been won, remembered between launches. Null while it is being read. */
export function useSavedProgress(): Saved | null {
  const [best, setBest] = useState<Best | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((saved) => setBest((saved && JSON.parse(saved).best) || {})).catch(() => setBest({}));
  }, []);

  useEffect(() => {
    if (best) AsyncStorage.setItem(KEY, JSON.stringify({ best })).catch(() => {});
  }, [best]);

  const won = useCallback((id: number, stars: number) => {
    // The menus behind the level can take their time: the party comes first.
    startTransition(() => setBest((b) => b && { ...b, [id]: Math.max(stars, b[id] ?? 0) }));
  }, []);
  const clear = useCallback(() => setBest({}), []);

  return useMemo(() => best && { best, won, clear }, [best, clear, won]);
}

export const ProgressContext = createContext<Saved | null>(null);

export const useProgress = () => use(ProgressContext)!;
