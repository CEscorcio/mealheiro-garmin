import { summarize } from './calc';
import { eur, shortDate, today } from './format';
import { chronological, normalize } from './state';
import type { MealheiroState } from './types';

/** Identificador das cópias de segurança (igual ao das versões anteriores, para continuarem a restaurar). */
const APP_ID = 'mealheiro-banda';

export function backupJson(s: MealheiroState, day: string = today()): string {
  return JSON.stringify({ app: APP_ID, exportado: day, ...s });
}

export function parseBackup(text: string): MealheiroState | null {
  let d: unknown;
  try {
    d = JSON.parse(text);
  } catch {
    return null;
  }
  if (!d || typeof d !== 'object' || (d as { app?: unknown }).app !== APP_ID) return null;
  return normalize(d);
}

export function exportText(s: MealheiroState, now: Date = new Date()): string {
  const c = summarize(s, now.getTime());
  const list = chronological(s.sessions);
  return [
    `Mealheiro Garmin: ${eur(c.saved)} de ${eur(c.total)} (${c.count} treinos, ${eur(c.per)} cada)`,
    ...c.goals.map(
      (g) =>
        `- ${g.name}: ${eur(g.alloc)} de ${eur(g.price)}${
          g.bought ? ` · comprado a ${g.bought}` : g.reached ? ' · dinheiro completo' : ''
        }`,
    ),
    `Exportado em ${now.toLocaleDateString('pt-PT')}`,
    '',
    ...(list.length
      ? list.map(
          (x, k) => `#${k + 1} · ${shortDate(x.d)} (${x.d}) · +${eur(x.v)}${x.note ? ` · ${x.note}` : ''}`,
        )
      : ['Ainda sem treinos registados.']),
  ].join('\n');
}
