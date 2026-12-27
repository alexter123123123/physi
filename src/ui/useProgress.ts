import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

import { LEVELS } from '../levels';

const KEY = 'progress';

/** `at` is the index of the open level, `reached` the furthest one opened so far. `best` holds the most stars won, by level number. */
type Progress = { at: number; reached: number; best: Record<number, number> };

/** Which level is open and which ones are done, remembered between launches. */
export function useProgress() {
  const [progress, setProgress] = useState<Progress | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((saved) => {
        const p: Partial<Progress> = saved ? JSON.parse(saved) : {};
        const at = LEVELS[p.at ?? 0] ? (p.at ?? 0) : 0;
        setProgress({ at, reached: Math.max(at, p.reached ?? 0), best: p.best ?? {} });
      })
      .catch(() => setProgress({ at: 0, reached: 0, best: {} }));
  }, []);

  useEffect(() => {
    if (progress) AsyncStorage.setItem(KEY, JSON.stringify(progress)).catch(() => {});
  }, [progress]);

  const open = useCallback((at: number) => setProgress((p) => p && { ...p, at, reached: Math.max(at, p.reached) }), []);

  const won = useCallback((number: number, stars: number) => {
    setProgress((p) => p && { ...p, best: { ...p.best, [number]: Math.max(stars, p.best[number] ?? 0) } });
  }, []);

  return { progress, open, won };
}
