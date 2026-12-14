import { parseBackup } from './backup';
import { fromDataFile } from './dataFile';
import { isIsoDate, round2 } from './format';
import { chronological, cleanNote, normalize } from './state';
import type { MealheiroState } from './types';

/**
 * Ficheiro .txt do mealheiro (o teu fica na Dropbox; o exemplo está no GitHub).
 *
 *   # por treino: 5 €
 *   # meta 1: Cinta Polar H12 | 200 € | por comprar
 *   # meta 2: Relógio Garmin Forerunner 570 | 450 € | comprado 2027-03-01
 *
 *   2026-11-26 | 5 € | pernas e core
 *
 * Linhas começadas por # são definições ou comentários; as outras são treinos.
 * Valores aceitam vírgula ou ponto e o € é opcional.
 */

export const FILE_NAME = 'mealheiro-garmin.txt';

const fmtNum = (v: number): string => String(round2(v)).replace('.', ',');
const parseNum = (s: string): number => Number(s.replace(/\s|€/g, '').replace(',', '.'));

export function toText(s: MealheiroState): string {
  const total = round2(s.sessions.reduce((a, x) => a + x.v, 0));
  return (
    [
      '# Mealheiro Garmin',
      '# Um treino de reforço muscular por linha: data | valor | nota (opcional)',
      '# As metas enchem por ordem. Para mudar uma meta ou o valor por treino, edita as linhas abaixo.',
      '',
      `# por treino: ${fmtNum(s.per)} €`,
      ...s.goals.map(
        (g, i) =>
          `# meta ${i + 1}: ${g.name} | ${fmtNum(g.price)} € | ${g.bought ? `comprado ${g.bought}` : 'por comprar'}`,
      ),
      '',
      ...chronological(s.sessions).map((x) => `${x.d} | ${fmtNum(x.v)} €${x.note ? ` | ${x.note}` : ''}`),
      '',
      `# total: ${s.sessions.length} treinos, ${fmtNum(total)} €`,
    ].join('\n') + '\n'
  );
}

export type ParseResult = { ok: true; state: MealheiroState } | { ok: false; error: string };

export function fromText(text: string): ParseResult {
  const trimmed = text.replace(/^﻿/, '').trim();
  if (!trimmed) return { ok: false, error: 'O ficheiro está vazio.' };

  // Também aceita as cópias de segurança e o dados.json das versões anteriores.
  if (trimmed.startsWith('{')) {
    const s = parseBackup(trimmed) ?? fromDataFile(trimmed);
    return s ? { ok: true, state: s } : { ok: false, error: 'Este JSON não é uma cópia do mealheiro.' };
  }

  let per = 5;
  const goals: Array<{ name: string; price: number; kind: string; bought: string | null }> = [];
  const sessions: Array<{ d: string; v: number | null; note: string }> = [];

  const lines = trimmed.split(/\r?\n/);
  for (let n = 0; n < lines.length; n++) {
    const line = lines[n]!.trim();
    if (!line) continue;
    let m: RegExpMatchArray | null;
    if (line.startsWith('#')) {
      if ((m = line.match(/^#\s*por treino\s*:\s*([\d.,]+)/i))) {
        per = parseNum(m[1]!);
      } else if ((m = line.match(/^#\s*meta\s*\d*\s*:\s*(.+?)\s*\|\s*([\d.,\s]+)\s*€?\s*(?:\|\s*(.*))?$/i))) {
        const name = m[1]!;
        const bought = m[3]?.match(/\d{4}-\d{2}-\d{2}/)?.[0] ?? null;
        goals.push({ name, price: parseNum(m[2]!), kind: /rel[oó]gio/i.test(name) ? 'relogio' : 'cinta', bought });
      }
      continue;
    }
    const parts = line.split('|').map((p) => p.trim());
    const d = parts[0] ?? '';
    if (!isIsoDate(d)) {
      return { ok: false, error: `Linha ${n + 1}: «${line.slice(0, 40)}» não começa por uma data AAAA-MM-DD.` };
    }
    const v = parts[1] ? parseNum(parts[1]) : NaN;
    sessions.push({ d, v: v > 0 ? v : null, note: cleanNote(parts.slice(2).join(' / ')) });
  }

  if (goals.length === 0) return { ok: false, error: 'Não encontrei nenhuma linha «# meta …».' };
  if (!(per > 0)) per = 5;
  const state = normalize({ per, goals, sessions: sessions.map((x) => ({ ...x, v: x.v ?? per })) });
  return state ? { ok: true, state } : { ok: false, error: 'O ficheiro tem dados que não consegui ler.' };
}
