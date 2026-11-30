import { mapWeights, muscleLoad } from '../../domain/muscleLoad';
import { addMonths, addWeeks, monthKey, monthStart, monthStats, weekKey, weekStart, weekStats, type MonthStats } from '../../domain/monthSummary';
import { MUSCLES } from '../../figure/anatomy';
import type { App, Screen } from '../App';
import { bodyMaps } from '../components/bodyMaps';
import { muscleLines } from '../components/muscleLines';
import { totalBySection } from '../../domain/stats';
import { SECTION_IDS, SECTION_TITLES, type HistoryEntry } from '../../domain/types';
import { append, clear, h, humanDuration, kg } from '../dom';
import { icon, SECTION_STYLE, type IconName } from '../icons';
import { dateText } from '../../i18n/fmtDate';

/** Resumen de una semana (de lunes a domingo) o de un mes, comparado con el periodo anterior. */
export class MonthScreen implements Screen {
  readonly el = h('main', { class: 'screen month-screen' });
  private body = h('div', { class: 'history-body' });
  private month: Date;
  private week: Date;

  constructor(private readonly app: App, month: Date = monthStart(new Date()), private readonly mode: 'week' | 'month' = 'month', week: Date = weekStart(new Date())) {
    this.month = monthStart(month);
    this.week = weekStart(week);
    this.el.append(
      h('header', { class: 'bar sticky' },
        h('button', { class: 'icon-btn', 'aria-label': 'Volver', onclick: () => app.back() }, icon('back')),
        h('h1', { class: 'bar-title' }, mode === 'week' ? 'Resumen semanal' : 'Resumen del mes')),
      this.body);
    // deslizar a los lados: semana (o mes) anterior / siguiente, como las flechas
    let x0 = 0, y0 = 0, t0 = 0, on = false;
    this.el.addEventListener('touchstart', (ev) => {
      const t = ev.touches[0];
      on = ev.touches.length === 1;
      x0 = t.clientX; y0 = t.clientY; t0 = Date.now();
    }, { passive: true });
    this.el.addEventListener('touchend', (ev) => {
      if (!on) return;
      on = false;
      const t = ev.changedTouches[0];
      const dx = t.clientX - x0, dy = t.clientY - y0;
      if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.6 || Date.now() - t0 > 800) return;
      this.nav?.(dx < 0 ? 1 : -1);
    }, { passive: true });
  }

  /** Ir a la semana (o mes) anterior (-1) o siguiente (1); no se pasa de la actual. */
  private nav?: (d: number) => void;

  enter(): void {
    if (this.mode === 'month') this.app.store.markSummarySeen(monthKey(addMonths(monthStart(new Date()), -1)));
    else this.app.store.markWeekSeen(weekKey(addWeeks(weekStart(new Date()), -1)));
    this.render();
  }

  private stats(m: Date): MonthStats {
    const st = this.app.store;
    const k = (e: Parameters<typeof st.caloriesFor>[0]) => st.caloriesFor(e)?.kcal ?? null;
    return this.mode === 'week' ? weekStats(st.history, st.weights, m, k) : monthStats(st.history, st.weights, m, k);
  }

  private render(): void {
    clear(this.body);
    const W = this.mode === 'week';
    const start = W ? this.week : this.month;
    const prevStart = W ? addWeeks(this.week, -1) : addMonths(this.month, -1);
    const cur = this.stats(start), prev = this.stats(prevStart);
    const isNow = W ? weekKey(this.week) === weekKey(new Date()) : monthKey(this.month) === monthKey(new Date());
    let title: string;
    if (W) {
      const end = addWeeks(this.week, 1);
      end.setDate(end.getDate() - 1);
      const f = (d: Date, o: Intl.DateTimeFormatOptions) => dateText(d, o);
      title = this.week.getMonth() === end.getMonth()
        ? `Del ${this.week.getDate()} al ${f(end, { day: 'numeric', month: 'long' })}`
        : `Del ${f(this.week, { day: 'numeric', month: 'short' })} al ${f(end, { day: 'numeric', month: 'short' })}`;
    } else {
      const t0 = dateText(this.month, { month: 'long', year: 'numeric' });
      title = t0.charAt(0).toUpperCase() + t0.slice(1);
    }
    const go = (d: number) => {
      if (d > 0 && isNow) return;
      if (W) this.week = addWeeks(this.week, d);
      else this.month = addMonths(this.month, d);
      this.render();
      window.scrollTo(0, 0);
    };
    this.nav = go;
    append(this.body,
      h('div', { class: 'card-head month-nav' },
        h('button', { class: 'icon-btn small', 'aria-label': W ? 'Semana anterior' : 'Mes anterior', onclick: () => go(-1) }, icon('back')),
        h('h2', { class: 'cal-title' }, title),
        h('button', { class: 'icon-btn small', 'aria-label': W ? 'Semana siguiente' : 'Mes siguiente', disabled: isNow, onclick: () => go(1) }, icon('chevron'))),
      isNow ? h('p', { class: 'muted small center' }, `${W ? 'Semana' : 'Mes'} en curso: se completa a medida que entrenas.`) : null,
    );
    if (!cur.sessions) {
      this.body.append(h('div', { class: 'empty-state' }, icon('calendar', 'ico big'), h('p', {}, W ? 'No hay entrenamientos en esta semana.' : 'No hay entrenamientos en este mes.')));
      return;
    }
    const prevName = W ? 'la semana anterior' : dateText(addMonths(this.month, -1), { month: 'long' });
    const cmp = (a: number, b: number, unit: (n: number) => string): HTMLElement | null => {
      if (!prev.sessions) return null;
      const d = a - b;
      if (Math.abs(d) < 1e-9) return h('span', { class: 'delta same' }, `igual que ${prevName}`);
      return h('span', { class: 'delta ' + (d > 0 ? 'up' : 'down') }, `${d > 0 ? '↑' : '↓'} ${unit(Math.abs(d))} ${d > 0 ? 'más' : 'menos'} que ${prevName}`);
    };
    const avgHr = (es: HistoryEntry[]): number | null => {
      const withHr = es.filter((e) => (e.heart?.avg ?? 0) > 0);
      const t = withHr.reduce((n, e) => n + Math.max(1, e.durationSec), 0);
      return t ? Math.round(withHr.reduce((n, e) => n + e.heart!.avg * Math.max(1, e.durationSec), 0) / t) : null;
    };
    const curHr = avgHr(cur.entries), prevHr = prev.sessions ? avgHr(prev.entries) : null;
    const tile = (ic: IconName, value: string, label: string, delta: HTMLElement | null) =>
      h('div', { class: 'month-stat' },
        h('div', { class: 'ms-top' }, icon(ic), h('span', { class: 'stat-value' }, value)),
        h('span', { class: 'ms-label' }, label),
        delta);
    this.body.append(
      h('section', { class: 'month-grid' + (prev.sessions ? '' : ' no-prev') },
        tile('calendar', String(cur.days), cur.days === 1 ? 'día entrenado' : 'días entrenados', cmp(cur.days, prev.days, (n) => `${n} ${n === 1 ? 'día' : 'días'}`)),
        tile('clock', humanDuration(cur.seconds), 'en total', cmp(cur.seconds, prev.seconds, (n) => humanDuration(n))),
        tile('flame', cur.kcal != null ? String(cur.kcal) : '—', 'kcal', cur.kcal != null && prev.kcal != null ? cmp(cur.kcal, prev.kcal, (n) => `${n} kcal`) : cur.kcal == null ? h('span', { class: 'ms-hint' }, 'Anota tu peso') : null),
        // pulsaciones medias (solo los entrenamientos hechos con el reloj; ponderadas por su duración)
        tile('heart', curHr != null ? String(curHr) : '—', 'ppm de media',
          curHr != null && prevHr != null ? cmp(curHr, prevHr, (n) => `${n} ppm`) : curHr == null ? h('span', { class: 'ms-hint' }, 'Conecta el reloj') : null),
        // sin el periodo anterior, un solo aviso en vez de repetirlo en cada casilla
        prev.sessions ? null : h('p', { class: 'ms-note' }, W ? 'No hay datos de la semana anterior para comparar.' : 'No hay datos del mes anterior para comparar.')),
    );

    // Tiempo por apartado en este periodo (total: con descansos y cuentas atrás)
    {
      const { bySection, approximate } = totalBySection(cur.entries);
      const max = Math.max(...SECTION_IDS.map((sec) => bySection[sec]));
      if (max > 0) {
        this.body.append(h('section', { class: 'card' },
          h('div', { class: 'card-head' }, h('h2', { 'data-h': '3', }, 'Tiempo por bloque'), approximate ? h('span', { class: 'muted small' }, 'aprox.') : null),
          ...SECTION_IDS.map((sec) => {
            const st = SECTION_STYLE[sec];
            const fill = h('span', { class: 'sb-fill' });
            fill.style.width = `${(bySection[sec] / max) * 100}%`;
            const r = h('div', { class: 'sb-row' },
              h('span', { class: 'sec-dot' }, icon(st.icon)),
              h('span', { class: 'sb-name' }, SECTION_TITLES[sec]),
              h('span', { class: 'sb-bar' }, fill),
              h('span', { class: 'sb-val' }, bySection[sec] ? humanDuration(bySection[sec]) : '—'));
            r.style.setProperty('--sec', st.color);
            return r;
          })));
      }
    }

    // Músculos
    const load = muscleLoad(cur.entries, (id) => this.app.catalog.get(id)?.muscles);
    if (MUSCLES.some((m) => load.work[m] + load.stretch[m] > 0)) {
      const w = mapWeights(load);
      const img = (back: boolean) => {
        const el = h('img', { class: 'mm-img', alt: back ? 'Músculos de espaldas' : 'Músculos de frente' });
        void bodyMaps().bodyMap(w, back).then((u) => { if (u) el.src = u; else el.remove(); });
        return h('figure', { class: 'mm-fig' }, el, h('figcaption', { class: 'muted small' }, back ? 'Detrás' : 'Delante'));
      };
      this.body.append(h('section', { class: 'card muscle-map' },
        h('div', { class: 'card-head' }, h('h2', { 'data-h': '3', }, W ? 'Músculos de la semana' : 'Músculos del mes')),
        h('div', { class: 'mm-figs' }, img(false), img(true)),
        ...muscleLines(load)));
    }

    // Récords de peso
    if (cur.records.length) {
      this.body.append(h('section', { class: 'card' },
        h('div', { class: 'card-head' }, h('h2', { 'data-h': '3', }, 'Récords de peso'), h('span', { class: 'muted small' }, 'por mancuerna')),
        h('ul', { class: 'records' }, ...cur.records.map((r) => h('li', {},
          icon('trophy'), h('span', { class: 'rec-name' }, this.app.catalog.get(r.exerciseId)?.name ?? ''),
          h('span', { class: 'rec-kg' }, r.from != null ? `${kg(r.from)} → ${kg(r.to)}` : kg(r.to)))))));
    }
  }
}
