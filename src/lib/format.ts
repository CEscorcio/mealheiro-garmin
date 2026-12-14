import type { IsoDate } from './types';

const DAY_MS = 864e5;
export { DAY_MS };

export const round2 = (v: number): number => Math.round(v * 100) / 100;

export function eur(v: number): string {
  return (
    v.toLocaleString('pt-PT', {
      minimumFractionDigits: v % 1 ? 2 : 0,
      maximumFractionDigits: 2,
    }) + ' €'
  );
}

const pad = (n: number): string => String(n).padStart(2, '0');

/** Hoje no fuso local, como AAAA-MM-DD. */
export function today(now: Date = new Date()): IsoDate {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export const isIsoDate = (x: unknown): x is IsoDate =>
  typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x);

/** Interpreta AAAA-MM-DD como meia-noite local (não UTC). */
export const parseDay = (d: IsoDate): Date => new Date(`${d}T00:00:00`);

export const shortDate = (d: IsoDate): string =>
  parseDay(d).toLocaleDateString('pt-PT', { weekday: 'short', day: 'numeric', month: 'short' });

export const longDate = (ms: number): string =>
  new Date(ms).toLocaleDateString('pt-PT', { day: 'numeric', month: 'long' });

export const timeNow = (): string =>
  new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
