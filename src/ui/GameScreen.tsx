import {
  Canvas, Circle, Group, LinearGradient, Path, RadialGradient, Rect, RoundedRect, Shadow, Skia, Text as SkText, useFont, vec,
} from '@shopify/react-native-skia';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import {
  cancelAnimation, useDerivedValue, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BALL_RADIUS, TRAMPOLINE } from '../game/shapes';
import { BOARD, type Level, type Point } from '../game/types';
import { Ball, BasketBack, BasketFront, Dropper, Shelf, StarShape, Trampoline, trampolineOutline } from './art';
import { useFeedback } from './feedback';
import { layoutFor, type Layout } from './layout';
import { C, FONT } from './theme';
import { useRun } from './useRun';
import { useSetting } from './useSetting';
import { useTools, type ToolState } from './useTools';

const rad = (deg: number) => {
  'worklet';
  return (deg * Math.PI) / 180;
};

export function GameScreen({ level }: { level: Level }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const L = useMemo(
    () => layoutFor(width, height, { top: insets.top, bottom: insets.bottom }),
    [width, height, insets.top, insets.bottom],
  );

  const feedback = useFeedback();
  const run = useRun(level, feedback);
  const { phase, reset } = run;
  const [ghostOn, toggleGhost] = useSetting('ghost-trail', true);
  const [touched, setTouched] = useState(false);

  // Picking up a tool mid-run stops the run, so a player never has to wait to try again.
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const onGrab = useCallback(() => {
    setTouched(true);
    if (phaseRef.current !== 'edit') reset();
  }, [reset]);
  const { tools, placed, dragging, gesture, home } = useTools(level, L, feedback, onGrab);

  const pressed = useSharedValue(1);
  const onPlay = () => (phase === 'edit' ? run.start(placed) : run.reset());
  const won = phase === 'won';
  const got = run.stars.filter(Boolean).length;
  const all = got === level.stars.length;

  const px = (x: number, y: number) => ({ left: L.originX + x * L.scale, top: L.originY + y * L.scale });

  return (
    <View style={styles.fill}>
      <GestureDetector gesture={gesture}>
        <View style={styles.fill} collapsable={false}>
          <Canvas style={styles.fill}>
            <Group transform={[{ translateX: L.originX }, { translateY: L.originY }, { scale: L.scale }]}>
              <Sheet L={L} />
              {ghostOn && run.trail && phase !== 'run' && <Trail dots={run.trail} />}
              <Dropper x={level.ball.x} y={level.ball.y} top={L.headerY + 24} />
              {level.shelves.map((s, i) => <Shelf key={i} {...s} />)}
              <BasketBack {...level.basket} />
              {level.stars.map((s, i) => <BoardStar key={i} {...s} taken={run.stars[i]} />)}
              <Bench L={L} />
              <Ball {...run.ball} />
              <BasketFront {...level.basket} sag={run.dip} />
              {!won && <Slot L={L} />}
              {tools.map((t) => {
                const on = placed.some((p) => p.id === t.id);
                const active = dragging === t.id;
                return (
                  <Group key={t.id} opacity={won && !on ? 0 : 1}>
                    {phase !== 'run' && !won && (on || active) && <DropHeight tool={t} level={level} />}
                    <ToolSprite tool={t} sag={run.sag} />
                  </Group>
                );
              })}
              {!touched && phase === 'edit' && <Demo from={home} to={level.demo} angle={level.tools[0].angle} />}
              <Burst at={level.basket} progress={run.burst} />
              {level.stars.map((_, i) => (
                <Group key={i} transform={[{ translateX: BOARD.width - 84 + i * 30 }, { translateY: L.headerY }]}>
                  <StarShape size={11} outline={run.stars[i] ? undefined : C.ink} />
                </Group>
              ))}
              <PlayButton L={L} phase={phase} pressed={pressed} nudge={phase === 'edit' && placed.length > 0 && !run.trail && !dragging} />
              {run.trail && !won && <GhostIcon {...L.ghost} on={ghostOn} />}
            </Group>
          </Canvas>
        </View>
      </GestureDetector>

      <View pointerEvents="none" style={[styles.header, { top: insets.top, left: 20, right: 130 }]}>
        <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}>
          {level.number}. {level.name}
        </Text>
      </View>
      <View
        accessible
        accessibilityLabel={`${got} of ${level.stars.length} stars`}
        pointerEvents="none"
        style={[styles.header, { top: insets.top, right: 16, width: 100 }]}
      />

      {!won && (
        <Text
          pointerEvents="none"
          maxFontSizeMultiplier={1.2}
          style={[styles.slotLabel, px(L.slot.x, L.slot.y + L.slot.h), { width: L.slot.w * L.scale, marginTop: -24 * L.scale, fontSize: 14 * L.scale, opacity: placed.length || dragging ? 0 : 1 }]}
        >
          Trampoline
        </Text>
      )}

      {won && (
        <View pointerEvents="none" style={[styles.result, px(24, L.slot.y), { height: L.slot.h * L.scale, width: (L.play.x - L.play.r - 40) * L.scale }]}>
          <Text style={[styles.resultTitle, { fontSize: 24 * L.scale }]} maxFontSizeMultiplier={1.2}>In the basket!</Text>
          <Text style={[styles.resultText, { fontSize: 15 * L.scale, lineHeight: 20 * L.scale }]} maxFontSizeMultiplier={1.2}>
            {all ? 'All 3 stars. A perfect bounce.' : `${got} of ${level.stars.length} stars. Move the trampoline to reach the rest.`}
          </Text>
        </View>
      )}

      {run.trail && !won && (
        <Pressable
          accessibilityRole="switch"
          accessibilityState={{ checked: ghostOn }}
          accessibilityLabel="Ghost trail of your last try"
          onPress={toggleGhost}
          style={[styles.ghost, px(L.ghost.x - 40, L.ghost.y - 43), { width: 80 * L.scale, height: 86 * L.scale }]}
        >
          <Text style={[styles.ghostLabel, { fontSize: 14 * L.scale }]} maxFontSizeMultiplier={1.2}>{ghostOn ? 'Ghost on' : 'Ghost off'}</Text>
        </Pressable>
      )}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={phase === 'edit' ? 'Drop the ball' : phase === 'run' ? 'Stop' : 'Try again'}
        onPressIn={() => { pressed.value = withTiming(0.92, { duration: 60 }); }}
        onPressOut={() => { pressed.value = withSpring(1, { damping: 9, stiffness: 320 }); }}
        onPress={onPlay}
        style={[styles.play, px(L.play.x - 46, L.play.y - 46), { width: 92 * L.scale, height: 92 * L.scale }]}
      />
    </View>
  );
}

