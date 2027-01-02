/**
 * The tip: a lamp in the header that drops in after three misses. Lit, it pulls out a slip of paper with one sentence.
 * Words are free. Under the slip hangs one of the player's three stars, and tapping it sends it to the board, where it turns into the drawing of a tool.
 * The lamp then sits in the empty seat, so the header always shows what the next win can be worth.
 */
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing, makeMutable, ReduceMotion, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { fits } from '../game/placement';
import { BOARD, type Level, type Placed, type Point } from '../game/types';
import type { Feedback } from './feedback';
import { HEADER, type Layout } from './layout';
import { C, FONT } from './theme';
import type { Camera } from './useCamera';
import type { ToolState } from './useTools';

const STAR = require('../../assets/menu/star-big.png');
const DARK = require('../../assets/menu/lamp.png');
const LIT = require('../../assets/menu/lamp-lit.png');
const LIGHT = require('../../assets/menu/lamp-light.png');

const OUT = Easing.out(Easing.cubic);
const TOSS = Easing.bezier(0.5, 0, 0.8, 0.75); // lifts off slowly and arrives with a knock
const SHUT = 120; // milliseconds until the slip is gone
const GLIDE = 500; // a tall board comes to rest before the star leaves
const FLY = 540;

// With Reduce Motion on, Reanimated would jump to the end of every movement. Fades are fine, and the moving parts ask `still` first.
const ease = (to: number, duration: number, easing: Parameters<typeof Easing.out>[0] | typeof TOSS = OUT) => withTiming(to, { duration, easing, reduceMotion: ReduceMotion.Never });
const after = (ms: number, then: number) => withDelay(ms, then, ReduceMotion.Never);

const makeMoves = (level: Level, paid: boolean) => ({
  /** How far the slip is out. */
  slip: makeMutable(0),
  /** From the clue, 0, to the idea, 1. */
  told: makeMutable(level.clue ? 0 : 1),
  /** The star on its way from its seat in the header, 0, to the tab, 1. */
  trip: makeMutable(0),
  /** It rises a little as soon as it is tapped. */
  lift: makeMutable(0),
  /** From the tab, 0, to the board, 1, where it is gone. */
  flight: makeMutable(0),
  goal: { x: makeMutable(0), y: makeMutable(0) },
  /** The lamp from its own place, 0, to the seat of the star, 1. */
  seated: makeMutable(paid ? 1 : 0),
  lit: makeMutable(0),
  /** How far the drawing of each tool is there. */
  arrive: level.solution.map(() => makeMutable(0)),
  /** Brass dust where the star lands. */
  spark: makeMutable(0),
});
type Moves = ReturnType<typeof makeMoves>;

type Options = {
  level: Level; L: Layout; camera: Camera; feedback: Feedback; placed: readonly Placed[]; tools: readonly ToolState[]; homes: readonly Point[];
  /** Paid for before, and not won since. */
  helped: boolean;
  misses: number;
  /** Hears each thing the lamp gives: words, or the place of a tool. */
  onGive: (place: boolean) => void;
  onPay: () => void;
};

/** What the tab under the slip gives: a place for a star, or for nothing once the star is paid. Null when every tool has its place. */
type Offer = 'star' | 'free' | 'next' | null;

/** Misses before a level offers any help. */
const HELP_AFTER = 3;

