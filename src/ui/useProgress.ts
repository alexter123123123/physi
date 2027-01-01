import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, startTransition, use, useCallback, useEffect, useMemo, useState } from 'react';

import { withHelp, withWin, type Best, type Progress } from '../levels/progress';

const KEY = 'progress';
const NOTHING: Progress = { best: {}, helped: [] };

type Saved = {
  best: Best;
  /** Levels in which the lamp has shown a tool, until they are won. */
  helped: readonly number[];
  help: (id: number) => void;
  won: (id: number, stars: number) => void;
  /** A new game: forgets everything that was won. */
  clear: () => void;
};

/** What has been won, remembered between launches. Null while it is being read. */
export function useSavedProgress(): Saved | null {
  const [progress, setProgress] = useState<Progress | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((text) => {
      const saved = text ? JSON.parse(text) : null;
      setProgress({ best: saved?.best ?? {}, helped: saved?.helped ?? [] }); // games from before the lamp cost a star have no list
    }).catch(() => setProgress(NOTHING));
  }, []);

  useEffect(() => {
    if (progress) AsyncStorage.setItem(KEY, JSON.stringify(progress)).catch(() => {});
  }, [progress]);

  const won = useCallback((id: number, stars: number) => {
    // The menus behind the level can take their time: the party comes first.
    startTransition(() => setProgress((p) => p && withWin(p, id, stars)));
  }, []);
  const help = useCallback((id: number) => setProgress((p) => p && withHelp(p, id)), []);
  const clear = useCallback(() => setProgress(NOTHING), []);

  return useMemo(() => progress && { ...progress, help, won, clear }, [clear, help, progress, won]);
}

export const ProgressContext = createContext<Saved | null>(null);

export const useProgress = () => use(ProgressContext)!;
