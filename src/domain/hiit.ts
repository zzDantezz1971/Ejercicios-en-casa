import { WorkoutPlan } from './WorkoutPlan';
import { allowed, parseMuscles, pick, warmupRank, weightOf, zoneScore, type GenContext, type GenOptions, type Level, type Zone } from './generator';
import type { ExerciseDef, FreeEntry, FreeNode, SectionId } from './types';

/*
 * «Créala por mí» › Circuito (HIIT): una tabla libre con
 *  1. calentamiento (movilidad y subir pulsaciones),
 *  2. una serie que se repite varias vueltas: ejercicios mezclados (cardio, piernas, tren superior, core), cada uno
 *     seguido de un descanso corto, y un descanso más largo al acabar cada vuelta,
 *  3. vuelta a la calma: estiramientos de lo que se ha trabajado.
 * Las vueltas (y, si hace falta, los ejercicios de la serie) se ajustan para cuadrar con el tiempo pedido.
 */

/** Trabajo y descanso (s) de cada ejercicio de la serie, según el nivel. */
export const HIIT_TIMES: Record<Level, { work: number; rest: number }> = {
  suave: { work: 30, rest: 30 },
  normal: { work: 40, rest: 20 },
  intenso: { work: 45, rest: 15 },
};
/** Descanso al acabar cada vuelta. */
export const ROUND_REST = 60;
const WARM_SECS = 30;
const COOL_SECS = 30;

type Slot = 'cardio' | 'lower' | 'upper' | 'core';
/** Orden de los tipos de ejercicio de la serie según la zona (se alternan para no cansar el mismo músculo seguido). */
const PATTERN: Record<Zone, readonly Slot[]> = {
  entero: ['cardio', 'lower', 'upper', 'core', 'cardio', 'lower', 'upper', 'core'],
  superior: ['cardio', 'upper', 'core', 'upper', 'cardio', 'upper', 'core', 'upper'],
  inferior: ['cardio', 'lower', 'core', 'lower', 'cardio', 'lower', 'core', 'lower'],
  abdomen: ['cardio', 'core', 'lower', 'core', 'cardio', 'core', 'upper', 'core'],
};

/**
 * Ejercicios aptos para el circuito, por tipo (revisados a mano: dinámicos, de músculos grandes y que se pueden
 * hacer rápido; fuera los estáticos, los de aislamiento, los lentos o de equilibrio y la barra con peso).
 * Lista completa para revisar: tools/play/hiit-exercicis.md.
 */
export const HIIT_EXERCISES: Record<Slot, readonly string[]> = {
  cardio: [
    'saltos-de-tijera-jumping-jacks', 'skipping-rodillas-arriba', 'saltos-de-esquiador', 'patinador', 'talones-al-gluteo',
    'punetazos-al-aire', 'saltos-adelante-y-atras', 'saltos-alternando-piernas', 'codo-a-la-rodilla-contraria',
    'saltos-suaves-en-el-sitio', 'paso-lateral-con-brazos', 'saltar-a-la-comba', 'comba-alternando-pies',
    'comba-con-rodillas-altas', 'comba-hacia-atras', 'saltos-laterales-sobre-el-step', 'burpees', 'escaladores',
    'escaladores-cruzados',
  ],
  lower: [
    'sentadillas-sin-peso', 'sentadilla-sumo-sin-peso', 'sentadilla-con-brazos-arriba', 'zancadas-alternas', 'zancada-atras',
    'sentadilla-con-salto', 'sentadilla-bulgara-con-silla', 'subida-a-silla', 'sentadilla-con-mancuernas-a-los-hombros',
    'zancadas-hacia-delante-con-mancuernas', 'sentadilla-sumo-con-mancuerna', 'sentadilla-goblet-con-pesa-rusa',
    'zancada-atras-con-pesa-rusa', 'subidas-al-step', 'zancada-atras-desde-el-step', 'sentadilla-con-banda',
    'swing-con-pesa-rusa', 'swing-con-mancuerna', 'thruster-con-mancuernas',
  ],
  upper: [
    'flexiones', 'flexiones-con-rodillas-apoyadas', 'flexiones-inclinadas-en-silla', 'flexiones-declinadas',
    'flexiones-con-apertura-en-t', 'flexiones-diamante', 'plancha-a-flexion-arriba-y-abajo', 'fondos-de-triceps-en-banco',
    'remo-renegado', 'press-de-hombro-con-pesa-rusa', 'press-de-hombros-con-banda', 'remo-con-banda', 'gusano-inchworm',
    'press-de-suelo-con-mancuernas',
  ],
  core: [
    'plancha-con-rodilla-al-codo', 'bicicleta', 'crunch-cruzado-alterno', 'rodillas-al-pecho-sentado', 'patadas-de-aleteo',
    'crunch-inverso', 'giro-ruso-con-mancuerna', 'giro-ruso-con-pesa-rusa', 'lenador-con-mancuerna',
    'plancha-con-elevacion-de-pierna', 'abdominal-completo', 'ocho-con-pesa-rusa',
  ],
};

/** Ejercicios de la serie según los minutos (las vueltas llenan el resto). */
function circuitSize(minutes: number): number {
  return minutes <= 10 ? 4 : minutes <= 20 ? 5 : 6;
}

