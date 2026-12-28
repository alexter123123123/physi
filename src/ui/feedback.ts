import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { createContext, createElement, use, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Platform } from 'react-native';

import { useSettings } from './settings';

/** Sound and touch feedback. Every sound has a matching haptic, so the game also works muted. */
function useMakeFeedback() {
  const { sound, vibration } = useSettings();
  const allowed = useRef({ sound, vibration });
  useEffect(() => { allowed.current = { sound, vibration }; }, [sound, vibration]);

  const bounce = useAudioPlayer(require('../../assets/sounds/bounce.wav'));
  const wood = useAudioPlayer(require('../../assets/sounds/wood.wav'));
  const clank = useAudioPlayer(require('../../assets/sounds/clank.wav'));
  const tick = useAudioPlayer(require('../../assets/sounds/tick.wav'));
  const click = useAudioPlayer(require('../../assets/sounds/click.wav'));
  const whoosh = useAudioPlayer(require('../../assets/sounds/whoosh.wav'));
  const smash = useAudioPlayer(require('../../assets/sounds/smash.wav'));
  const star = useAudioPlayer(require('../../assets/sounds/star.wav'));
  const miss = useAudioPlayer(require('../../assets/sounds/miss.wav'));
  const win = useAudioPlayer(require('../../assets/sounds/win.wav'));

  useEffect(() => {
    // Respect the iPhone's silent switch and leave the player's own music running.
    setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }).catch(() => {});
  }, []);

  return useMemo(() => {
    const buzz = (f: () => Promise<void>) => {
      if (allowed.current.vibration && Platform.OS !== 'web') f().catch(() => {});
    };
    const play = (p: typeof bounce, volume = 1) => {
      if (!allowed.current.sound) return;
      p.volume = volume;
      p.seekTo(0).catch(() => {});
      p.play();
    };
    const { ImpactFeedbackStyle: Impact, NotificationFeedbackType: Note } = Haptics;
    return {
      pickUp: () => buzz(() => Haptics.impactAsync(Impact.Light)),
      snap: () => buzz(() => Haptics.selectionAsync()),
      place: () => { play(wood, 0.5); buzz(() => Haptics.impactAsync(Impact.Medium)); },
      reject: () => buzz(() => Haptics.notificationAsync(Note.Warning)),
      bounce: (strength: number) => { play(bounce, strength); buzz(() => Haptics.impactAsync(Impact.Heavy)); },
      knock: (strength: number) => { play(wood, strength); buzz(() => Haptics.impactAsync(Impact.Light)); },
      clank: (strength: number) => { play(clank, strength); buzz(() => Haptics.impactAsync(Impact.Heavy)); },
      /** Dominoes and marbles come in dozens, so they are heard but not felt. */
      tick: (strength: number) => play(tick, strength),
      click: () => { play(click); buzz(() => Haptics.impactAsync(Impact.Rigid)); },
      whoosh: () => { play(whoosh, 0.8); buzz(() => Haptics.impactAsync(Impact.Soft)); },
      smash: () => { play(smash); buzz(() => Haptics.impactAsync(Impact.Heavy)); },
      star: () => { play(star); buzz(() => Haptics.impactAsync(Impact.Rigid)); },
      miss: () => { play(miss); buzz(() => Haptics.impactAsync(Impact.Soft)); },
      win: () => { play(win); buzz(() => Haptics.notificationAsync(Note.Success)); },
    };
  }, [bounce, wood, clank, tick, click, whoosh, smash, star, miss, win]);
}

export type Feedback = ReturnType<typeof useMakeFeedback>;

const Context = createContext<Feedback | null>(null);

/** The sounds are loaded once for the whole game, not again for every level. */
export const FeedbackProvider = ({ children }: { children: ReactNode }) => createElement(Context, { value: useMakeFeedback() }, children);

export const useFeedback = () => use(Context)!;
