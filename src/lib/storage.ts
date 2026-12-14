import { normalize } from './state';
import type { MealheiroState } from './types';

/** Mesmas chaves da versão anterior: quem já tem a app instalada mantém dados e token. */
export const KEYS = {
  state: 'mealheiro-garmin-v2',
  backup: 'mealheiro-garmin-bk',
  token: 'mealheiro-garmin-token',
  dirty: 'mealheiro-garmin-dirty',
  sha: 'mealheiro-garmin-sha',
} as const;

type Key = (typeof KEYS)[keyof typeof KEYS];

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

export interface BackupInfo {
  at: string;
  n: number;
}

export function loadBackupInfo(): BackupInfo | null {
  try {
    const b = JSON.parse(read(KEYS.backup) ?? 'null') as BackupInfo | null;
    return b && typeof b.n === 'number' ? b : null;
  } catch {
    return null;
  }
}

export const isDirty = (): boolean => read(KEYS.dirty) === '1';
export const setDirty = (on: boolean): boolean => write(KEYS.dirty, on ? '1' : null);
export const getToken = (): string => read(KEYS.token) ?? '';