export function useTip({ level, L, camera, feedback, placed, tools, homes, helped, misses, onGive, onPay }: Options) {
  const still = useReducedMotion();
  const [moves] = useState(() => makeMoves(level, helped));
  const [paid, setPaid] = useState(helped);
  const [open, setOpen] = useState(false);
  const [told, setTold] = useState(!level.clue);
  const [offer, setOffer] = useState<Offer>(null);
  /** Tools whose place has been shown, in that order. */
  const [shown, setShown] = useState<readonly number[]>([]);
  const isOpen = useRef(false);
  /** The place that is on its way to the board. */
  const coming = useRef<{ tool: number; timer: ReturnType<typeof setTimeout> } | null>(null);
  /** The first tool that is not where it belongs yet, or -1. One that lies right is never sold. */
  const next = level.solution.findIndex((p, i) => !shown.includes(i) && fits(p, level.tools[i].kind, placed) !== 'yes');

  /** The drawing is there. The same tool in the tray gives a small hop, to say which one it is. */
  const land = useCallback((tool: number) => {
    coming.current = null;
    feedback.tick(0.8);
    feedback.snap();
    const t = tools[tool];
    if (still || !t.docked.value) return;
    const { y } = homes[tool];
    t.y.value = withSequence(withTiming(y - 7, { duration: 130, easing: OUT }), withTiming(y, { duration: 170, easing: Easing.in(Easing.quad) }));
  }, [feedback, homes, still, tools]);

  /** The player goes on before the star is there. Then it is there. */
  const hurry = useCallback(() => {
    const now = coming.current;
    if (!now) return;
    clearTimeout(now.timer);
    moves.flight.value = 1;
    moves.arrive[now.tool].value = ease(1, 120);
    moves.spark.value = 0;
    land(now.tool);
  }, [land, moves]);

  const shut = useCallback(() => {
    isOpen.current = false;
    setOpen(false);
    moves.slip.value = ease(0, SHUT);
    moves.lit.value = ease(0, 160);
  }, [moves]);

  const close = useCallback(() => {
    hurry();
    if (!isOpen.current) return;
    shut();
    moves.trip.value = ease(0, 200, Easing.inOut(Easing.quad));
  }, [hurry, moves, shut]);

  const pull = () => {
    if (isOpen.current) return close();
    hurry();
    isOpen.current = true;
    setOpen(true);
    const deal: Offer = next < 0 ? null : !paid ? 'star' : shown.length ? 'next' : 'free';
    setOffer(deal);
    moves.slip.value = ease(1, 220);
    moves.lit.value = ease(1, 160);
    if (deal === 'star') {
      moves.flight.value = 0;
      moves.lift.value = 0;
      moves.trip.value = after(60, ease(1, still ? 200 : 300, Easing.inOut(Easing.quad)));
    }
    feedback.click();
    onGive(false);
    AccessibilityInfo.announceForAccessibility(told ? level.idea : level.clue!);
  };

  const more = () => {
    setTold(true);
    moves.told.value = ease(1, 180);
    feedback.pickUp();
    onGive(false);
    AccessibilityInfo.announceForAccessibility(level.idea);
  };

  const show = () => {
    if (next < 0 || !isOpen.current) return;
    const spot = level.solution[next];
    const view = Math.max(0, Math.min(camera.travel, spot.y - BOARD.height / 2));
    const far = Math.abs(view - camera.at()) > 8;
    if (far) camera.glide(spot.y, GLIDE);
    const leaves = far ? GLIDE + 20 : SHUT;
    const lands = leaves + (paid || still ? 0 : FLY);
    shut();
    setShown([...shown, next]);
    feedback.pickUp();
    onGive(true);
    if (!paid) {
      setPaid(true);
      onPay();
      moves.goal.x.value = L.originX + spot.x * L.scale;
      moves.goal.y.value = L.originY + (spot.y - view) * L.scale;
      moves.lift.value = ease(1, 200);
      moves.flight.value = after(leaves, ease(1, still ? 200 : FLY, TOSS));
      moves.seated.value = after(80, ease(1, 340, Easing.inOut(Easing.cubic)));
      if (!still) moves.spark.value = withSequence(ease(0, 0), after(lands - 20, ease(1, 520, Easing.linear)), ease(0, 0));
    }
    moves.arrive[next].value = after(lands, ease(1, 240));
    coming.current = { tool: next, timer: setTimeout(land, lands, next) };
  };

  /** After a win that was paid for: the places are gone, and the star has its seat back. The words were free, so they stay. */
  const forget = useCallback(() => {
    setShown([]);
    setPaid(false);
    moves.trip.value = 0;
    moves.arrive.forEach((a) => { a.value = 0; });
    moves.seated.value = withSpring(0, { mass: 1, damping: 14, stiffness: 260 });
  }, [moves]);

  useEffect(() => () => clearTimeout(coming.current?.timer), []);

  return { /** The lamp hangs there. It stays once it has been paid, also when the player comes back later. */ offered: helped || misses >= HELP_AFTER, paid, open, told, offer, shown, moves, pull, close, more, show, forget };
}

