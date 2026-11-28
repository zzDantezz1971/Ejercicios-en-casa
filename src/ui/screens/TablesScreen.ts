import { tr } from '../../i18n';
import { WorkoutPlan } from '../../domain/WorkoutPlan';
import { SECTION_IDS, sectionOrder, SECTION_TITLES, type SavedRoutine } from '../../domain/types';
import type { App, Screen } from '../App';
import { actionSheet, clear, confirmDialog, h, plural, promptDialog } from '../dom';
import { icon, SECTION_STYLE } from '../icons';
import { formatDate } from './HomeScreen';
import { editTable } from './TableEditScreen';
import { convertToFree } from './FreeTableScreen';
import { openNewTable } from './MakerScreens';
import { newPlan, planTableCard, planTitle } from './PlanScreens';
import { planText } from '../planText';
import { sortableList } from '../components/sortable';

/** Clave de la tarjeta de los planes en la lista de grupos abiertos. */
const PLANS_KEY = '__plans';

/** Mis tablas: lista de tablas guardadas con nombre. */
export class TablesScreen implements Screen {
  readonly el = h('main', { class: 'screen tables' });
  readonly tab = 'tablas' as const;
  private body = h('div', { class: 'tables-body' });

  constructor(private readonly app: App) {
    this.el.append(
      // título en una línea y, debajo, los dos botones para crear (grupo y tabla)
      h('header', { class: 'page-head tables-head' },
        h('h1', {}, 'Mis tablas'),
        h('div', { class: 'tables-head-btns' },
          h('button', { class: 'btn primary small', 'aria-label': 'Crear un grupo', onclick: () => void this.newGroup() }, icon('plus'), 'Grupo'),
          h('button', { class: 'btn primary small', 'aria-label': 'Nueva tabla', onclick: () => this.create() }, icon('plus'), 'Tabla'))),
      this.body,
    );
  }

  enter(): void {
    // al entrar, todos los grupos plegados
    TablesScreen.open.clear();
    this.render();
  }

  private render(): void {
    const { store } = this.app;
    clear(this.body);
    // planes de la semana: una sola tarjeta arriba con el plan en uso (sus tablas de cada día no salen sueltas);
    // si hay más de un plan, al tocarla se ve la lista para elegir
    const plan = store.plan && this.app.access.premium ? store.plan : undefined;
    const planIds = new Set(plan ? store.plans.flatMap((p) => p.days.map((d) => d.routineId)) : []);
    if (plan) {
      // una sola entrada «Plan(es) de la semana»; dentro, la lista de planes para elegir o crear otro
      const n = store.plans.length;
      const inUse = planIds.has(store.active.id);
      // como un grupo: al tocarla se despliega y se ven los planes (con las mismas tarjetas que las tablas)
      const isOpen = TablesScreen.open.has(PLANS_KEY);
      const toggle = () => {
        if (isOpen) TablesScreen.open.delete(PLANS_KEY); else TablesScreen.open.add(PLANS_KEY);
        this.render();
      };
      const more = async () => {
        const choice = await actionSheet(tr(n > 1 ? 'Planes de la semana' : 'Plan de la semana'), [{ id: 'new', label: 'Nuevo plan' }]);
        if (choice === 'new') newPlan(this.app);
      };
      this.body.append(h('section', { class: 'card group-card plan-group' + (isOpen ? ' open' : '') + (inUse ? ' active' : '') },
        h('div', { class: 'group-head' },
          h('button', { class: 'group-main', 'aria-expanded': String(isOpen), onclick: toggle },
            h('span', { class: 'group-icon' }, icon('calendar')),
            h('span', { class: 'group-text' }, h('strong', {}, n > 1 ? 'Planes de la semana' : 'Plan de la semana'),
              h('span', { class: 'muted small' }, plural(n, 'plan', 'planes'), ' · ', inUse ? h('span', { class: 'group-inuse' }, 'En uso') : tr('Último usado'), ': ', h('span', { 'data-no-tr': '' }, planTitle(plan)))),
            icon('chevron', 'ico chev group-chev')),
          h('button', { class: 'more-btn', 'aria-label': tr('Más opciones'), onclick: () => void more() }, icon('more'))),
        isOpen ? h('div', { class: 'group-body' },
          ...store.plans.map((p) => planTableCard(this.app, p, { after: () => this.render() })),
          h('button', { class: 'maker-add', onclick: () => newPlan(this.app) }, icon('plus'), 'Nuevo plan de la semana')) : ''));
    }
    // sin ninguna tabla con ejercicios (al empezar o si se ha borrado todo): aviso y a Inicio para crearla
    const only = store.routines.length === 1 ? store.routines[0] : undefined;
    if (!plan && !store.groups.length && only && WorkoutPlan.forTable(only, this.app.catalog, store.settings).isEmpty) {
      this.body.append(h('section', { class: 'card tables-empty' },
        h('span', { class: 'tables-empty-icon' }, icon('tables')),
        h('h2', {}, 'Todavía no tienes ninguna tabla'),
        h('p', { class: 'muted' }, 'Ve a Inicio para crear tu primera tabla.'),
        h('button', { class: 'btn primary block', onclick: () => this.app.openTab('inicio') }, icon('home'), 'Ir a Inicio')));
      return;
    }
    // grupos (plegados; al tocarlos se ven sus tablas) y después las tablas que no están en ningún grupo
    // grupos y tablas sueltas, en el orden elegido (se pueden subir y bajar con el asa)
    const loose = store.routines.filter((t) => !planIds.has(t.id));
    const top = store.inTableOrder<{ id: string; el: () => HTMLElement; label: string }>([
      ...store.groups.map((g) => ({ id: g.id, label: g.name, el: () => this.groupCard(g.id, g.name, store.inTableOrder(loose.filter((t) => t.group === g.id))) })),
      ...loose.filter((t) => !t.group || !store.groups.some((g) => g.id === t.group)).map((t) => ({ id: t.id, label: t.name, el: () => this.card(t, t.id === store.active.id) })),
    ]);
    this.body.append(this.sortable(top));
  }

