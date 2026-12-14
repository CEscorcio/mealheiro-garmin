import { round2 } from './format';
import { chronological, normalize } from './state';
import type { Goal, MealheiroState } from './types';

/**
 * dados.json no repositório:
 * - "por_treino" e "metas" editam-se à mão no GitHub;
 * - "treinos" é escrito pela app;
 * - "total" é só informativo.
 */

const q = JSON.stringify;

export function toDataFile(s: MealheiroState): string {
  const metas = s.goals.map(
    (g) =>
      `    {"nome": ${q(g.name)}, "preco": ${g.price}, "tipo": ${q(g.kind)}, "comprado": ${q(g.bought ?? null)}}`,
  );
  const treinos = chronological(s.sessions).map(
    (x) => `    {"data": ${q(x.d)}, "valor": ${x.v}${x.note ? `, "nota": ${q(x.note)}` : ''}}`,
  );
  const tot = round2(s.sessions.reduce((a, x) => a + x.v, 0));
  return (
    '{\n' +
    `  "por_treino": ${s.per},\n` +
    `  "metas": [\n${metas.join(',\n')}\n  ],\n` +
    `  "treinos": [\n${treinos.join(',\n')}${treinos.length ? '\n' : ''}  ],\n` +
    `  "total": {"treinos": ${s.sessions.length}, "euros": ${tot}}\n` +
    '}\n'
  );
}

type Loose = Record<string, unknown>;

/** Lê o dados.json. Devolve null se o JSON estiver mal formado ou sem metas. */
export function fromDataFile(text: string): MealheiroState | null {
  let j: Loose;
  try {
    j = JSON.parse(text) as Loose;
  } catch {
    return null;
  }
  if (!j || !Array.isArray(j.metas) || j.metas.length === 0) return null;
  const per = Number(j.por_treino) > 0 ? Number(j.por_treino) : 5;
  const metas = j.metas as Loose[];
  const treinos = (Array.isArray(j.treinos) ? (j.treinos as Loose[]) : []).filter((x) => x && x.data);
  return normalize({
    per,
    goals: metas.map((m) => ({
      name: m?.nome,
      price: m?.preco,
      kind: m?.tipo ?? (/rel[oó]gio/i.test(String(m?.nome ?? '')) ? 'relogio' : 'cinta'),
      bought: m?.comprado,
    })),
    sessions: treinos.map((x) => ({
      d: x.data,
      v: Number(x.valor) > 0 ? Number(x.valor) : per,
      note: x.nota ?? '',
    })),
  });
}

/**
 * Junta o que está no GitHub com o que está no dispositivo antes de enviar:
 * metas e valor por treino vêm do GitHub (editados à mão), treinos e compras vêm da app.
 */
export function mergeForPush(local: MealheiroState, remote: MealheiroState): MealheiroState {
  const boughtLocally = new Map(local.goals.filter((g) => g.bought).map((g) => [g.name, g.bought]));
  const goals: Goal[] = remote.goals.map((g) => ({
    ...g,
    bought: g.bought ?? boughtLocally.get(g.name) ?? null,
  }));
  return { ...local, per: remote.per, goals };
}
