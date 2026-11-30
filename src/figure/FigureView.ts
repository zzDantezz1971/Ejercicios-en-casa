import * as THREE from 'three';
import { saveAngle, savedAngle } from './angles';
import { findFit, markZones } from './thumbFit';
import type { ExerciseDef } from '../domain/types';
import { MannequinScene, type Mood, type Palette } from './Mannequin';
import type { Side } from './poses';
import type { SkinData } from './SkinnedFigure';
import { getFigureSkin, getFigureStyle } from './skinAsset';
import { lookKey } from './look';
import { muscleWeights } from './anatomy';
import { EQUIP_INFO } from '../domain/equipment';
import { strokePath } from '../ui/icons';


/** Músculos a marcar en el maniquí anatomía. */
function anatomyFor(ex: ExerciseDef, side: Side): { L: number[]; R: number[] } {
  return muscleWeights(ex.muscles, side);
}

function makeRenderer(canvas: HTMLCanvasElement | OffscreenCanvas, preserve = false): THREE.WebGLRenderer {
  const r = new THREE.WebGLRenderer({ canvas: canvas as HTMLCanvasElement, antialias: true, alpha: true, preserveDrawingBuffer: preserve });
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFSoftShadowMap;
  return r;
}

/** Figura animada en un lienzo. Se puede girar arrastrando el dedo en horizontal. */
export class FigureView {
  private renderer: THREE.WebGLRenderer;
  private scene: MannequinScene;
  private raf = 0;
  private t0 = performance.now();
  private resizeObs: ResizeObserver;
  private drag: { x: number; az: number; moved: boolean } | null = null;
  /** Ejercicio que se ve (para recordar el ángulo elegido). */
  private exId: string;
  private frozenAt: number | null = null;
  private mood: Mood = 'relaxed';

  constructor(private readonly canvas: HTMLCanvasElement, exercise: ExerciseDef, palette?: Palette, private readonly skin: SkinData | undefined = getFigureSkin()) {
    this.renderer = makeRenderer(canvas);
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    this.scene = new MannequinScene(exercise.motion, palette, undefined, skin, skin ? anatomyFor(exercise, undefined) : undefined);
    this.scene.mood = this.mood;
    this.exId = exercise.id;
    this.scene.angleOffset = savedAngle(exercise.id);
    this.resizeObs = new ResizeObserver(() => this.resize());
    this.resizeObs.observe(canvas);
    canvas.addEventListener('pointerdown', this.onDown);
    canvas.addEventListener('pointermove', this.onMove);
    canvas.addEventListener('pointerup', this.onUp);
    canvas.addEventListener('pointercancel', this.onUp);
    this.resize();
    this.renderAt(this.scene.motion.total * 0.4);
    pendingOverlay(canvas, exercise);
    document.addEventListener('visibilitychange', this.onVisible);
  }

