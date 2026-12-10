import type { TableTemplate } from '../data/templates';
import { LANG, type Lang } from '../i18n';
import { IS_NATIVE } from '../platform/native';
import { SECTION_IDS, type SectionId } from '../domain/types';

/*
 * «Rutina de la setmana» (Taules fetes, Prémium): una tabla que cambia cada semana y se anuncia en Instagram.
 * Se lee de public/rutina-setmana.json en la web (también desde la app Android, que no tiene que actualizarse para
 * recibir rutinas nuevas). El archivo lleva las de varias semanas: se enseña la última que ya ha empezado.
 * Sin conexión, la última que se leyó.
 */

/** La web publicada (la app Android lee de aquí; la web, de su propia carpeta). */
const WEB = 'https://zzdantezz1971.github.io/Ejercicios-en-casa/';
const KEY = 'kasa-rutina-setmana';

export type Texts = Partial<Record<Lang, string>> & { ca: string };
export interface WeeklyEntry {
  id: string;
  /** Lunes en que empieza (AAAA-MM-DD). */
  desde: string;
  icon: string;
  nom: Texts;
  desc: Texts;
  routine: TableTemplate['routine'];
  rounds?: TableTemplate['rounds'];
}
export interface WeeklyFile { rutines: WeeklyEntry[] }

/** Fecha de hoy (hora local) como AAAA-MM-DD. */
export function today(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** La rutina de esta semana: la última que ya ha empezado. */
export function currentEntry(all: readonly WeeklyEntry[], day = today()): WeeklyEntry | undefined {
  return all.filter((e) => e.desde <= day).sort((a, b) => (a.desde < b.desde ? 1 : -1))[0];
}

/** Como tabla hecha, en el idioma de la app y solo con los ejercicios que existen (por si el archivo es más nuevo que la app). */
export function asTemplate(e: WeeklyEntry, has: (id: string) => boolean, lang: Lang = LANG): TableTemplate | undefined {
  const routine: TableTemplate['routine'] = {};
  for (const s of SECTION_IDS as readonly SectionId[]) {
    const items = (e.routine[s] ?? []).filter(([id, secs]) => has(id) && secs > 0);
    if (items.length) routine[s] = items;
  }
  if (!Object.keys(routine).length) return undefined;
  const pick = (t: Texts) => t[lang] ?? (lang === 'gl' ? t.es : undefined) ?? t.ca;
  return { id: `setmana-${e.id}`, name: pick(e.nom), desc: pick(e.desc), icon: e.icon, routine, rounds: e.rounds };
}

function remember(entry: WeeklyEntry): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(entry));
  } catch {
    /* sin almacenamiento: no pasa nada */
  }
}

function remembered(): WeeklyEntry | undefined {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as WeeklyEntry) : undefined;
  } catch {
    return undefined;
  }
}

/** Lee la rutina de esta semana (del servidor; si no hay conexión, la última leída). */
export async function loadWeekly(): Promise<WeeklyEntry | undefined> {
  try {
    const base = IS_NATIVE ? WEB : import.meta.env.BASE_URL;
    const res = await fetch(`${base}rutina-setmana.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(String(res.status));
    const entry = currentEntry(((await res.json()) as WeeklyFile).rutines ?? []);
    if (entry) remember(entry);
    return entry;
  } catch {
    return remembered();
  }
}
