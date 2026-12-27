import {
  Canvas, Circle, Group, LinearGradient, Path, RadialGradient, Rect, RoundedRect, Shadow, Skia, vec,
} from '@shopify/react-native-skia';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import {
  cancelAnimation, useDerivedValue, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BOARD, type Level, type Point } from '../game/types';
import { Ball, BasketBack, BasketFront, Dropper, Shelf, StarShape, Trampoline, trampolineOutline } from './art';
import { useFeedback } from './feedback';
import { layoutFor, type Layout } from './layout';
import { C, FONT } from './theme';
import { useRun, type Phase } from './useRun';
import { useSetting } from './useSetting';
import { KNOB_DISTANCE, useTools, type ToolState } from './useTools';

const rad = (deg: number) => {
  'worklet';
  return (deg * Math.PI) / 180;
};

type Props = {
  level: Level;
  /** Won before, so there is nothing left to teach. */
  done: boolean;
  onWon: (level: number, stars: number) => void;
  /** Left out when there is no level that way, or it has not been reached yet. */
  onBack?: () => void;
  onNext?: () => void;
};

export function GameScreen({ level, done, onWon, onBack, onNext }: Props) {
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
  const demo = done ? undefined : level.demo;

  // Picking up a tool mid-run stops the run, so a player never has to wait to try again.
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const onGrab = useCallback(() => {
    setTouched(true);
    if (phaseRef.current !== 'edit') reset();
  }, [reset]);
  const { tools, placed, held, selected, hasTurned, gesture, home } = useTools(level, L, feedback, phase === 'edit', onGrab);

  const pressed = useSharedValue(1);
  const won = phase === 'won';
  const got = run.stars.filter(Boolean).length;
  useEffect(() => {
    if (won) onWon(level.number, got);
  }, [got, level.number, onWon, won]);
  const next = won ? onNext : undefined;
  const onPlay = () => {
    if (next) next();
    else if (phase === 'edit') run.start(placed);
    else run.reset();
  };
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
                const knob = phase === 'edit' && on && selected === t.id && held?.how !== 'move';
                return (
                  <Group key={t.id} opacity={won && !on ? 0 : 1}>
                    {knob && <Knob tool={t} held={held?.how === 'turn'} nudge={!!demo && !hasTurned} />}
                    <ToolSprite tool={t} sag={run.sag} />
                  </Group>
                );
              })}
              {demo && !touched && phase === 'edit' && <Demo from={home} to={demo} />}
              <Burst at={level.basket} progress={run.burst} />
              {level.stars.map((_, i) => (
                <Group key={i} transform={[{ translateX: BOARD.width - 84 + i * 30 }, { translateY: L.headerY }]}>
                  <StarShape size={11} outline={run.stars[i] ? undefined : C.ink} />
                </Group>
              ))}
              <PlayButton L={L} icon={next ? 'next' : phase} pressed={pressed} nudge={!!demo && phase === 'edit' && placed.length > 0 && hasTurned && !run.trail && !held} />
              {run.trail && !won && <GhostIcon {...L.ghost} on={ghostOn} />}
              {next && <AgainIcon {...L.ghost} />}
            </Group>
          </Canvas>
        </View>
      </GestureDetector>

      <View pointerEvents="box-none" style={[styles.header, styles.nav, { top: insets.top, left: onBack ? 4 : 20, right: 130 }]}>
        {onBack && <NavArrow label="Previous level" text="‹" onPress={onBack} />}
        <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}>
          {level.number}. {level.name}
        </Text>
        {onNext && !won && <NavArrow label="Next level" text="›" onPress={onNext} />}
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
          style={[styles.slotLabel, px(L.slot.x, L.slot.y + L.slot.h), { width: L.slot.w * L.scale, marginTop: -24 * L.scale, fontSize: 14 * L.scale, opacity: placed.length || held ? 0 : 1 }]}
        >
          Trampoline
        </Text>
      )}

      {won && (
        <View pointerEvents="none" style={[styles.result, px(24, L.slot.y), { height: L.slot.h * L.scale, width: (next ? 130 : L.play.x - L.play.r - 40) * L.scale }]}>
          <Text style={[styles.resultTitle, { fontSize: (next ? 20 : 24) * L.scale }]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}>In the basket!</Text>
          <Text style={[styles.resultText, { fontSize: 15 * L.scale, lineHeight: 20 * L.scale }]} maxFontSizeMultiplier={1.2}>
            {next
              ? all ? 'All 3 stars!' : `${got} of ${level.stars.length} stars`
              : all ? 'All 3 stars. A perfect bounce.' : `${got} of ${level.stars.length} stars. Move or turn the trampoline to reach the rest.`}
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

      {next && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Try again"
          onPress={run.reset}
          style={[styles.ghost, px(L.ghost.x - 40, L.ghost.y - 43), { width: 80 * L.scale, height: 86 * L.scale }]}
        >
          <Text style={[styles.ghostLabel, { fontSize: 14 * L.scale }]} maxFontSizeMultiplier={1.2}>Try again</Text>
        </Pressable>
      )}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={next ? 'Next level' : phase === 'edit' ? 'Drop the ball' : phase === 'run' ? 'Stop' : 'Try again'}
        onPressIn={() => { pressed.value = withTiming(0.92, { duration: 60 }); }}
        onPressOut={() => { pressed.value = withSpring(1, { damping: 9, stiffness: 320 }); }}
        onPress={onPlay}
        style={[styles.play, px(L.play.x - 46, L.play.y - 46), { width: 92 * L.scale, height: 92 * L.scale }]}
      />
    </View>
  );
}