  /**
   * Al volver a la app desde otra (la música, por ejemplo), algunos móviles enseñan un momento una mancha blanca
   * donde está el muñeco, hasta que se vuelve a pintar: se oculta el lienzo hasta tener el primer dibujo nuevo.
   */
  private readonly onVisible = (): void => {
    if (document.visibilityState !== 'visible' || !this.canvas.isConnected) return;
    this.canvas.style.transition = 'none';
    this.canvas.style.opacity = '0';
    this.renderAt(this.frozenAt ?? performance.now() - this.t0);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      this.canvas.style.transition = 'opacity .15s';
      this.canvas.style.opacity = '';
    }));
  };

  start(): void {
    if (this.raf) return;
    const loop = (now: number) => {
      this.renderAt(this.frozenAt ?? now - this.t0);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  /** Congela o reanuda el movimiento (por ejemplo, con el entrenamiento en pausa). */
  freeze(frozen: boolean): void {
    const now = performance.now();
    if (frozen && this.frozenAt === null) this.frozenAt = now - this.t0;
    else if (!frozen && this.frozenAt !== null) {
      this.t0 = now - this.frozenAt;
      this.frozenAt = null;
    }
  }

  /** Expresión de la cara del maniquí. */
  setMood(mood: Mood): void {
    this.mood = mood;
    this.scene.mood = mood;
  }

  /** Cambia de ejercicio reutilizando el mismo lienzo 3D. */
  setExercise(exercise: ExerciseDef, side: Side = undefined, palette?: Palette): void {
    this.scene.dispose();
    this.scene = new MannequinScene(exercise.motion, palette, side, this.skin, this.skin ? anatomyFor(exercise, side) : undefined);
    this.scene.mood = this.mood;
    // el ángulo que elegiste para este ejercicio (o el de siempre)
    this.exId = exercise.id;
    this.scene.angleOffset = savedAngle(exercise.id);
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (w && h) this.scene.setAspect(w / h);
    this.restart();
    this.renderAt(this.frozenAt ?? 0);
    pendingOverlay(this.canvas, exercise);
  }

  restart(): void {
    this.t0 = performance.now();
    if (this.frozenAt !== null) this.frozenAt = 0;
  }

  dispose(): void {
    document.removeEventListener('visibilitychange', this.onVisible);
    this.stop();
    this.resizeObs.disconnect();
    this.canvas.removeEventListener('pointerdown', this.onDown);
    this.canvas.removeEventListener('pointermove', this.onMove);
    this.canvas.removeEventListener('pointerup', this.onUp);
    this.canvas.removeEventListener('pointercancel', this.onUp);
    this.scene.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }

  private renderAt(ms: number): void {
    this.scene.update(ms);
    this.renderer.render(this.scene.scene, this.scene.camera);
  }

  /** Encuadre más cerrado (el muñeco ocupa más): para verlo en grande. */
  closeUp(minSpan: number): void {
    this.scene.minSpan = minSpan;
    this.scene.placeCamera();
    if (!this.raf) this.renderAt(this.scene.motion.total * 0.4);
  }

  private resize(): void {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.scene.setAspect(w / h);
    if (!this.raf) this.renderAt(this.scene.motion.total * 0.4);
  }

  private onDown = (e: PointerEvent) => {
    this.drag = { x: e.clientX, az: this.scene.azimuth, moved: false };
    this.canvas.setPointerCapture(e.pointerId);
  };
  private onMove = (e: PointerEvent) => {
    if (!this.drag) return;
    this.scene.azimuth = this.drag.az - (e.clientX - this.drag.x) * 0.5;
    this.drag.moved = true;
    this.scene.placeCamera();
    if (!this.raf) this.renderAt(this.scene.motion.total * 0.4);
  };
  private onUp = () => {
    // al soltar, se recuerda el ángulo para la próxima vez (ficha, entrenamiento y miniatura)
    if (this.drag?.moved) saveAngle(this.exId, this.scene.angleOffset);
    this.drag = null;
  };
}

/**
 * Miniaturas estáticas para las listas: un único renderizador compartido dibuja cada ejercicio
 * una vez y guarda la imagen. Así una lista de 70 fichas no abre 70 contextos 3D.
 */
/** @public (se usa con import() en figure/lazy.ts) */
export class Thumbnails {
  private renderer: THREE.WebGLRenderer | null = null;
  private cache = new Map<string, string>();
  private queue: Array<{ key: string; render: () => string; done: (url: string) => void }> = [];
  private busy = false;

  constructor(private readonly palette?: Palette, private readonly w = 330, private readonly h = 220) {}

  /** Miniatura del ejercicio. */
  get(ex: ExerciseDef): Promise<string> {
    if (ex.pending) return Promise.resolve(pendingThumb(ex));
    const skin = getFigureSkin();
    return this.enqueue(`${skin ? 'a' : 'p'}:${getFigureStyle()}:${document.documentElement.dataset.theme ?? ''}:${lookKey()}:${ex.id}:${savedAngle(ex.id)}`, () => this.draw(ex, skin));
  }

  private enqueue(key: string, render: () => string): Promise<string> {
    const hit = this.cache.get(key);
    if (hit) return Promise.resolve(hit);
    return new Promise((done) => {
      this.queue.push({ key, render, done });
      this.pump();
    });
  }

  private pump(): void {
    if (this.busy || this.queue.length === 0) return;
    this.busy = true;
    requestAnimationFrame(() => {
      const job = this.queue.shift()!;
      let url = this.cache.get(job.key);
      if (!url) {
        url = job.render();
        this.cache.set(job.key, url);
      }
      job.done(url);
      this.busy = false;
      this.pump();
    });
  }

  private ensureRenderer(): THREE.WebGLRenderer {
    if (!this.renderer) {
      const c = document.createElement('canvas');
      this.renderer = makeRenderer(c, true);
      this.renderer.setPixelRatio(1);
      this.renderer.setSize(this.w * 2, this.h * 2, false);
    }
    return this.renderer;
  }

  private draw(ex: ExerciseDef, skin: SkinData | undefined): string {
    const r = this.ensureRenderer();
    const sc = new MannequinScene(ex.motion, this.palette, undefined, skin, skin ? anatomyFor(ex, undefined) : undefined);
    sc.mood = 'relaxed';
    sc.angleOffset = savedAngle(ex.id);
    sc.setAspect(this.w / this.h);
    sc.update(sc.motion.total * 0.45);
    r.render(sc.scene, sc.camera);
    const url = fitAroundMarks(r.domElement, ex.equip?.length ?? 0) ?? r.domElement.toDataURL('image/webp', 0.85);
    sc.dispose();
    return url;
  }
}

/** Si la figura queda debajo de los iconos de la ficha, la recoloca (ver thumbFit). Null si no hace falta. */
function fitAroundMarks(src: HTMLCanvasElement, equipLines: number): string | null {
  const w = 132, h = 88;
  const small = document.createElement('canvas');
  small.width = w; small.height = h;
  const g = small.getContext('2d', { willReadFrequently: true });
  if (!g) return null;
  g.drawImage(src, 0, 0, w, h);
  const px = g.getImageData(0, 0, w, h).data;
  const mask = new Uint8Array(w * h);
  for (let i = 0; i < mask.length; i++) mask[i] = px[i * 4 + 3] > 110 ? 1 : 0; // la sombra del suelo es más transparente
  const fit = findFit(mask, w, h, markZones(equipLines));
  if (!fit) return null;
  const out = document.createElement('canvas');
  out.width = src.width; out.height = src.height;
  const o = out.getContext('2d');
  if (!o) return null;
  const W = src.width, H = src.height;
  o.setTransform(fit.s, 0, 0, fit.s, W / 2 - fit.s * W / 2 + fit.dx * W, H - fit.s * H);
  o.drawImage(src, 0, 0);
  return out.toDataURL('image/webp', 0.85);
}

/** Miniatura de un ejercicio todavía sin animación: el icono de su material (o de fuerza) en gris. */
function pendingThumb(ex: ExerciseDef): string {
  const name = ex.equip?.[0]?.[0] ? EQUIP_INFO[ex.equip[0][0]].icon : ex.section === 'estiramientos' ? 'stretch' : ex.section === 'calentamiento' ? 'flame' : 'bolt';
  const d = strokePath(name) ?? '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 330 220"><g transform="translate(129 72) scale(3)" fill="none" stroke="#8D99AA" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></g></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

/** Recuadro que tapa el lienzo 3D de un ejercicio sin animación. */
function pendingOverlay(canvas: HTMLCanvasElement, ex: ExerciseDef): void {
  const parent = canvas.parentElement;
  if (!parent) return;
  parent.querySelector(':scope > .fig-pending')?.remove();
  if (!ex.pending) return;
  if (getComputedStyle(parent).position === 'static') parent.style.position = 'relative';
  const name = ex.equip?.[0]?.[0] ? EQUIP_INFO[ex.equip[0][0]].icon : 'bolt';
  const box = document.createElement('div');
  box.className = 'fig-pending';
  box.innerHTML = `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${strokePath(name) ?? ''}"/></svg>`;
  const t = document.createElement('strong');
  t.textContent = 'Animación en preparación';
  box.append(t);
  parent.append(box);
}
