import {
  Canvas, Circle, Group, LinearGradient, Path, RadialGradient, Rect, RoundedRect, Shadow, Skia, vec,
} from '@shopify/react-native-skia';
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import {
  cancelAnimation, Easing, useDerivedValue, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { airLanes, canTurn, comesLoose, MARBLE_RADIUS, rowOf, windbreaks } from '../game/shapes';
import { BOARD, levelHeight, type Level, type Point, type ToolKind } from '../game/types';
import {
  Air, Ball, Balloon, BasketBack, BasketFront, BucketFront, Dominoes, Dropper, Fan, Flap, GlassMarble, HoistBack, Iron, Lever, Marbles, Nail, OUTLINES, Peg, Plank, Seesaw, Shelf, StarShape, Trampoline, trampolineOutline,
} from './art';
import { useFeedback } from './feedback';
import { layoutFor, type Layout } from './layout';
import { C, FONT } from './theme';
import { useCamera } from './useCamera';
import { useRun, type Phase } from './useRun';
import { useSetting } from './useSetting';
import { basketHidden, KNOB_DISTANCE, MARKER, useTools, type ToolState } from './useTools';

const rad = (deg: number) => {
  'worklet';
  return (deg * Math.PI) / 180;
};

const NAMES: Record<ToolKind, string> = { trampoline: 'Trampoline', plank: 'Plank', iron: 'Iron ball', fan: 'Fan', balloon: 'Balloon' };

/** After this many misses a player may move on, so nobody gets stuck for good. */
const SKIP_AFTER = 5;

type Props = {
  level: Level;
  /** Won before, so there is nothing left to teach. */
  done: boolean;
  onWon: (level: number, stars: number) => void;
  /** Left out when there is no level that way. */
  onBack?: () => void;
  onNext?: () => void;
  /** The next level has been reached before. */
  nextOpen: boolean;
};

export function GameScreen({ level, done, onWon, onBack, onNext, nextOpen }: Props) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const L = useMemo(
    () => layoutFor(width, height, { top: insets.top, bottom: insets.bottom }, level.tools.length),
    [width, height, insets.top, insets.bottom, level],
  );

  const feedback = useFeedback();
  const camera = useCamera(level, !done);
  const tall = camera.travel > 0;
  const run = useRun(level, camera, feedback);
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
  const { tools, placed, inAir, held, selected, hasTurned, gesture, homes } = useTools(level, L, camera, feedback, phase === 'edit', onGrab);

  const pressed = useSharedValue(1);
  const won = phase === 'won';
  const got = run.stars.filter(Boolean).length;
  useEffect(() => {
    if (won) onWon(level.number, got);
  }, [got, level.number, onWon, won]);
  const next = won ? onNext : undefined;
  const onPlay = () => {
    if (next) next();
    else if (phase === 'edit') run.start(placed, tools);
    else run.reset();
  };
  const all = got === level.stars.length;
  const skip = nextOpen || run.misses >= SKIP_AFTER;

  const windy = !!level.fans || level.tools.some((t) => t.kind === 'fan');
  const flow = useFlow(windy);
  const reaches = useMemo(() => {
    const stops = windbreaks(level.wood, inAir);
    return {
      scene: (level.fans ?? []).map((f) => airLanes(f, stops)),
      tools: Object.fromEntries(inAir.filter((p) => p.kind === 'fan').map((p) => [p.id, airLanes(p, stops)])),
    };
  }, [inAir, level]);

  const tileSizes = useMemo(() => (level.dominoes ?? []).flatMap((d) => rowOf(d).flatMap((t) => [t.width, t.height])), [level]);

  const px = (x: number, y: number) => ({ left: L.originX + x * L.scale, top: L.originY + y * L.scale });

  const slide = useDerivedValue(() => [{ translateY: -camera.y.value }]);
  const basketY = level.basket.y;
  const marker = useDerivedValue(() => withTiming(basketHidden(basketY, camera.y.value) ? 1 : 0, { duration: 180 }) as number);

  const sprite = (t: ToolState, on: boolean, fixed: boolean) => (
    <ToolSprite
      key={t.id} tool={t} sag={run.sag} flow={flow} reach={reaches.tools[t.id]}
      nail={phase === 'edit' && (on || held?.id === t.id)} view={fixed ? camera.y : undefined}
    />
  );
  const isOn = (t: ToolState) => placed.some((p) => p.id === t.id);
  const isCarried = (t: ToolState) => held?.id === t.id && held.how === 'move';

  return (
    <View style={styles.fill}>
      <GestureDetector gesture={gesture}>
        <View style={styles.fill} collapsable={false}>
          <Canvas style={styles.fill}>
            <Group transform={[{ translateX: L.originX }, { translateY: L.originY }, { scale: L.scale }]}>
              <Group transform={slide}>
              <Sheet L={L} height={levelHeight(level)} />
              {ghostOn && run.trail && phase !== 'run' && <Trail dots={run.trail} />}
              {level.fans?.map((f, i) => (
                <Group key={i} transform={[{ translateX: f.x }, { translateY: f.y }, { rotate: rad(f.angle) }]}>
                  <Air reach={reaches.scene[i]} flow={flow} />
                  <Fan spin={flow} fixed />
                </Group>
              ))}
              {!level.resting && <Dropper x={level.ball.x} y={level.ball.y} top={L.headerY + 24} />}
              {level.wood.map((w, i) => <Shelf key={i} {...w} />)}
              {level.seesaw && <Seesaw {...level.seesaw} tilt={run.scene.tilt} />}
              {level.hoists?.map((h, i) => <HoistBack key={i} hoist={h} sunk={run.scene.sunk} index={i} />)}
              {level.irons?.map((p, i) => !p.resting && (
                <Group key={i} transform={[{ translateX: p.x }, { translateY: p.y }]}><Nail r={p.small ? MARBLE_RADIUS : undefined} /></Group>
              ))}
              {level.balloons?.map((p, i) => <Group key={i} transform={[{ translateX: p.x }, { translateY: p.y }]}><Peg /></Group>)}
              {level.levers?.map((l, i) => <Lever key={i} {...l} turned={run.scene.turned} index={i} />)}
              {level.flaps?.map((f, i) => <Flap key={i} {...f} turned={run.scene.turned} index={(level.levers?.length ?? 0) + i} />)}
              {level.dominoes && <Dominoes tiles={run.scene.tiles} sizes={tileSizes} />}
              {run.scene.irons.map((iron, i) => <ScenePart key={i} {...iron}>{level.irons![i].small ? <GlassMarble /> : <Iron turn={iron.turn} />}</ScenePart>)}
              {run.scene.balloons.map((b, i) => <ScenePart key={i} {...b}><Balloon /></ScenePart>)}
              {level.marbles && <Marbles beads={run.scene.beads} />}
              {level.hoists?.map((h, i) => <BucketFront key={i} hoist={h} sunk={run.scene.sunk} index={i} />)}
              {phase !== 'edit' && placed.map((p) => comesLoose(p.kind) && (
                <Group key={p.id} transform={[{ translateX: p.x }, { translateY: p.y }]}>{p.kind === 'iron' ? <Nail /> : <Peg />}</Group>
              ))}
              <BasketBack {...level.basket} />
              {level.stars.map((s, i) => <BoardStar key={i} {...s} taken={run.stars[i]} />)}
              <Ball {...run.ball} />
              <BasketFront {...level.basket} sag={run.dip} />
              {tools.map((t) => {
                if (!isOn(t) || isCarried(t)) return null;
                const knob = phase === 'edit' && canTurn(t.kind) && selected === t.id;
                return (
                  <Group key={t.id}>
                    {knob && <Knob tool={t} held={held?.how === 'turn'} nudge={!!demo && !hasTurned} />}
                    {sprite(t, true, false)}
                  </Group>
                );
              })}
              <Burst at={level.basket} progress={run.burst} />
              {run.stop && <StopMark at={run.stop} progress={run.mark} />}
              </Group>
              <Bench L={L} />
              {tall && <HeaderBand L={L} />}
              {tall && <BasketMarker shown={marker} />}
              {!won && L.slots.map((s) => <Slot key={s.x} {...s} />)}
              {!won && tools.map((t) => (isOn(t) && !isCarried(t) ? null : sprite(t, isOn(t), true)))}
              {demo && !touched && phase === 'edit' && <Demo from={homes[0]} to={demo} />}
              {level.stars.map((_, i) => (
                <Group key={i} transform={[{ translateX: BOARD.width - 84 + i * 30 }, { translateY: L.headerY }]}>
                  <StarShape size={11} outline={run.stars[i] ? undefined : C.ink} />
                </Group>
              ))}
              <PlayButton L={L} icon={next ? 'next' : phase} pressed={pressed} nudge={!!demo && phase === 'edit' && placed.length > 0 && hasTurned && !run.trail && !held} />
              {run.trail && !won && <GhostIcon {...L.ghost} on={ghostOn} />}
              {next && <AgainIcon {...L.again} />}
            </Group>
          </Canvas>
        </View>
      </GestureDetector>

      <View pointerEvents="box-none" style={[styles.header, styles.nav, { top: insets.top, left: onBack ? 4 : 20, right: 130 }]}>
        {onBack && <NavArrow label="Previous level" text="‹" onPress={onBack} />}
        <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}>
          {level.number}. {level.name}
        </Text>
        {onNext && skip && !won && <NavArrow label="Next level" text="›" onPress={onNext} />}
      </View>
      <View
        accessible
        accessibilityLabel={`${got} of ${level.stars.length} stars`}
        pointerEvents="none"
        style={[styles.header, { top: insets.top, right: 16, width: 100 }]}
      />

      {!won && tools.map((t, i) => {
        const s = L.slots[i];
        const away = held?.id === t.id || placed.some((p) => p.id === t.id);
        return (
          <Text
            key={t.id}
            pointerEvents="none"
            maxFontSizeMultiplier={1.2}
            style={[styles.slotLabel, px(s.x, s.y + s.h), { width: s.w * L.scale, marginTop: -24 * L.scale, fontSize: 14 * L.scale, opacity: away ? 0 : 1 }]}
          >
            {NAMES[t.kind]}
          </Text>
        );
      })}

      {won && (
        <View pointerEvents="none" style={[styles.result, px(24, L.slots[0].y), { height: L.slots[0].h * L.scale, width: (next ? 130 : L.play.x - L.play.r - 40) * L.scale }]}>
          <Text style={[styles.resultTitle, { fontSize: (next ? 20 : 24) * L.scale }]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}>In the basket!</Text>
          <Text style={[styles.resultText, { fontSize: 15 * L.scale, lineHeight: 20 * L.scale }]} maxFontSizeMultiplier={1.2}>
            {next
              ? all ? 'All 3 stars!' : `${got} of ${level.stars.length} stars`
              : `${all ? 'All 3' : `${got} of ${level.stars.length}`} stars. That was the last level so far.`}
          </Text>
        </View>
      )}

      {run.trail && !won && (
        <Pressable
          accessibilityRole="switch"
          accessibilityState={{ checked: ghostOn }}
          accessibilityLabel="Ghost trail of your last try"
          onPress={toggleGhost}
          style={[styles.ghost, px(L.ghost.x - 34, L.ghost.y - 26), { width: 68 * L.scale, height: 58 * L.scale, paddingBottom: 0 }]}
        >
          <Text style={[styles.ghostLabel, { fontSize: 12.5 * L.scale, color: C.ink }]} maxFontSizeMultiplier={1.2}>{ghostOn ? 'Ghost on' : 'Ghost off'}</Text>
        </Pressable>
      )}

      {next && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Try again"
          onPress={run.reset}
          style={[styles.ghost, px(L.again.x - 40, L.again.y - 43), { width: 80 * L.scale, height: 86 * L.scale }]}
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

const Sheet = memo(function Sheet({ L, height }: { L: Layout; height: number }) {
  const [minor, major] = useMemo(() => {
    const make = (gap: number) => {
      const p = Skia.PathBuilder.Make();
      for (let x = Math.ceil(L.left / gap) * gap; x <= L.right; x += gap) p.moveTo(x, L.top).lineTo(x, height);
      for (let y = Math.ceil(L.top / gap) * gap; y <= height; y += gap) p.moveTo(L.left, y).lineTo(L.right, y);
      return p.detach();
    };
    return [make(20), make(100)];
  }, [L, height]);
  return (
    <>
      <Rect x={L.left} y={L.top} width={L.right - L.left} height={height - L.top} color={C.sheet} />
      <Path path={minor} style="stroke" strokeWidth={0.8} color={C.gridMinor} />
      <Path path={major} style="stroke" strokeWidth={1} color={C.gridMajor} />
    </>
  );
});

/** Keeps the title and the stars readable while a tall board slides beneath them. */
const HeaderBand = memo(function HeaderBand({ L }: { L: Layout }) {
  return (
    <>
      <Rect x={L.left} y={L.top} width={L.right - L.left} height={L.sky - L.top} color={C.sheet} />
      <Rect x={L.left} y={L.sky - 1} width={L.right - L.left} height={1.5} color="rgba(23,50,74,0.35)" />
    </>
  );
});

/** Shown while the basket is further down. A tap slides the board to it. */
const BasketMarker = memo(function BasketMarker({ shown }: { shown: SharedValue<number> }) {
  return (
    <Group transform={[{ translateX: MARKER.x }, { translateY: MARKER.y }]} opacity={shown}>
      <Circle r={MARKER.r} color="rgba(243,227,196,0.94)"><Shadow dx={0} dy={2} blur={4} color={C.shadow} /></Circle>
      <Circle r={MARKER.r} style="stroke" strokeWidth={1.6} color={C.ink} />
      <Path path="M-12 -11H12L10 5H-10Z" color="#b57e3a" />
      <Path path="M-12 -11H12L10 5H-10ZM-11 -4H11M-4 -11V5M4 -11V5" style="stroke" strokeWidth={1.4} strokeJoin="round" color="#5b3a16" />
      <Path path="M-6 10L0 16L6 10" style="stroke" strokeWidth={2.6} strokeCap="round" strokeJoin="round" color={C.ink} />
    </Group>
  );
});

/** Rings out from the part of the machine that was never set off. */
function StopMark({ at, progress }: { at: Point; progress: SharedValue<number> }) {
  const r = useDerivedValue(() => 24 + progress.value * 26);
  const opacity = useDerivedValue(() => (progress.value === 0 ? 0 : 1 - progress.value));
  return <Circle cx={at.x} cy={at.y} r={r} opacity={opacity} style="stroke" strokeWidth={4} color={C.red} />;
}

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

const Slot = memo(function Slot({ x, y, w, h }: Layout['slots'][number]) {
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

/** Turns steadily while there is wind in the level. Drives the blades and the air. */
function useFlow(on: boolean) {
  const still = useReducedMotion();
  const flow = useSharedValue(0.1);
  useEffect(() => {
    if (!on || still) return;
    flow.value = 0;
    flow.value = withRepeat(withTiming(1, { duration: 520, easing: Easing.linear }), -1);
    return () => cancelAnimation(flow);
  }, [flow, on, still]);
  return flow;
}

function ScenePart({ x, y, children }: Record<'x' | 'y', SharedValue<number>> & { children: ReactNode }) {
  const transform = useDerivedValue(() => [{ translateX: x.value }, { translateY: y.value }]);
  return <Group transform={transform}>{children}</Group>;
}

type SpriteProps = { tool: ToolState; sag: SharedValue<number>; flow: SharedValue<number>; reach?: number[]; nail: boolean; view?: SharedValue<number> };

/** `view` is given for a tool drawn above the bench, which does not slide with the board: in the tray or in the hand. */
function ToolSprite({ tool, sag, flow, reach, nail, view }: SpriteProps) {
  const { kind } = tool;
  const loose = comesLoose(kind);
  const transform = useDerivedValue(() => [
    { translateX: tool.x.value },
    { translateY: tool.y.value - (view && !tool.docked.value ? view.value : 0) },
    { rotate: loose ? 0 : rad(tool.turn.value) }, // the iron ball turns its marks itself, so its shine stays put
    { scale: tool.scale.value },
  ]);
  return (
    <Group transform={transform}>
      {kind === 'trampoline' && <Trampoline sag={sag} />}
      {kind === 'plank' && <Plank />}
      {kind === 'iron' && nail && <Nail />}
      {kind === 'iron' && <Iron turn={tool.turn} />}
      {kind === 'balloon' && nail && <Peg />}
      {kind === 'balloon' && <Balloon />}
      {kind === 'fan' && reach && <Air reach={reach} flow={flow} />}
      {kind === 'fan' && <Fan spin={flow} />}
      <Path path={OUTLINES[kind]} color="#c8432b" opacity={useDerivedValue(() => tool.blocked.value * 0.7)} />
    </Group>
  );
}

const KNOB_ARROWS = 'M-7 -3.5A8 8 0 0 1 7 -3.5M7 3.5A8 8 0 0 1 -7 3.5';

/** Where the knob's arm leaves each tool. */
const STEMS: Record<ToolKind, { above: number; below: number }> = {
  trampoline: { above: 4, below: 30 },
  plank: { above: 5, below: 5 },
  iron: { above: 0, below: 0 },
  balloon: { above: 0, below: 0 },
  fan: { above: 26, below: 26 },
};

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
  const stem = STEMS[tool.kind];
  const arm = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    p.moveTo(0, tool.knobSide.value > 0 ? stem.below : -stem.above).lineTo(0, KNOB_DISTANCE * tool.knobSide.value);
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
  const color = on ? C.ink : '#7d8b94';
  const body = 'M-13 12V-2A13 13 0 0 1 13 -2V12L6.5 7L0 12L-6.5 7Z';
  return (
    <Group transform={[{ translateX: x }, { translateY: y - 9 }, { scale: 0.78 }]}>
      {on && <Path path={body} color={color} />}
      <Path path={body} style="stroke" strokeWidth={2.4} strokeJoin="round" color={color} />
      <Circle cx={-4.5} cy={-2} r={2.2} color={on ? C.sheet : color} />
      <Circle cx={4.5} cy={-2} r={2.2} color={on ? C.sheet : color} />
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
