import { startTransition, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Easing, makeMutable, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { RATE, Recorder } from '../game/recorder';
import { comesLoose } from '../game/shapes';
import { BOARD, type Level, type Placed, type Point, type SimEvent } from '../game/types';
import { makeEffects, useEffectsControl } from './effects';
import type { Try } from '../playtest/types';
import type { Feedback } from './feedback';
import type { Camera } from './useCamera';
import { makeScene, putSceneBack, usePlayer } from './usePlayer';
import type { ToolState } from './useTools';

export type Phase = 'edit' | 'run' | 'won';

const DOT_EVERY = RATE / 24; // rows between trail dots, so wider gaps mean a faster ball
const TICK_GAP = 90; // milliseconds between the small sounds of dominoes and marbles
const POP_GAP = 55; // the same for popcorn
/** And for landings. Thirty balls in a heap land seventy times a second, and each would be a sound, a tap of the motor and a puff. One that is clearly harder is always heard. */
const LAND_GAP = 80;
const HARDER = 1.5;

/** Milliseconds a frame spent on working out a run: while the player looks at the board, and while the run is shown. */
const BUDGET = { waiting: 5, running: 9 };

const inOrder = (spots: readonly Placed[]) => [...spots].sort((a, b) => (a.id < b.id ? -1 : 1)); // the order they were placed in must not matter
const keyOf = (placed: readonly Placed[]) => JSON.stringify(placed);

/** Owns one run: works it out ahead of time, has it played on screen, and reports how it went. `onTry` hears about every run once, also when it was stopped. */
export function useRun(level: Level, camera: Camera, feedback: Feedback, onTry: (t: Omit<Try, 'at'>) => void) {
  const [phase, setPhase] = useState<Phase>('edit');
  const [got, setGot] = useState(0);
  /** Runs that ended without a catch, since this level was opened. */
  const [misses, setMisses] = useState(0);
  const [trail, setTrail] = useState<Point[] | null>(null);
  /** Where the chain stopped, and a ring that marks the spot after a miss. */

  const scene = useMemo(() => makeScene(level), [level]);
  /** Goes from 0 to 1 when a star is taken. */
  const taken = useMemo(() => level.stars.map(() => makeMutable(0)), [level]);
  /** The seats in the header fill from the left, in the order the stars are caught: how full each one is, and which seat each star flies to. */
  const seats = useMemo(() => level.stars.map(() => makeMutable(0)), [level]);
  const seatOf = useMemo(() => level.stars.map(() => makeMutable(0)), [level]);
  const caught = useRef(0);
  const sag = useMemo(() => makeMutable(0), []);
  const burst = useMemo(() => makeMutable(0), []);
  /** Lights up the teleports when something goes through. */
  const flash = useMemo(() => [makeMutable(0), makeMutable(0)] as const, []);
  const dip = useMemo(() => makeMutable(0), []);

  const fx = useMemo(() => makeEffects(), []);
  const show = useEffectsControl(fx);

  const chain = camera.travel > 0 || !!(level.hoists ?? level.dominoes ?? level.levers ?? level.flaps ?? level.buttons ?? level.belts ?? level.panes ?? level.rings ?? level.bombs ?? level.crates);
  const tape = useRef<{ key: string; recorder: Recorder } | null>(null);
  const work = useRef(0);
  const heard = useRef({ events: 0, tick: 0, pop: 0, land: 0, hard: 0 });
  const putBack = useRef<() => void>(() => {});
  const running = useRef(false);
  const bombs = useRef<readonly ToolState[]>([]);

  const onEvent = useCallback((e: SimEvent, row: number) => {
    const now = performance.now();
    const born = row / RATE;
    /** Whether this landing is heard, or lost among the others. */
    const lands = (speed: number) => {
      if (now - heard.current.land < LAND_GAP && speed < heard.current.hard * HARDER) return false;
      heard.current.land = now;
      heard.current.hard = speed;
      return true;
    };
    const give = (speed: number) => {
      sag.value = withSequence(
        withTiming(Math.min(9, speed * 1.8), { duration: 45 }),
        withSpring(0, { damping: 7, stiffness: 420, mass: 0.6 }),
      );
    };
    if (e.type === 'star') {
      const fly = { duration: 640, easing: Easing.linear };
      const seat = caught.current++;
      seatOf[e.index].value = seat;
      seats[seat].value = withTiming(1, fly);
      taken[e.index].value = withTiming(1, fly);
      feedback.star();
    } else if (e.type === 'win') {
      feedback.win();
      if (chain) camera.glide(level.basket.y, 350);
      dip.value = withSequence(withTiming(0.13, { duration: 70 }), withSpring(0, { damping: 6, stiffness: 300, mass: 0.6 }));
      burst.value = withSequence(withTiming(0, { duration: 0 }), withTiming(1, { duration: 1000, easing: Easing.linear }));
    } else if (e.type === 'miss') {
      feedback.miss();
    } else if (e.type === 'press') {
      feedback.click();
      // A sparkle at the button and at everything it switches, at the same moment.
      for (const p of [level.buttons![e.index], ...(level.doors ?? []).filter((d) => d.button === e.index), ...(level.belts ?? []).filter((b) => b.button === e.index)]) show.puff('twin', { x: p.x, y: p.y, nx: 0, ny: -1 }, 1, born);
    } else if (e.type === 'warp') {
      flash[e.pair ? 1 : 0].value = withSequence(withTiming(1, { duration: 0 }), withTiming(0, { duration: 320 }));
      feedback.whoosh();
    } else if (e.type === 'copy') {
      feedback.pop();
      show.puff('twin', { x: e.x, y: e.y, nx: 0, ny: -1 }, 1, born);
    } else if (e.type === 'flip') {
      feedback.flip();
      show.puff('flip', { x: 0, y: camera.at() + BOARD.height / 2, nx: 0, ny: e.up ? -1 : 1 }, 1, born);
    } else if (e.type === 'size') {
      if (e.big) feedback.grow();
      else feedback.shrink();
      show.puff(e.big ? 'grow' : 'shrink', { x: e.x, y: e.y, nx: 0, ny: -1 }, 1, born);
    } else if (e.type === 'corn') {
      if (now - heard.current.pop < POP_GAP) return;
      heard.current.pop = now;
      feedback.corn(0.45 + 0.4 * Math.abs(Math.sin(e.x)));
    } else if (e.type === 'dry') {
      feedback.pour(false);
    } else if (e.type === 'freeze') {
      feedback.pour(false);
      feedback.freeze();
      const from = level.buttons!.find((b) => b.cold)!;
      show.puff('frost', { x: from.x, y: from.y, nx: 0, ny: -1 }, 1, born);
    } else if (e.type === 'boom') {
      feedback.boom();
      show.shake();
      show.puff('blast', { x: e.x, y: e.y, nx: 0, ny: -1 }, 1, born);
      const [kind, i] = e.id.split('-');
      const box = kind === 'bomb' ? scene.gone[Number(i)] : bombs.current.find((t) => t.id === e.id)?.gone;
      if (box) box.value = 1;
    } else if (e.type === 'smash') {
      feedback.smash();
      const pane = level.panes![e.index];
      show.puff('glass', { ...pane, nx: 0, ny: -1 }, 1.25, born);
    } else if (e.type === 'tick') {
      if (e.speed < 0.35 || now - heard.current.tick < TICK_GAP) return;
      heard.current.tick = now;
      feedback.tick(Math.min(0.6, e.speed / 4));
    } else if (e.type === 'spring') {
      give(e.speed * 1.5);
      feedback.bounce(Math.min(1, 0.35 + e.speed / 5));
      show.puff('dust', e.hit, Math.min(1.3, 0.6 + e.speed / 6), born);
    } else if (e.type === 'clank' || e.surface === 'iron') {
      if (e.speed <= 0.4 || !lands(e.speed)) return;
      if (e.speed > 1) show.puff('spark', e.hit, Math.min(1.3, 0.5 + e.speed / 8), born);
      feedback.clank(Math.min(0.8, e.speed / 5));
    } else if (e.surface === 'mat') {
      give(e.speed);
      if (!e.twin) show.squash(e.hit, e.speed);
      if (!lands(e.speed)) return;
      feedback.bounce(Math.min(1, e.speed / 5));
      if (e.speed > 1.5) show.puff('dust', e.hit, Math.min(1.2, e.speed / 5), born);
    } else if (e.surface === 'glass') {
      if (e.speed > 0.3 && lands(e.speed)) feedback.tick(Math.min(0.8, e.speed / 3));
    } else if (e.surface !== 'bench' && e.speed > 0.4) {
      if (!e.twin) show.squash(e.hit, e.speed * 0.8);
      if (!lands(e.speed)) return;
      feedback.knock(Math.min(0.7, e.speed / 6));
      if (e.speed > 1.2) show.puff('dust', e.hit, Math.min(1.25, 0.35 + e.speed / 6), born);
    }
  }, [burst, camera, chain, dip, feedback, flash, level, sag, scene, seatOf, seats, show, taken]);

  const ended = useRef<() => void>(() => {});
  const current = useRef<(n: number) => boolean>(() => false);
  const onRow = useCallback((run: number, row: number) => {
    const events = tape.current?.recorder.events;
    if (!events || !current.current(run)) return;
    while (heard.current.events < events.length && events[heard.current.events].row <= row) {
      const { event, row: when } = events[heard.current.events++];
      onEvent(event, when);
    }
  }, [onEvent]);
  const onEnd = useCallback((run: number) => { if (current.current(run)) ended.current(); }, []);
  const player = usePlayer(scene, camera, fx, useMemo(() => ({ onRow, onEnd }), [onEnd, onRow]));

  /** Works on the current setup a little in every frame, until it is finished. */
  const workOn = useCallback(() => {
    cancelAnimationFrame(work.current);
    const slice = () => {
      const recorder = tape.current?.recorder;
      if (!recorder || recorder.done) return;
      const until = performance.now() + (running.current ? BUDGET.running : BUDGET.waiting);
      while (!recorder.done && performance.now() < until) recorder.work();
      if (running.current) player.feed(recorder);
      work.current = requestAnimationFrame(slice);
    };
    work.current = requestAnimationFrame(slice);
  }, [player]);

  /** The player is looking at this setup: start working it out, so the drop can begin at once. Null while a tool is in the hand. */
  const prepare = useCallback((spots: readonly Placed[] | null) => {
    if (running.current) return;
    cancelAnimationFrame(work.current);
    if (!spots) return;
    const placed = inOrder(spots);
    const key = keyOf(placed);
    if (tape.current?.key !== key) tape.current = { key, recorder: new Recorder(level, placed) };
    workOn();
  }, [level, workOn]);

  const over = useRef<((end: Try['end']) => void) | null>(null);

  const reset = useCallback(() => {
    over.current?.('stopped');
    feedback.pour(false);
    running.current = false;
    player.stop();
    putSceneBack(level, scene);
    scene.ball.scale.value = withSequence(withTiming(0.6, { duration: 0 }), withTiming(1, { duration: 160 }));
    putBack.current();
    burst.value = 0;
    show.clear();
    caught.current = 0;
    for (const t of [...taken, ...seats]) t.value = 0;
    setGot(0);
    setPhase('edit');
  }, [burst, feedback, level, player, scene, seats, show, taken]);

  const start = useCallback((spots: readonly Placed[], tools: readonly ToolState[]) => {
    prepare(spots);
    const { recorder } = tape.current!;
    const { placed } = recorder;
    const loose = recorder.looseIds.map((id) => {
      const [kind, i] = id.split('-');
      return tools.find((t) => t.id === id) ?? (kind === 'balloon' ? scene.balloons : scene.irons)[Number(i)];
    });
    bombs.current = tools;
    putBack.current = () => {
      for (const t of tools) t.gone.value = 0;
      for (const p of placed) {
        const tool = tools.find((t) => t.id === p.id);
        if (!tool || !comesLoose(p.kind)) continue;
        tool.x.value = p.x;
        tool.y.value = p.y;
        tool.turn.value = 0;
      }
    };
    heard.current = { events: 0, tick: 0, pop: 0, land: 0, hard: 0 };
    running.current = true;
    setPhase('run');
    // The view may be at the other end of the machine: go back to the start first.
    let wait = 0;
    if (chain && camera.at() > 40) {
      camera.glide((level.irons?.[0] ?? level.ball).y, 280);
      wait = 0.36;
    }
    camera.startRun();
    if (level.taps) feedback.pour(true);
    const run = player.start(recorder, loose, wait);
    const from = performance.now();
    over.current = (end) => {
      over.current = null;
      const ran = Math.max(0, (performance.now() - from) / 1000 - wait);
      const [set, of] = recorder.chain;
      onTry({
        end, ran: Math.round(ran * 10) / 10, stars: end === 'win' ? recorder.stars.filter(Boolean).length : 0,
        near: Math.round(recorder.nearest(end === 'stopped' ? Math.round(ran * RATE) : Infinity)),
        ...(end !== 'stopped' && of > 1 ? { chain: [set, of] as [number, number] } : {}),
        put: placed.map((p) => [Number(p.id.split('-')[1]), p.x, p.y, p.angle]),
      });
    };
    current.current = player.isCurrent;
    ended.current = () => {
      if (!player.isCurrent(run)) return;
      over.current?.(recorder.result === 'win' ? 'win' : 'miss');
      const dots = recorder.trail(recorder.decided, DOT_EVERY, chain);
      if (recorder.result === 'win') {
        running.current = false;
        player.stop();
        feedback.pour(false);
        setGot(recorder.stars.filter(Boolean).length);
        setPhase('won');
        startTransition(() => setTrail(dots)); // hidden behind the party
        return;
      }
      setTrail(dots);
      setMisses((n) => n + 1);
      reset();
      if (!chain) return;
      // On a tall board the view goes to the first part that was never set off.
      camera.glide((recorder.stoppedAt ?? level.ball).y, 500);
    };
    workOn();
  }, [camera, chain, feedback, level, onTry, player, prepare, reset, scene, workOn]);

  useEffect(() => () => {
    cancelAnimationFrame(work.current);
    feedback.pour(false);
  }, [feedback]);

  return { phase, got, misses, trail, taken, seats, seatOf, scene, sag, burst, dip, flash, fx, prepare, start, reset };
}
