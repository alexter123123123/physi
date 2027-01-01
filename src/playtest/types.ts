/** What debug mode writes down. The names are short because every try is kept. Nothing in here says who the player is. */

/** One tool in a try: its place in the level's tray, then x, y and angle. */
export type Put = [tool: number, x: number, y: number, angle: number];

export type Try = {
  /** Seconds of play in this visit when the ball was dropped. */
  at: number;
  /** Seconds the run was watched. */
  ran: number;
  end: 'win' | 'miss' | 'stopped';
  stars: number;
  /** How close the ball came to the basket, in board units. */
  near: number;
  /** In a machine: how many loose parts were set off, and how many there are. */
  chain?: [set: number, of: number];
  put: Put[];
};

export const FUN = ['Boring', 'OK', 'Fun', 'Wow'] as const;
export const HARD = ['Too easy', 'Just right', 'Too hard'] as const;
export const MORE = ['No', 'Maybe', 'Yes'] as const;
export const WORDS = ['Aha!', 'Surprising', 'Lucky win', 'Like an earlier one', 'Confusing', 'Fiddly', 'I knew the answer'] as const;
export const REASONS = ['Too hard', 'No idea what to do', 'Boring', 'Fiddly', 'Just a break'] as const;

/** What the player says after a win. Numbers are places in the lists above. */
export type Say = { fun?: number; hard?: number; more?: number; words: string[]; text?: string };

/** One stay in a level, from opening it to leaving it. */
export type Visit = {
  /** The level's id, which never changes. */
  level: number;
  /** The tools of the level at that time, in case the level is changed later. */
  tools: string[];
  /** When it began, in milliseconds since 1970. */
  from: number;
  /** Stars from before. Left out when the level had never been won. */
  had?: number;
  tries: Try[];
  /** Taps on the hint lamp, and the number of tries before the first of them. */
  hints: number;
  hintAfter?: number;
  /** Tools whose place the lamp has shown. The first one costs a star. */
  shown?: number;
  /** Seconds of play, without the time the app was away. */
  seconds: number;
  /** Where the player went. Left out when the app was closed instead. */
  to?: 'next' | 'menu';
  /** Seconds between the last win and going there. */
  wait?: number;
  /** Why the player left without a win. */
  why?: string;
};

export type Notes = {
  /** Made up by chance, so notes of two phones do not get mixed. */
  id: string;
  visits: Visit[];
  /** The latest answers, by level id. */
  says: Record<number, Say>;
};
