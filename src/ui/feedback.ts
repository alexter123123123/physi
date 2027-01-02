import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { createContext, createElement, use, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Platform } from 'react-native';

import { useSettings } from './settings';

/**
 * Without this, the phone's audio is switched off after every sound and on again for the next one, and each player reports
 * twice a second where it is. Both make the game stutter.
 */
const QUIET = { keepAudioSessionActive: true, updateInterval: 60_000 };

const TAP_GAP = 70; // milliseconds between two taps of the motor, which takes the thread that draws

/** Sound and touch feedback. Every sound has a matching haptic, so the game also works muted. */
function useMakeFeedback() {
  const { sound, vibration } = useSettings();
  const allowed = useRef({ sound, vibration });
  useEffect(() => { allowed.current = { sound, vibration }; }, [sound, vibration]);

  const bounce = useAudioPlayer(require('../../assets/sounds/bounce.wav'), QUIET);
  const wood = useAudioPlayer(require('../../assets/sounds/wood.wav'), QUIET);
  const clank = useAudioPlayer(require('../../assets/sounds/clank.wav'), QUIET);
  const tick = useAudioPlayer(require('../../assets/sounds/tick.wav'), QUIET);
  const click = useAudioPlayer(require('../../assets/sounds/click.wav'), QUIET);
  const whoosh = useAudioPlayer(require('../../assets/sounds/whoosh.wav'), QUIET);
  const smash = useAudioPlayer(require('../../assets/sounds/smash.wav'), QUIET);
  const pop = useAudioPlayer(require('../../assets/sounds/pop.wav'), QUIET);
  const flip = useAudioPlayer(require('../../assets/sounds/flip.wav'), QUIET);
  const corn = useAudioPlayer(require('../../assets/sounds/corn.wav'), QUIET);
  const grow = useAudioPlayer(require('../../assets/sounds/grow.wav'), QUIET);
  const shrink = useAudioPlayer(require('../../assets/sounds/shrink.wav'), QUIET);
  const freeze = useAudioPlayer(require('../../assets/sounds/freeze.wav'), QUIET);
  const pour = useAudioPlayer(require('../../assets/sounds/pour.wav'), QUIET);
  const boom = useAudioPlayer(require('../../assets/sounds/boom.wav'), QUIET);
  const star = useAudioPlayer(require('../../assets/sounds/star.wav'), QUIET);
  const miss = useAudioPlayer(require('../../assets/sounds/miss.wav'), QUIET);
  const win = useAudioPlayer(require('../../assets/sounds/win.wav'), QUIET);

  useEffect(() => {
    // Respect the iPhone's silent switch and leave the player's own music running.
    setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }).catch(() => {});
  }, []);

  return useMemo(() => {
    let tapped = 0;
    const buzz = (f: () => Promise<void>) => {
      const now = performance.now();
      if (!allowed.current.vibration || Platform.OS === 'web' || now - tapped < TAP_GAP) return;
      tapped = now;
      f().catch(() => {});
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
      /** A bounce in a heap of balls. */
      tumble: (strength: number) => { play(bounce, strength); buzz(() => Haptics.impactAsync(Impact.Light)); },
      knock: (strength: number) => { play(wood, strength); buzz(() => Haptics.impactAsync(Impact.Light)); },
      clank: (strength: number) => { play(clank, strength); buzz(() => Haptics.impactAsync(Impact.Heavy)); },
      /** Dominoes and marbles come in dozens, so they are heard but not felt. */
      tick: (strength: number) => play(tick, strength),
      click: () => { play(click); buzz(() => Haptics.impactAsync(Impact.Rigid)); },
      whoosh: () => { play(whoosh, 0.8); buzz(() => Haptics.impactAsync(Impact.Soft)); },
      smash: () => { play(smash); buzz(() => Haptics.impactAsync(Impact.Heavy)); },
      pop: () => play(pop, 0.7),
      flip: () => { play(flip); buzz(() => Haptics.impactAsync(Impact.Heavy)); },
      /** Popcorn also comes in dozens. */
      corn: (strength: number) => play(corn, strength),
      grow: () => { play(grow, 0.8); buzz(() => Haptics.impactAsync(Impact.Medium)); },
      shrink: () => { play(shrink, 0.8); buzz(() => Haptics.impactAsync(Impact.Light)); },
      freeze: () => { play(freeze); buzz(() => Haptics.impactAsync(Impact.Rigid)); },
      /** Running water, for as long as a tap is open. */
      pour: (on: boolean) => {
        if (!on) {
          if (pour.playing) pour.pause();
          return;
        }
        pour.loop = true;
        play(pour, 0.5);
      },
      boom: () => { play(boom); buzz(() => Haptics.impactAsync(Impact.Heavy)); },
      star: () => { play(star); buzz(() => Haptics.impactAsync(Impact.Rigid)); },
      miss: () => { play(miss); buzz(() => Haptics.impactAsync(Impact.Soft)); },
      win: () => { play(win); buzz(() => Haptics.notificationAsync(Note.Success)); },
    };
  }, [bounce, wood, clank, tick, click, whoosh, smash, pop, flip, corn, grow, shrink, freeze, pour, boom, star, miss, win]);
}

export type Feedback = ReturnType<typeof useMakeFeedback>;

const Context = createContext<Feedback | null>(null);

/** The sounds are loaded once for the whole game, not again for every level. */
export const FeedbackProvider = ({ children }: { children: ReactNode }) => createElement(Context, { value: useMakeFeedback() }, children);

export const useFeedback = () => use(Context)!;