  /** Grupos abiertos (mientras estás en la pantalla; al volver a entrar, todos plegados). */
  private static open = new Set<string>();

  private groupCard(id: string, name: string, tables: SavedRoutine[]): HTMLElement {
    const open = TablesScreen.open.has(id);
    const inUse = tables.some((t) => t.id === this.app.store.active.id);
    const toggle = () => {
      if (open) TablesScreen.open.delete(id); else TablesScreen.open.add(id);
      this.render();
    };
    return h('section', { class: 'card group-card' + (open ? ' open' : '') + (inUse ? ' active' : '') },
      h('div', { class: 'group-head' },
        h('button', { class: 'group-main', 'aria-expanded': String(open), onclick: toggle },
          h('span', { class: 'group-icon' }, icon('folder')),
          h('span', { class: 'group-text' }, h('strong', {}, name),
            h('span', { class: 'muted small' }, tables.length ? plural(tables.length, 'tabla', 'tablas') : 'Sin tablas', inUse ? ' · ' : '', inUse ? h('span', { class: 'group-inuse' }, 'En uso') : '')),
          icon('chevron', 'ico chev group-chev')),
        h('button', { class: 'more-btn', 'aria-label': `Más opciones de ${name}`, onclick: () => void this.groupMore(id, name) }, icon('more'))),
      open ? h('div', { class: 'group-body' },
        ...(tables.length ? [this.sortable(tables.map((t) => ({ id: t.id, label: t.name, el: () => this.card(t, t.id === this.app.store.active.id) })))]
          : [h('p', { class: 'muted small' }, 'Para meter una tabla aquí, toca sus tres puntos y «Mover a un grupo».')])) : '');
  }

  /** Lista que se puede ordenar arrastrando por el asa (grupos y tablas, o las tablas de un grupo). */
  private sortable(items: Array<{ id: string; label: string; el: () => HTMLElement }>): HTMLElement {
    if (items.length < 2) return h('div', { class: 'tables-list' }, ...items.map((x) => x.el()));
    return sortableList(items.map((x) => ({ content: x.el(), label: x.label })), (from, to) => {
      const ids = items.map((x) => x.id);
      const [m] = ids.splice(from, 1);
      ids.splice(to, 0, m);
      this.app.store.setTableOrder(ids);
      this.render();
    }, { arrows: false, handleFirst: true });
  }

