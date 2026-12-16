import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DEFAULT_DATA, parseText, summarize, toText, type Data } from './mealheiro';

const withSessions = (n: number, v = 5): Data => ({
  ...DEFAULT_DATA,
  goals: DEFAULT_DATA.goals.map((g) => ({ ...g })),
  sessions: Array.from({ length: n }, (_, i) => ({ d: `2026-11-${String((i % 28) + 1).padStart(2, '0')}`, v, note: '' })),
});

describe('contas', () => {
  it('enche as metas por ordem', () => {
    const c = summarize(withSessions(45));
    expect(c.saved).toBe(225);
    expect(c.goals.map((g) => g.alloc)).toEqual([200, 25]);
    expect(c.current?.name).toBe('Relógio Garmin Forerunner 570');
    expect(c.ready?.name).toBe('Cinta Polar H12');
  });

  it('meta comprada deixa de estar pronta', () => {
    const d = withSessions(40);
    d.goals[0]!.bought = '2026-12-01';
    expect(summarize(d).ready).toBeNull();
  });

  it('soma o valor de cada treino', () => {
    const d = withSessions(2);
    d.per = 10;
    expect(summarize(d).saved).toBe(10);
  });

  it('só prevê a partir de 2 treinos', () => {
    expect(summarize(withSessions(1)).goals[0]?.eta).toBeNull();
    expect(summarize(withSessions(2), new Date('2026-12-01').getTime()).goals[0]?.eta).not.toBeNull();
  });

  it('desenho pelo nome', () => {
    expect(summarize(DEFAULT_DATA).goals.map((g) => g.kind)).toEqual(['cinta', 'relogio']);
  });
});

describe('ficheiro .txt', () => {
  it('lê o exemplo e o teu ficheiro do repositório', () => {
    const ex = parseText(readFileSync(new URL('../public/exemplo-mealheiro.txt', import.meta.url), 'utf8'));
    expect(ex.ok && summarize(ex.data).saved).toBe(25);
    const mine = readFileSync(new URL('../mealheiro-garmin.txt', import.meta.url), 'utf8');
    const r = parseText(mine);
    expect(r.ok && summarize(r.data).saved).toBe(15);
    expect(r.ok && toText(r.data)).toBe(mine);
  });

  it('ida e volta sem perder nada', () => {
    const d = withSessions(3);
    d.sessions[1]!.note = 'pernas e core';
    d.sessions[2]!.v = 7.5;
    d.goals[0]!.bought = '2026-12-10';
    const r = parseText(toText(d));
    expect(r.ok && r.data.goals).toEqual(d.goals);
    expect(r.ok && summarize(r.data).saved).toBe(17.5);
    expect(toText(d)).toContain('2026-11-03 | 7,5 €\n');
  });

  it('aceita edições à mão', () => {
    const r = parseText('# por treino: 2.5\n# meta: Cinta | 100\n2026-12-01|3\n2026-12-02\n');
    expect(r.ok && r.data.per).toBe(2.5);
    expect(r.ok && r.data.sessions.map((s) => s.v)).toEqual([3, 2.5]);
  });

  it('diz qual é a linha errada', () => {
    expect(parseText('# meta 1: Cinta | 200 €\n2026-12-01 | 5 €\nontem | 5 €\n')).toEqual({
      ok: false,
      error: expect.stringContaining('Linha 3'),
    });
    expect(parseText('2026-12-01 | 5 €').ok).toBe(false);
  });
});
