import { BOARD } from '../game/types';

export const HEADER = 52;
const BENCH = 128; // board units, so the bench grows with the board on an iPad

/** Fits the board between the header and the bench, with a tray slot for each tool. All results are in board units except `scale`. */
export function layoutFor(width: number, height: number, insets: { top: number; bottom: number }, toolCount: number) {
  const foot = Math.max(insets.bottom, 12);
  const room = height - insets.top - HEADER - foot;
  const scale = Math.min(width / BOARD.width, room / (BOARD.height + BENCH));
  const benchHeight = BENCH * scale + foot;
  const originX = (width - BOARD.width * scale) / 2;
  const originY = height - benchHeight - BOARD.height * scale; // the bench top is the board's floor
  const u = (px: number) => px / scale;
  const mid = BOARD.height + BENCH / 2 + 4;
  const three = toolCount > 2;
  const headerY = -u(originY) + u(insets.top + HEADER / 2);
  return {
    scale,
    originX,
    originY,
    left: -u(originX),
    top: -u(originY),
    right: BOARD.width + u(originX),
    bottom: BOARD.height + u(benchHeight),
    headerY,
    play: { x: BOARD.width - 68, y: mid, r: 43 },
    /** Top of the open board, just under the header. Tall levels slide beneath the header. */
    sky: headerY + u(HEADER / 2),
    slots: Array.from({ length: toolCount }, (_, i) => (three ? { x: 14 + i * 84, y: mid - 43, w: 78, h: 86 } : { x: 24 + i * 112, y: mid - 43, w: 104, h: 86 })),
    trayScale: three ? 0.62 : 0.82,
    /** Sits under the stars, over the board. Levels keep that corner free. */
    ghost: { x: BOARD.width - 40, y: headerY + 52 },
    again: { x: 196, y: mid },
  };
}

export type Layout = ReturnType<typeof layoutFor>;