  private async newGroup(): Promise<string | null> {
    const name = await promptDialog('Nombre del grupo', '', 'Crear');
    if (!name) return null;
    const id = this.app.store.createGroup(name);
    TablesScreen.open.add(id);
    this.render();
    return id;
  }

  private async groupMore(id: string, name: string): Promise<void> {
    const choice = await actionSheet(name, [
      { id: 'rename', label: 'Cambiar nombre' },
      { id: 'delete', label: 'Borrar el grupo', danger: true },
    ]);
    if (choice === 'rename') {
      const n = await promptDialog('Nuevo nombre', name, 'Guardar');
      if (n) this.app.store.renameGroup(id, n);
    } else if (choice === 'delete') {
      const n = this.app.store.routines.filter((t) => t.group === id).length;
      const r = await deleteGroupDialog(name, n);
      if (!r.ok) return this.render();
      // con «Borrar las tablas también»: se avisa otra vez antes (no se puede deshacer)
      if (r.withTables && n && !(await confirmDialog(`Se borrarán el grupo "${name}" y ${plural(n, 'tabla', 'tablas')} que tiene. No se puede deshacer.`, 'Borrar todo', 'Cancelar', true))) return this.render();
      this.app.store.deleteGroup(id, r.withTables);
    }
    this.render();
  }

  /** Mover una tabla a un grupo (o sacarla del suyo). */
  private async moveTo(t: SavedRoutine): Promise<void> {
    const { store } = this.app;
    const opts: Array<{ id: string; label: string }> = store.groups.filter((g) => g.id !== t.group).map((g) => ({ id: g.id, label: g.name }));
    opts.push({ id: '__new', label: '+ Nuevo grupo' });
    const choice = await actionSheet('Mover a un grupo', opts);
    if (!choice) return;
    if (choice === '__new') {
      const id = await this.newGroup();
      if (id) store.moveToGroup(t.id, id);
    } else {
      store.moveToGroup(t.id, choice);
      TablesScreen.open.add(choice);
    }
    this.render();
  }

  private card(t: SavedRoutine, active: boolean): HTMLElement {
    const plan = WorkoutPlan.forTable(t, this.app.catalog, this.app.store.settings);
    const total = Math.max(1, SECTION_IDS.reduce((n, s) => n + t.routine[s].length, 0));
    const order = sectionOrder(t.order);
    const mix = h('div', { class: 'mix' }, ...order.filter((s) => t.routine[s].length).map((s) => {
      const seg = h('span', { title: `${SECTION_TITLES[s]}: ${t.routine[s].length}` });
      seg.style.flex = String(t.routine[s].length / total);
      seg.style.background = SECTION_STYLE[s].color;
      return seg;
    }));
    const pills = order.filter((s) => t.routine[s].length).map((s) => {
      const p = h('span', { class: 'sec-pill' }, icon(SECTION_STYLE[s].icon), String(t.routine[s].length));
      p.style.setProperty('--sec', SECTION_STYLE[s].color);
      p.title = SECTION_TITLES[s];
      return p;
    });
    return h('article', { class: 'card table-card' + (active ? ' active' : '') },
      h('div', { class: 'table-head' }, h('h2', {}, t.name), active ? h('span', { class: 'active-pill' }, 'En uso') : null),
      h('div', { class: 'table-meta' },
        h('span', { class: 'meta-line' }, icon('clock'), planText(plan),
          t.free ? h('span', { class: 'free-pill' }, 'Libre') : null),
        pills.length ? h('span', { class: 'pills' }, ...pills) : null,
        h('span', { class: 'meta-line' }, icon('calendar'), t.lastUsed ? `Última vez: ${formatDate(t.lastUsed)}` : 'Aún no la has usado')),
      pills.length ? mix : null,
      h('div', { class: 'table-actions' },
        h('button', { class: 'btn small ' + (active ? 'ghost' : 'primary'), disabled: active, onclick: () => this.use(t) }, active ? icon('check') : icon('play'), active ? 'En uso' : 'Usar'),
        h('button', { class: 'btn small ghost', onclick: () => this.edit(t) }, icon('edit'), 'Editar'),
        h('button', { class: 'more-btn', 'aria-label': `Más opciones de ${t.name}`, onclick: () => void this.more(t) }, icon('more'))),
    );
  }