const Sheet = memo(function Sheet({ L }: { L: Layout }) {
  const [minor, major] = useMemo(() => {
    const make = (gap: number) => {
      const p = Skia.PathBuilder.Make();
      for (let x = Math.ceil(L.left / gap) * gap; x <= L.right; x += gap) p.moveTo(x, L.top).lineTo(x, BOARD.height);
      for (let y = Math.ceil(L.top / gap) * gap; y <= BOARD.height; y += gap) p.moveTo(L.left, y).lineTo(L.right, y);
      return p.detach();
    };
    return [make(20), make(100)];
  }, [L]);
  return (
    <>
      <Rect x={L.left} y={L.top} width={L.right - L.left} height={L.bottom - L.top} color={C.sheet} />
      <Path path={minor} style="stroke" strokeWidth={0.8} color={C.gridMinor} />
      <Path path={major} style="stroke" strokeWidth={1} color={C.gridMajor} />
    </>
  );
});

const Bench = memo(function Bench({ L }: { L: Layout }) {
  return (
    <>
      <Rect x={L.left} y={BOARD.height} width={L.right - L.left} height={L.bottom - BOARD.height}>
        <LinearGradient start={vec(0, BOARD.height)} end={vec(0, L.bottom)} colors={C.bench} />
      </Rect>
      <Rect x={L.left} y={BOARD.height} width={L.right - L.left} height={5} color="#8d6238" />
    </>
  );
});

const Slot = memo(function Slot({ L }: { L: Layout }) {
  const { x, y, w, h } = L.slot;
  return (
    <>
      <RoundedRect x={x} y={y} width={w} height={h} r={8} color="rgba(44,26,13,0.55)" />
      <RoundedRect x={x} y={y} width={w} height={h} r={8} style="stroke" strokeWidth={1} color="rgba(169,123,72,0.5)" />
    </>
  );
});

/** Path of the last try. Wider gaps mean the ball was moving faster. */
const Trail = memo(function Trail({ dots }: { dots: Point[] }) {
  const path = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    dots.forEach((d) => p.addCircle(d.x, d.y, 2.1));
    return p.detach();
  }, [dots]);
  return <Path path={path} style="stroke" strokeWidth={1.2} color={C.ink} opacity={0.62} />;
});

