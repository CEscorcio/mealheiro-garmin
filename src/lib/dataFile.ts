import { normalize } from './state';
import type { MealheiroState } from './types';

type Loose = Record<string, unknown>;

/** Lê o antigo dados.json (versão que sincronizava com o GitHub), para continuar a poder ser importado. */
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
