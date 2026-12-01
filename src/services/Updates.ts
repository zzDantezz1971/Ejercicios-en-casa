import { registerSW } from 'virtual:pwa-register';
import { IS_NATIVE } from '../platform/native';

/* Actualizaciones de la app: busca versiones nuevas al abrirla, al volver a ella y cada 30 min,
   y avisa para aplicarlas con un toque. */
let registration: ServiceWorkerRegistration | undefined;
let ready = false;
/** Cuándo se ha abierto la app (para aplicar sola una versión nueva que llega justo al abrirla). */
const OPENED = Date.now();
/** Versión desde la que se ha actualizado sola (para enseñar después sus novedades). */
const FROM_KEY = 'ejercicios-en-casa-actualitzat-des-de';
const listeners = new Set<() => void>();

export const BUILD_TIME: string = typeof __BUILD_TIME__ !== 'undefined' ? __BUILD_TIME__ : new Date().toISOString();
/** App Android: número y nombre de esta versión, y fecha de la anterior (vacíos en la web). */
export const APP_BUILD: string = typeof __APP_BUILD__ !== 'undefined' ? __APP_BUILD__ : '';
export const APP_VERSION: string = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '';
export const PREV_BUILD: string = typeof __PREV_BUILD__ !== 'undefined' ? __PREV_BUILD__ : '';

export function initUpdates(): void {
  // en la app Android las versiones nuevas llegan por Google Play
  if (IS_NATIVE || !('serviceWorker' in navigator)) return;
  registerSW({
    immediate: true,
    onNeedRefresh() {
      ready = true;
      // recién abierta (o recargada) y sin entrenar: se aplica sola, sin esperar a que se toque el aviso;
      // al volver a abrirse se enseñan las novedades
      if (Date.now() - OPENED < 30_000 && !document.querySelector('.screen.workout')) {
        try { localStorage.setItem(FROM_KEY, BUILD_TIME); } catch { /* sin almacenamiento: no se enseñarán */ }
        void applyUpdate();
        return;
      }
      listeners.forEach((f) => f());
    },
    onRegisteredSW(_url, reg) {
      registration = reg;
      setInterval(() => void reg?.update(), 30 * 60 * 1000);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') void reg?.update();
      });
    },
  });
}

/** Si la app se acaba de actualizar sola: la versión que había antes (y se olvida). */
export function updatedFrom(): string | null {
  try {
    const from = localStorage.getItem(FROM_KEY);
    localStorage.removeItem(FROM_KEY);
    return from && from !== BUILD_TIME ? from : null;
  } catch {
    return null;
  }
}

/** Hay una versión nueva descargada y lista para usar. */
export function updateReady(): boolean {
  return ready;
}

export function onUpdateReady(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Aplica la versión nueva (la app se recarga). La versión que espera se activa y, en cuanto toma el control, se
 *  recarga; si no avisa (pasaba con la segunda versión nueva sin cerrar la app), se recarga igualmente a los 3 s. */
export async function applyUpdate(): Promise<void> {
  let reloading = false;
  const reload = () => { if (!reloading) { reloading = true; location.reload(); } };
  try {
    const reg = registration ?? (await navigator.serviceWorker?.getRegistration());
    const waiting = reg?.waiting;
    if (!waiting) return reload();
    navigator.serviceWorker.addEventListener('controllerchange', reload, { once: true });
    waiting.postMessage({ type: 'SKIP_WAITING' });
    setTimeout(reload, 3000);
  } catch {
    reload();
  }
}

/** Busca una versión nueva ahora. Devuelve true si la hay. */
export async function checkForUpdate(): Promise<boolean> {
  if (ready) return true;
  try {
    await registration?.update();
  } catch {
    return false;
  }
  // la descarga tarda unos segundos: se espera un poco a que avise
  for (let i = 0; i < 16 && !ready; i++) await new Promise((r) => setTimeout(r, 500));
  return ready;
}

/** App Android: la última versión de la que ya se enseñaron las novedades. */
const SEEN_KEY = 'ejercicios-en-casa-version-vista';

/** App Android: true la primera vez que se abre una versión nueva instalada desde Google Play (no en la primera instalación). */
export function firstRunOfNewVersion(): boolean {
  if (!IS_NATIVE) return false;
  try {
    const seen = localStorage.getItem(SEEN_KEY);
    localStorage.setItem(SEEN_KEY, BUILD_TIME);
    previousBuild = seen;
    return !!seen && seen !== BUILD_TIME;
  } catch {
    return false;
  }
}

/** Fecha de la versión anterior (para enseñar solo las novedades posteriores). */
export let previousBuild: string | null = null;