export type Tip = ReturnType<typeof useTip>;

const SIZE = { w: 30, h: 40, nail: 3 };
const SMALL = 40; // size of the picture of the star. The star itself is 17 from its middle to its tips
const POINT = 17;
const TAB = { in: 16, high: 44, under: 10, pad: 12, star: 10, room: 24 };

/** The switch for the ghost trail has the same corner. It is away while the slip is open and until the star is well on its way. */
export const useCorner = ({ slip, trip, flight }: Moves) => useDerivedValue(() => Math.max(0, 1 - slip.value * 2) * Math.max(0, 1 - trip.value * 4, flight.value * 2 - 1));

/** Everything of the tip that does not lie on the board. Hidden things stay in place, so opening it costs nothing. */
export function TipLayer({ level, L, top, width, tip, arrives, seats, away }: {
  level: Level; L: Layout; /** Height of the phone's own bar. */ top: number; width: number; tip: Tip; /** It was not there when the level opened. */ arrives: boolean; seats: readonly SharedValue<number>[];
  /** A run is on: nothing to ask now. */ away: boolean;
}) {
  const { moves, open, told, offer, paid, pull, more, show } = tip;
  const still = useReducedMotion();
  const grow = Math.min(L.scale, 1.35); // on an iPad the header is no higher than on a phone
  const at = (x: number) => L.originX + x * L.scale;
  const y = top + HEADER / 2;
  // On an iPad the slip ends with the board, under the stars.
  const right = width > 500 ? width - at(BOARD.width) + 16 : 12; // so that every tip fits on one line of the narrowest phone
  const high = useSharedValue(34);
  const { slip, told: said } = moves;
  const paper = useAnimatedStyle(() => ({ opacity: slip.value, transform: [{ translateY: still ? 0 : (slip.value - 1) * 12 }] }));
  const clue = useAnimatedStyle(() => ({ opacity: 1 - said.value }));
  const idea = useAnimatedStyle(() => ({ opacity: said.value }));
  return (
    <>
      <Pressable
        accessibilityRole="button" accessibilityLabel="Tip" aria-expanded={open} disabled={away} onPress={pull}
        style={[styles.touch, { left: at(paid ? L.seats[0] : L.lamp) - 22, top: y - 22 }]}
      />
      <Lamp x={at(L.lamp)} far={at(L.seats[0]) - at(L.lamp)} y={y} grow={grow} moves={moves} fed={seats[0]} arrives={arrives} />
      <Animated.View pointerEvents={open ? 'box-none' : 'none'} aria-hidden={!open} style={[styles.slip, { top: top + HEADER + 3, right, left: width > 500 ? undefined : 12, width: width > 500 ? 440 : undefined }, paper]}>
        <View style={styles.tabs} pointerEvents="box-none">
          {level.clue && offer && (
            <Animated.View style={clue} pointerEvents={told ? 'none' : 'box-none'}>
              <Tab label="Tell me more" onPress={more} quiet />
            </Animated.View>
          )}
          {level.clue && !offer && !told && <Tab label="Tell me more" onPress={more} quiet />}
          {offer === 'star' && <Tab label="Show a place for" spoken="Show a place. Costs 1 star." onPress={show} star />}
          {offer === 'free' && <Tab label="Show a place" spoken="Show a place. Free." onPress={show} />}
          {offer === 'next' && <Tab label="Show the next place" spoken="Show the next place. Free." onPress={show} />}
        </View>
        <View style={styles.paper} onLayout={(e) => { high.value = e.nativeEvent.layout.height; }}>
          {level.clue && <Animated.Text style={[styles.words, clue]} aria-hidden={told} maxFontSizeMultiplier={1.3}>{level.clue}</Animated.Text>}
          <Animated.Text style={[styles.words, level.clue && styles.over, idea]} aria-hidden={!told} maxFontSizeMultiplier={1.3}>{level.idea}</Animated.Text>
        </View>
      </Animated.View>
      <Coin from={{ x: at(L.seats[0]), y }} tab={{ x: width - right - TAB.in - TAB.pad - TAB.star, y: top + HEADER + 4 + (TAB.high - TAB.under) / 2 }} high={high} size={(11 * L.scale) / POINT} moves={moves} />
    </>
  );
}