/** Crea un circuito HIIT con estas opciones (objetivo «hiit»). */
export function generateHiit(o: GenOptions, ctx: GenContext): FreeNode[] {
  const rng = ctx.rng ?? Math.random;
  const { work, rest } = HIIT_TIMES[o.level];
  const exs = (id: SectionId) => (ctx.sections.find((s) => s.id === id)?.exercises ?? []).filter((e) => allowed(e, o, ctx.owned));
  const used = new Set<string>();
  const free = (list: ExerciseDef[]) => list.filter((e) => !used.has(e.id));
  const one = (list: ExerciseDef[], weigh: (e: ExerciseDef) => number = () => 1): ExerciseDef | undefined => {
    const cands = free(list);
    const got = pick(cands, new Map(cands.map((e) => [e.id, Math.max(0.01, weigh(e))])), 1, rng)[0];
    if (got) used.add(got.id);
    return got;
  };

  // candidatos de la serie: la lista HIIT de cada tipo (con el material y el nivel del usuario);
  // si un tipo se queda vacío, los grupos generales de antes
  const warm = exs('calentamiento');
  const pesas = exs('pesas');
  const listed = (slot: Slot) => HIIT_EXERCISES[slot].flatMap((id) => {
    const e = ctx.catalog.get(id);
    return e && allowed(e, o, ctx.owned) ? [e] : [];
  });
  const orElse = (l: ExerciseDef[], fallback: () => ExerciseDef[]) => (l.length ? l : fallback());
  const pool: Record<Slot, ExerciseDef[]> = {
    cardio: orElse(listed('cardio'), () => warm.filter((e) => /pulsaciones|comba/i.test(e.group ?? ''))),
    lower: orElse(listed('lower'), () => pesas.filter((e) => zoneScore(e, 'inferior', 'pesas') >= 2 || /cuerpo entero/i.test(e.group ?? ''))),
    upper: orElse(listed('upper'), () => pesas.filter((e) => zoneScore(e, 'superior', 'pesas') >= 2)),
    // core: los abdominales (los «Core» del bloque de fuerza, como el puente, trabajan sobre todo glúteos)
    core: orElse(listed('core'), () => exs('abdominales')),
  };

  // la serie: un ejercicio de cada tipo, en el orden de la zona (si un tipo se queda sin ejercicios, de otro)
  const pattern = PATTERN[o.zone];
  const circuit: ExerciseDef[] = [];
  for (const slot of pattern.slice(0, circuitSize(o.minutes))) {
    const last = circuit[circuit.length - 1];
    const lastMain = last ? [...parseMuscles(last.muscles).works.keys()] : [];
    // procura no repetir seguido el mismo músculo
    const weigh = (e: ExerciseDef) => ([...parseMuscles(e.muscles).works.keys()].some((m) => lastMain.includes(m)) ? 0.1 : 1);
    const ex = one(pool[slot], weigh) ?? one([...pool.cardio, ...pool.lower, ...pool.upper, ...pool.core], weigh);
    if (ex) circuit.push(ex);
  }

  // calentamiento: movilidad y activación, y al final subir pulsaciones (sin los de la serie)
  const warmN = o.minutes <= 15 ? 2 : 3;
  const warmup: ExerciseDef[] = [];
  for (let i = 0; i < warmN; i++) {
    const ex = one(warm, (e) => (/comba/i.test(e.group ?? '') ? 0.2 : /movilidad/i.test(e.group ?? '') && i === 0 ? 3 : 1));
    if (ex) warmup.push(ex);
  }
  warmup.sort((a, b) => warmupRank(a) - warmupRank(b));

  // vuelta a la calma: estirar lo que se ha trabajado
  const worked = new Set(circuit.flatMap((e) => [...parseMuscles(e.muscles).works.keys()]));
  const coolN = o.minutes <= 15 ? 2 : 3;
  const cooldown: ExerciseDef[] = [];
  for (let i = 0; i < coolN; i++) {
    const ex = one(exs('estiramientos'), (e) => weightOf(e, 'estiramientos', o, worked));
    if (ex) cooldown.push(ex);
  }

  const entry = (e: ExerciseDef, seconds: number): FreeEntry => ({ kind: 'ex', exerciseId: e.id, seconds });
  const build = (rounds: number, n: number): FreeNode[] => {
    const items: FreeEntry[] = circuit.slice(0, n).flatMap((e, i, all) => [entry(e, work), { kind: 'rest', seconds: i === all.length - 1 ? ROUND_REST : rest } as FreeEntry]);
    return [...warmup.map((e) => entry(e, WARM_SECS)), { kind: 'group', rounds, items }, ...cooldown.map((e) => entry(e, COOL_SECS))];
  };
  const seconds = (f: FreeNode[]) => WorkoutPlan.buildFree(f, ctx.catalog, ctx.settings).estimatedSeconds;

  // las vueltas (2 a 8) y, si con 2 vueltas aún sobra tiempo, un ejercicio menos en la serie
  const target = o.minutes * 60;
  let best = build(2, circuit.length), bestDiff = Infinity;
  for (let n = circuit.length; n >= Math.min(3, circuit.length); n--) {
    for (let r = 2; r <= 8; r++) {
      const f = build(r, n);
      const d = Math.abs(seconds(f) - target);
      if (d < bestDiff) { best = f; bestDiff = d; }
    }
    if (bestDiff <= target * 0.1) break;
  }
  return best;
}