function NavArrow({ label, text, onPress }: { label: string; text: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.arrow}>
      <Text style={styles.arrowText} allowFontScaling={false}>{text}</Text>
    </Pressable>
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
    { rotate: rad(tool.turn.value) },
    { scale: tool.scale.value },
  ]);
  return (
    <Group transform={transform}>
      <Trampoline sag={sag} />
      <Path path={trampolineOutline} color="#c8432b" opacity={useDerivedValue(() => tool.blocked.value * 0.7)} />
    </Group>
  );
}

const KNOB_ARROWS = 'M-7 -3.5A8 8 0 0 1 7 -3.5M7 3.5A8 8 0 0 1 -7 3.5';

function KnobShape() {
  return (
    <>
      <Circle r={16}>
        <LinearGradient start={vec(0, -16)} end={vec(0, 16)} colors={C.brass} />
        <Shadow dx={1} dy={3} blur={4} color={C.shadow} />
      </Circle>
      <Path path={KNOB_ARROWS} style="stroke" strokeWidth={2.4} strokeCap="round" color="#4a2e18" />
      <Path path="M10.5 -7.5V-0.5H3.5ZM-10.5 7.5V0.5H-3.5Z" color="#4a2e18" />
    </>
  );
}

/** Drag this to turn a tool. It rocks gently until the player has tried it once. */
function Knob({ tool, held, nudge }: { tool: ToolState; held: boolean; nudge: boolean }) {
  const still = useReducedMotion();
  const sway = useSharedValue(0);
  const size = useSharedValue(0);
  useEffect(() => {
    size.value = withSpring(held ? 1.15 : 1, { mass: 1, damping: 20, stiffness: 300 });
  }, [held, size]);
  useEffect(() => {
    if (nudge && !still) {
      sway.value = withDelay(500, withRepeat(withSequence(
        withTiming(-9, { duration: 260 }), withTiming(9, { duration: 420 }), withTiming(0, { duration: 260 }), withDelay(900, withTiming(0, { duration: 0 })),
      ), -1));
    } else { cancelAnimation(sway); sway.value = withTiming(0, { duration: 100 }); }
  }, [nudge, still, sway]);
  const transform = useDerivedValue(() => [
    { translateX: tool.x.value }, { translateY: tool.y.value }, { rotate: rad(tool.turn.value + sway.value) },
  ]);
  const arm = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    p.moveTo(0, tool.knobSide.value > 0 ? 30 : -4).lineTo(0, KNOB_DISTANCE * tool.knobSide.value);
    return p.detach();
  });
  const knob = useDerivedValue(() => [{ translateY: KNOB_DISTANCE * tool.knobSide.value }, { scale: size.value }]);
  return (
    <Group transform={transform}>
      <Path path={arm} style="stroke" strokeWidth={4} strokeCap="round" color="#75838c" />
      <Group transform={knob}><KnobShape /></Group>
    </Group>
  );
}

