import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Gesture } from 'react-native-gesture-handler';
import { makeMutable, withSpring, withTiming } from 'react-native-reanimated';

import { canPlace, slipIn, snapAngle, snapInside, toolBounds } from '../game/placement';
import { canTurn } from '../game/shapes';
import { BOARD, levelHeight, type Level, type Placed, type Point } from '../game/types';
import type { Feedback } from './feedback';
import type { Camera } from './useCamera';
import type { Layout } from './layout';

const TOUCH_MARGIN = 14; // extra reach around a tool, so it is easy to grab
const LIFT = 62; // a tool from the tray floats this far above the finger, so the finger never hides it

/** The turning knob sits this far from the tool's centre, clear of the mat and the ball. */
export const KNOB_DISTANCE = 74;
const KNOB_REACH = 26;

/** Carrying a tool to the top or bottom edge of a tall level slides the board. Speeds in units a second. */
const EDGE = { zone: 64, slow: 60, fast: 400, ramp: 0.4 };

/** Where the basket marker sits on the screen, while the basket itself is out of view. */
export const MARKER = { x: 350, y: 512, r: 24 };
export function basketHidden(basketY: number, view: number) {
  'worklet';
  return basketY - 20 > view + BOARD.height;
}

const SPRING = { mass: 1, damping: 24, stiffness: 320 }; // settles in about a third of a second
const GLIDE = { duration: 70 };

const rad = (deg: number) => (deg * Math.PI) / 180;

function knobAt({ x, y, angle }: Placed, side: number): Point {
  const d = KNOB_DISTANCE * side;
  return { x: x - Math.sin(rad(angle)) * d, y: y + Math.cos(rad(angle)) * d };
}

/** Below the tool if there is room, otherwise above it. */
function knobSide(p: Placed, height: number): number {
  const fits = (k: Point) => k.x > 22 && k.x < BOARD.width - 22 && k.y > 22 && k.y < height - 20;
  return !fits(knobAt(p, 1)) && fits(knobAt(p, -1)) ? -1 : 1;
}

