import type { ExT } from '../../i18n/ex1';
import type { ExtraEx } from './types';
import { LIBRE_A } from './libreA';
import { GROUPS_B, LIBRE_B } from './libreB';
import { MANCUERNAS } from './mancuernas';
import { PESA_BARRA } from './pesaBarra';
import { BANDAS_STEP } from './bandasStep';
import { OTROS } from './otros';
import { NEW_GROUP, NUEVOS } from './nuevos';
import { PILATES } from './pilates';
import { FUERZA2 } from './fuerza2';

/* Ejercicios nuevos por material (todavía sin animación). */
export const EXTRAS: ExtraEx[] = [...LIBRE_A, ...LIBRE_B, ...MANCUERNAS, ...PESA_BARRA, ...BANDAS_STEP, ...OTROS, ...NUEVOS, ...PILATES, ...FUERZA2];
export { NEW_GROUP };

/** Grupos nuevos de los apartados (traducciones). */
export const EXTRA_GROUPS: Record<string, { ca: string; en: string }> = { ...GROUPS_B, [NEW_GROUP]: { ca: 'Nous', en: 'New' } };

export function extraId(name: string): string {
  return name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/** Traducciones de los ejercicios nuevos, en el mismo formato que i18n/ex1..4. */
export const EXTRA_T: Record<string, { ca: ExT; en: ExT }> = Object.fromEntries(EXTRAS.map((e) => [extraId(e.n), { ca: e.ca, en: e.en }]));
