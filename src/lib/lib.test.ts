import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { backupJson, parseBackup } from './backup';
import { strapSegments, summarize } from './calc';
import { fromDataFile, mergeForPush, toDataFile } from './dataFile';
import { decodeBase64, encodeBase64 } from './github';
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
    expect(c.current?.name).toBe('Relógio Garmin 370');
    expect(c.ready?.name).toBe('Cinta Garmin');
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

describe('dados.json', () => {
  it('lê o ficheiro do repositório', () => {
    const text = readFileSync(new URL('../../dados.json', import.meta.url), 'utf8');
    const s = fromDataFile(text);
    expect(s?.goals.map((g) => g.name)).toEqual(['Cinta Garmin', 'Relógio Garmin 370']);
    expect(s?.per).toBe(5);
  });

  it('ida e volta sem perder nada', () => {
    const s = withSessions(3);
    s.sessions[1]!.note = 'pernas e core';
    s.goals[0]!.bought = '2026-12-10';
    const back = fromDataFile(toDataFile(s));
    expect(back?.goals).toEqual(s.goals);
    expect(back?.sessions.map((x) => x.note)).toContain('pernas e core');
    expect(JSON.parse(toDataFile(s)).total).toEqual({ treinos: 3, euros: 15 });
  });

  it('recusa JSON partido', () => {
    expect(fromDataFile('{"metas": [')).toBeNull();
    expect(fromDataFile('{"metas": []}')).toBeNull();
  });

  it('metas do GitHub, treinos e compras da app', () => {
    const local = withSessions(2);
    local.goals[0]!.bought = '2026-12-10';
    const remote = defaultState();
    remote.per = 10;
    remote.goals[0]!.price = 180;
    const m = mergeForPush(local, remote);
    expect(m.per).toBe(10);
    expect(m.goals[0]).toMatchObject({ price: 180, bought: '2026-12-10' });
    expect(m.sessions).toHaveLength(2);
  });
});

describe('cópias de segurança', () => {
  it('restaura cópias novas e do formato antigo de uma meta', () => {
    const s = withSessions(2);
    expect(parseBackup(backupJson(s))).toEqual(s);
    const old = parseBackup(
      JSON.stringify({ app: 'mealheiro-banda', name: 'Banda Garmin', price: 150, per: 5, sessions: [{ d: '2026-12-07' }] }),
    );
    expect(old?.goals[0]).toMatchObject({ name: 'Banda Garmin', price: 150 });
    expect(old?.sessions[0]?.v).toBe(5);
  });

  it('rejeita dados inválidos', () => {
    expect(parseBackup('{"app":"outra"}')).toBeNull();
    expect(normalize({ sessions: [{ d: 'ontem' }], goals: [{}] })).toBeNull();
  });
});

describe('base64', () => {
  it('preserva acentos e €', () => {
    const t = 'Relógio Garmin 370 · 450 €';
    expect(decodeBase64(encodeBase64(t))).toBe(t);
  });
});
