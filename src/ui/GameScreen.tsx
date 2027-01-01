import {
  Canvas, Circle, Group, LinearGradient, Path, RadialGradient, Rect, RoundedRect, Skia, vec,
} from '@shopify/react-native-skia';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation, Easing, FadeInUp, FadeOut, useAnimatedStyle, useDerivedValue, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Try } from '../playtest/types';
import { fits } from '../game/placement';
import { BELT, canTurn, COPIER, comesLoose, STOVE, windbreaks, windOf, type Wind } from '../game/shapes';
import { BOARD, levelHeight, type Level, type Point, type ToolKind } from '../game/types';
import { label } from '../levels';
import { starsFor } from '../levels/progress';
import {
  Ball, Balloon, BasketFront, Fan, Iron, Nail, OUTLINES, Peg, Plank, RoundShade, Trampoline, trampolineOutline,
} from './art';
import { AskAfterWin, AskWhy } from './Ask';
import { Backdrop, Machine } from './Board';
import { Air } from './crowds';
import { BoardStar, Comet, FlyingStar, HeaderStar, Iris, Puffs, SkyMarker } from './effects';
import { Belt, Bomb, Copier, Heat, Magnet, MagnetField, Ring, RingFlash, Sizer, Stove } from './gadgets';
import { useFeedback } from './feedback';
import { HintSpot, Lamp, useHint } from './hint';
import { HEADER, layoutFor, type Layout } from './layout';
import { Flood } from './Flood';
import { Party } from './Party';
import { useSheet } from './sheet';
import type { Sheet } from './sprites';
import { C, FONT } from './theme';
import { useSettings } from './settings';
import { useVisit } from './notebook';
import { useCamera } from './useCamera';
import { useRun, type Phase } from './useRun';
import { basketHidden, KNOB_DISTANCE, MARKER, useTools, type ToolState } from './useTools';

const rad = (deg: number) => {
  'worklet';
  return (deg * Math.PI) / 180;
};

const LAMP = 272; // where the hint lamp is, across the board

const NAMES: Record<ToolKind, string> = { trampoline: 'Trampoline', plank: 'Plank', iron: 'Bowling ball', fan: 'Fan', balloon: 'Balloon', ring: 'Teleport', belt: 'Belt', magnet: 'Magnet', copier: 'Times two', bomb: 'Dynamite', sizer: 'Funnel', stove: 'Hot plate' };

type Props = {
  level: Level;
  /** Won before, so there is nothing left to teach. */
  done: boolean;
  /** Most stars won here before. */
  had?: number;
  /** The lamp has shown a tool here since the last win. */
  helped: boolean;
  onHelp: (id: number) => void;
  onWon: (id: number, stars: number) => void;
  onMenu: () => void;
  /** Left out in the last level. */
  onNext?: () => void;
};

