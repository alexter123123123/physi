import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { makeMutable, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { comesLoose, flapAngle, rowOf, seesawAngle } from '../game/shapes';
import { Sim, stepsPerSecond } from '../game/sim';
import type { Level, Placed, Point, SimEvent } from '../game/types';
import type { Feedback } from './feedback';
import type { Camera } from './useCamera';
import type { ToolState } from './useTools';

export type Phase = 'edit' | 'run' | 'won';

const DOT_EVERY = 1 / 24; // seconds between trail dots, so wider gaps mean a faster ball
const TICK_GAP = 45; // milliseconds between the small sounds of dominoes and marbles

/** A phone works slower than the busiest moments need, so quiet moments are used to work ahead. */
const AHEAD = { seconds: 2.5, budget: 6, limit: 13 }; // budget and limit in milliseconds a frame

type Turned = Point & { angle: number };
type Snap = {
  ball: Turned; loose: ({ id: string } & Turned)[]; tilt: number | null; tiles: number[]; beads: number[]; sunk: number[]; turned: number[];
  focus: Point | null; events: SimEvent[];
};

const flat = (list: readonly Turned[]) => list.flatMap((p) => [p.x, p.y, p.angle]);
const mix = (a: number[], b: number[], t: number) => a.map((n, i) => n + (b[i] - n) * t);

const snap = (sim: Sim, events: SimEvent[]): Snap => ({
  ball: sim.ball, loose: sim.loose, tilt: sim.tilt, tiles: flat(sim.dominoes), beads: flat(sim.marbles), sunk: sim.sunk, turned: sim.turned, focus: sim.focus, events,
});

/** A ball or balloon of the scene, which moves on its own once the run starts. */
const loosePart = (home: Point) => ({ home, x: makeMutable(home.x), y: makeMutable(home.y), turn: makeMutable(0) });

/** How the moving scenery stands before the drop. */
const atRest = (level: Level) => ({
  tiles: (level.dominoes ?? []).flatMap((d) => rowOf(d).flatMap((t) => [t.x, t.y, 0])),
  beads: (level.marbles ?? []).flatMap((m) => [m.x, m.y, 0]),
  sunk: (level.hoists ?? []).map(() => 0),
  turned: [...(level.levers ?? []).map((l) => l.rest), ...(level.flaps ?? []).map(flapAngle)].map((deg) => (deg * Math.PI) / 180),
});

/** Owns one run: steps the physics, moves the ball on screen, and reports how it went. */
export function useRun(level: Level, camera: Camera, feedback: Feedback) {
  const [phase, setPhase] = useState<Phase>('edit');
  const [stars, setStars] = useState<boolean[]>(() => level.stars.map(() => false));
  const [trail, setTrail] = useState<Point[] | null>(null);
  const [misses, setMisses] = useState(0);
  const frame = useRef(0);
  const putBack = useRef<() => void>(() => {});

  const ball = useMemo(
    () => ({
      x: makeMutable(level.ball.x),
      y: makeMutable(level.ball.y),
      angle: makeMutable(0),
      scale: makeMutable(1),
    }),
    [level],
  );
  /** Parts of the scene that move by themselves. */
  const scene = useMemo(() => {
    const rest = atRest(level);
    return {
      tilt: makeMutable(level.seesaw ? seesawAngle(level.seesaw) : 0),
      irons: (level.irons ?? []).map(loosePart),
      balloons: (level.balloons ?? []).map(loosePart),
      /** x, y and angle of each one after the other. */
      tiles: makeMutable(rest.tiles),
      beads: makeMutable(rest.beads),
      sunk: makeMutable(rest.sunk),
      /** Levers first, then flaps, in radians. */
      turned: makeMutable(rest.turned),
    };
  }, [level]);
  /** Where the chain stopped, and a ring that marks the spot after a miss. */
  const [stop, setStop] = useState<Point | null>(null);
  const mark = useMemo(() => makeMutable(0), []);
  const sag = useMemo(() => makeMutable(0), []);
  const burst = useMemo(() => makeMutable(0), []);
  const dip = useMemo(() => makeMutable(0), []);

  const reset = useCallback(() => {
    cancelAnimationFrame(frame.current);
    ball.x.value = level.ball.x;
    ball.y.value = level.ball.y;
    ball.angle.value = 0;
    ball.scale.value = withSequence(withTiming(0.6, { duration: 0 }), withTiming(1, { duration: 160 }));
    if (level.seesaw) scene.tilt.value = withTiming(seesawAngle(level.seesaw), { duration: 160 });
    [...scene.irons, ...scene.balloons].forEach((part) => {
      part.x.value = part.home.x;
      part.y.value = part.home.y;
      part.turn.value = 0;
    });
    const rest = atRest(level);
    scene.tiles.value = rest.tiles;
    scene.beads.value = rest.beads;
    scene.sunk.value = rest.sunk;
    scene.turned.value = rest.turned;
    putBack.current();
    burst.value = 0;
    setStars(level.stars.map(() => false));
    setPhase('edit');
  }, [ball, burst, level, scene]);

  const start = useCallback(
    (spots: readonly Placed[], tools: readonly ToolState[]) => {
      cancelAnimationFrame(frame.current);
      const placed = [...spots].sort((a, b) => (a.id < b.id ? -1 : 1)); // the order they were placed in must not matter
      const sim = new Sim(level, placed);
      const loose = sim.loose.map(({ id }) => {
        const [kind, i] = id.split('-');
        return tools.find((t) => t.id === id) ?? (kind === 'balloon' ? scene.balloons : scene.irons)[Number(i)];
      });
      putBack.current = () => {
        for (const p of placed) {
          const tool = tools.find((t) => t.id === p.id);
          if (!tool || !comesLoose(p.kind)) continue;
          tool.x.value = p.x;
          tool.y.value = p.y;
          tool.turn.value = 0;
        }
      };
      const step = 1 / stepsPerSecond(level);
      const chain = camera.travel > 0 || !!(level.hoists ?? level.dominoes ?? level.levers ?? level.flaps);
      const dots: Point[] = [];
      const taken = level.stars.map(() => false);
      const snaps: Snap[] = [snap(sim, [])];
      let decided = Infinity; // index of the step in which the run was won or lost
      const work = () => {
        snaps.push(snap(sim, sim.step()));
        if (sim.result !== 'running' && decided === Infinity) decided = snaps.length - 1;
      };

      let last: number | null = null;
      let clock = 0;
      let shown = 0;
      let nextDot = 0;
      let lastTick = 0;
      setStars(taken);
      setStop(null);
      mark.value = 0;
      setPhase('run');
      camera.startRun();
      // The view may be at the other end of the machine: go back to the start first.
      let wait = 0;
      const first = level.irons?.[0] ?? level.ball;
      if (chain && camera.at() > 40) {
        camera.glide(first.y, 280);
        wait = 0.36;
      }

      const play = (e: SimEvent, now: number) => {
        if (e.type === 'star') {
          taken[e.index] = true;
          setStars([...taken]);
          feedback.star();
        } else if (e.type === 'win') {
          feedback.win();
          if (chain) camera.glide(level.basket.y, 350);
          dip.value = withSequence(withTiming(0.13, { duration: 70 }), withSpring(0, { damping: 6, stiffness: 300, mass: 0.6 }));
          burst.value = 0;
          burst.value = withTiming(1, { duration: 700 });
        } else if (e.type === 'miss') {
          feedback.miss();
        } else if (e.type === 'tick') {
          if (e.speed < 0.35 || now - lastTick < TICK_GAP) return;
          lastTick = now;
          feedback.tick(Math.min(0.6, e.speed / 4));
        } else if (e.type === 'clank' || e.surface === 'iron') {
          if (e.speed > 0.4) feedback.clank(Math.min(0.8, e.speed / 5));
        } else if (e.surface === 'mat') {
          feedback.bounce(Math.min(1, e.speed / 5));
          sag.value = withSequence(
            withTiming(Math.min(9, e.speed * 1.8), { duration: 45 }),
            withSpring(0, { damping: 7, stiffness: 420, mass: 0.6 }),
          );
        } else if (e.surface !== 'bench' && e.speed > 0.4) {
          feedback.knock(Math.min(0.7, e.speed / 6));
        }
      };

      const tick = (now: number) => {
        const seconds = Math.min((now - (last ?? now)) / 1000, 0.05);
        last = now;
        const began = performance.now();
        const spent = () => performance.now() - began;
        if (wait > 0) wait -= seconds;
        else clock += seconds;

        // This frame's steps first. If the phone cannot keep up, time slows down a little rather than jumping.
        let at = Math.floor(clock / step);
        while (snaps.length < at + 2 && (spent() < AHEAD.limit || snaps.length < shown + 2)) work();
        if (snaps.length < at + 2) {
          at = snaps.length - 2;
          clock = at * step;
        }
        const enough = Math.min(at + AHEAD.seconds / step, decided + 1 / step);
        while (snaps.length < enough && spent() < AHEAD.budget) work();

        while (shown <= at) {
          for (const e of snaps[++shown].events) play(e, now);
          if (shown * step >= nextDot && shown < decided) {
            nextDot += DOT_EVERY;
            const s = snaps[shown];
            dots.push(s.ball);
            // In a machine the iron balls carry the action, so they leave a trail as well.
            if (chain) s.loose.forEach((q, i) => { if (Math.hypot(q.x - snaps[0].loose[i].x, q.y - snaps[0].loose[i].y) > 4) dots.push(q); });
          }
        }

        // Draw between two steps, so motion stays smooth on any refresh rate.
        const a = snaps[at];
        const b = snaps[at + 1];
        const t = clock / step - at;
        const between = (p: number, q: number) => p + (q - p) * t;
        ball.x.value = between(a.ball.x, b.ball.x);
        ball.y.value = between(a.ball.y, b.ball.y);
        ball.angle.value = between(a.ball.angle, b.ball.angle);
        b.loose.forEach((q, i) => {
          loose[i].x.value = between(a.loose[i].x, q.x);
          loose[i].y.value = between(a.loose[i].y, q.y);
          loose[i].turn.value = (between(a.loose[i].angle, q.angle) * 180) / Math.PI;
        });
        if (a.tilt !== null && b.tilt !== null) scene.tilt.value = between(a.tilt, b.tilt);
        if (b.tiles.length) scene.tiles.value = mix(a.tiles, b.tiles, t);
        if (b.beads.length) scene.beads.value = mix(a.beads, b.beads, t);
        if (b.sunk.length) scene.sunk.value = mix(a.sunk, b.sunk, t);
        if (b.turned.length) scene.turned.value = mix(a.turned, b.turned, t);
        if (wait <= 0 && b.focus && shown < decided) camera.follow(b.focus.y, seconds);

        const after = (at - decided) * step; // seconds since the run was decided
        if (sim.result === 'win' && after > 0.7) {
          setTrail(dots);
          setPhase('won');
        } else if (sim.result === 'miss' && after > 0.55) {
          setTrail(dots);
          setMisses((n) => n + 1);
          reset();
          if (chain) {
            const spot = sim.stoppedAt;
            setStop(spot);
            camera.glide((spot ?? level.ball).y, 500);
            mark.value = withDelay(450, withSequence(withTiming(1, { duration: 700 }), withTiming(0, { duration: 0 }), withTiming(1, { duration: 700 }), withTiming(0, { duration: 0 })));
          }
        } else frame.current = requestAnimationFrame(tick);
      };
      frame.current = requestAnimationFrame(tick);
    },
    [ball, burst, camera, dip, feedback, level, mark, reset, sag, scene],
  );

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  return { phase, stars, trail, misses, stop, mark, ball, scene, sag, burst, dip, start, reset };
}
