import { useCallback, useEffect, useMemo } from 'react';
import { makeMutable, useFrameCallback, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import { BLOCK, canCopy, GRAIN, mostDrops, RATE, TWIN, type Recorder, type RowLayout } from '../game/recorder';
import { standingWater } from '../game/sim';
import { CORN, flapAngle, HOT, rowOf, seesawAngle } from '../game/shapes';
import { type Level, type Point } from '../game/types';
import { TAIL, type Effects } from './effects';
import { followView, type Camera } from './useCamera';

export type Loose = { x: SharedValue<number>; y: SharedValue<number>; turn: SharedValue<number>; /** Against how it started. */ size?: SharedValue<number> };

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
  /** Seconds that have passed on the screen but have not been shown yet. */
  owed: number;
};

/**
 * A newer iPhone asks for 120 pictures a second. Now and then missing one of those looks worse than a steady 60, so a picture
 * is only made when at least this many seconds have gone by.
 */
const STEADY = 0.012;

const JUMP = 30; // units: nothing moves this far from one row to the next, except through a teleport

/** Most things stand still most of the time, so what shows them is only told when they move. */
function change(to: SharedValue<number[]>, next: number[]) {
  'worklet';
  const now = to.value;
  if (next.some((n, i) => n !== now[i])) to.value = next;
}

/** A ball or balloon of the scene, which moves on its own once the run starts. */
const loosePart = (home: Point) => ({ home, x: makeMutable(home.x), y: makeMutable(home.y), turn: makeMutable(0), size: makeMutable(1) });

/** How the moving scenery stands before the drop. */
const atRest = (level: Level) => ({
  corn: (level.corn ?? []).flatMap((c) => [c.x, c.y, 0, CORN.small]),
  tiles: [...(level.dominoes ?? []).flatMap((d) => rowOf(d)), ...(level.crates ?? [])].flatMap((t) => [t.x, t.y, 0]),
  beads: (level.marbles ?? []).flatMap((m) => [m.x, m.y, 0]),
  sunk: (level.hoists ?? []).map(() => 0),
  pressed: (level.buttons ?? []).map(() => 0),
  standing: (level.doors ?? []).map((d) => Number(d.color === 'red')),
  broken: (level.panes ?? []).map(() => 0),
  turned: [...(level.levers ?? []).map((l) => l.rest), ...(level.flaps ?? []).map(flapAngle)].map((deg) => (deg * Math.PI) / 180),
});

/** The water that is there before the drop. */
function filled(level: Level) {
  const row = new Float32Array(2 + 2 * mostDrops(level));
  const still = standingWater(level);
  row[0] = still.length / 2;
  row.set(still, 2);
  return row;
}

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
    /** Popcorn: x, y, angle and radius of each. Null in a level without. */
    corn: level.corn ? makeMutable(rest.corn) : null,
    /** What the times two lines have made: kind, x, y, angle and size of each. Null in a level where that cannot happen. */
    twins: canCopy(level) ? makeMutable<number[]>([]) : null,
    /** The water, moved in place: how many drops, for how long they have been ice, then x and y of each. `beat` says that it has changed. Null in a level without. */
    water: level.taps || level.pools ? { most: mostDrops(level), row: makeMutable(filled(level)), beat: makeMutable(0), ice: makeMutable(0) } : null,
    /** 1 for a box of dynamite that has gone off. */
    gone: (level.bombs ?? []).map(() => makeMutable(0)),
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
    part.size.value = 1;
  });
  if (scene.corn) scene.corn.value = rest.corn;
  scene.tiles.value = rest.tiles;
  scene.beads.value = rest.beads;
  scene.sunk.value = rest.sunk;
  scene.turned.value = rest.turned;
  scene.pressed.value = rest.pressed;
  scene.standing.value = rest.standing;
  scene.broken.value = rest.broken;
  if (scene.twins) scene.twins.value = [];
  if (scene.water) {
    const { row, beat, ice } = scene.water;
    const still = [...standingWater(level)];
    scheduleOnUI(() => {
      'worklet';
      const to = row.value;
      to[0] = still.length / 2;
      to[1] = 0;
      for (let i = 0; i < still.length; i++) to[2 + i] = still[i];
      ice.value = 0;
      beat.value++;
    });
  }
  scene.gone.forEach((g) => { g.value = 0; });
}

type Report = {
  /** Something happened in or before this row. */
  onRow: (run: number, row: number) => void;
  onEnd: (run: number) => void;
};

