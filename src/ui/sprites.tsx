/**
 * Many small things for the price of one. Each kind is drawn a single time, onto one sheet. After that the graphics chip only
 * stamps copies of it, all in one go. Drawing dozens of shapes anew in every frame is what makes a phone stutter.
 */
import { Atlas, notifyChange, Skia, type SkHostRect, type SkImage, type SkRSXform } from '@shopify/react-native-skia';
import { useEffect, useMemo } from 'react';
import { makeMutable, startMapper, stopMapper, type SharedValue } from 'react-native-reanimated';

export const BIG = 1.7; // dominoes grow, and the largest must still be sharp

/** Where one kind is on the sheet, in pixels. */
export type Spot = { x: number; y: number; w: number; h: number };
export type Sheet = { image: SharedValue<SkImage | null>; spots: Record<string, Spot>; density: number };

/** Puts one copy down: which kind, where its middle is, how far it is turned in radians, and how large it is. */
export type Put = (kind: string, x: number, y: number, turn: number, scale: number) => void;

const AWAY = -9999;

/**
 * Stamps up to `most` copies. `draw` runs on the thread that draws, whenever a shared value it uses directly has changed.
 * Keep it the same function between renders.
 */
export function Sprites({ sheet: { image, spots, density }, most, draw }: { sheet: Sheet; most: number; draw: (put: Put) => void }) {
  const { forms, cells, count } = useMemo(() => ({
    forms: makeMutable<SkRSXform[]>(Array.from({ length: most }, () => Skia.RSXform(0, 0, AWAY, AWAY))),
    cells: makeMutable<SkHostRect[]>(Array.from({ length: most }, () => Skia.XYWHRect(0, 0, 1, 1))),
    count: makeMutable({ now: 0 }),
  }), [most]);
  useEffect(() => {
    const inputs = Object.values((draw as unknown as { __closure?: Record<string, unknown> }).__closure ?? {});
    const id = startMapper(() => {
      'worklet';
      const to = forms.value;
      const from = cells.value;
      let n = 0;
      draw((kind, x, y, turn, scale) => {
        const s = spots[kind];
        if (n >= most || scale <= 0.01) return;
        const k = scale / density;
        const c = k * Math.cos(turn);
        const d = k * Math.sin(turn);
        to[n].set(c, d, x - (c * s.w - d * s.h) / 2, y - (d * s.w + c * s.h) / 2);
        from[n].setXYWH(s.x, s.y, s.w, s.h);
        n++;
      });
      const before = count.value.now;
      if (!n && !before) return; // nothing there and nothing to take away
      for (let i = n; i < before; i++) to[i].set(0, 0, AWAY, AWAY);
      count.value.now = n;
      notifyChange(cells);
      notifyChange(forms);
    }, inputs);
    return () => stopMapper(id);
  }, [cells, count, density, draw, forms, most, spots]);
  return <Atlas image={image} sprites={cells} transforms={forms} />;
}
