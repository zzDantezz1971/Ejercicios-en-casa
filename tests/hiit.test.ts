import { describe, expect, it } from 'vitest';
import { CATALOG, SECTIONS } from '../src/data/catalog';
import { LEVELS, MINUTES, ZONES, type GenContext } from '../src/domain/generator';
import { generateHiit, HIIT_EXERCISES, HIIT_TIMES, ROUND_REST } from '../src/domain/hiit';
import { WorkoutPlan } from '../src/domain/WorkoutPlan';
import { canDo } from '../src/domain/equipment';
import { DEFAULT_SETTINGS, freeEntries, type FreeNode } from '../src/domain/types';

function seeded(seed: number) {
  let s = seed;
  return () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
}
const ALL = ['mancuernas', 'banco', 'bandas', 'kettlebell', 'step', 'fitball', 'comba', 'barra', 'dominadas', 'rueda'];
const ctx = (owned: string[], seed = 1): GenContext => ({ sections: SECTIONS, catalog: CATALOG, owned: new Set(owned), settings: DEFAULT_SETTINGS, rng: seeded(seed) });
const seconds = (f: FreeNode[]) => WorkoutPlan.buildFree(f, CATALOG, DEFAULT_SETTINGS).estimatedSeconds;

describe('Créala por mí › Circuito (HIIT)', () => {
  it('calentamiento, una serie con vueltas y vuelta a la calma', () => {
    const f = generateHiit({ goal: 'hiit', zone: 'entero', level: 'normal', minutes: 20 }, ctx(ALL));
    const groups = f.filter((n) => n.kind === 'group');
    expect(groups.length).toBe(1);
    const gi = f.findIndex((n) => n.kind === 'group');
    const before = f.slice(0, gi), after = f.slice(gi + 1);
    for (const n of before) expect(n.kind === 'ex' && CATALOG.get(n.exerciseId)!.section).toBe('calentamiento');
    for (const n of after) expect(n.kind === 'ex' && CATALOG.get(n.exerciseId)!.section).toBe('estiramientos');
    const g = groups[0] as Extract<FreeNode, { kind: 'group' }>;
    expect(g.rounds).toBeGreaterThanOrEqual(2);
    // ejercicio, descanso, ejercicio, descanso…; el último descanso, el de entre vueltas
    g.items.forEach((e, i) => expect(e.kind).toBe(i % 2 ? 'rest' : 'ex'));
    const rests = g.items.filter((e) => e.kind === 'rest').map((e) => e.seconds);
    expect(rests.at(-1)).toBe(ROUND_REST);
    for (const s of rests.slice(0, -1)) expect(s).toBe(HIIT_TIMES.normal.rest);
    for (const e of g.items.filter((x) => x.kind === 'ex')) expect(e.seconds).toBe(HIIT_TIMES.normal.work);
  });

  it('mezcla tipos de ejercicio (cardio y fuerza o core) en la serie', () => {
    const f = generateHiit({ goal: 'hiit', zone: 'entero', level: 'normal', minutes: 30 }, ctx(ALL, 3));
    const g = f.find((n) => n.kind === 'group') as Extract<FreeNode, { kind: 'group' }>;
    const secs = new Set(g.items.filter((e) => e.kind === 'ex').map((e) => (e.kind === 'ex' ? CATALOG.get(e.exerciseId)!.section : '')));
    expect(secs.has('calentamiento')).toBe(true);
    expect(secs.size).toBeGreaterThanOrEqual(2);
  });

  it('cuadra el tiempo, no repite ejercicios y respeta el material y el nivel en todas las combinaciones', () => {
    const worst: string[] = [];
    for (const owned of [[], ALL]) for (const zone of ZONES) for (const level of LEVELS) for (const minutes of MINUTES) {
      const c = ctx(owned, minutes * 7 + level.length);
      const f = generateHiit({ goal: 'hiit', zone, level, minutes }, c);
      const ids = freeEntries(f).flatMap((e) => (e.kind === 'ex' ? [e.exerciseId] : []));
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids.length).toBeGreaterThanOrEqual(6);
      for (const id of ids) {
        const ex = CATALOG.get(id)!;
        expect(canDo(ex.equip, c.owned)).toBe(true);
        if (level === 'suave') expect(ex.badges?.includes('caution')).not.toBe(true);
      }
      const t = seconds(f), target = minutes * 60;
      if (Math.abs(t - target) > target * 0.2) worst.push(`${zone}/${level}/${minutes}: ${Math.round(t / 60)} min`);
    }
    expect(worst).toEqual([]);
  });

  it('la lista HIIT existe en el catálogo y la serie solo sale de ella', () => {
    const all = Object.values(HIIT_EXERCISES).flat();
    expect(new Set(all).size).toBe(all.length);
    for (const id of all) expect(CATALOG.get(id), id).toBeDefined();
    for (const owned of [[], ALL]) for (const zone of ZONES) for (const level of LEVELS) for (const seed of [1, 2, 3]) {
      const f = generateHiit({ goal: 'hiit', zone, level, minutes: 30 }, ctx(owned, seed));
      const g = f.find((n) => n.kind === 'group') as Extract<FreeNode, { kind: 'group' }>;
      for (const e of g.items) if (e.kind === 'ex') expect(all, e.exerciseId).toContain(e.exerciseId);
    }
  });
});
