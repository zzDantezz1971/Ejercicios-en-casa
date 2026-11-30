import type { HistoryEntry } from '../domain/types';
import { LANG } from '../i18n';

/** "2026-11-03" en hora local. */
export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Lunes de la semana de `d`. */
export function startOfWeek(d: Date): Date {
  const s = startOfDay(d);
  const dow = (s.getDay() + 6) % 7; // lunes = 0
  return new Date(s.getFullYear(), s.getMonth(), s.getDate() - dow);
}

export function addDays(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

/** Días (clave local) en los que se entrenó. */
export function trainedDays(history: readonly HistoryEntry[]): Set<string> {
  return new Set(history.map((e) => dayKey(new Date(e.date))));
}

/** Días seguidos entrenando hasta hoy (si hoy aún no, cuenta hasta ayer). */
export function streak(history: readonly HistoryEntry[], now = new Date()): number {
  const days = trainedDays(history);
  let d = startOfDay(now);
  if (!days.has(dayKey(d))) d = addDays(d, -1);
  let n = 0;
  while (days.has(dayKey(d))) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

export function greeting(now = new Date(), name?: string): string {
  const h = now.getHours();
  const g = h < 6 ? 'Buenas noches' : h < 14 ? 'Buenos días' : h < 21 ? 'Buenas tardes' : 'Buenas noches';
  return name ? `${g}, ${name}` : g;
}

export const WEEKDAY_LETTERS = {
  es: ['L', 'M', 'X', 'J', 'V', 'S', 'D'],
  ca: ['Dl', 'Dt', 'Dc', 'Dj', 'Dv', 'Ds', 'Dg'],
  en: ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
  gl: ['L', 'M', 'Mé', 'X', 'V', 'S', 'D'],
  eu: ['Al', 'Ar', 'Az', 'Og', 'Or', 'Lr', 'Ig'],
}[LANG];
