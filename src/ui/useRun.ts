import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { makeMutable, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { Sim, STEP } from '../game/sim';
import type { Level, Placed, Point } from '../game/types';
import type { Feedback } from './feedback';

export type Phase = 'edit' | 'run' | 'won';

const TRAIL_EVERY = 5; // steps between dots, so wider gaps mean a faster ball

/** Owns one run: steps the physics, moves the ball on screen, and reports how it went. */
export function useRun(level: Level, feedback: Feedback) {
  const [phase, setPhase] = useState<Phase>('edit');
  const [stars, setStars] = useState<boolean[]>(() => level.stars.map(() => false));
  const [trail, setTrail] = useState<Point[] | null>(null);
  const frame = useRef(0);

  const ball = useMemo(
    () => ({
      x: makeMutable(level.ball.x),
      y: makeMutable(level.ball.y),
      angle: makeMutable(0),
      scale: makeMutable(1),
    }),
    [level],
  );
  const sag = useMemo(() => makeMutable(0), []);
  const burst = useMemo(() => makeMutable(0), []);
  const dip = useMemo(() => makeMutable(0), []);

  const reset = useCallback(() => {
    cancelAnimationFrame(frame.current);
    ball.x.value = level.ball.x;
    ball.y.value = level.ball.y;
    ball.angle.value = 0;
    ball.scale.value = withSequence(withTiming(0.6, { duration: 0 }), withTiming(1, { duration: 160 }));
    burst.value = 0;
    setStars(level.stars.map(() => false));
    setPhase('edit');
  }, [ball, burst, level]);

  const start = useCallback(
    (placed: readonly Placed[]) => {
      cancelAnimationFrame(frame.current);
      const sim = new Sim(level, placed);
      const dots: Point[] = [];
      let last: number | null = null;
      let owed = 0;
      let steps = 0;
      let before = sim.ball;
      let after = 0; // seconds since the run was decided
      setStars(level.stars.map(() => false));
      setPhase('run');

      const tick = (now: number) => {
        owed += Math.min((now - (last ?? now)) / 1000, 0.1);
        last = now;
        while (owed >= STEP) {
          owed -= STEP;
          before = sim.ball;
          const events = sim.step();
          if (sim.result === 'running') {
            if (steps++ % TRAIL_EVERY === 0) dots.push({ x: before.x, y: before.y });
          } else after += STEP;

          for (const e of events) {
            if (e.type === 'star') {
              setStars([...sim.stars]);
              feedback.star();
            } else if (e.type === 'win') {
              feedback.win();
              dip.value = withSequence(withTiming(0.13, { duration: 70 }), withSpring(0, { damping: 6, stiffness: 300, mass: 0.6 }));
              burst.value = 0;
              burst.value = withTiming(1, { duration: 700 });
            } else if (e.type === 'miss') {
              feedback.miss();
            } else if (e.surface === 'mat') {
              feedback.bounce(Math.min(1, e.speed / 5));
              sag.value = withSequence(
                withTiming(Math.min(9, e.speed * 1.8), { duration: 45 }),
                withSpring(0, { damping: 7, stiffness: 420, mass: 0.6 }),
              );
            } else if (e.surface !== 'bench' && e.speed > 0.4) {
              feedback.knock(Math.min(0.7, e.speed / 6));
            }
          }
        }

        // Draw between the last two steps, so motion stays smooth on any refresh rate.
        const b = sim.ball;
        const t = owed / STEP;
        ball.x.value = before.x + (b.x - before.x) * t;
        ball.y.value = before.y + (b.y - before.y) * t;
        ball.angle.value = before.angle + (b.angle - before.angle) * t;

        if (sim.result === 'win' && after > 0.7) {
          setTrail(dots);
          setPhase('won');
        } else if (sim.result === 'miss' && after > 0.55) {
          setTrail(dots);
          reset();
        } else frame.current = requestAnimationFrame(tick);
      };
      frame.current = requestAnimationFrame(tick);
    },
    [ball, burst, dip, feedback, level, reset, sag],
  );

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  return { phase, stars, trail, ball, sag, burst, dip, start, reset };
}
