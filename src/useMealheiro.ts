import { useEffect, useMemo, useState } from 'react';
import { DEFAULT_DATA, cleanNote, parseText, summarize, toText, type Data } from './mealheiro';

/** Guardado no telemóvel no mesmo formato .txt do ficheiro. */
const KEY = 'mealheiro-garmin-txt';
/** Texto do último ficheiro importado ou exportado. */
const EXPORTED_KEY = 'mealheiro-garmin-exported';
/** Versões anteriores guardavam JSON nesta chave. */
const OLD_KEY = 'mealheiro-garmin-v2';

const read = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
    return true;
  } catch {
    return false;
  }
};

/** Dados guardados, ou os do formato JSON antigo (convertidos uma vez), ou null se for a primeira vez. */
function load(): Data | null {
  const text = read(KEY);
  if (text) {
    const r = parseText(text);
    if (r.ok) return r.data;
  }
  try {
    const old = JSON.parse(read(OLD_KEY) ?? 'null') as Data | null;
    if (old?.goals?.length && Array.isArray(old.sessions)) {
      return {
        per: Number(old.per) || 5,
        goals: old.goals.map((g) => ({ name: g.name, price: g.price, bought: g.bought ?? null })),
        sessions: old.sessions.map((s) => ({ d: s.d, v: Number(s.v) || Number(old.per) || 5, note: s.note ?? '' })),
      };
    }
  } catch {
    /* ignora dados antigos ilegíveis */
  }
  return null;
}

export function useMealheiro() {
  const [saved] = useState(load);
  const [data, setData] = useState<Data>(saved ?? DEFAULT_DATA);
  const [isNew, setIsNew] = useState(saved === null);
  const [exported, setExported] = useState(() => read(EXPORTED_KEY));
  const [saveFailed, setSaveFailed] = useState(false);

  const text = useMemo(() => toText(data), [data]);
  const summary = useMemo(() => summarize(data), [data]);

  useEffect(() => {
    if (!isNew) setSaveFailed(!write(KEY, text));
  }, [text, isNew]);

  const change = (next: Data) => {
    setData(next);
    setIsNew(false);
  };

  return {
    data,
    summary,
    isNew,
    saveFailed,
    unsaved: data.sessions.length > 0 && text !== exported,
    addSession: (d: string, note: string) =>
      change({ ...data, sessions: [...data.sessions, { d, v: data.per, note: cleanNote(note) }] }),
    removeSession: (index: number) => change({ ...data, sessions: data.sessions.filter((_, i) => i !== index) }),
    importData: (next: Data) => {
      change(next);
      const t = toText(next);
      write(EXPORTED_KEY, t);
      setExported(t);
    },
    markExported: () => {
      write(EXPORTED_KEY, text);
      setExported(text);
    },
    text,
  };
}
