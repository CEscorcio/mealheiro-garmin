import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { strapSegments, summarize } from './calc';
import { fromDataFile } from './dataFile';
import { fromText, toText } from './textFile';
import { defaultState, normalize } from './state';
import type { MealheiroState } from './types';

const withSessions = (n: number, v = 5): MealheiroState => ({
  ...defaultState(),
  sessions: Array.from({ length: n }, (_, i) => ({
    d: `2026-11-${String((i % 28) + 1).padStart(2, '0')}`,
    v,
    note: '',
  })),
});

describe('summarize', () => {
  it('enche as metas por ordem', () => {
    const c = summarize(withSessions(45));
    expect(c.saved).toBe(225);
    expect(c.goals[0]?.reached).toBe(true);
    expect(c.goals[0]?.alloc).toBe(200);
    expect(c.goals[1]?.alloc).toBe(25);
    expect(c.current?.name).toBe('Relógio Garmin Forerunner 570');
    expect(c.ready?.name).toBe('Cinta Polar H12');
    expect(c.left).toBe(425);
    expect(c.leftSessions).toBe(85);
  });

  it('meta comprada deixa de estar pronta', () => {
    const s = withSessions(40);
    s.goals[0]!.bought = '2026-12-01';
    expect(summarize(s).ready).toBeNull();
  });

  it('soma o valor de cada treino, não o valor atual', () => {
    const s = withSessions(2);
    s.per = 10;
    expect(summarize(s).saved).toBe(10);
  });

  it('só dá previsão a partir de 2 treinos', () => {
    expect(summarize(withSessions(1)).goals[0]?.eta).toBeNull();
    expect(summarize(withSessions(2), new Date('2026-12-01').getTime()).goals[0]?.eta).not.toBeNull();
  });

  it('limita a correia a 50 segmentos', () => {
    const g = summarize(withSessions(0)).goals[1]!;
    expect(strapSegments(g)).toEqual({ segments: 50, lit: 0, perSegment: 9 });
  });
});

describe('ficheiro .txt', () => {
  it('lê o exemplo do repositório', () => {
    const r = fromText(readFileSync(new URL('../../public/exemplo-mealheiro.txt', import.meta.url), 'utf8'));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.state.goals.map((g) => g.name)).toEqual(['Cinta Polar H12', 'Relógio Garmin Forerunner 570']);
    expect(r.state.sessions).toHaveLength(5);
    expect(summarize(r.state).saved).toBe(25);
  });

  it('ida e volta sem perder nada', () => {
    const s = withSessions(3);
    s.sessions[1]!.note = 'pernas e core';
    s.sessions[2]!.v = 7.5;
    s.goals[0]!.bought = '2026-12-10';
    const r = fromText(toText(s));
    expect(r.ok && r.state.goals).toEqual(s.goals);
    expect(r.ok && summarize(r.state).saved).toBe(17.5);
    expect(r.ok && r.state.sessions.map((x) => x.note)).toContain('pernas e core');
    expect(toText(s)).toContain('2026-11-03 | 7,5 €');
  });

  it('aceita edições à mão: sem €, ponto decimal, sem valor', () => {
    const r = fromText('# por treino: 2.5\n# meta: Cinta | 100\n2026-12-01|3\n2026-12-02\n');
    expect(r.ok && r.state.per).toBe(2.5);
    expect(r.ok && r.state.sessions.map((x) => x.v)).toEqual([3, 2.5]);
  });

  it('diz qual é a linha errada', () => {
    const r = fromText('# meta 1: Cinta | 200 €\n2026-12-01 | 5 €\nontem | 5 €\n');
    expect(r).toEqual({ ok: false, error: expect.stringContaining('Linha 3') });
    expect(fromText('2026-12-01 | 5 €').ok).toBe(false);
    expect(fromText('').ok).toBe(false);
  });

  it('importa o dados.json e cópias antigas em JSON', () => {
    const json = '{"por_treino": 5, "metas": [{"nome": "Cinta Polar H12", "preco": 200}], "treinos": [{"data": "2026-12-08", "valor": 5}]}';
    expect(fromText(json).ok).toBe(true);
    const old = fromText(
      JSON.stringify({ app: 'mealheiro-banda', name: 'Banda Garmin', price: 150, per: 5, sessions: [{ d: '2026-12-07' }] }),
    );
    expect(old.ok && old.state.goals[0]).toMatchObject({ name: 'Banda Garmin', price: 150 });
    expect(fromText('{"app":"outra"}').ok).toBe(false);
    expect(fromDataFile('{"metas": [')).toBeNull();
  });

  it('o formato escrito é estável (ler e voltar a escrever dá o mesmo texto)', () => {
    const text = toText(withSessions(3));
    const r = fromText(text);
    expect(r.ok && toText(r.state)).toBe(text);
  });
});

describe('estado', () => {
  it('rejeita dados inválidos', () => {
    expect(normalize({ sessions: [{ d: 'ontem' }], goals: [{}] })).toBeNull();
  });
});
