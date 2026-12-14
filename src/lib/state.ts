import { isIsoDate, round2 } from './format';
import type { Goal, GoalKind, MealheiroState, Session } from './types';

export const defaultState = (): MealheiroState => ({
  v: 2,
  per: 5,
  goals: [
    { name: 'Cinta Polar H12', price: 200, kind: 'cinta', bought: null },
    { name: 'Relógio Garmin Forerunner 570', price: 450, kind: 'relogio', bought: null },
  ],
  sessions: [],
});

/** Notas ficam numa linha e sem «|», para caberem bem no ficheiro e nas exportações. */
export const cleanNote = (s: unknown): string =>
  String(s ?? '')
    .replace(/[|\n\r]/g, '/')
    .slice(0, 80);

type Loose = Record<string, unknown>;
const asObj = (x: unknown): Loose | null => (x && typeof x === 'object' ? (x as Loose) : null);

/**
 * Valida e normaliza qualquer forma de estado conhecida:
 * o formato atual (v2), o formato antigo de uma só meta (name/price) e cópias de segurança.
 * Devolve null se não for reconhecível.
 */
export function normalize(input: unknown): MealheiroState | null {
  const d = asObj(input);
  if (!d || !Array.isArray(d.sessions)) return null;
  if (!d.sessions.every((s) => isIsoDate(asObj(s)?.d))) return null;

  const per = Math.max(0.5, Number(d.per) || 5);
  const rawGoals: unknown[] | null = Array.isArray(d.goals)
    ? d.goals
    : d.price
      ? [{ name: d.name, price: d.price, kind: 'cinta' }]
      : null;
  if (!rawGoals || rawGoals.length === 0) return null;

  const goals: Goal[] = rawGoals.slice(0, 6).map((raw, i) => {
    const g = asObj(raw) ?? {};
    const kind: GoalKind = g.kind === 'relogio' ? 'relogio' : 'cinta';
    return {
      name: String(g.name || `Meta ${i + 1}`).slice(0, 40),
      price: Math.max(1, Number(g.price) || 1),
      kind,
      bought: isIsoDate(g.bought) ? g.bought : null,
    };
  });

  const sessions: Session[] = (d.sessions as Loose[]).map((s) => ({
    d: s.d as string,
    note: cleanNote(s.note),
    v: Number(s.v) > 0 ? round2(Number(s.v)) : per,
  }));

  return { v: 2, per, goals, sessions };
}

/** Treinos por ordem cronológica, mantendo a ordem de registo no mesmo dia. */
export function chronological(sessions: Session[]): Array<Session & { index: number }> {
  return sessions
    .map((s, index) => ({ ...s, index }))
    .sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : a.index - b.index));
}
