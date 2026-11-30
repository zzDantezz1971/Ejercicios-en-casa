/*
 * Cuándo pedir la valoración en Google Play (app Android). La ventana de estrellas la pone Google y él decide si
 * de verdad sale (tiene su propio límite); aquí solo se elige un buen momento y no se pide demasiado:
 * - después de un entrenamiento guardado, a partir del 5.º;
 * - como mucho una vez cada 90 días, y 3 veces en total.
 */

export const REVIEW_MIN_WORKOUTS = 5;
export const REVIEW_EVERY_DAYS = 90;
export const REVIEW_MAX_ASKS = 3;

export function shouldAskReview(workouts: number, asks: readonly string[] | undefined, now = new Date()): boolean {
  if (workouts < REVIEW_MIN_WORKOUTS) return false;
  const list = asks ?? [];
  if (list.length >= REVIEW_MAX_ASKS) return false;
  const last = list.length ? Date.parse(list[list.length - 1]) : NaN;
  if (Number.isFinite(last) && now.getTime() - last < REVIEW_EVERY_DAYS * 864e5) return false;
  return true;
}
