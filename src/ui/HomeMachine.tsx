import { Canvas, Group } from '@shopify/react-native-skia';
import { useIsFocused } from 'expo-router';
import { memo, useEffect, useMemo, useRef } from 'react';
import { useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { Recorder } from '../game/recorder';
import { BOARD } from '../game/types';
import { HOME } from '../levels/home';
import { Ball, BasketFront } from './art';
import { Backdrop, Machine } from './Board';
import { makeScene, putSceneBack, usePlayer } from './usePlayer';

const REST = 1500; // milliseconds between two runs

/** The real game on the home screen, playing a small machine over and over. The floor is at the bottom edge. */
export const HomeMachine = memo(function HomeMachine({ width, height }: { width: number; height: number }) {
  const scale = Math.min(width / BOARD.width, height / 360, 1.7);
  const left = (width / scale - BOARD.width) / -2;
  const area = useMemo(() => ({ left, right: left + width / scale, top: BOARD.height - height / scale, bottom: BOARD.height }), [height, left, scale, width]);
  const scene = useMemo(() => makeScene(HOME), []);
  const dip = useSharedValue(0);
  const still = useReducedMotion();
  const shown = useIsFocused();

  const again = useRef<() => void>(() => {});
  const report = useMemo(() => ({
    onRow: () => {},
    onEnd: () => {
      dip.value = withSequence(withTiming(0.05, { duration: 90 }), withTiming(0, { duration: 200 }));
      again.current();
    },
  }), [dip]);
  const player = usePlayer(scene, null, report);

  useEffect(() => {
    if (still || !shown) return;
    const recorder = new Recorder(HOME, []);
    let timer: ReturnType<typeof setTimeout>;
    const prepare = () => {
      const until = performance.now() + 5;
      while (!recorder.done && performance.now() < until) recorder.work();
      timer = setTimeout(recorder.done ? go : prepare, recorder.done ? 150 : 12);
    };
    const go = () => { player.start(recorder, scene.irons, 0); };
    again.current = () => {
      timer = setTimeout(() => {
        player.stop();
        putSceneBack(HOME, scene);
        scene.ball.scale.value = withSequence(withTiming(0, { duration: 0 }), withSpring(1, { mass: 1, damping: 14, stiffness: 200 }));
        timer = setTimeout(go, 900);
      }, REST);
    };
    timer = setTimeout(prepare, 300);
    return () => {
      clearTimeout(timer);
      again.current = () => {};
      player.stop();
      putSceneBack(HOME, scene);
    };
  }, [player, scene, shown, still]);

  return (
    <Canvas style={{ width, height }}>
      <Group transform={[{ scale }, { translateX: -area.left }, { translateY: -area.top }]}>
        <Backdrop level={HOME} area={area} scale={scale} claw={0} />
        <Machine level={HOME} scene={scene} />
        <Ball {...scene.ball} />
        <BasketFront {...HOME.basket} sag={dip} />
      </Group>
    </Canvas>
  );
});