function Tab({ label, spoken, onPress, star, quiet }: { label: string; spoken?: string; onPress: () => void; star?: boolean; quiet?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={spoken ?? label} onPress={onPress} style={({ pressed }) => [styles.tab, quiet && styles.quiet, star && styles.withStar, pressed && styles.down]}>
      <Text style={[styles.tabText, quiet && styles.quietText]} numberOfLines={1} maxFontSizeMultiplier={1.1}>{label}</Text>
    </Pressable>
  );
}

/** A bulb on a nail. It drops in, swings twice, and hangs still from then on. */
const Lamp = memo(function Lamp({ x, far, y, grow, moves: { seated, lit }, fed, arrives }: {
  x: number; /** From its own place to the seat of the star. */ far: number; y: number; grow: number; moves: Moves; fed: SharedValue<number>; arrives: boolean;
}) {
  const still = useReducedMotion();
  const there = useSharedValue(arrives ? 0 : 1);
  const swing = useSharedValue(0);
  useEffect(() => {
    if (!arrives) return;
    there.value = ease(1, 200, still ? OUT : Easing.in(Easing.quad));
    if (!still) swing.value = withDelay(170, withSequence(...[[13, 120], [-9, 190], [5, 170], [0, 150]].map(([to, duration]) => withTiming(to, { duration, easing: Easing.inOut(Easing.sin) }))));
  }, [arrives, still, swing, there]);
  // In a run the first star flies into the lamp and lights it.
  useAnimatedReaction(() => fed.value >= 0.97 && seated.value > 0.5, (on, was) => {
    if (on === was || was === null) return;
    lit.value = withTiming(on ? 1 : 0, { duration: 160, reduceMotion: ReduceMotion.Never });
    if (on && !still) swing.value = withSequence(withTiming(-8, { duration: 90 }), withTiming(5, { duration: 170 }), withTiming(0, { duration: 170 }));
  });
  const place = useAnimatedStyle(() => ({
    opacity: there.value * (still ? Math.abs(2 * seated.value - 1) : 1), // with Reduce Motion it fades out in one place and in at the other
    transform: [{ translateX: far * (still ? Math.round(seated.value) : seated.value) }, { translateY: still ? 0 : (there.value - 1) * 14 }],
  }));
  const hang = useAnimatedStyle(() => ({ transform: [{ rotate: `${swing.value}deg` }] }));
  const light = useAnimatedStyle(() => ({ opacity: lit.value }));
  const [w, h] = [SIZE.w * grow, SIZE.h * grow];
  const glow = 66 * grow;
  return (
    <Animated.View pointerEvents="none" style={[styles.lamp, { left: x - w / 2, top: y - h / 2 - 3 * grow, width: w, height: h }, place]}>
      <Animated.View style={[styles.fill, { transformOrigin: [w / 2, SIZE.nail * grow, 0] }, hang]}>
        <Animated.Image source={LIGHT} style={[styles.lamp, { width: glow, height: glow, left: w / 2 - glow / 2, top: 27 * grow - glow / 2 }, light]} fadeDuration={0} />
        <Animated.Image source={DARK} style={[styles.lamp, { width: w, height: h }]} fadeDuration={0} />
        <Animated.Image source={LIT} style={[styles.lamp, { width: w, height: h }, light]} fadeDuration={0} />
      </Animated.View>
    </Animated.View>
  );
});

