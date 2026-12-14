import { normalize } from './state';
import type { MealheiroState } from './types';

/** Identificador das cópias de segurança em JSON das versões anteriores. */
const APP_ID = 'mealheiro-banda';

/** Lê uma cópia de segurança antiga (JSON), para continuar a poder ser importada. */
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
