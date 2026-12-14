import { normalize } from './state';
import type { MealheiroState } from './types';

/** A chave do estado é a mesma das versões anteriores: quem já tem a app instalada mantém os dados. */
export const KEYS = {
  state: 'mealheiro-garmin-v2',
  /** Texto do último ficheiro exportado ou importado, para saber se há alterações por exportar. */
  exported: 'mealheiro-garmin-exported',
  /** Chaves da antiga sincronização com o GitHub, apagadas no arranque. */
  legacy: ['mealheiro-garmin-token', 'mealheiro-garmin-dirty', 'mealheiro-garmin-sha', 'mealheiro-garmin-bk'],
} as const;

type Key = typeof KEYS.state | typeof KEYS.exported;

export function read(key: Key): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Grava (ou apaga com null). Devolve false se o browser recusar. */
export function write(key: Key, value: string | null): boolean {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function loadState(): MealheiroState | null {
  try {
    return normalize(JSON.parse(read(KEYS.state) ?? 'null'));
  } catch {
    return null;
  }
}

export const saveState = (s: MealheiroState): boolean => write(KEYS.state, JSON.stringify(s));

/** O token do GitHub deixou de ser preciso: não fica guardado no dispositivo. */
export function forgetLegacyKeys(): void {
  try {
    KEYS.legacy.forEach((k) => localStorage.removeItem(k));
  } catch {
    /* sem acesso ao armazenamento */
  }
}
