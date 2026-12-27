import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

/** An on/off preference remembered between launches. */
export function useSetting(key: string, initial: boolean) {
  const [on, setOn] = useState(initial);
  useEffect(() => {
    AsyncStorage.getItem(key).then((saved) => saved !== null && setOn(saved === '1')).catch(() => {});
  }, [key]);
  const toggle = useCallback(() => {
    setOn((was) => {
      AsyncStorage.setItem(key, was ? '0' : '1').catch(() => {});
      return !was;
    });
  }, [key]);
  return [on, toggle] as const;
}
