/**
 * Domínio do mealheiro: tipos, ficheiro .txt, contas e formatação.
 *
 * O .txt é o único formato: é o teu ficheiro na Dropbox e também o que fica guardado no telemóvel.
 *
 *   # por treino: 5 €
 *   # meta 1: Cinta Polar H12 | 200 € | por comprar
 *   # meta 2: Relógio Garmin Forerunner 570 | 450 € | comprado 2027-03-01
 *
 *   2026-11-26 | 5 € | pernas e core
 */

export interface Goal {
  name: string;
  price: number;
  /** AAAA-MM-DD ou null. Marca-se no ficheiro. */
  bought: string | null;
}

export interface Session {
  /** AAAA-MM-DD */
  d: string;
  v: number;
  note: string;
}

export interface Data {
  per: number;
  goals: Goal[];
  sessions: Session[];
}

export const FILE_NAME = 'mealheiro-garmin.txt';

export const DEFAULT_DATA: Data = {
  per: 5,
  goals: [
    { name: 'Cinta Polar H12', price: 200, bought: null },
    { name: 'Relógio Garmin Forerunner 570', price: 450, bought: null },
  ],
  sessions: [],
};

/* ---------- formatação ---------- */

const round2 = (v: number) => Math.round(v * 100) / 100;
const pad = (n: number) => String(n).padStart(2, '0');
const DAY = 864e5;

export const eur = (v: number) =>
  v.toLocaleString('pt-PT', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' €';

export const today = (now = new Date()) => `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

/** AAAA-MM-DD como dia local (não UTC). */
const day = (d: string) => new Date(`${d}T00:00:00`);

export const shortDate = (d: string) =>
  day(d).toLocaleDateString('pt-PT', { weekday: 'short', day: 'numeric', month: 'short' });

/** «29 de agosto», com o ano quando não é o atual («12 de maio de 2029»). */
export const longDate = (ms: number) => {
  const d = new Date(ms);
  const year = d.getFullYear() !== new Date().getFullYear();
  return d.toLocaleDateString('pt-PT', { day: 'numeric', month: 'long', ...(year && { year: 'numeric' }) });
};

const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);

/** Uma linha, sem «|», até 80 caracteres. */
export const cleanNote = (s: string) => s.replace(/[|\n\r]/g, '/').trim().slice(0, 80);

/* ---------- ficheiro .txt ---------- */

const num = (v: number) => String(round2(v)).replace('.', ',');
const parseNum = (s: string) => Number(s.replace(/\s|€/g, '').replace(',', '.'));

const byDate = (sessions: Session[]) =>
  sessions.map((s, i) => ({ s, i })).sort((a, b) => a.s.d.localeCompare(b.s.d) || a.i - b.i);

export function toText(data: Data): string {
  const total = data.sessions.reduce((a, s) => a + s.v, 0);
  return [
    '# Mealheiro Garmin',
    '# Um treino de reforço muscular por linha: data | valor | nota (opcional)',
    '# As metas enchem por ordem. Para mudar uma meta ou o valor por treino, edita as linhas abaixo.',
    '',
    `# por treino: ${num(data.per)} €`,
    ...data.goals.map(
      (g, i) => `# meta ${i + 1}: ${g.name} | ${num(g.price)} € | ${g.bought ? `comprado ${g.bought}` : 'por comprar'}`,
    ),
    '',
    ...byDate(data.sessions).map(({ s }) => `${s.d} | ${num(s.v)} €${s.note ? ` | ${s.note}` : ''}`),
    '',
    `# total: ${data.sessions.length} treinos, ${num(total)} €`,
    '',
  ].join('\n');
}

export type Parsed = { ok: true; data: Data } | { ok: false; error: string };

export function parseText(text: string): Parsed {
  let per = 5;
  const goals: Goal[] = [];
  const raw: Array<{ d: string; v: number; note: string }> = [];

  const lines = text.replace(/^﻿/, '').split(/\r?\n/);
  for (const [n, rawLine] of lines.entries()) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.startsWith('#')) {
      const p = line.match(/^#\s*por treino\s*:\s*([\d.,]+)/i);
      const m = line.match(/^#\s*meta\s*\d*\s*:\s*(.+?)\s*\|\s*([\d.,\s]+)\s*€?\s*(?:\|\s*(.*))?$/i);
      if (p) per = parseNum(p[1]!) || 5;
      else if (m) {
        goals.push({
          name: m[1]!.slice(0, 40),
          price: Math.max(1, parseNum(m[2]!) || 1),
          bought: m[3]?.match(/\d{4}-\d{2}-\d{2}/)?.[0] ?? null,
        });
      }
      continue;
    }
    const [d = '', v, ...note] = line.split('|').map((x) => x.trim());
    if (!isDate(d)) return { ok: false, error: `Linha ${n + 1}: «${line.slice(0, 40)}» não começa por uma data AAAA-MM-DD.` };
    raw.push({ d, v: v ? parseNum(v) : NaN, note: cleanNote(note.join(' / ')) });
  }

  if (goals.length === 0) return { ok: false, error: 'Não encontrei nenhuma linha «# meta …».' };
  const sessions = raw.map((s) => ({ ...s, v: s.v > 0 ? round2(s.v) : per }));
  return { ok: true, data: { per, goals, sessions } };
}

/* ---------- contas ---------- */

export interface GoalProgress extends Goal {
  index: number;
  alloc: number;
  left: number;
  reached: boolean;
  /** Treinos que esta meta pede ao valor atual. */
  need: number;
  /** Data prevista em ms, ou null sem ritmo (precisa de 2 treinos). */
  eta: number | null;
  /** Desenho: relógio (mostrador redondo) ou cinta (sensor). */
  kind: 'relogio' | 'cinta';
}

export interface Summary {
  saved: number;
  total: number;
  goals: GoalProgress[];
  /** Meta que está a encher. */
  current: GoalProgress | null;
  /** Primeira meta paga e ainda não comprada. */
  ready: GoalProgress | null;
}

/** O dinheiro enche as metas por ordem. A previsão usa o ritmo desde o primeiro treino (mínimo 7 dias). */
export function summarize(data: Data, now = Date.now()): Summary {
  const { per, sessions } = data;
  const saved = round2(sessions.reduce((a, s) => a + s.v, 0));
  const first = Math.min(...sessions.map((s) => day(s.d).getTime()));
  const rate = sessions.length >= 2 ? sessions.length / Math.max(7, (now - first) / DAY) : 0;

  let pot = saved;
  let upTo = 0;
  const goals = data.goals.map((g, index): GoalProgress => {
    const alloc = Math.min(pot, g.price);
    pot = round2(pot - alloc);
    upTo += g.price;
    const left = round2(g.price - alloc);
    const sessionsLeft = Math.ceil((upTo - saved) / per);
    return {
      ...g,
      index,
      alloc,
      left,
      reached: left <= 0,
      need: Math.ceil(g.price / per),
      eta: left > 0 && rate > 0 ? now + Math.ceil(sessionsLeft / rate) * DAY : null,
      kind: /rel[oó]gio/i.test(g.name) ? 'relogio' : 'cinta',
    };
  });

  return {
    saved,
    total: data.goals.reduce((a, g) => a + g.price, 0),
    goals,
    current: goals.find((g) => !g.reached) ?? null,
    ready: goals.find((g) => g.reached && !g.bought) ?? null,
  };
}
