import { useCallback, useEffect, useMemo } from 'react';
import { makeMutable, useFrameCallback, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import { BLOCK, RATE, type Recorder, type RowLayout } from '../game/recorder';
import { flapAngle, HOT, rowOf, seesawAngle } from '../game/shapes';
import { type Level, type Point } from '../game/types';
import type { Effects } from './effects';
import { followView, type Camera } from './useCamera';

export type Loose = { x: SharedValue<number>; y: SharedValue<number>; turn: SharedValue<number> };

/** A run being shown. Lives on the UI thread, where nothing the game works on can make it stutter. */
type Deck = {
  run: number;
  blocks: Float32Array[];
  layout: RowLayout;
  loose: Loose[];
  /** Rows in which something happens, so the other side is only called when there is something to do. */
  marks: number[];
  mark: number;
  clock: number;
  wait: number;
  decided: number;
  end: number;
  /** The rows of the last moment, shown in slow motion. Both are -1 while there is no such moment. */
  slow: { from: number; to: number };
  /** How fast time goes now: 1 is real time. */
  pace: number;
  /** Rows in which glass breaks. Everything stops there for a blink. */
  stops: number[];
};

const PACE = 0.27; // of real time, in the last moment
const BLINK = 0.07; // seconds
const TAIL = 14; // places behind the ball that are remembered

const JUMP = 30; // units: nothing moves this far from one row to the next, except through a teleport

/** Buttons and glass hardly ever change, so what shows them is only told when they do. */
function change(to: SharedValue<number[]>, next: number[]) {
  'worklet';
  const now = to.value;
  if (next.some((n, i) => n !== now[i])) to.value = next;
}

/** A ball or balloon of the scene, which moves on its own once the run starts. */
const loosePart = (home: Point) => ({ home, x: makeMutable(home.x), y: makeMutable(home.y), turn: makeMutable(0) });

/** How the moving scenery stands before the drop. */
const atRest = (level: Level) => ({
  tiles: (level.dominoes ?? []).flatMap((d) => rowOf(d).flatMap((t) => [t.x, t.y, 0])),
  beads: (level.marbles ?? []).flatMap((m) => [m.x, m.y, 0]),
  sunk: (level.hoists ?? []).map(() => 0),
  pressed: (level.buttons ?? []).map(() => 0),
  standing: (level.doors ?? []).map((d) => Number(d.color === 'red')),
  broken: (level.panes ?? []).map(() => 0),
  turned: [...(level.levers ?? []).map((l) => l.rest), ...(level.flaps ?? []).map(flapAngle)].map((deg) => (deg * Math.PI) / 180),
});

/** Everything on the board that moves by itself. */
export function makeScene(level: Level) {
  const rest = atRest(level);
  return {
    ball: { x: makeMutable(level.ball.x), y: makeMutable(level.ball.y), angle: makeMutable(0), scale: makeMutable(1) },
    tilt: makeMutable(level.seesaw ? seesawAngle(level.seesaw) : 0),
    irons: (level.irons ?? []).map(loosePart),
    balloons: (level.balloons ?? []).map(loosePart),
    /** x, y and angle of each one after the other. */
    tiles: makeMutable(rest.tiles),
    beads: makeMutable(rest.beads),
    sunk: makeMutable(rest.sunk),
    /** Levers first, then flaps, in radians. */
    turned: makeMutable(rest.turned),
    /** How far each button is down, and how much of each switched board is there, from 0 to 1. */
    pressed: makeMutable(rest.pressed),
    standing: makeMutable(rest.standing),
    /** Seconds since each pane of glass broke. */
    broken: makeMutable(rest.broken),
  };
}

export type Scene = ReturnType<typeof makeScene>;

export function putSceneBack(level: Level, scene: Scene) {
  const rest = atRest(level);
  scene.ball.x.value = level.ball.x;
  scene.ball.y.value = level.ball.y;
  scene.ball.angle.value = 0;
  if (level.seesaw) scene.tilt.value = seesawAngle(level.seesaw);
  [...scene.irons, ...scene.balloons].forEach((part) => {
    part.x.value = part.home.x;
    part.y.value = part.home.y;
    part.turn.value = 0;
  });
  scene.tiles.value = rest.tiles;
  scene.beads.value = rest.beads;
  scene.sunk.value = rest.sunk;
  scene.turned.value = rest.turned;
  scene.pressed.value = rest.pressed;
  scene.standing.value = rest.standing;
  scene.broken.value = rest.broken;
}

/** The moment that decides a run: the ball drops into the basket, or only just misses it. */
function lastMoment(run: Recorder) {
  if (run.result === 'win') {
    const caught = run.decided - 0.3 * RATE; // a ball counts once it has been inside for so long
    return { from: caught - 0.17 * RATE, to: caught + 0.09 * RATE };
  }
  const { x, y } = run.level.basket;
  let row = 0;
  let best = 64;
  for (let r = 40; r <= run.decided; r++) {
    const far = Math.hypot(run.at(r, 0) - x, run.at(r, 1) - (y - 44));
    if (far < best && run.at(r, 1) < y - 26) { best = far; row = r; }
  }
  return row ? { from: row - 0.11 * RATE, to: row + 0.11 * RATE } : { from: -1, to: -1 };
}

type Report = {
  /** Something happened in or before this row. */
  onRow: (run: number, row: number) => void;
  onEnd: (run: number) => void;
};

/** Plays recorded runs. All moving is done on the UI thread. `calm` leaves out the slow motion. */
export function usePlayer(scene: Scene, camera: Pick<Camera, 'y' | 'travel' | 'hands'>, fx: Effects, calm: boolean, { onRow, onEnd }: Report) {
  const deck = useMemo(() => makeMutable<Deck | null>(null), []);
  const { y: view, hands, travel } = camera;

  const tick = useCallback(({ timeSincePreviousFrame }: { timeSincePreviousFrame: number | null }) => {
    'worklet';
    const d = deck.value;
    if (!d || !d.blocks.length) return;
    const seconds = Math.min((timeSincePreviousFrame ?? 0) / 1000, 0.05);
    if (d.wait > 0) {
      d.wait -= seconds;
      return;
    }
    const { from, to } = d.slow;
    const inside = from >= 0 && d.clock >= from && d.clock < to;
    if (inside && fx.finale.value === 0) fx.finale.value = withTiming(1, { duration: 330 });
    if (from >= 0 && d.clock >= to && d.clock - to < 4 && to < d.decided - 40) fx.finale.value = withTiming(0, { duration: 300 }); // it was a miss
    d.pace += ((inside ? PACE : 1) - d.pace) * (1 - Math.exp(-seconds / 0.035));
    // Rows that are not worked out yet cannot be shown: time waits for them rather than jumping.
    d.clock = Math.min(d.clock + seconds * d.pace * RATE, d.blocks.length * BLOCK - 1.001);
    const at = Math.floor(d.clock);
    const t = d.clock - at;
    if (d.stops.length && d.stops[0] <= at) {
      d.stops.shift();
      d.wait = BLINK;
    }
    const { size, loose, tiles, beads, sunk, turned, pressed, standing, broken } = d.layout;
    const a = d.blocks[Math.floor(at / BLOCK)];
    const b = d.blocks[Math.floor((at + 1) / BLOCK)];
    const i = (at % BLOCK) * size;
    const j = ((at + 1) % BLOCK) * size;
    const mix = (k: number) => a[i + k] + (b[j + k] - a[i + k]) * t;
    // A teleport moves a ball far between two rows. Blending those would show it halfway, where it never was.
    const place = (part: { x: SharedValue<number>; y: SharedValue<number> }, k: number) => {
      const leap = Math.hypot(b[j + k] - a[i + k], b[j + k + 1] - a[i + k + 1]) > JUMP;
      part.x.value = leap ? b[j + k] : mix(k);
      part.y.value = leap ? b[j + k + 1] : mix(k + 1);
    };
    const list = (from: number, to: number) => {
      const out: number[] = [];
      for (let k = from; k < to; k++) out.push(mix(k));
      return out;
    };
    place(scene.ball, 0);
    scene.ball.angle.value = mix(2);
    fx.clock.value = d.clock / RATE;
    const tail = [scene.ball.x.value, scene.ball.y.value];
    for (let r = at - 1; r >= 0 && tail.length < TAIL * 2; r -= 2) {
      const block = d.blocks[Math.floor(r / BLOCK)];
      const k = (r % BLOCK) * size;
      if (Math.hypot(block[k] - tail[tail.length - 2], block[k + 1] - tail[tail.length - 1]) > JUMP) break;
      tail.push(block[k], block[k + 1]);
    }
    fx.tail.value = tail;
    const speed = (Math.hypot(b[j] - a[i], b[j + 1] - a[i + 1]) * RATE) / 100; // in m/s
    if (speed < 30) fx.heat.value += (Math.max(0, Math.min(1, (speed - HOT + 0.6) / 0.6)) - fx.heat.value) * (1 - Math.exp(-seconds / 0.05));
    scene.tilt.value = mix(3);
    for (let n = 0; n < d.loose.length; n++) {
      place(d.loose[n], loose + n * 3);
      d.loose[n].turn.value = mix(loose + n * 3 + 2);
    }
    if (beads > tiles) scene.tiles.value = list(tiles, beads);
    if (sunk > beads) scene.beads.value = list(beads, sunk);
    if (turned > sunk) scene.sunk.value = list(sunk, turned);
    if (pressed > turned) scene.turned.value = list(turned, pressed);
    if (standing > pressed) change(scene.pressed, list(pressed, standing));
    if (broken > standing) change(scene.standing, list(standing, broken));
    if (size > broken) change(scene.broken, list(broken, size));
    const focus = b[j + 4];
    if (travel && at < d.decided && focus === focus && !hands.value) followView(view, travel, focus, seconds);

    let passed = false;
    while (d.mark < d.marks.length && d.marks[d.mark] <= at + 1) {
      d.mark++;
      passed = true;
    }
    if (passed) scheduleOnRN(onRow, d.run, at + 1);
    if (d.clock >= d.end) {
      deck.value = null;
      scheduleOnRN(onEnd, d.run);
    }
  }, [deck, fx, hands, onEnd, onRow, scene, travel, view]);
  const { setActive } = useFrameCallback(tick, false);

  const player = useMemo(() => {
    let run = 0;
    let sent = 0;
    let marked = 0;
    return {
      /** Hands over what has been recorded since the last time. */
      feed(from: Recorder) {
        if (sent === from.blocks.length) return;
        const blocks = from.blocks.slice(sent);
        const fresh = from.events.slice(marked);
        const marks = fresh.map((e) => e.row);
        const stops = calm ? [] : fresh.filter((e) => e.event.type === 'smash').map((e) => e.row);
        const slow = calm || from.decided === Infinity ? { from: -1, to: -1 } : lastMoment(from);
        sent = from.blocks.length;
        marked = from.events.length;
        const decided = from.decided === Infinity ? 1e9 : from.decided;
        const end = decided + (from.result === 'win' ? 0.7 : 0.55) * RATE;
        scheduleOnUI((n: number, more: Float32Array[], rows: number[], breaks: number[], when: number, stop: number, last: Deck['slow']) => {
          'worklet';
          const d = deck.value;
          if (!d || d.run !== n) return;
          for (const block of more) d.blocks.push(block);
          for (const row of rows) d.marks.push(row);
          for (const row of breaks) d.stops.push(row);
          if (last.from > d.clock) d.slow = last;
          d.decided = when;
          d.end = stop;
        }, run, blocks, marks, stops, decided, end, slow);
      },
      start(from: Recorder, loose: Loose[], wait: number) {
        run++;
        sent = 0;
        marked = 0;
        const parts = loose.map(({ x, y, turn }) => ({ x, y, turn }));
        scheduleOnUI((n: number, layout: RowLayout, moving: Loose[], pause: number) => {
          'worklet';
          deck.value = { run: n, blocks: [], layout, loose: moving, marks: [], mark: 0, clock: 0, wait: pause, decided: 1e9, end: 1e9, slow: { from: -1, to: -1 }, pace: 1, stops: [] };
        }, run, from.layout, parts, wait);
        setActive(true);
        this.feed(from);
        return run;
      },
      stop() {
        run++;
        setActive(false);
        scheduleOnUI(() => {
          'worklet';
          deck.value = null;
        });
      },
      isCurrent: (n: number) => n === run,
    };
  }, [calm, deck, setActive]);

  useEffect(() => () => player.stop(), [player]);
  return player;
}