/** Wordless lesson: a faint trampoline is carried to the board, then turned, until the player tries it. */
function Demo({ from, to }: { from: Point; to: NonNullable<Level['demo']> }) {
  const still = useReducedMotion();
  const t = useSharedValue(still ? 2 : 0); // 0-1 carries, 1-2 turns
  useEffect(() => {
    if (still) return;
    t.value = withDelay(900, withRepeat(withSequence(
      withTiming(1, { duration: 1000 }), withDelay(350, withTiming(2, { duration: 700 })),
      withDelay(800, withTiming(0, { duration: 0 })), withDelay(900, withTiming(0, { duration: 0 })),
    ), -1));
    return () => cancelAnimation(t);
  }, [still, t]);
  const transform = useDerivedValue(() => {
    const go = Math.min(1, t.value);
    return [
      { translateX: from.x + (to.x - from.x) * go },
      { translateY: from.y + (to.y - from.y) * go },
      { rotate: rad(to.angle * Math.max(0, t.value - 1)) },
    ];
  });
  const opacity = useDerivedValue(() => Math.min(1, t.value * 6) * 0.5);
  const knob = useDerivedValue(() => (t.value > 1 ? 1 : 0));
  const finger = useDerivedValue(() => [{ translateY: t.value > 1 ? KNOB_DISTANCE : 58 }]);
  return (
    <Group transform={transform} opacity={opacity}>
      <Path path={trampolineOutline} color={C.ink} opacity={0.35} />
      <Path path={trampolineOutline} style="stroke" strokeWidth={1.6} color={C.ink} />
      <Path path={`M0 33V${KNOB_DISTANCE - 15}`} style="stroke" strokeWidth={3} color={C.ink} opacity={knob} />
      <Group transform={finger}>
        <Circle r={15} color={C.ink} opacity={0.35} />
        <Circle r={15} style="stroke" strokeWidth={2} color={C.ink} />
      </Group>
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

function PlayButton({ L, icon, pressed, nudge }: { L: Layout; icon: Phase | 'next'; pressed: SharedValue<number>; nudge: boolean }) {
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
      {icon === 'edit' && <Path path="M-9 -14L15 0L-9 14Z" color="#fff3dd" />}
      {icon === 'edit' && <Path path="M-9 -14L15 0L-9 14Z" style="stroke" strokeWidth={5} strokeJoin="round" color="#fff3dd" />}
      {icon === 'run' && <RoundedRect x={-12} y={-12} width={24} height={24} r={4} color="#fff3dd" />}
      {icon === 'won' && <Again color="#fff3dd" />}
      {icon === 'next' && (
        <Path path="M-15 0H14M3 -12L15 0L3 12" style="stroke" strokeWidth={5.5} strokeCap="round" strokeJoin="round" color="#fff3dd" />
      )}
    </Group>
  );
}

function Again({ color }: { color: string }) {
  return (
    <>
      <Path path="M-9 -9A12.7 12.7 0 1 1 -9 9" style="stroke" strokeWidth={4.5} strokeCap="round" color={color} />
      <Path path="M-17 -18V-3H-2Z" color={color} />
    </>
  );
}

const AgainIcon = ({ x, y }: Point) => (
  <Group transform={[{ translateX: x }, { translateY: y - 12 }, { scale: 0.85 }]}>
    <Again color="#f6dc93" />
  </Group>
);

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
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start' },
  title: { fontFamily: FONT, fontSize: 22, color: C.ink, flexShrink: 1 },
  arrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  arrowText: { fontFamily: FONT, fontSize: 34, lineHeight: 38, color: C.ink },
  slotLabel: { position: 'absolute', textAlign: 'center', fontFamily: FONT, fontSize: 14, color: C.cream },
  ghost: { position: 'absolute', alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 6 },
  ghostLabel: { fontFamily: FONT, fontSize: 14, color: C.cream },
  play: { position: 'absolute' },
  result: { position: 'absolute', justifyContent: 'center' },
  resultTitle: { fontFamily: FONT, fontSize: 24, color: '#f6dc93' },
  resultText: { fontFamily: FONT, fontSize: 15, lineHeight: 20, color: C.cream, marginTop: 2 },
});
