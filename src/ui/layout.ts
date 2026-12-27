import { BOARD } from '../game/types';

export const HEADER = 52;
const BENCH = 128; // board units, so the bench grows with the board on an iPad

/** Fits the board between the header and the bench. All results are in board units except `scale`. */
export function layoutFor(width: number, height: number, insets: { top: number; bottom: number }) {
  const foot = Math.max(insets.bottom, 12);
  const room = height - insets.top - HEADER - foot;
  const scale = Math.min(width / BOARD.width, room / (BOARD.height + BENCH));
  const benchHeight = BENCH * scale + foot;
  const originX = (width - BOARD.width * scale) / 2;
  const originY = height - benchHeight - BOARD.height * scale; // the bench top is the board's floor
  const u = (px: number) => px / scale;
  const mid = BOARD.height + BENCH / 2 + 4;
  return {
    scale,
    originX,
    originY,
    left: -u(originX),
    top: -u(originY),
    right: BOARD.width + u(originX),
    bottom: BOARD.height + u(benchHeight),
    headerY: -u(originY) + u(insets.top + HEADER / 2),
    play: { x: BOARD.width - 68, y: mid, r: 43 },
    slot: { x: 24, y: mid - 43, w: 104, h: 86 },
    ghost: { x: 196, y: mid },
  };
}

export type Layout = ReturnType<typeof layoutFor>;
