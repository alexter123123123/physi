import { useEffect, useMemo, useRef, useState } from 'react';
import { Gesture } from 'react-native-gesture-handler';
import { makeMutable, withSpring, withTiming } from 'react-native-reanimated';

import { canPlace, snapInside, toolBounds } from '../game/placement';
import { BOARD, type Level, type Placed, type Point } from '../game/types';
import type { Feedback } from './feedback';
import type { Layout } from './layout';

const TRAY_SCALE = 0.82;
const TOUCH_MARGIN = 14; // extra reach around a tool, so it is easy to grab
const LIFT = 62; // a tool from the tray floats this far above the finger, so the finger never hides it

const SPRING = { damping: 18, stiffness: 260 };

/** Dragging tools from the tray to the board and back. */
export function useTools(level: Level, layout: Layout, feedback: Feedback, onGrab: () => void) {
  const [placed, setPlaced] = useState<Placed[]>([]);
  const [dragging, setDragging] = useState<string | null>(null);

  const tools = useMemo(
    () =>
      level.tools.map((t, i) => ({
        ...t,
        id: `tool-${i}`,
        x: makeMutable(0),
        y: makeMutable(0),
        scale: makeMutable(TRAY_SCALE),
        tilt: makeMutable(0),
        blocked: makeMutable(0),
      })),
    [level],
  );
  type Tool = (typeof tools)[number];

  const { slot, scale, originX, originY } = layout;
  const home = useMemo<Point>(() => ({ x: slot.x + slot.w / 2, y: slot.y + slot.h / 2 - 11 }), [slot]);

  // Keep unplaced tools in their tray slot when the screen size settles or changes.
  const placedRef = useRef(placed);
  placedRef.current = placed;
  useEffect(() => {
    for (const t of tools) {
      if (placedRef.current.some((p) => p.id === t.id)) continue;
      t.x.value = home.x;
      t.y.value = home.y;
    }
  }, [home, tools]);

  const drag = useRef<{ tool: Tool; from: Point; offset: Point; lifts: boolean; spot: Placed | null; ok: boolean } | null>(null);

  const gesture = useMemo(() => {
    const toBoard = (e: { x: number; y: number }) => ({ x: (e.x - originX) / scale, y: (e.y - originY) / scale });

    const toolAt = (p: Point) => {
      for (const t of tools) {
        const on = placedRef.current.find((q) => q.id === t.id);
        const r = on ? toolBounds(on) : { l: slot.x, t: slot.y, r: slot.x + slot.w, b: slot.y + slot.h };
        const m = on ? TOUCH_MARGIN : 0;
        if (p.x > r.l - m && p.x < r.r + m && p.y > r.t - m && p.y < r.b + m) return { tool: t, on };
      }
      return null;
    };

    const glide = { duration: 70 };

    const moveTo = (p: Point) => {
      const d = drag.current!;
      const { tool } = d;
      const want = { x: p.x + d.offset.x, y: p.y + d.offset.y };
      if (p.y > BOARD.height) {
        // Finger is over the bench: letting go puts the tool back in the tray.
        d.spot = null;
        tool.blocked.value = 0;
        tool.x.value = withTiming(want.x, glide);
        tool.y.value = withTiming(want.y, glide);
        return;
      }
      const at = snapInside(want, tool.angle);
      if (d.spot && d.spot.x === at.x && d.spot.y === at.y) return;
      d.spot = { id: tool.id, kind: tool.kind, angle: tool.angle, ...at };
      d.ok = canPlace(level, placedRef.current, d.spot);
      tool.blocked.value = withTiming(d.ok ? 0 : 1, { duration: 90 });
      tool.x.value = withTiming(at.x, glide);
      tool.y.value = withTiming(at.y, glide);
      feedback.snap();
    };

    return Gesture.Pan()
      .runOnJS(true)
      .minDistance(0)
      .maxPointers(1)
      .onBegin((e) => {
        const p = toBoard(e);
        const hit = toolAt(p);
        if (!hit) return;
        const { tool, on } = hit;
        onGrab();
        setDragging(tool.id);
        feedback.pickUp();
        const at = on ?? home;
        drag.current = {
          tool,
          from: p,
          offset: on ? { x: at.x - p.x, y: at.y - p.y } : { x: 0, y: -LIFT },
          lifts: !on,
          spot: on ?? null,
          ok: !!on,
        };
        tool.scale.value = withSpring(1.05, SPRING);
        tool.tilt.value = withSpring(tool.angle, SPRING);
      })
      .onUpdate((e) => {
        if (drag.current) moveTo(toBoard(e));
      })
      .onFinalize(() => {
        const d = drag.current;
        if (!d) return;
        drag.current = null;
        setDragging(null);
        const { tool } = d;
        const before = placedRef.current.find((p) => p.id === tool.id);
        // A blocked drop goes back to where the tool was, rather than being lost.
        const rest = d.spot ? (d.ok ? d.spot : before) : undefined;
        if (d.spot && !d.ok) feedback.reject();
        else if (rest) feedback.place();

        tool.blocked.value = withTiming(0, { duration: 120 });
        const end = rest ?? home;
        tool.x.value = withSpring(end.x, SPRING);
        tool.y.value = withSpring(end.y, SPRING);
        tool.scale.value = withSpring(rest ? 1 : TRAY_SCALE, SPRING);
        tool.tilt.value = withSpring(rest ? tool.angle : 0, SPRING);

        const others = placedRef.current.filter((p) => p.id !== tool.id);
        placedRef.current = rest ? [...others, rest] : others;
        setPlaced(placedRef.current);
      });
  }, [feedback, home, level, onGrab, originX, originY, scale, slot, tools]);

  return { tools, placed, dragging, gesture, home };
}

export type ToolState = ReturnType<typeof useTools>['tools'][number];
