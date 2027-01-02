import { Group, Image, Path, Rect, Skia, useTexture } from '@shopify/react-native-skia';
import { memo, useEffect, useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { PixelRatio } from 'react-native';
import { useAnimatedReaction, useDerivedValue, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { mostCorn } from '../game/recorder';
import { MARBLE_RADIUS, rowOf } from '../game/shapes';
import type { Level, Spot } from '../game/types';
import {
  Balloon, BasketBack, BucketFront, Dropper, Flap, HoistBack, Iron, Lever, Nail, Peg, Seesaw, SeesawStand, Shelf, SteelBall,
} from './art';
import { Dominoes, Marbles, Popcorn, Twins } from './crowds';
import { Tap } from './Flood';
import { Belt, Bomb, Button, Copier, Door, Heat, Magnet, MagnetField, Pane, Ring, RingFlash, Sizer, Stove, Wiring } from './gadgets';
import type { Sheet as Sprites } from './sprites';
import { C } from './theme';
import type { Scene } from './usePlayer';

const spin = (s: Spot) => [{ translateX: s.x }, { translateY: s.y }, { rotate: (s.angle * Math.PI) / 180 }];

export type Area = { left: number; top: number; right: number; bottom: number };

const LARGEST = 8000; // pixels: more than this does not fit in one picture on an iPhone

/**
 * Draws something that never changes once, into a picture. After that a whole board costs as much as one image.
 * Nothing is shown until the picture is there: drawing the real thing first would do all the heavy work twice.
 */
function Baked({ area, scale, id, onReady, children }: { area: Area; scale: number; id: string; onReady?: () => void; children: ReactElement }) {
  const { left, top, right, bottom } = area;
  const w = right - left;
  const h = bottom - top;
  const density = Math.min(Math.min(PixelRatio.get(), 3) * scale, LARGEST / Math.max(w, h));
  const size = useMemo(() => ({ width: Math.ceil(w * density), height: Math.ceil(h * density) }), [density, h, w]);
  const picture = useTexture(
    <Group transform={[{ scale: density }, { translateX: -left }, { translateY: -top }]}>{children}</Group>,
    size, [size, left, top, id],
  );
  const [ready, setReady] = useState(false);
  useAnimatedReaction(() => picture.value !== null, (is, was) => { if (is && !was) scheduleOnRN(setReady, true); });
  useEffect(() => { if (ready) onReady?.(); }, [onReady, ready]);
  if (!ready) return null;
  return <Image image={picture} x={left} y={top} width={w} height={h} fit="fill" />;
}

/** Everything in a level that stands still, behind everything that moves. `claw` is how high the claw's rod starts. */
export const Backdrop = memo(function Backdrop({ level, area, scale, claw, paper = true, onReady }: { level: Level; area: Area; scale: number; claw: number; paper?: boolean; onReady?: () => void }) {
  return (
    <Baked area={area} scale={scale} id={level.name} onReady={onReady}>
      <Group>
        {paper && <Sheet {...area} />}
        {!level.resting && <Dropper x={level.ball.x} y={level.ball.y} top={claw} />}
        <Wiring level={level} />
        {level.stoves?.map((s, i) => <Group key={i} transform={spin(s)}><Heat width={s.width} /></Group>)}
        {level.wood.map((w, i) => <Shelf key={i} {...w} />)}
        {level.seesaw && <SeesawStand {...level.seesaw} />}
        {level.irons?.map((p, i) => !p.resting && (
          <Group key={i} transform={[{ translateX: p.x }, { translateY: p.y }]}><Nail r={p.small ? MARBLE_RADIUS : undefined} /></Group>
        ))}
        {level.balloons?.map((p, i) => <Group key={i} transform={[{ translateX: p.x }, { translateY: p.y }]}><Peg /></Group>)}
        {level.rings?.map((r, i) => <Group key={i} transform={[{ translateX: r.x }, { translateY: r.y }, { rotate: (r.angle * Math.PI) / 180 }]}><Ring second={i > 1} /></Group>)}
        {level.magnets?.map((m, i) => <Group key={i} transform={[{ translateX: m.x }, { translateY: m.y }, { rotate: (m.angle * Math.PI) / 180 }]}><MagnetField /><Magnet /></Group>)}
        {level.copiers?.map((c, i) => <Group key={i} transform={[{ translateX: c.x }, { translateY: c.y }, { rotate: (c.angle * Math.PI) / 180 }]}><Copier width={c.width} /></Group>)}
        {level.sizers?.map((s, i) => <Group key={i} transform={spin(s)}><Sizer /></Group>)}
        {level.stoves?.map((s, i) => <Group key={i} transform={spin(s)}><Stove width={s.width} /></Group>)}
        {level.taps?.map((t, i) => <Tap key={i} {...t} top={claw} left={area.left} />)}
        {level.basket.upside
          ? <Group transform={[{ translateY: level.basket.y }, { scaleY: -1 }, { translateY: -level.basket.y }]}><BasketBack {...level.basket} /></Group>
          : <BasketBack {...level.basket} />}
      </Group>
    </Baked>
  );
});

type MachineProps = { level: Level; scene: Scene; sheet: Sprites; /** Turns the belts. */ flow?: SharedValue<number>; /** Lights the teleports, each pair by itself. */ flash?: readonly SharedValue<number>[] };

/** The parts of the scene that can move, except the ball. */
export const Machine = memo(function Machine({ level, scene, sheet, flow, flash }: MachineProps) {
  const heights = useMemo(() => [...(level.dominoes ?? []).flatMap((d) => rowOf(d).map((t) => t.height)), ...(level.crates ?? []).map(() => 0)], [level]);
  return (
    <>
      {flow && level.belts?.map((b, i) => <Belt key={i} sheet={sheet} spot={b} flow={flow} pressed={scene.pressed} />)}
      {level.buttons?.map((b, i) => <Button key={i} level={level} spot={b} index={i} pressed={scene.pressed} />)}
      {level.doors?.map((d, i) => <Door key={i} spot={d} index={i} standing={scene.standing} />)}
      {level.panes?.map((p, i) => <Pane key={i} spot={p} index={i} broken={scene.broken} />)}
      {flash && level.rings?.map((r, i) => <Group key={i} transform={[{ translateX: r.x }, { translateY: r.y }, { rotate: (r.angle * Math.PI) / 180 }]}><RingFlash flash={flash[i >> 1]} second={i > 1} /></Group>)}
      {level.seesaw && <Seesaw {...level.seesaw} tilt={scene.tilt} />}
      {level.hoists?.map((h, i) => <HoistBack key={i} hoist={h} sunk={scene.sunk} index={i} />)}
      {level.levers?.map((l, i) => <Lever key={i} {...l} turned={scene.turned} index={i} />)}
      {level.flaps?.map((f, i) => <Flap key={i} {...f} turned={scene.turned} index={(level.levers?.length ?? 0) + i} />)}
      {level.bombs?.map((b, i) => <Group key={i} transform={[{ translateX: b.x }, { translateY: b.y }]}><Bomb gone={scene.gone[i]} /></Group>)}
      {heights.length > 0 && <Dominoes sheet={sheet} tiles={scene.tiles} heights={heights} />}
      {scene.irons.map((iron, i) => <ScenePart key={i} {...iron}>{level.irons![i].small ? <SteelBall /> : <Iron turn={iron.turn} />}</ScenePart>)}
      {scene.balloons.map((b, i) => <ScenePart key={i} {...b}><Balloon /></ScenePart>)}
      {level.marbles && <Marbles sheet={sheet} beads={scene.beads} count={level.marbles.length} />}
      {scene.twins && <Twins sheet={sheet} twins={scene.twins} />}
      {scene.corn && <Popcorn sheet={sheet} corn={scene.corn} most={mostCorn(level)} />}
      {level.hoists?.map((h, i) => <BucketFront key={i} hoist={h} sunk={scene.sunk} index={i} />)}
    </>
  );
});

function ScenePart({ x, y, size, children }: Record<'x' | 'y' | 'size', SharedValue<number>> & { children: ReactNode }) {
  const transform = useDerivedValue(() => [{ translateX: x.value }, { translateY: y.value }, { scale: size.value }]);
  return <Group transform={transform}>{children}</Group>;
}

function Sheet({ left, top, right, bottom }: Area) {
  const [minor, major] = [20, 100].map((gap) => {
    const p = Skia.PathBuilder.Make();
    for (let x = Math.ceil(left / gap) * gap; x <= right; x += gap) p.moveTo(x, top).lineTo(x, bottom);
    for (let y = Math.ceil(top / gap) * gap; y <= bottom; y += gap) p.moveTo(left, y).lineTo(right, y);
    return p.detach();
  });
  return (
    <>
      <Rect x={left} y={top} width={right - left} height={bottom - top} color={C.sheet} />
      <Path path={minor} style="stroke" strokeWidth={0.8} color={C.gridMinor} />
      <Path path={major} style="stroke" strokeWidth={1} color={C.gridMajor} />
    </>
  );
}