function BoardStar({ x, y, taken }: Point & { taken: boolean }) {
  const pop = useSharedValue(0);
  useEffect(() => {
    pop.value = taken ? withTiming(1, { duration: 260 }) : withTiming(0, { duration: 120 });
  }, [pop, taken]);
  const transform = useDerivedValue(() => [{ translateX: x }, { translateY: y }, { scale: 1 + pop.value * 0.9 }]);
  const opacity = useDerivedValue(() => 1 - pop.value);
  return (
    <Group transform={transform} opacity={opacity}>
      <StarShape size={13} />
    </Group>
  );
}

function ToolSprite({ tool, sag }: { tool: ToolState; sag: SharedValue<number> }) {
  const transform = useDerivedValue(() => [
    { translateX: tool.x.value },
    { translateY: tool.y.value },
    { rotate: rad(tool.tilt.value) },
    { scale: tool.scale.value },
  ]);
  return (
    <Group transform={transform}>
      <Trampoline sag={sag} />
      <Path path={trampolineOutline} color="#c8432b" opacity={useDerivedValue(() => tool.blocked.value * 0.7)} />
    </Group>
  );
}

/** Drafting-style measurement from the ball to the mat. It points at what matters: the drop. */
function DropHeight({ tool, level }: { tool: ToolState; level: Level }) {
  const font = useFont(require('@expo-google-fonts/zilla-slab/700Bold/ZillaSlab_700Bold.ttf'), 13);
  const ballBottom = level.ball.y + BALL_RADIUS;
  const opacity = useDerivedValue(() =>
    Math.abs(tool.x.value - level.ball.x) < 43 && tool.y.value + TRAMPOLINE.top - ballBottom > 24 ? 0.75 : 0,
  );
  const x = level.ball.x - 58;
  const line = useDerivedValue(() => {
    const end = tool.y.value + TRAMPOLINE.top;
    const p = Skia.PathBuilder.Make();
    const mid = (ballBottom + end) / 2;
    p.moveTo(x - 5, ballBottom).lineTo(x + 5, ballBottom).moveTo(x, ballBottom).lineTo(x, mid - 11);
    p.moveTo(x, mid + 9).lineTo(x, end).moveTo(x - 5, end).lineTo(x + 5, end);
    return p.detach();
  });
  const label = useDerivedValue(() => `${((tool.y.value + TRAMPOLINE.top - ballBottom) / 100).toFixed(1)} m`);
  const y = useDerivedValue(() => (ballBottom + tool.y.value + TRAMPOLINE.top) / 2 + 4);
  return (
    <Group opacity={opacity}>
      <Path path={line} style="stroke" strokeWidth={1.2} color={C.ink} />
      {font && <SkText x={x - 14} y={y} text={label} font={font} color={C.ink} />}
    </Group>
  );
}

/** Wordless lesson: a faint trampoline slides from the tray to the board until the player tries it. */
function Demo({ from, to, angle }: { from: Point; to: Point; angle: number }) {
  const still = useReducedMotion();
  const t = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    if (still) return;
    t.value = withDelay(900, withRepeat(withSequence(
      withTiming(1, { duration: 1100 }), withDelay(700, withTiming(1, { duration: 0 })), withTiming(0, { duration: 0 }), withDelay(900, withTiming(0, { duration: 0 })),
    ), -1));
    return () => cancelAnimation(t);
  }, [still, t]);
  const transform = useDerivedValue(() => [
    { translateX: from.x + (to.x - from.x) * t.value },
    { translateY: from.y + (to.y - from.y) * t.value },
    { rotate: rad(angle * t.value) },
  ]);
  const opacity = useDerivedValue(() => Math.min(1, t.value * 6) * 0.5);
  return (
    <Group transform={transform} opacity={opacity}>
      <Path path={trampolineOutline} color={C.ink} opacity={0.35} />
      <Path path={trampolineOutline} style="stroke" strokeWidth={1.6} color={C.ink} />
      <Circle cx={0} cy={58} r={15} color={C.ink} opacity={0.35} />
      <Circle cx={0} cy={58} r={15} style="stroke" strokeWidth={2} color={C.ink} />
    </Group>
  );
}

const SPARKS = Array.from({ length: 14 }, (_, i) => ({ a: Math.PI * (1.08 + (i / 13) * 0.84), r: i % 2 ? 1 : 0.72 }));

