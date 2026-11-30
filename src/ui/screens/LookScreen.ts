import { FigureView } from '../../figure/lazy';
import { DEFAULT_LOOK, HAIR_COLORS, lookHair, setLook, SHIRT_COLORS, SHOE_COLORS, SHORTS_COLORS, SKIN_TONES, type Beard, type Body, type Bottom, type Glasses, type Headband, type Hair, type Look, type Top } from '../../figure/look';
import type { ExerciseDef } from '../../domain/types';
import type { App, Screen } from '../App';
import { clear, h, keepScroll } from '../dom';
import { icon } from '../icons';

/** El muñeco de pie, de frente, para ver cómo queda. */
const PREVIEW: ExerciseDef = {
  id: 'preview-look', name: '', section: 'calentamiento', zone: '',
  motion: { v: 'front', az: 18, el: 10, f: [[{ uaL: 98, faL: 95, uaR: 82, faR: 85 }, 1600, 1400], [{ uaL: 100, faL: 96, uaR: 80, faR: 84, hd: -88 }, 1600, 1400]] },
};

/** Personaliza el muñeco: colores de piel y ropa (gratis); gafas, barba y banda (prémium). */
export class LookScreen implements Screen {
  readonly el = h('main', { class: 'screen look-screen' });
  private canvas = h('canvas', { class: 'stage-canvas' });
  private view: FigureView | null = null;
  private body = h('div', { class: 'settings-body' });
  /** El muñeco en grande (al tocarlo), si está abierto. */
  private zoom: { wrap: HTMLElement; view: FigureView } | null = null;

  constructor(private readonly app: App) {
    this.el.append(
      h('header', { class: 'bar sticky' },
        h('button', { class: 'icon-btn', 'aria-label': 'Volver', onclick: () => app.back() }, icon('back')),
        h('h1', { class: 'bar-title' }, 'Personaliza el muñeco')),
      this.stage(),
      this.body);
  }

