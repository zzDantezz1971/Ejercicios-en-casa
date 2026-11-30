import { tr } from '../i18n';

/* Maniquí "anatomía": el cuerpo realista en gris con los músculos del ejercicio coloreados
   (rojo = trabaja, turquesa = se estira). Las zonas se calculan en la postura de reposo,
   así se mueven con la piel. */

export const MUSCLES = ['pecho', 'abdominales', 'oblicuos', 'lumbar', 'espalda', 'trapecio', 'gluteos', 'deltoides', 'biceps',
  'triceps', 'antebrazo', 'cuadriceps', 'isquios', 'aductores', 'gemelos', 'cuello'] as const;
export type Muscle = (typeof MUSCLES)[number];

const MUSCLE_NAMES_ES: Record<Muscle, string> = {
  pecho: 'Pecho', abdominales: 'Abdominales', oblicuos: 'Oblicuos', lumbar: 'Zona lumbar', espalda: 'Espalda (dorsales)',
  trapecio: 'Trapecio', gluteos: 'Glúteos', deltoides: 'Hombros', biceps: 'Bíceps', triceps: 'Tríceps', antebrazo: 'Antebrazos',
  cuadriceps: 'Cuádriceps', isquios: 'Isquiotibiales', aductores: 'Aductores', gemelos: 'Gemelos', cuello: 'Cuello',
};
/** Nombre de cada músculo en el idioma en uso. */
export const MUSCLE_NAMES = Object.fromEntries(Object.entries(MUSCLE_NAMES_ES).map(([k, v]) => [k, tr(v)])) as Record<Muscle, string>;

export interface MuscleToken { muscle: Muscle; kind: 'work' | 'work2' | 'stretch'; side?: 'L' | 'R' }

/** Lee "+biceps ~antebrazo -cuadriceps@R". */
export function parseMuscles(spec: string | undefined): MuscleToken[] {
  if (!spec) return [];
  return spec.trim().split(/\s+/).map((tok) => {
    const kind = tok[0] === '+' ? 'work' : tok[0] === '~' ? 'work2' : 'stretch';
    const [m, side] = tok.slice(1).split('@');
    return { muscle: m as Muscle, kind, side: side as 'L' | 'R' | undefined };
  });
}

/** Peso de cada músculo en cada lado del cuerpo (+1 trabaja, +0.55 secundario, -1 se estira). */
export function muscleWeights(spec: string | undefined, side: 1 | 2 | undefined): { L: number[]; R: number[] } {
  const L = MUSCLES.map(() => 0), R = MUSCLES.map(() => 0);
  for (const t of parseMuscles(spec)) {
    const i = MUSCLES.indexOf(t.muscle);
    if (i < 0) continue;
    const v = t.kind === 'work' ? 1 : t.kind === 'work2' ? 0.55 : -1;
    // lado 2: el lado del cuerpo se cambia; sin lado concreto (fichas): los dos
    const s = t.side && side ? (side === 2 ? (t.side === 'L' ? 'R' : 'L') : t.side) : undefined;
    if (!s || s === 'L') L[i] = v;
    if (!s || s === 'R') R[i] = v;
  }
  return { L, R };
}