/** Moving tools between tray and board, and turning them. */
export function useTools(level: Level, layout: Layout, camera: Camera, feedback: Feedback, editing: boolean, onGrab: () => void) {
  const height = levelHeight(level);
  const [placed, setPlaced] = useState<Placed[]>([]);
  const [held, setHeld] = useState<{ id: string; how: 'move' | 'turn' } | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [hasTurned, setHasTurned] = useState(false);
  // Where the held tool is right now. Followed only in windy levels, where a moving plank changes the air.
  const [passing, setPassing] = useState<Placed | null>(null);
  const windy = !!level.fans || level.tools.some((t) => t.kind === 'fan');

  const tools = useMemo(
    () =>
      level.tools.map((t, i) => ({
        ...t,
        id: `tool-${i}`,
        x: makeMutable(0),
        y: makeMutable(0),
        scale: makeMutable(0.82),
        turn: makeMutable(0),
        blocked: makeMutable(0),
        knobSide: makeMutable(1),
        /** 1 for dynamite that has gone off in this run. */
        gone: makeMutable(0),
        /** 1 while in the tray, whose place on the screen does not depend on the view. */
        docked: makeMutable(1),
      })),
    [level],
  );
  type Tool = (typeof tools)[number];

  const { slots, scale, originX, originY, sky, trayScale } = layout;
  const homes = useMemo<Point[]>(() => slots.map((s) => ({ x: s.x + s.w / 2, y: s.y + s.h / 2 - 11 })), [slots]);

  // Keep unplaced tools in their tray slot when the screen size settles or changes.
  const placedRef = useRef(placed);
  placedRef.current = placed;
  useEffect(() => {
    tools.forEach((t, i) => {
      if (placedRef.current.some((p) => p.id === t.id)) return;
      t.x.value = homes[i].x;
      t.y.value = homes[i].y;
      t.scale.value = trayScale;
    });
  }, [homes, tools, trayScale]);

  const live = useRef({ editing, selected });
  live.current = { editing, selected };

  type Hold = { tool: Tool; before: Placed | null; spot: Placed | null; /** Where the finger wants it, which can be a step away from a free place. */ asked?: Point; ok: boolean } & (
    | { how: 'move'; offset: Point; angle: number }
    | { how: 'turn'; from: Placed; last: number; turned: number }
  );
  const hold = useRef<Hold | null>(null);
  // Refs, not plain variables: the gesture library copies plain ones into each callback, so changes would be lost.
  const pull = useRef<{ from: number; at: number } | null>(null);
  const edge = useRef({ finger: { x: 0, y: 0 }, armed: false, since: 0, last: 0, frame: 0 });

  const gesture = useMemo(() => {
    /** Where the finger is on the screen, in board units that ignore the view. Below BOARD.height is the bench. */
    const onScreen = (e: { x: number; y: number }) => ({ x: (e.x - originX) / scale, y: (e.y - originY) / scale });
    const toBoard = (s: Point) => ({ x: s.x, y: s.y + camera.at() });
    const onBoard = (id: string) => placedRef.current.find((p) => p.id === id) ?? null;

    const toolAt = (s: Point) => {
      const board = toBoard(s);
      let best: Tool | null = null;
      let near = Infinity;
      tools.forEach((tool, i) => {
        const on = onBoard(tool.id);
        const slot = slots[i];
        const p = on ? board : s;
        if (on && s.y > BOARD.height) return;
        const r = on ? toolBounds(on) : { l: slot.x, t: slot.y, r: slot.x + slot.w, b: slot.y + slot.h };
        const m = on ? TOUCH_MARGIN : 0;
        if (p.x <= r.l - m || p.x >= r.r + m || p.y <= r.t - m || p.y >= r.b + m) return;
        // Two tools can be close together: take the one whose middle is nearer the finger.
        const d = Math.hypot(p.x - (r.l + r.r) / 2, p.y - (r.t + r.b) / 2);
        if (d < near) { near = d; best = tool; }
      });
      return best as Tool | null;
    };

    const knobUnder = (p: Point) => {
      const tool = tools.find((t) => t.id === live.current.selected);
      const on = tool && onBoard(tool.id);
      if (!tool || !on || !live.current.editing || !canTurn(tool.kind)) return null;
      const k = knobAt(on, tool.knobSide.value);
      return Math.hypot(p.x - k.x, p.y - k.y) < KNOB_REACH ? { tool, on } : null;
    };

    /** The little basket that shows the goal is further down. */
    const markerUnder = (s: Point) => basketHidden(level.basket.y, camera.at()) && Math.hypot(s.x - MARKER.x, s.y - MARKER.y) < MARKER.r + 8;

    /** Show the tool at a new spot, tinted if it cannot stay there. */
    const show = (h: Hold, next: Placed) => {
      if (h.spot && h.spot.x === next.x && h.spot.y === next.y && h.spot.angle === next.angle) return;
      h.spot = next;
      h.ok = canPlace(level, placedRef.current, next);
      if (windy) setPassing(next);
      h.tool.blocked.value = withTiming(h.ok ? 0 : 1, { duration: 90 });
      h.tool.x.value = withTiming(next.x, GLIDE);
      h.tool.y.value = withTiming(next.y, GLIDE);
      h.tool.turn.value = withTiming(next.angle, GLIDE);
      feedback.snap();
    };

    const move = (h: Hold & { how: 'move' }, s: Point) => {
      const p = toBoard(s);
      const want = { x: p.x + h.offset.x, y: p.y + h.offset.y };
      if (s.y > BOARD.height) {
        // Finger is over the bench: letting go puts the tool back in the tray.
        h.spot = null;
        h.asked = undefined;
        if (windy) setPassing(null);
        h.tool.blocked.value = 0;
        h.tool.x.value = withTiming(want.x, GLIDE);
        h.tool.y.value = withTiming(want.y, GLIDE);
        return;
      }
      const next: Placed = { id: h.tool.id, kind: h.tool.kind, angle: h.angle, ...snapInside(want, h.tool.kind, h.angle, height) };
      if (h.asked && h.spot && h.asked.x === next.x && h.asked.y === next.y) return; // the finger moves far more often than the tool does
      h.asked = { x: next.x, y: next.y };
      show(h, slipIn(level, placedRef.current, next));
    };

    const turn = (h: Hold & { how: 'turn' }, p: Point) => {
      const now = Math.atan2(p.y - h.from.y, p.x - h.from.x);
      let step = now - h.last;
      if (step > Math.PI) step -= 2 * Math.PI;
      if (step < -Math.PI) step += 2 * Math.PI;
      h.last = now;
      h.turned += (step * 180) / Math.PI;
      const angle = snapAngle(h.from.angle + h.turned);
      // Near a wall the tool shuffles inwards to fit, and shuffles back when turned back.
      show(h, { ...h.from, angle, ...snapInside(h.from, h.tool.kind, angle, height) });
    };

    // Sliding the view: by dragging the open board, or by holding a tool near its top or bottom edge.
    const edgeTick = (now: number) => {
      const e = edge.current;
      const h = hold.current;
      if (!h || h.how !== 'move') return;
      const seconds = Math.min(0.05, (now - e.last) / 1000);
      e.last = now;
      const { y } = e.finger;
      const down = y - (BOARD.height - EDGE.zone);
      const up = sky + EDGE.zone - y;
      // A tool on its way out of the tray crosses the bottom edge, so that edge wakes up only after it has been left once.
      if (down < 0) e.armed = true;
      const depth = Math.min(1, Math.max(e.armed && y < BOARD.height ? down : 0, up) / EDGE.zone);
      if (depth > 0) {
        e.since += seconds;
        const speed = (EDGE.slow + (EDGE.fast - EDGE.slow) * depth ** 2) * Math.min(1, e.since / EDGE.ramp);
        camera.slide(camera.at() + (up > 0 ? -speed : speed) * seconds);
        move(h, e.finger);
      } else e.since = 0;
      e.frame = requestAnimationFrame(edgeTick);
    };

    return Gesture.Pan()
      .runOnJS(true)
      .minDistance(0)
      .maxPointers(1)
      .onBegin((e) => {
        const s = onScreen(e);
        if (camera.hurry()) return;
        if (markerUnder(s)) {
          camera.glide(level.basket.y, 500);
          feedback.snap();
          return;
        }
        const p = toBoard(s);
        const knob = s.y < BOARD.height ? knobUnder(p) : null;
        if (knob) {
          const { tool, on } = knob;
          hold.current = {
            how: 'turn', tool, before: on, spot: on, ok: true, from: on, turned: 0,
            last: Math.atan2(p.y - on.y, p.x - on.x),
          };
          setHeld({ id: tool.id, how: 'turn' });
          setHasTurned(true);
          feedback.pickUp();
          return;
        }
        const tool = toolAt(s);
        if (!tool) {
          if (camera.travel && s.y < BOARD.height) pull.current = { from: camera.grab(), at: s.y };
          return;
        }
        if (camera.travel) camera.grab();
        const on = onBoard(tool.id);
        onGrab();
        hold.current = {
          how: 'move', tool, before: on, spot: on, ok: !!on, angle: on?.angle ?? 0,
          offset: on ? { x: on.x - p.x, y: on.y - p.y } : { x: 0, y: -LIFT },
        };
        if (!on) {
          // From here on the tool belongs to the board, wherever the view is.
          tool.docked.value = 0;
          tool.y.value += camera.at();
        }
        if (camera.travel) {
          edge.current = { finger: s, armed: false, since: 0, last: performance.now(), frame: requestAnimationFrame(edgeTick) };
        }
        setHeld({ id: tool.id, how: 'move' });
        setSelected(tool.id);
        feedback.pickUp();
        tool.scale.value = withSpring(1.05, SPRING);
      })
      .onUpdate((e) => {
        const s = onScreen(e);
        if (pull.current) return camera.slide(pull.current.from - (s.y - pull.current.at));
        const h = hold.current;
        if (!h) return;
        edge.current.finger = s;
        if (h.how === 'move') move(h, s);
        else turn(h, toBoard(s));
      })
      .onFinalize((e) => {
        if (pull.current) {
          pull.current = null;
          camera.fling(-(e.velocityY ?? 0) / scale);
          return;
        }
        const h = hold.current;
        if (!h) return;
        hold.current = null;
        cancelAnimationFrame(edge.current.frame);
        setHeld(null);
        setPassing(null);
        const { tool } = h;
        // A blocked drop goes back to how the tool was, rather than being lost.
        const rest = h.spot && (h.ok ? h.spot : h.before);
        if (h.spot && !h.ok) feedback.reject();
        else if (rest && h.how === 'move') feedback.place();

        tool.blocked.value = withTiming(0, { duration: 120 });
        const end = rest ?? homes[tools.indexOf(tool)];
        if (!rest) {
          tool.docked.value = 1;
          tool.y.value -= camera.at();
        }
        tool.x.value = withSpring(end.x, SPRING);
        tool.y.value = withSpring(end.y, SPRING);
        tool.scale.value = withSpring(rest ? 1 : trayScale, SPRING);
        tool.turn.value = withSpring(rest ? rest.angle : 0, SPRING);
        if (rest) tool.knobSide.value = knobSide(rest, height);

        const others = placedRef.current.filter((p) => p.id !== tool.id);
        placedRef.current = rest ? [...others, rest] : others;
        setPlaced(placedRef.current);
      });
  }, [camera, feedback, height, homes, level, onGrab, originX, originY, scale, sky, slots, tools, trayScale, windy]);

  /** The tools as the air sees them, including one that is being moved. */
  const inAir = useMemo(() => {
    if (held === null) return placed;
    const others = placed.filter((p) => p.id !== held.id);
    return passing ? [...others, passing] : held.how === 'turn' ? placed : others;
  }, [held, passing, placed]);

  /** Everything back into the tray. */
  const clear = useCallback(() => {
    tools.forEach((t, i) => {
      t.docked.value = 1;
      t.x.value = homes[i].x;
      t.y.value = homes[i].y;
      t.scale.value = trayScale;
      t.turn.value = 0;
      t.blocked.value = 0;
    });
    placedRef.current = [];
    setPlaced([]);
    setSelected(null);
  }, [homes, tools, trayScale]);

  return { tools, placed, inAir, held, selected, hasTurned, gesture, homes, clear };
}

export type ToolState = ReturnType<typeof useTools>['tools'][number];
