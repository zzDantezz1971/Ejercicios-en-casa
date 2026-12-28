import type { TableTemplate } from '../data/templates';
import { LANG, type Lang } from '../i18n';
import { IS_NATIVE } from '../platform/native';
import { SECTION_IDS, type SectionId } from '../domain/types';
import type { Equip } from '../domain/equipment';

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
/** Una rutina (la principal, sin material, o la de material de la misma semana). */
export interface WeeklyRoutine {
  id: string;
  icon: string;
  nom: Texts;
  desc: Texts;
  routine: TableTemplate['routine'];
  rounds?: TableTemplate['rounds'];
}
export interface WeeklyEntry extends WeeklyRoutine {
  /** Lunes en que empieza (AAAA-MM-DD). */
  desde: string;
  /** Semanas especiales (Navidad, Carnaval…): sale en lugar de «Sin material». */
  tag?: Texts;
  /** La segunda rutina de la semana, con material (las versiones antiguas de la app no la leen). */
  amb?: WeeklyRoutine & { equip: Equip[] };
}
export interface WeeklyFile { rutines: WeeklyEntry[] }

/** Fecha de hoy (hora local) como AAAA-MM-DD. */
export function today(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Un texto en el idioma de la app (el gallego y el euskera, si faltan, en castellano; si no, en catalán). */
export function pick(t: Texts, lang: Lang = LANG): string {
  return t[lang] ?? (lang === 'gl' || lang === 'eu' ? t.es : undefined) ?? t.ca;
}

/** De qué día a qué día va la semana (p. ej. «14–20 de des.»). */
export function weekRange(desde: string, locale: string): string {
  const [y, m, d] = desde.split('-').map(Number);
  const a = new Date(y, m - 1, d), b = new Date(y, m - 1, d + 6);
  const f = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' });
  return f.formatRange(a, b);
}

/** La rutina de esta semana: la última que ya ha empezado. */
export function currentEntry(all: readonly WeeklyEntry[], day = today()): WeeklyEntry | undefined {
  return all.filter((e) => e.desde <= day).sort((a, b) => (a.desde < b.desde ? 1 : -1))[0];
}

/** Como tabla hecha, en el idioma de la app y solo con los ejercicios que existen (por si el archivo es más nuevo que la app). */
export function asTemplate(e: WeeklyRoutine, has: (id: string) => boolean, lang: Lang = LANG): TableTemplate | undefined {
  const routine: TableTemplate['routine'] = {};
  for (const s of SECTION_IDS as readonly SectionId[]) {
    const items = (e.routine[s] ?? []).filter(([id, secs]) => has(id) && secs > 0);
    if (items.length) routine[s] = items;
  }
  if (!Object.keys(routine).length) return undefined;
  return { id: `setmana-${e.id}`, name: pick(e.nom, lang), desc: pick(e.desc, lang), icon: e.icon, routine, rounds: e.rounds };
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
