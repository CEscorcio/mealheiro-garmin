import { DAY_MS, parseDay, round2 } from './format';
import type { GoalProgress, MealheiroState, Summary } from './types';

/**
 * O dinheiro poupado enche as metas por ordem: só passa para a seguinte
 * quando a anterior está paga. A previsão usa o ritmo desde o primeiro treino
 * (mínimo de 7 dias, para não exagerar no início).
 */
export function summarize(s: MealheiroState, now: number = Date.now()): Summary {
  const per = s.per;
  const count = s.sessions.length;
  const saved = round2(s.sessions.reduce((a, x) => a + x.v, 0));
  const total = s.goals.reduce((a, g) => a + g.price, 0);

  let rate = 0;
  if (count >= 2) {
    const first = Math.min(...s.sessions.map((x) => parseDay(x.d).getTime()));
    rate = count / Math.max(7, (now - first) / DAY_MS);
  }

  let pot = saved;
  let cumulative = 0;
  const goals: GoalProgress[] = s.goals.map((g, index) => {
    const alloc = Math.min(pot, g.price);
    pot = round2(pot - alloc);
    cumulative += g.price;
    const left = round2(g.price - alloc);
    const reached = left <= 0;
    const leftSessions = Math.max(0, Math.ceil((cumulative - saved) / per));
    return {
      ...g,
      index,
      alloc,
      left,
      reached,
      need: Math.ceil(g.price / per),
      leftSessions,
      eta: !reached && rate > 0 ? now + Math.ceil(leftSessions / rate) * DAY_MS : null,
    };
  });

  return {
    per,
    count,
    saved,
    total,
    left: Math.max(0, round2(total - saved)),
    leftSessions: Math.max(0, Math.ceil((total - saved) / per)),
    extra: pot,
    rate,
    goals,
    current: goals.find((g) => !g.reached) ?? null,
    ready: goals.find((g) => g.reached && !g.bought) ?? null,
  };
}

/** Desenho da correia: no máximo 50 segmentos, para continuar legível no telemóvel. */
export function strapSegments(g: GoalProgress): { segments: number; lit: number; perSegment: number } {
  const segments = Math.min(g.need, 50);
  const lit = Math.floor((g.alloc / g.price) * segments + 1e-9);
  return { segments, lit, perSegment: round2(g.price / segments) };
}