/** Plays recorded runs. All moving is done on the UI thread. */
export function usePlayer(scene: Scene, camera: Pick<Camera, 'y' | 'travel' | 'hands'>, fx: Effects, { onRow, onEnd }: Report) {
  const deck = useMemo(() => makeMutable<Deck | null>(null), []);
  const { y: view, hands, travel } = camera;

  const tick = useCallback(({ timeSincePreviousFrame }: { timeSincePreviousFrame: number | null }) => {
    'worklet';
    const d = deck.value;
    if (!d || !d.blocks.length) return;
    d.owed += (timeSincePreviousFrame ?? 0) / 1000;
    if (d.owed < STEADY) return;
    const seconds = Math.min(d.owed, 0.05);
    d.owed = 0;
    if (d.wait > 0) {
      d.wait -= seconds;
      return;
    }
    // Rows that are not worked out yet cannot be shown: time waits for them rather than jumping.
    d.clock = Math.min(d.clock + seconds * RATE, d.blocks.length * BLOCK - 1.001);
    const at = Math.floor(d.clock);
    const t = d.clock - at;
    const { size, loose, tiles, beads, sunk, turned, pressed, standing, broken, twins, sizes, corn, drops } = d.layout;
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
    if (beads > tiles) change(scene.tiles, list(tiles, beads));
    if (sunk > beads) change(scene.beads, list(beads, sunk));
    if (turned > sunk) change(scene.sunk, list(sunk, turned));
    if (pressed > turned) change(scene.turned, list(turned, pressed));
    if (standing > pressed) change(scene.pressed, list(pressed, standing));
    if (broken > standing) change(scene.standing, list(standing, broken));
    if (twins > broken) change(scene.broken, list(broken, twins));
    if (corn > sizes) {
      // Growing takes a moment on the screen. In the physics it does not, or things would get stuck halfway.
      const soon = 1 - Math.exp(-seconds / 0.045);
      scene.ball.scale.value += (b[j + sizes] - scene.ball.scale.value) * soon;
      for (let n = 0; n < d.loose.length; n++) {
        const own = d.loose[n].size;
        if (own) own.value += (b[j + sizes + 1 + n] - own.value) * soon;
      }
    }
    if (drops > corn && scene.corn) {
      const out: number[] = [];
      for (let k = corn; k < drops && b[j + k + 3]; k += GRAIN) {
        const fresh = !a[i + k + 3] || Math.hypot(b[j + k] - a[i + k], b[j + k + 1] - a[i + k + 1]) > JUMP;
        for (let n = 0; n < GRAIN; n++) out.push(fresh ? b[j + k + n] : mix(k + n));
      }
      change(scene.corn, out);
    }
    if (sizes > twins && scene.twins && b[j + twins]) {
      const out: number[] = [];
      for (let k = twins; k < sizes && b[j + k]; k += TWIN) {
        // New in this row, or just through a teleport: there is nothing to blend with.
        const fresh = !a[i + k] || Math.hypot(b[j + k + 1] - a[i + k + 1], b[j + k + 2] - a[i + k + 2]) > JUMP;
        out.push(b[j + k]);
        for (let n = 1; n < TWIN; n++) out.push(fresh ? b[j + k + n] : mix(k + n));
      }
      scene.twins.value = out;
    }
    // Ice stays as it is, so it is only told once.
    if (scene.water && !(a[i + drops + 1] > 0 && scene.water.row.value[1] > 0)) {
      const to = scene.water.row.value;
      const was = a[i + drops];
      const count = b[j + drops];
      const cold = b[j + drops + 1];
      if (cold > 0) scene.water.ice.value = withTiming(1, { duration: 260 });
      to[0] = count;
      to[1] = cold;
      for (let n = 0; n < count; n++) {
        const k = drops + 2 + n * 2;
        const x = b[j + k];
        const y = b[j + k + 1];
        const dx = x - a[i + k];
        const dy = y - a[i + k + 1];
        // A new drop, or another one in its place: nothing to blend with.
        const fresh = n >= was || dx > JUMP || dx < -JUMP || dy > JUMP || dy < -JUMP;
        to[2 + n * 2] = fresh ? x : x - dx * (1 - t);
        to[3 + n * 2] = fresh ? y : y - dy * (1 - t);
      }
      scene.water.beat.value++;
    }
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
        sent = from.blocks.length;
        marked = from.events.length;
        const decided = from.decided === Infinity ? 1e9 : from.decided;
        const end = decided + (from.result === 'win' ? 0.7 : 0.55) * RATE;
        scheduleOnUI((n: number, more: Float32Array[], rows: number[], when: number, stop: number) => {
          'worklet';
          const d = deck.value;
          if (!d || d.run !== n) return;
          for (const block of more) d.blocks.push(block);
          for (const row of rows) d.marks.push(row);
          d.decided = when;
          d.end = stop;
        }, run, blocks, marks, decided, end);
      },
      start(from: Recorder, loose: Loose[], wait: number) {
        run++;
        sent = 0;
        marked = 0;
        const parts = loose.map(({ x, y, turn, size }) => ({ x, y, turn, size }));
        scheduleOnUI((n: number, layout: RowLayout, moving: Loose[], pause: number) => {
          'worklet';
          deck.value = { run: n, blocks: [], layout, loose: moving, marks: [], mark: 0, clock: 0, wait: pause, decided: 1e9, end: 1e9, owed: 0 };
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
  }, [deck, setActive]);

  useEffect(() => () => player.stop(), [player]);
  return player;
}