export function GameScreen({ level, done, had, helped, onHelp, onWon, onMenu, onNext }: Props) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const L = useMemo(
    () => layoutFor(width, height, { top: insets.top, bottom: insets.bottom }, level.tools.length),
    [width, height, insets.top, insets.bottom, level],
  );

  const feedback = useFeedback();
  // Everything heavy happens in the dark before the level opens: the backdrop is drawn, then the party is built.
  const [drawn, setDrawn] = useState(false);
  const [ready, setReady] = useState(false);
  const onDrawn = useCallback(() => setDrawn(true), []);
  useEffect(() => {
    if (!drawn) {
      const later = setTimeout(() => setDrawn(true), 1500);
      return () => clearTimeout(later);
    }
    // It opens once the phone has nothing left to do, which is a few pictures in a row without a delay.
    const from = performance.now();
    let before = from;
    let calm = 0;
    let frame = requestAnimationFrame(function look() {
      const now = performance.now();
      calm = now - before < 30 ? calm + 1 : 0;
      before = now;
      if (calm >= 4 || now - from > 800) setReady(true);
      else frame = requestAnimationFrame(look);
    });
    return () => cancelAnimationFrame(frame);
  }, [drawn]);
  const sheet = useSheet();
  const camera = useCamera(level, !done, ready);
  const tall = camera.travel > 0;
  const { ghost: ghostOn, debug, toggle } = useSettings();
  const notes = useVisit(level, debug, had);
  const onTry = useCallback((t: Omit<Try, 'at'>) => notes.tried(t), [notes]);
  const run = useRun(level, camera, feedback, onTry);
  const { phase, reset } = run;
  const [touched, setTouched] = useState(false);
  const hint = useHint(level, run.misses, phase === 'edit');
  const { close: closeHint, forget } = hint;
  /** Help costs a star in the next win. Kept here as well, because the win itself wipes it from what is saved. */
  const [paid, setPaid] = useState(helped);
  const demo = done ? undefined : level.demo;

  // Picking up a tool mid-run stops the run, so a player never has to wait to try again.
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const onGrab = useCallback(() => {
    setTouched(true);
    closeHint();
    if (phaseRef.current !== 'edit') reset();
  }, [closeHint, reset]);
  const { tools, placed, inAir, held, selected, hasTurned, gesture, homes, clear } = useTools(level, L, camera, feedback, phase === 'edit', onGrab);

  const pressed = useSharedValue(1);
  const won = phase === 'won';
  const { got, prepare } = run;
  const earned = starsFor(got, paid);
  const area = useMemo(() => ({ left: L.left, top: L.top, right: L.right, bottom: levelHeight(level) }), [L, level]);

  // While the player looks at the board, the run is already being worked out.
  const free = phase === 'edit' && !held;
  useEffect(() => prepare(free ? placed : null), [free, placed, prepare]);

  const words = useSharedValue(0);
  useEffect(() => { if (ready) words.value = withDelay(560, withTiming(1, { duration: 200 })); }, [ready, words]);
  const wordsIn = useAnimatedStyle(() => ({ opacity: words.value }));

  useEffect(() => {
    if (won) onWon(level.id, earned);
  }, [earned, level.id, onWon, won]);
  /** After a win with help the tools go back as well. Otherwise one tap would win the star back. */
  const again = useCallback(() => {
    reset();
    if (!paid) return;
    clear();
    forget();
    setPaid(false);
  }, [clear, forget, paid, reset]);
  const onPlay = () => {
    closeHint();
    if (phase === 'edit') run.start(placed, tools);
    else run.reset();
  };

  /** In debug mode there is a question on the way out: how it was, or why it was left. */
  const [asking, setAsking] = useState<'next' | 'menu' | 'why' | null>(null);
  const leave = (to: 'next' | 'menu', why?: string) => {
    notes.leave(to, why);
    if (to === 'next') onNext!();
    else onMenu();
  };
  const goNext = useCallback(() => (debug ? setAsking('next') : onNext?.()), [debug, onNext]);
  const goMenu = useCallback(() => (debug ? setAsking('menu') : onMenu()), [debug, onMenu]);
  const onExit = () => {
    if (!debug) return onMenu();
    if (phase === 'run') reset();
    if (notes.won) setAsking('menu');
    else if (notes.tries > 0 && !done) setAsking('why');
    else leave('menu');
  };

  const onHint = () => {
    if (!hint.open) notes.hint();
    feedback.pickUp();
    hint.toggle();
  };
  const onMoreHint = () => {
    notes.hint(hint.next === 'tool');
    feedback.pickUp();
    const spot = level.solution[hint.more()];
    if (spot && !paid) {
      setPaid(true);
      onHelp(level.id);
    }
    if (spot && tall) camera.glide(spot.y, 500);
  };

  const windy = !!level.fans || level.tools.some((t) => t.kind === 'fan');
  const rolling = !!level.belts || level.tools.some((t) => t.kind === 'belt');
  const flow = useFlow((windy || rolling) && !won); // behind the party nothing moves, so all the speed goes to the confetti
  const reaches = useMemo(() => {
    const stops = windbreaks(level, inAir);
    return {
      scene: (level.fans ?? []).map((f) => windOf(f, level, stops)),
      tools: Object.fromEntries(inAir.filter((p) => p.kind === 'fan').map((p) => [p.id, windOf(p, level, stops)])),
    };
  }, [inAir, level]);

  /** What the player should look at first: the basket if the view starts there, or else what falls first. */
  const first = tall && !done ? { x: level.basket.x, y: Math.max(BOARD.height / 2, level.basket.y - camera.travel) } : tall ? level.irons?.[0] ?? level.ball : level.ball;
  const starAt = (i: number) => BOARD.width - 84 + i * 30;
  const px = (x: number, y: number) => ({ left: L.originX + x * L.scale, top: L.originY + y * L.scale });

  const cameraY = camera.y;
  const { jolt } = run.fx;
  const stage = useDerivedValue(() => {
    const j = jolt.value;
    return [{ translateX: j ? Math.sin(j * 44) * 7 * j : 0 }, { translateY: (j ? Math.cos(j * 37) * 5 * j : 0) - cameraY.value }];
  });
  const basketY = level.basket.y;
  const marker = useDerivedValue(() => withTiming(basketHidden(basketY, camera.y.value) ? 1 : 0, { duration: 180 }) as number);

  const sprite = (t: ToolState, on: boolean, fixed: boolean) => (
    <ToolSprite
      key={t.id} sheet={sheet} tool={t} sag={run.sag} flow={flow} flash={run.flash} reach={reaches.tools[t.id]} standing={run.scene.standing} broken={run.scene.broken}
      nail={phase === 'edit' && (on || held?.id === t.id)} docked={!on && held?.id !== t.id} view={fixed ? camera.y : undefined}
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
              <Group transform={stage}>
              <Backdrop level={level} area={area} scale={L.scale} claw={L.headerY + 24} onReady={onDrawn} />
              {ghostOn && run.trail && phase !== 'run' && <Trail dots={run.trail} />}
              {level.fans?.map((f, i) => (
                <Group key={i} transform={[{ translateX: f.x }, { translateY: f.y }, { rotate: rad(f.angle) }]}>
                  <Air sheet={sheet} wind={reaches.scene[i]} flow={flow} standing={run.scene.standing} broken={run.scene.broken} />
                  <Fan spin={flow} fixed />
                </Group>
              ))}
              <Machine level={level} scene={run.scene} sheet={sheet} flow={flow} flash={run.flash} />
              {phase !== 'edit' && placed.map((p) => comesLoose(p.kind) && (
                <Group key={p.id} transform={[{ translateX: p.x }, { translateY: p.y }]}>{p.kind === 'iron' ? <Nail /> : <Peg />}</Group>
              ))}
              {level.stars.map((s, i) => <BoardStar key={i} {...s} taken={run.taken[i]} />)}
              <Comet sheet={sheet} fx={run.fx} />
              <Ball {...run.scene.ball} squash={run.fx.squash} />
              {run.scene.water && <Flood sheet={sheet} water={run.scene.water} />}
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
              {phase === 'edit' && level.solution.slice(0, hint.shown).map((p, i) => {
                const fit = fits(p, level.tools[i].kind, placed);
                return fit !== 'yes' && <HintSpot key={i} spot={p} kind={level.tools[i].kind} turn={fit === 'turn'} />;
              })}
              <Puffs sheet={sheet} fx={run.fx} basket={level.basket} burst={run.burst} />
              </Group>
              <Bench L={L} />
              {tall && <HeaderBand L={L} />}
              {tall && <BasketMarker shown={marker} />}
              {L.slots.map((s) => <Slot key={s.x} {...s} />)}
              {tools.map((t) => (isOn(t) && !isCarried(t) ? null : sprite(t, isOn(t), true)))}
              {demo && !touched && phase === 'edit' && <Demo from={homes[0]} to={demo} />}
              {level.stars.map((_, i) => (
                <HeaderStar key={i} x={starAt(i)} y={L.headerY} taken={run.taken[i]} />
              ))}
              {hint.offered && !won && <Lamp x={LAMP} y={L.headerY} lit={hint.open} paid={paid} />}
              <PlayButton L={L} icon={phase} pressed={pressed} nudge={!!demo && phase === 'edit' && placed.length > 0 && hasTurned && !run.trail && !held} />
              {run.trail && !won && <GhostIcon {...L.ghost} on={ghostOn} />}
              {phase === 'run' && <SkyMarker ball={run.scene.ball} sky={tall ? L.sky : L.top} cameraY={camera.y} />}
              {level.stars.map((s, i) => <FlyingStar key={i} {...s} taken={run.taken[i]} to={{ x: starAt(i), y: L.headerY }} cameraY={camera.y} />)}
              <Iris L={L} at={first} ready={ready} />
            </Group>
          </Canvas>
        </View>
      </GestureDetector>

      <Animated.View pointerEvents="box-none" style={[StyleSheet.absoluteFill, wordsIn]}>
      <View pointerEvents="box-none" style={[styles.header, styles.nav, { top: insets.top, left: 4, right: hint.offered ? 168 : 130 }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Levels" onPress={onExit} style={styles.menu}>
          {[0, 1, 2, 3].map((i) => <View key={i} style={styles.square} />)}
        </Pressable>
        <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}>
          {level.number ? `${label(level)}. ` : ''}{level.name}
        </Text>
      </View>
      <View
        accessible
        accessibilityLabel={`${got} of ${level.stars.length} stars`}
        pointerEvents="none"
        style={[styles.header, { top: insets.top, right: 16, width: 100 }]}
      />

      {tools.map((t, i) => {
        const s = L.slots[i];
        const away = held?.id === t.id || placed.some((p) => p.id === t.id);
        return (
          <Text
            key={t.id}
            pointerEvents="none"
            numberOfLines={1}
            adjustsFontSizeToFit
            maxFontSizeMultiplier={1.2}
            style={[styles.slotLabel, px(s.x, s.y + s.h), { width: s.w * L.scale, marginTop: -24 * L.scale, fontSize: L.label * L.scale, opacity: away ? 0 : 1 }]}
          >
            {NAMES[t.kind]}
          </Text>
        );
      })}
      </Animated.View>

      {hint.offered && !won && (
        <Pressable
          accessibilityRole="button" accessibilityLabel="Hint" onPress={onHint}
          style={[styles.lamp, { left: L.originX + LAMP * L.scale - 22, top: insets.top + 4 }]}
        />
      )}
      {hint.open && !won && (
        <Animated.View entering={FadeInUp.duration(220)} exiting={FadeOut.duration(120)} style={[styles.hint, { top: insets.top + HEADER + 6 }]} accessibilityLiveRegion="polite">
          <Text style={styles.idea} maxFontSizeMultiplier={1.2}>{hint.text}</Text>
          <View style={styles.choices}>
            {hint.next && (
              <Pressable accessibilityRole="button" onPress={onMoreHint} style={({ pressed: down }) => [styles.choice, down && styles.down]}>
                <Text style={styles.choiceText} maxFontSizeMultiplier={1.2}>{hint.next === 'words' ? 'Tell me more' : `${hint.shown ? 'Show the next tool' : level.solution.length > 1 ? 'Show one tool' : 'Show its place'}${paid ? '' : ' for 1 star'}`}</Text>
              </Pressable>
            )}
            <Pressable accessibilityRole="button" onPress={closeHint} style={({ pressed: down }) => [styles.choice, styles.main, down && styles.down]}>
              <Text style={[styles.choiceText, styles.mainText]} maxFontSizeMultiplier={1.2}>Got it</Text>
            </Pressable>
          </View>
        </Animated.View>
      )}

      {run.trail && !won && !hint.open && (
        <Pressable
          accessibilityRole="switch"
          accessibilityState={{ checked: ghostOn }}
          accessibilityLabel="Ghost trail of your last try"
          onPress={() => toggle('ghost')}
          style={[styles.ghost, px(L.ghost.x - 34, L.ghost.y - 26), { width: 68 * L.scale, height: 58 * L.scale, paddingBottom: 0 }]}
        >
          <Text style={[styles.ghostLabel, { fontSize: 12.5 * L.scale, color: C.ink }]} maxFontSizeMultiplier={1.2}>{ghostOn ? 'Ghost on' : 'Ghost off'}</Text>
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
      {(drawn || won) && <Party open={won} level={level} got={earned} had={had} helped={paid} feedback={feedback} onNext={onNext && goNext} onAgain={again} onMenu={goMenu} />}
      {(asking === 'next' || asking === 'menu') && <AskAfterWin level={level} to={asking} onDone={() => leave(asking)} />}
      {asking === 'why' && <AskWhy onBack={() => setAsking(null)} onDone={(why) => leave('menu', why)} />}
    </View>
  );
}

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
      <RoundShade r={MARKER.r} x={0} y={2} />
      <Circle r={MARKER.r} color="rgba(243,227,196,0.94)" />
      <Circle r={MARKER.r} style="stroke" strokeWidth={1.6} color={C.ink} />
      <Path path="M-12 -11H12L10 5H-10Z" color="#8a5a3a" />
      <Path path="M-12 -11H12L10 5H-10ZM-11.3 -5.5H11.3M-10.5 0H10.5M-4 -11V5M4 -11V5" style="stroke" strokeWidth={1.4} strokeJoin="round" color="#2c170d" />
      <Path path="M-6 10L0 16L6 10" style="stroke" strokeWidth={2.6} strokeCap="round" strokeJoin="round" color={C.ink} />
    </Group>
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

/** Turns steadily while there is wind or a belt in the level. Drives the blades, the air and the belts. */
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

const LOOSE_BELT = { x: 0, y: 0, width: BELT.tool };

type SpriteProps = { sheet: Sheet; tool: ToolState; sag: SharedValue<number>; flow: SharedValue<number>; flash: SharedValue<number>; reach?: Wind; standing: SharedValue<number[]>; broken: SharedValue<number[]>; nail: boolean; /** In the tray. */ docked: boolean; view?: SharedValue<number> };

/** `view` is given for a tool drawn above the bench, which does not slide with the board: in the tray or in the hand. */
function ToolSprite({ sheet, tool, sag, flow, flash, reach, standing, broken, nail, docked, view }: SpriteProps) {
  const { kind } = tool;
  const loose = comesLoose(kind);
  const transform = useDerivedValue(() => [
    { translateX: tool.x.value },
    { translateY: tool.y.value - (view && !tool.docked.value ? view.value : 0) },
    { rotate: loose ? 0 : rad(tool.turn.value) }, // the bowling ball turns its marks itself, so its shine stays put
    { scale: tool.scale.value },
  ]);
  return (
    <Group transform={transform}>
      {kind === 'trampoline' && <Trampoline sag={sag} />}
      {kind === 'plank' && <Plank />}
      {kind === 'belt' && <Belt sheet={sheet} spot={LOOSE_BELT} flow={flow} />}
      {kind === 'ring' && <Ring />}
      {kind === 'ring' && <RingFlash flash={flash} />}
      {kind === 'magnet' && !docked && <MagnetField />}
      {kind === 'magnet' && <Magnet />}
      {kind === 'copier' && <Copier width={COPIER.tool} />}
      {kind === 'sizer' && <Sizer />}
      {kind === 'stove' && !docked && <Heat width={STOVE.tool} />}
      {kind === 'stove' && <Stove width={STOVE.tool} />}
      {kind === 'bomb' && <Bomb gone={tool.gone} />}
      {kind === 'iron' && nail && <Nail />}
      {kind === 'iron' && <Iron turn={tool.turn} />}
      {kind === 'balloon' && nail && <Peg />}
      {kind === 'balloon' && <Balloon />}
      {kind === 'fan' && reach && <Air sheet={sheet} wind={reach} flow={flow} standing={standing} broken={broken} />}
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
  ring: { above: 9, below: 9 },
  belt: { above: 10, below: 10 },
  magnet: { above: 0, below: 18 },
  copier: { above: 12, below: 12 },
  bomb: { above: 0, below: 0 },
  sizer: { above: 18, below: 18 },
  stove: { above: 6, below: 6 },
};

function KnobShape() {
  return (
    <>
      <RoundShade r={16} x={1} y={3} />
      <Circle r={16}><LinearGradient start={vec(0, -16)} end={vec(0, 16)} colors={C.brass} /></Circle>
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

export function PlayButton({ L, icon, pressed, nudge }: { L: Pick<Layout, 'play'>; icon: Phase; pressed: SharedValue<number>; nudge: boolean }) {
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
      <RoundShade r={r} x={0} y={4} color="rgba(0,0,0,0.45)" />
      <Circle r={r}><LinearGradient start={vec(0, -r)} end={vec(0, r)} colors={C.brass} /></Circle>
      <Circle r={r * 0.82}>
        <RadialGradient c={vec(0, -r * 0.4)} r={r * 1.3} colors={['#c2442d', '#8c2718']} />
      </Circle>
      {icon === 'edit' && <Path path="M-9 -14L15 0L-9 14Z" color="#fff3dd" />}
      {icon === 'edit' && <Path path="M-9 -14L15 0L-9 14Z" style="stroke" strokeWidth={5} strokeJoin="round" color="#fff3dd" />}
      {icon === 'run' && <RoundedRect x={-12} y={-12} width={24} height={24} r={4} color="#fff3dd" />}
      {icon === 'won' && <Again color="#fff3dd" />}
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
  fill: { flex: 1, backgroundColor: C.dark },
  header: { position: 'absolute', height: 52, justifyContent: 'center' },
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start' },
  title: { fontFamily: FONT, fontSize: 22, color: C.ink, flexShrink: 1 },
  menu: { width: 44, height: 44, justifyContent: 'center', flexDirection: 'row', flexWrap: 'wrap', alignContent: 'center', gap: 4, paddingHorizontal: 10 },
  square: { width: 9, height: 9, borderRadius: 2, backgroundColor: C.ink },
  slotLabel: { position: 'absolute', textAlign: 'center', fontFamily: FONT, fontSize: 14, color: C.cream },
  ghost: { position: 'absolute', alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 6 },
  ghostLabel: { fontFamily: FONT, fontSize: 14, color: C.cream },
  lamp: { position: 'absolute', width: 44, height: 44 },
  hint: { position: 'absolute', left: 16, right: 16, alignSelf: 'center', maxWidth: 460, marginHorizontal: 'auto', backgroundColor: '#fffaf0', borderRadius: 12, borderWidth: 3, borderColor: C.brass[1], paddingHorizontal: 14, paddingTop: 12, paddingBottom: 10, gap: 10 },
  choices: { flexDirection: 'row', justifyContent: 'center', gap: 10 },
  choice: { minHeight: 44, flexShrink: 1, paddingHorizontal: 14, borderRadius: 10, borderWidth: 2, borderColor: C.brass[1], alignItems: 'center', justifyContent: 'center' },
  choiceText: { fontFamily: FONT, fontSize: 16, color: C.ink },
  main: { backgroundColor: C.red, borderColor: C.red, minWidth: 88 },
  mainText: { color: '#fff' },
  down: { opacity: 0.7 },
  idea: { fontFamily: FONT, fontSize: 18, lineHeight: 24, color: C.ink, textAlign: 'center' },
  play: { position: 'absolute' },
});
