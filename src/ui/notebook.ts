/** Debug mode's notebook: written while playing, kept on the phone, and sent to the computer that serves the game. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import type { Level } from '../game/types';
import type { Notes, Say, Try, Visit } from '../playtest/types';

const KEY = 'playtest';
const CALM = 1500; // milliseconds after a try before anything is saved, so it never gets in the way of the party or the next drag

type State = { notes: Notes; /** When the notes last arrived, and whether there is something newer. */ sent: number | null; waiting: boolean };
let state: State = { notes: { id: Math.random().toString(36).slice(2, 12), visits: [], says: {} }, sent: null, waiting: false };
let loaded: Promise<void> | null = null;
let later: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function change(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((tell) => tell());
}

/** Reads what was noted before. Notes made in the meantime are kept as well. */
function load() {
  loaded ??= AsyncStorage.getItem(KEY).then((saved) => {
    if (!saved) return;
    const old: Notes = JSON.parse(saved);
    const { visits, says } = state.notes;
    change({ notes: { id: old.id, visits: [...old.visits, ...visits], says: { ...old.says, ...says } } });
  }).catch(() => {});
  return loaded;
}

async function save() {
  clearTimeout(later);
  await load();
  await AsyncStorage.setItem(KEY, JSON.stringify(state.notes)).catch(() => {});
}

/** The same computer the game was loaded from. A game from the App Store has none, and then the notes stay on the phone. */
const host = Constants.expoConfig?.hostUri;

/** Always sends everything, so nothing is lost when the link was down for a while. */
export async function send() {
  await save();
  const { notes } = state;
  if (!host || !(notes.visits.length || Object.keys(notes.says).length)) return;
  try {
    const answer = await fetch(`http${/:\d+$/.test(host) ? '' : 's'}://${host}/playtest`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(notes),
    });
    if (answer.ok) change({ sent: Date.now(), waiting: state.notes !== notes });
  } catch { /* tried again after the next level */ }
}

function write(visits: Visit[], says = state.notes.says) {
  change({ notes: { ...state.notes, visits, says }, waiting: true });
}

/** Seconds of play: it stands still while the app is away. */
function stopwatch() {
  let sum = 0;
  let from: number | null = performance.now();
  const listener = AppState.addEventListener('change', (now) => {
    if (now === 'active') from ??= performance.now();
    else if (from !== null) {
      sum += performance.now() - from;
      from = null;
    }
    if (now === 'background') void send();
  });
  return {
    seconds: () => Math.round((sum + (from === null ? 0 : performance.now() - from)) / 100) / 10,
    stop: () => listener.remove(),
  };
}

export const answer = (level: number, say: Say) => {
  write(state.notes.visits, { ...state.notes.says, [level]: say });
  void send();
};

/** Writes about one stay in a level. Everything is ignored until `open`. `had` is what was won there before. */
function makePen(level: Level, had: number | undefined) {
  let clock: ReturnType<typeof stopwatch> | null = null;
  let visit: Visit | null = null;
  let won = 0;
  const edit = (next: Partial<Visit>) => {
    if (!visit || !clock) return;
    const old = visit;
    const now: Visit = { ...old, seconds: clock.seconds(), ...next };
    const { visits } = state.notes;
    visit = now;
    write(visits.includes(old) ? visits.map((v) => (v === old ? now : v)) : [...visits, now]);
  };
  return {
    open() {
      void load();
      clock = stopwatch();
      won = 0;
      visit = { level: level.id, tools: level.tools.map((t) => t.kind), from: Date.now(), ...(had === undefined ? {} : { had }), tries: [], hints: 0, seconds: 0 };
    },
    close() {
      if (!visit) return;
      if (visit.to === undefined) edit({});
      clock?.stop();
      visit = null;
      void send();
    },
    tried(t: Omit<Try, 'at'>) {
      if (!visit || !clock) return;
      const now = clock.seconds();
      if (t.end === 'win') won = now;
      edit({ tries: [...visit.tries, { at: Math.max(0, Math.round((now - t.ran) * 10) / 10), ...t }] });
      clearTimeout(later);
      later = setTimeout(save, CALM);
    },
    hint(tool = false) {
      if (visit) edit({ hints: visit.hints + 1, hintAfter: visit.hintAfter ?? visit.tries.length, ...(tool ? { shown: (visit.shown ?? 0) + 1 } : {}) });
    },
    /** On the way out: where to, and why if it was not won. */
    leave(to: 'next' | 'menu', why?: string) {
      if (clock) edit({ to, ...(why ? { why } : {}), ...(won ? { wait: Math.round((clock.seconds() - won) * 10) / 10 } : {}) });
    },
    get tries() { return visit?.tries.length ?? 0; },
    get won() { return won > 0; },
  };
}

/** The pen for this level. It writes only while debug mode is on. */
export function useVisit(level: Level, on: boolean, had: number | undefined) {
  const [pen] = useState(() => makePen(level, had)); // a level's screen is made anew for each level
  useEffect(() => {
    if (!on) return;
    pen.open();
    return () => pen.close();
  }, [on, pen]);
  return pen;
}

/** The notebook as it is now, for showing it. */
export function useNotebook(): State {
  useEffect(() => { void load(); }, []);
  return useSyncExternalStore((tell) => { listeners.add(tell); return () => { listeners.delete(tell); }; }, () => state, () => state);
}
