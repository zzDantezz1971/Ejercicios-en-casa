import { LANG } from '../../i18n';
import { APP_BUILD, applyUpdate, BUILD_TIME, PREV_BUILD, previousBuild } from '../../services/Updates';
import { IS_NATIVE } from '../../platform/native';
import { h } from '../dom';
import { dateText } from '../../i18n/fmtDate';

export interface Entry { fecha: string; es: string[]; ca: string[]; en: string[]; gl?: string[]; eu?: string[] }

/** Lee las novedades de la versión nueva (siempre del servidor, nunca de la copia guardada). En la web, solo las que
 *  son de verdad nuevas: si no hay ninguna (una versión sin cambios que se vean), queda vacía. */
export async function loadNews(from?: string): Promise<string[]> {
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}novedades.json?t=${Date.now()}`, { cache: 'no-store' });
    const all = (await res.json()) as Entry[];
    // web: lo que trae la versión nueva (o, si ya se ha actualizado sola, lo que ha llegado desde `from`);
    // app Android: lo que ha llegado desde la versión anterior
    const fresh = from ? all.filter((e) => e.fecha > from && e.fecha <= BUILD_TIME)
      : IS_NATIVE ? all.filter((e) => !!previousBuild && e.fecha > previousBuild && e.fecha <= BUILD_TIME) : all.filter((e) => e.fecha > BUILD_TIME);
    // app Android sin fecha anterior: la última novedad, para no enseñar el cuadro vacío
    return (fresh.length || !IS_NATIVE ? fresh : all.slice(0, 1)).flatMap((e) => e[LANG] ?? e.es);
  } catch {
    return [];
  }
}

/** Antes de actualizar: qué ha cambiado, y botones para actualizar ahora o más tarde. */
export async function showUpdateDialog(from?: string): Promise<void> {
  const news = await loadNews(from);
  // ya actualizada sola y sin novedades nuevas: no hay nada que enseñar (antes salía otra vez la última, ya vista)
  if (from && !news.length) return;
  const wrap = h('div', { class: 'dialog-wrap', onclick: (e: Event) => e.target === wrap && wrap.remove() },
    h('div', { class: 'dialog update-dialog', role: 'dialog', 'aria-modal': 'true' },
      h('h2', { 'data-h': '3', }, 'Novedades'),
      news.length ? h('ul', { class: 'news-list' }, ...news.map((t) => h('li', {}, t))) : h('p', { class: 'muted' }, 'Mejoras y arreglos.'),
      // ya actualizada (app Android, o la web que se ha actualizado sola al abrirla): solo «Cerrar»
      IS_NATIVE || from
        ? h('div', { class: 'dialog-actions' }, h('button', { class: 'btn primary', onclick: () => wrap.remove() }, 'Cerrar'))
        : h('div', { class: 'dialog-actions' },
          h('button', { class: 'btn ghost', onclick: () => wrap.remove() }, 'Más tarde'),
          h('button', { class: 'btn primary', onclick: () => void applyUpdate() }, 'Actualizar ahora'))));
  // las novedades vienen ya en el idioma elegido
  wrap.querySelector('.news-list')?.setAttribute('data-no-tr', '');
  document.body.append(wrap);
}

/**
 * Novedades de las entradas elegidas (fecha y lista). App Android: lo que entró desde la compilación anterior hasta
 * esta; web (o sin fecha anterior): las últimas entradas hasta esta versión.
 */
export function versionEntries(all: readonly Entry[], built = BUILD_TIME, prev = PREV_BUILD): Entry[] {
  const upTo = all.filter((e) => e.fecha <= built);
  const mine = prev ? upTo.filter((e) => e.fecha > prev) : [];
  return mine.length ? mine : upTo.slice(0, 5);
}

/** Configuración › Versión de la app: qué hay en esta versión. */
export async function showVersionNews(): Promise<void> {
  let entries: Entry[] = [];
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}novedades.json?t=${Date.now()}`, { cache: 'no-store' });
    entries = versionEntries((await res.json()) as Entry[]);
  } catch {
    /* sin novedades */
  }
  const day = (iso: string) => dateText(new Date(iso), { day: 'numeric', month: 'long' });
  const days = [...new Set(entries.map((e) => day(e.fecha)))];
  const wrap = h('div', { class: 'dialog-wrap', onclick: (e: Event) => e.target === wrap && wrap.remove() },
    h('div', { class: 'dialog update-dialog', role: 'dialog', 'aria-modal': 'true' },
      APP_BUILD ? h('h2', { 'data-h': '3', }, `Novedades de la versión ${APP_BUILD}`) : h('h2', { 'data-h': '3', }, 'Últimas novedades'),
      entries.length
        ? h('div', { class: 'news-days', 'data-no-tr': '' }, ...days.map((d) => h('div', { class: 'news-day' },
          h('p', { class: 'muted small news-date' }, d),
          h('ul', { class: 'news-list' }, ...entries.filter((e) => day(e.fecha) === d).flatMap((e) => e[LANG] ?? e.es).map((t) => h('li', {}, t))))))
        : h('p', { class: 'muted' }, 'Mejoras y arreglos.'),
      h('div', { class: 'dialog-actions' }, h('button', { class: 'btn primary', onclick: () => wrap.remove() }, 'Cerrar'))));
  document.body.append(wrap);
}
