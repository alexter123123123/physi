/** Sizes shared by the physics and the drawing, so what you see is what the ball hits. */
export const BALL_RADIUS = 15;
export const SHELF_THICKNESS = 16;

export const TRAMPOLINE = {
  halfWidth: 46,
  top: -6,
  bottom: 33,
  bounce: 0.85,
  mat: [[-43, -5], [43, -5], [43, 4], [-43, 4]],
  frame: [[-34, 4], [34, 4], [40, 33], [-40, 33]],
} as const;

export const BASKET = {
  halfWidth: 45,
  top: -32,
  bottom: 34,
  solids: [
    [[-45, -32], [-37, -32], [-29, 32], [-35, 32]],
    [[45, -32], [35, 32], [29, 32], [37, -32]],
    [[-35, 27], [35, 27], [34, 34], [-34, 34]],
  ],
  /** Region for the ball's centre that counts as caught. */
  inside: { halfWidth: 34, top: -20, bottom: 30 },
} as const;