  /** Escenario del muñeco: arrastrar lo gira; un toque (sin arrastrar) lo abre en grande. */
  private stage(): HTMLElement {
    const el = h('div', { class: 'stage look-stage' }, this.canvas,
      h('span', { class: 'stage-hint left' }, icon('search'), 'Toca para verlo en grande'),
      h('span', { class: 'stage-hint' }, icon('sides'), 'Arrastra para girar'));
    let down: { x: number; y: number; t: number } | null = null;
    el.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: Date.now() }; });
    el.addEventListener('pointerup', (e) => {
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 8 && Date.now() - down.t < 500) this.openZoom();
      down = null;
    });
    return el;
  }

  private openZoom(): void {
    if (this.zoom) return;
    const c = h('canvas', { class: 'stage-canvas' }) as HTMLCanvasElement;
    const wrap = h('div', { class: 'look-zoom', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'El muñeco en grande' },
      c,
      h('button', { class: 'icon-btn look-zoom-close', 'aria-label': 'Cerrar', onclick: () => this.closeZoom() }, icon('close')),
      h('span', { class: 'stage-hint' }, icon('sides'), 'Arrastra para girar'));
    document.body.append(wrap);
    this.view?.stop();
    const view = new FigureView(c, PREVIEW);
    view.closeUp(40);
    view.start();
    this.zoom = { wrap, view };
  }

  private closeZoom(): void {
    if (!this.zoom) return;
    this.zoom.view.dispose();
    this.zoom.wrap.remove();
    this.zoom = null;
    this.view?.start();
  }

  /** Atrás con el muñeco en grande: se cierra (sin salir de la pantalla). */
  onBack(): boolean {
    if (!this.zoom) return false;
    this.closeZoom();
    return true;
  }

  private get look(): Look {
    return { ...DEFAULT_LOOK, ...(this.app.store.settings.look ?? {}) };
  }

  private set(patch: Partial<Look>): void {
    const look = { ...this.look, ...patch };
    this.app.store.saveSettings({ ...this.app.store.settings, look });
    setLook(look, () => this.app.access.premium);
    this.app.haptics.tap();
    this.rebuild();
    this.render();
  }

  /** El muñeco se vuelve a montar con el aspecto nuevo. */
  private rebuild(): void {
    this.view?.dispose();
    const c = h('canvas', { class: 'stage-canvas' }) as HTMLCanvasElement;
    this.canvas.replaceWith(c);
    this.canvas = c;
    this.view = new FigureView(c, PREVIEW);
    this.view.start();
  }

  enter(): void {
    if (!this.view) {
      this.view = new FigureView(this.canvas as HTMLCanvasElement, PREVIEW);
    }
    this.view.start();
    this.render();
  }

  leave(): void {
    this.closeZoom();
    this.view?.stop();
  }

  dispose(): void {
    this.closeZoom();
    this.view?.dispose();
    this.view = null;
  }

  /** Vuelve a pintar las opciones sin mover la pantalla (si no, al vaciarla por un momento salta arriba). */
  private render(): void {
    keepScroll(this.body, () => this.paint());
  }

  private paint(): void {
    const l = this.look, premium = this.app.access.premium;
    const swatches = (title: string, colors: string[], key: 'skin' | 'shirt' | 'shorts' | 'shoe' | 'hairColor', cur: string) =>
      h('div', { class: 'look-row' },
        h('strong', {}, title),
        h('div', { class: 'swatches', role: 'group', 'aria-label': title },
          ...colors.map((c) => {
            const on = cur.toLowerCase() === c.toLowerCase();
            const b = h('button', { class: 'swatch' + (on ? ' on' : ''), 'aria-pressed': String(on), 'aria-label': c, onclick: () => this.set({ [key]: c }) });
            b.style.setProperty('--c', c);
            return b;
          })));
    // opciones prémium: sin prémium se ven, pero al tocarlas lleva a hacerse prémium
    const chips = <K extends 'glasses' | 'beard' | 'hair' | 'top' | 'bottom' | 'body' | 'headband'>(title: string, key: K, opts: Array<[Look[K], string]>) => {
      const cur = premium ? l[key] : DEFAULT_LOOK[key];
      return h('div', { class: 'look-row' },
        h('strong', {}, title),
        h('div', { class: 'chips' + (premium ? '' : ' locked'), role: 'group', 'aria-label': title },
          ...opts.map(([v, label]) => h('button', {
            class: 'chip' + (cur === v ? ' on' : ''), 'aria-pressed': String(cur === v),
            onclick: () => (premium ? this.set({ [key]: v } as Partial<Look>) : this.app.showPremium()),
          }, label))));
    };
    const lock = premium ? null : h('span', { class: 'premium-chip' }, icon('lock'), 'Prémium');
    clear(this.body);
    this.body.append(
      h('section', { class: 'card look-card' },
        h('div', { class: 'card-head' }, h('h2', { 'data-h': '3', }, 'Colores')),
        swatches('Piel', SKIN_TONES, 'skin', l.skin),
        swatches('Pelo, cejas y barba', HAIR_COLORS, 'hairColor', lookHair(l)),
        swatches('Camiseta', SHIRT_COLORS, 'shirt', l.shirt),
        swatches('Pantalón', SHORTS_COLORS, 'shorts', l.shorts),
        swatches('Zapatillas', SHOE_COLORS, 'shoe', l.shoe)),
      h('section', { class: 'card look-card' },
        h('div', { class: 'card-head' }, h('h2', { 'data-h': '3', }, 'Cuerpo y pelo'), lock),
        chips<'body'>('Cuerpo', 'body', [['man', 'Hombre'], ['woman', 'Mujer']] as Array<[Body, string]>),
        chips<'hair'>('Peinado', 'hair', [['none', 'Sin pelo'], ['short', 'Corto'], ['bob', 'Media melena'], ['long', 'Melena'], ['ponytail', 'Coleta'], ['bun', 'Moño']] as Array<[Hair, string]>)),
      h('section', { class: 'card look-card' },
        h('div', { class: 'card-head' }, h('h2', { 'data-h': '3', }, 'Ropa'), lock?.cloneNode(true) ?? null),
        chips<'top'>('Camiseta', 'top', [['tee', 'Manga corta'], ['tank', 'Sin mangas'], ['long', 'Manga larga']] as Array<[Top, string]>),
        chips<'bottom'>('Pantalones', 'bottom', [['shorts', 'Corto'], ['leggings', 'Mallas largas']] as Array<[Bottom, string]>)),
      h('section', { class: 'card look-card' },
        h('div', { class: 'card-head' }, h('h2', { 'data-h': '3', }, 'Complementos'), lock?.cloneNode(true) ?? null),
        chips<'glasses'>('Gafas', 'glasses', [['none', 'Sin gafas'], ['normal', 'Graduadas'], ['sun', 'De sol']] as Array<[Glasses, string]>),
        chips<'beard'>('Barba', 'beard', [['none', 'Sin barba'], ['stubble', 'De unos días'], ['full', 'Poblada']] as Array<[Beard, string]>),
        chips<'headband'>('Banda en la frente', 'headband', [['none', 'Sin banda'], ['sport', 'De deporte'], ['japan', 'Japonesa']] as Array<[Headband, string]>),
        premium ? null : h('button', { class: 'btn primary block', onclick: () => this.app.showPremium() }, icon('star'), 'Hazte prémium')),
      h('button', { class: 'btn ghost block', onclick: () => this.set({ ...DEFAULT_LOOK, hairColor: undefined }) }, 'Volver al muñeco de siempre'),
      // los cambios ya se guardan al momento; el botón da la sensación de aceptar y vuelve atrás
      h('div', { class: 'look-save' },
        h('button', { class: 'btn primary block big', onclick: () => { this.app.haptics.tap(); this.app.back(); } }, icon('check'), 'Guardar')));
  }
}