const GONE = { opacity: 0, transform: [{ translateX: -99 }, { translateY: -99 }, { rotate: '0deg' }, { scale: 0.1 }] };

/** The star that is offered. It leaves its seat, hangs in the tab and flies home again, or to the board. */
function Coin({ from, tab, high, size, moves: { trip, lift, flight, goal } }: {
  from: Point; /** Its place under a slip without height. */ tab: Point; high: SharedValue<number>; /** In the header, as a share of the picture. */ size: number; moves: Moves;
}) {
  const still = useReducedMotion();
  const style = useAnimatedStyle(() => {
    const t = trip.value;
    const f = flight.value;
    if (t <= 0 || f >= 1) return GONE;
    const hang = tab.y + high.value;
    const inTab = TAB.star / POINT;
    if (still) return { opacity: t * (1 - f), transform: [{ translateX: tab.x }, { translateY: hang }, { rotate: '0deg' }, { scale: inTab }] };
    if (f <= 0) {
      return {
        opacity: Math.min(1, t * 8),
        transform: [{ translateX: from.x + (tab.x - from.x) * t * t }, { translateY: from.y + (hang - from.y) * t - lift.value * 5 }, { rotate: `${t * 72}deg` }, { scale: (size + (inTab - size) * t + Math.sin(t * Math.PI) * 0.16) * (1 + 0.45 * lift.value) }],
      };
    }
    const up = Math.sin(f * Math.PI);
    return {
      opacity: 1,
      transform: [
        { translateX: tab.x + (goal.x.value - tab.x) * f }, { translateY: hang - 5 + (goal.y.value - hang + 5) * f - up * 34 },
        { rotate: `${72 + f * 360}deg` }, { scale: inTab * 1.45 + up * 0.75 },
      ],
    };
  });
  return <Animated.View pointerEvents="none" style={[styles.star, style]}><Image source={STAR} style={styles.picture} fadeDuration={0} /></Animated.View>;
}

const EDGE = { borderWidth: 1.5, borderColor: C.brass[1] };

const styles = StyleSheet.create({
  fill: { ...StyleSheet.absoluteFill },
  touch: { position: 'absolute', width: 44, height: 44 },
  lamp: { position: 'absolute' },
  star: { position: 'absolute', left: -SMALL / 2, top: -SMALL / 2 - 1, width: SMALL, height: SMALL },
  picture: { width: SMALL, height: SMALL },
  slip: { position: 'absolute', paddingBottom: TAB.high - TAB.under },
  paper: {
    ...EDGE, minHeight: 36, borderRadius: 10, paddingVertical: 6, paddingHorizontal: 9, flexDirection: 'row', alignItems: 'center',
    backgroundColor: C.slip, boxShadow: '0 2px 5px rgba(43, 27, 14, 0.24)',
  },
  words: { width: '100%', fontFamily: FONT, fontSize: 17, lineHeight: 21, color: C.ink, textAlign: 'center' },
  /** On top of the clue. The slip is as high as the longer of the two, so nothing jumps. */
  over: { marginLeft: '-100%' },
  tabs: { position: 'absolute', right: TAB.in, bottom: 0, flexDirection: 'row', gap: 8 },
  tab: {
    ...EDGE, height: TAB.high, paddingTop: TAB.under, paddingHorizontal: TAB.pad, justifyContent: 'center', borderBottomLeftRadius: 10, borderBottomRightRadius: 10,
    backgroundColor: '#fdeebb', boxShadow: '0 2px 4px rgba(43, 27, 14, 0.22)',
  },
  withStar: { paddingRight: TAB.pad + TAB.room },
  quiet: { backgroundColor: C.sheet },
  tabText: { fontFamily: FONT, fontSize: 16, color: C.ink },
  quietText: { color: '#4c6070' },
  down: { opacity: 0.75 },
});
