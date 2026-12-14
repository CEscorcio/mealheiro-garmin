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
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEYS.state) store.reloadFromStorage();
    };
    addEventListener('storage', onStorage);
    return () => removeEventListener('storage', onStorage);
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
      importState: (next: MealheiroState) => store.importState(next),
      markExported: () => store.markExported(),
    }),
    [],
  );

  return { ...snap, summary, actions };
}
