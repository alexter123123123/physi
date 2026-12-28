import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

/** Each one is an on/off choice, remembered between launches. The key is where it is stored. */
const KEYS = { sound: 'sound', vibration: 'vibration', ghost: 'ghost-trail', all: 'open-all', speed: 'show-speed', debug: 'debug-mode' } as const;
export type Setting = keyof typeof KEYS;
/** `opened`: every level is open. Debug mode is for judging levels, so it opens them all by itself. */
type Settings = Record<Setting, boolean> & { opened: boolean; toggle: (which: Setting) => void };

const Context = createContext<Settings | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [on, setOn] = useState<Record<Setting, boolean>>({ sound: true, vibration: true, ghost: true, all: false, speed: false, debug: false });
  useEffect(() => {
    for (const name of Object.keys(KEYS) as Setting[]) {
      AsyncStorage.getItem(KEYS[name]).then((saved) => {
        if (saved !== null) setOn((now) => ({ ...now, [name]: saved === '1' }));
      }).catch(() => {});
    }
  }, []);
  const toggle = useCallback((which: Setting) => {
    setOn((now) => {
      AsyncStorage.setItem(KEYS[which], now[which] ? '0' : '1').catch(() => {});
      return { ...now, [which]: !now[which] };
    });
  }, []);
  return <Context value={useMemo(() => ({ ...on, opened: on.all || on.debug, toggle }), [on, toggle])}>{children}</Context>;
}

export const useSettings = () => use(Context)!;
