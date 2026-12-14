import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { summarize } from '../lib/calc';
import { cleanNote } from '../lib/state';
import { KEYS } from '../lib/storage';
import { store } from '../lib/store';
import type { IsoDate, MealheiroState } from '../lib/types';

export function useMealheiro() {
  const snap = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const summary = useMemo(() => summarize(snap.state), [snap.state]);

  useEffect(() => {
    void store.pull();
    const onOnline = () => void store.pull();
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEYS.state) store.reloadFromStorage();
    };
    addEventListener('online', onOnline);
    addEventListener('storage', onStorage);
    return () => {
      removeEventListener('online', onOnline);
      removeEventListener('storage', onStorage);
    };
  }, []);

  const actions = useMemo(
    () => ({
      addSession: (d: IsoDate, note: string) =>
        store.update((s) => ({ ...s, sessions: [...s.sessions, { d, note: cleanNote(note.trim()), v: s.per }] })),
      removeSession: (index: number) =>
        store.update((s) => ({ ...s, sessions: s.sessions.filter((_, i) => i !== index) })),
      markBought: (goalIndex: number, day: IsoDate) =>
        store.update((s) => ({
          ...s,
          goals: s.goals.map((g, i) => (i === goalIndex ? { ...g, bought: day } : g)),
        })),
      restore: (next: MealheiroState) => store.update(() => next),
      setToken: (t: string) => store.setToken(t),
      clearToken: () => store.clearToken(),
      syncNow: () => void store.pull(true),
      markBackup: () => store.markBackup(),
    }),
    [],
  );

  return { ...snap, summary, actions };
}

export type MealheiroActions = ReturnType<typeof useMealheiro>['actions'];