  private use(t: SavedRoutine): void {
    this.app.store.setActive(t.id);
    this.app.haptics.tap();
    this.app.openTab('inicio');
  }

  private edit(t: SavedRoutine): void {
    this.app.store.setActive(t.id);
    editTable(this.app, t.id);
  }

  /** Nueva tabla: con el asistente, una tabla hecha o vacía. */
  private create(): void {
    openNewTable(this.app);
  }

  private async more(t: SavedRoutine): Promise<void> {
    const choice = await actionSheet(t.name, [
      { id: 'rename', label: 'Cambiar nombre' },
      { id: 'move', label: t.group ? 'Mover a otro grupo' : 'Mover a un grupo' },
      ...(t.group ? [{ id: 'out', label: 'Sacar del grupo' }] : []),
      { id: 'duplicate', label: 'Duplicar' },
      // una tabla por bloques se puede pasar a libre (las de un plan, no)
      ...(!t.free && !this.app.store.isPlanRoutine(t.id) ? [{ id: 'free', label: 'Pasar a tabla libre' }] : []),
      { id: 'delete', label: 'Borrar', danger: true },
    ]);
    const { store } = this.app;
    if (choice === 'free') { if (await convertToFree(this.app, t.id)) editTable(this.app, t.id); else this.render(); return; }
    if (choice === 'rename') {
      const name = await promptDialog('Nuevo nombre', t.name, 'Guardar');
      if (name) store.renameRoutine(t.id, name);
    } else if (choice === 'out') {
      store.moveToGroup(t.id, null);
    } else if (choice === 'move') {
      await this.moveTo(t);
      return;
    } else if (choice === 'duplicate') {
      // versión gratis: una sola tabla
      if (!this.app.access.premium) { this.app.showPremium(); return; }
      store.duplicateRoutine(t.id);
    } else if (choice === 'delete') {
      const last = store.routines.length === 1;
      const ok = await confirmDialog(
        last ? `¿Borrar "${t.name}"? Es tu única tabla: quedará una tabla vacía.` : `¿Borrar la tabla "${t.name}"? No se puede deshacer.`,
        'Borrar',
      );
      if (ok) store.deleteRoutine(t.id);
    }
    this.render();
  }
}

/** Borrar un grupo: casilla «Borrar las tablas también» (sin marcar); si no, sus tablas vuelven a la lista. */
function deleteGroupDialog(name: string, n: number): Promise<{ ok: boolean; withTables: boolean }> {
  return new Promise((resolve) => {
    const box = h('input', { type: 'checkbox', id: 'grp-del-tables' }) as HTMLInputElement;
    const close = (ok: boolean) => { wrap.remove(); resolve({ ok, withTables: ok && box.checked }); };
    const wrap = h('div', { class: 'dialog-wrap', onclick: (e: Event) => e.target === wrap && close(false) },
      h('div', { class: 'dialog grp-del', role: 'dialog', 'aria-modal': 'true' },
        h('p', { class: 'dialog-title' }, `¿Borrar el grupo "${name}"?`),
        h('p', { class: 'muted' }, 'Si no marcas la casilla, sus tablas no se borran: vuelven a la lista.'),
        n ? h('label', { class: 'rm-stop', for: 'grp-del-tables' }, box, h('span', {}, 'Borrar las tablas también')) : '',
        h('div', { class: 'dialog-actions' },
          h('button', { class: 'btn ghost', onclick: () => close(false) }, 'Cancelar'),
          h('button', { class: 'btn danger', onclick: () => close(true) }, 'Borrar'))));
    document.body.append(wrap);
  });
}