function Burst({ at, progress }: { at: Point; progress: SharedValue<number> }) {
  const path = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    const t = 1 - (1 - progress.value) ** 3;
    for (const s of SPARKS) {
      p.addCircle(at.x + Math.cos(s.a) * 95 * t * s.r, at.y - 34 + Math.sin(s.a) * 95 * t * s.r + 22 * t * t, 3.4);
    }
    return p.detach();
  });
  const opacity = useDerivedValue(() => (progress.value <= 0 ? 0 : 1 - progress.value ** 2));
  return <Path path={path} color="#cf9f3f" opacity={opacity} />;
}

function PlayButton({ L, phase, pressed, nudge }: { L: Layout; phase: string; pressed: SharedValue<number>; nudge: boolean }) {
  const { x, y, r } = L.play;
  const still = useReducedMotion();
  const ring = useSharedValue(0);
  useEffect(() => {
    if (nudge && !still) ring.value = withRepeat(withTiming(1, { duration: 1300 }), -1);
    else { cancelAnimation(ring); ring.value = 0; }
  }, [nudge, ring, still]);
  const transform = useDerivedValue(() => [{ translateX: x }, { translateY: y }, { scale: pressed.value }]);
  const ringR = useDerivedValue(() => r + ring.value * 13);
  const ringO = useDerivedValue(() => (ring.value === 0 ? 0 : 1 - ring.value));
  return (
    <Group transform={transform}>
      <Circle r={ringR} opacity={ringO} style="stroke" strokeWidth={3} color="#f6dc93" />
      <Circle r={r}>
        <LinearGradient start={vec(0, -r)} end={vec(0, r)} colors={C.brass} />
        <Shadow dx={0} dy={4} blur={5} color="rgba(0,0,0,0.45)" />
      </Circle>
      <Circle r={r * 0.82}>
        <RadialGradient c={vec(0, -r * 0.4)} r={r * 1.3} colors={['#c2442d', '#8c2718']} />
      </Circle>
      {phase === 'edit' && <Path path="M-9 -14L15 0L-9 14Z" color="#fff3dd" />}
      {phase === 'edit' && <Path path="M-9 -14L15 0L-9 14Z" style="stroke" strokeWidth={5} strokeJoin="round" color="#fff3dd" />}
      {phase === 'run' && <RoundedRect x={-12} y={-12} width={24} height={24} r={4} color="#fff3dd" />}
      {phase === 'won' && (
        <>
          <Path path="M-9 -9A12.7 12.7 0 1 1 -9 9" style="stroke" strokeWidth={4.5} strokeCap="round" color="#fff3dd" />
          <Path path="M-17 -18V-3H-2Z" color="#fff3dd" />
        </>
      )}
    </Group>
  );
}

function GhostIcon({ x, y, on }: Point & { on: boolean }) {
  const color = on ? '#f6dc93' : '#b39b7a';
  const body = 'M-13 12V-2A13 13 0 0 1 13 -2V12L6.5 7L0 12L-6.5 7Z';
  return (
    <Group transform={[{ translateX: x }, { translateY: y - 12 }]}>
      {on && <Path path={body} color={color} />}
      <Path path={body} style="stroke" strokeWidth={2.4} strokeJoin="round" color={color} />
      <Circle cx={-4.5} cy={-2} r={2.2} color={on ? '#4a2e18' : color} />
      <Circle cx={4.5} cy={-2} r={2.2} color={on ? '#4a2e18' : color} />
      {!on && <Path path="M-17 15L17 -17" style="stroke" strokeWidth={2.6} strokeCap="round" color={color} />}
    </Group>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.sheet },
  header: { position: 'absolute', height: 52, justifyContent: 'center' },
  title: { fontFamily: FONT, fontSize: 22, color: C.ink },
  slotLabel: { position: 'absolute', textAlign: 'center', fontFamily: FONT, fontSize: 14, color: C.cream },
  ghost: { position: 'absolute', alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 6 },
  ghostLabel: { fontFamily: FONT, fontSize: 14, color: C.cream },
  play: { position: 'absolute' },
  result: { position: 'absolute', justifyContent: 'center' },
  resultTitle: { fontFamily: FONT, fontSize: 24, color: '#f6dc93' },
  resultText: { fontFamily: FONT, fontSize: 15, lineHeight: 20, color: C.cream, marginTop: 2 },
});
