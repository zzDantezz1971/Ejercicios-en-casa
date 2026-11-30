/* Valoración de Kasa Fit en Google Play (solo en la app Android instalada desde Google Play). */
import { InAppReview } from '@capacitor-community/in-app-review';
import { IS_NATIVE } from '../platform/native';
import { shouldAskReview } from '../domain/review';
import type { App } from '../ui/App';

export const PLAY_URL = 'https://play.google.com/store/apps/details?id=cat.exercicisacasa.app';

/** Después de un entrenamiento: si toca, sale la ventana de estrellas de Google (sin salir de la app). */
export function maybeAskReview(app: App): void {
  if (!IS_NATIVE) return;
  const s = app.store.settings;
  if (!shouldAskReview(app.store.history.length, s.reviewAsks)) return;
  app.store.saveSettings({ ...s, reviewAsks: [...(s.reviewAsks ?? []), new Date().toISOString()] });
  InAppReview.requestReview().catch(() => { /* sin Google Play o Google decide no enseñarla */ });
}
