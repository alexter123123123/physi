import { useEffect, useMemo } from 'react';
import { cancelAnimation, Easing, makeMutable, useReducedMotion, withDecay, withDelay, withSequence, withTiming, type SharedValue } from 'react-native-reanimated';

import { BOARD, levelHeight, type Level } from '../game/types';

const SMOOTH = 0.14; // seconds the view takes to catch up with the action
const REST = 55; // units the action may drift before the view follows

/** Follow the action, a little above the middle so there is more to see below it. Runs on the UI thread. */
export function followView(y: SharedValue<number>, travel: number, focus: number, seconds: number) {
  'worklet';
  const now = y.value;
  const off = Math.max(0, Math.min(travel, focus - BOARD.height * 0.4)) - now;
  const beyond = Math.sign(off) * Math.max(0, Math.abs(off) - REST);
  if (beyond) y.value = now + beyond * (1 - Math.exp(-seconds / SMOOTH));
}

/**
 * The view of a level that is taller than the screen. `y` is how far the board has slid up, in board units:
 * 0 shows the top and `travel` shows the floor. `ready` is when the level can be seen. On a level that fits the screen everything here does nothing.
 */
export function useCamera(level: Level, intro: boolean, ready: boolean) {
  const still = useReducedMotion();
  const camera = useMemo(() => {
    const travel = levelHeight(level) - BOARD.height;
    const y = makeMutable(intro && !still ? travel : 0);
    /** The position while this side moves the view; null while an animation does. */
    let here: number | null = null;
    const at = () => here ?? y.value;
    const clamp = (n: number) => Math.max(0, Math.min(travel, n));
    const hands = makeMutable(false); // the player took over the view during this run
    let opening = false;
    return {
      y,
      hands,
      travel,
      at,
      /** Show the basket first, then rise to where the action starts. */
      open(calm: boolean) {
        if (!travel || calm) return;
        opening = true;
        here = null;
        y.value = withSequence(withTiming(travel, { duration: 1100 }), withTiming(0, { duration: 2200, easing: Easing.inOut(Easing.cubic) }));
      },
      /** A touch during the opening hurries it along instead of cutting it. */
      hurry() {
        if (!opening) return false;
        opening = false;
        if (at() < 1) return false;
        here = null;
        y.value = withTiming(0, { duration: 400 });
        return true;
      },
      grab() {
        hands.value = true;
        cancelAnimation(y);
        here = Math.max(0, Math.min(travel, y.value));
        return here;
      },
      slide(to: number) {
        here = clamp(to);
        y.value = here;
      },
      fling(speed: number) {
        here = null;
        y.value = withDecay({ velocity: speed, clamp: [0, travel] });
      },
      glide(centre: number, duration: number, delay = 0) {
        opening = false;
        here = null;
        y.value = withDelay(delay, withTiming(clamp(centre - BOARD.height / 2), { duration, easing: Easing.inOut(Easing.quad) }));
      },
      startRun() {
        hands.value = false;
        here = null; // from here on the run moves the view
      },
    };
    // The opening is decided once, when the level appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level]);

  useEffect(() => {
    if (!ready) return;
    camera.open(still || !intro);
    return () => cancelAnimation(camera.y);
    // Only when a level opens, never on a retry.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera, ready]);

  return camera;
}

export type Camera = ReturnType<typeof useCamera>;
