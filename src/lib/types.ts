export type GoalKind = 'cinta' | 'relogio';

/** Data no formato AAAA-MM-DD (dia local). */
export type IsoDate = string;

export interface Goal {
  name: string;
  price: number;
  kind: GoalKind;
  bought: IsoDate | null;
}

export interface Session {
  d: IsoDate;
  /** Valor em euros que este treino pôs no mealheiro. */
  v: number;
  note: string;
}

export interface MealheiroState {
  v: 2;
  /** Valor por treino para treinos novos. */
  per: number;
  /** Metas por ordem de enchimento. */
  goals: Goal[];
  sessions: Session[];
}

export interface GoalProgress extends Goal {
  index: number;
  /** Euros já atribuídos a esta meta. */
  alloc: number;
  left: number;
  reached: boolean;
  /** Treinos necessários para esta meta, ao valor atual. */
  need: number;
  /** Treinos que faltam até esta meta ficar paga (contando as anteriores). */
  leftSessions: number;
  /** Data prevista (ms) ou null se ainda não há ritmo. */
  eta: number | null;
}

export interface Summary {
  per: number;
  count: number;
  saved: number;
  total: number;
  left: number;
  leftSessions: number;
  extra: number;
  /** Treinos por dia. */
  rate: number;
  goals: GoalProgress[];
  current: GoalProgress | null;
  ready: GoalProgress | null;
}
