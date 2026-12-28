import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CATALOG, SECTIONS } from '../src/data/catalog';
import { WorkoutPlan } from '../src/domain/WorkoutPlan';
import { EQUIPMENT } from '../src/domain/equipment';
import { DEFAULT_SETTINGS, emptyRoutine, SECTION_IDS } from '../src/domain/types';
import { asTemplate, currentEntry, today, type WeeklyEntry, type WeeklyFile } from '../src/services/WeeklyRoutine';

const file = JSON.parse(readFileSync('public/rutina-setmana.json', 'utf8')) as WeeklyFile;
// nombres de icono que existen (claves de los mapas de src/ui/icons.ts)
const ICONS = new Set([...readFileSync('src/ui/icons.ts', 'utf8').matchAll(/^  (\w+): /gm)].map((m) => m[1]));
const visible = new Set(SECTIONS.flatMap((s) => s.exercises.map((e) => e.id)));
// las dos rutinas de cada semana: la principal (sin material) y la de material
const routines = file.rutines.flatMap((e) => (e.amb ? [e, e.amb] : [e]));
const LANGS = ['ca', 'es', 'en', 'gl', 'eu'] as const;

describe('Rutina de la setmana', () => {
  it('el archivo: fechas en lunes, sin repetir, textos en los cinco idiomas e icono que existe', () => {
    const days = file.rutines.map((e) => e.desde);
    expect(new Set(days).size).toBe(days.length);
    expect(new Set(routines.map((e) => e.id)).size).toBe(routines.length);
    for (const e of file.rutines) {
      expect(e.desde, e.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(new Date(`${e.desde}T12:00:00`).getDay(), `${e.id}: no es lunes`).toBe(1);
      for (const l of LANGS) if (e.tag) expect(e.tag[l], `${e.id} tag ${l}`).toBeTruthy();
    }
    for (const e of routines) {
      for (const l of LANGS) {
        expect(e.nom[l], `${e.id} nom ${l}`).toBeTruthy();
        expect(e.desc[l], `${e.id} desc ${l}`).toBeTruthy();
      }
      expect(ICONS.has(e.icon), `${e.id}: icono ${e.icon}`).toBe(true);
    }
  });

  it('cada rutina: ejercicios que existen en su apartado, sin repetir, y de 10 a 40 minutos', () => {
    for (const e of routines) {
      const ids = SECTION_IDS.flatMap((s) => (e.routine[s] ?? []).map(([id]) => id));
      expect(new Set(ids).size, e.id).toBe(ids.length);
      for (const s of SECTION_IDS) for (const [id] of e.routine[s] ?? []) {
        expect(visible.has(id), `${e.id}: ${id}`).toBe(true);
        expect(CATALOG.get(id)!.section, `${e.id}: ${id}`).toBe(s);
      }
      const r = emptyRoutine();
      for (const s of SECTION_IDS) r[s] = (e.routine[s] ?? []).map(([exerciseId, seconds]) => ({ exerciseId, seconds }));
      const min = WorkoutPlan.build(r, CATALOG, DEFAULT_SETTINGS, e.rounds).estimatedSeconds / 60;
      expect(min, e.id).toBeGreaterThan(10);
      expect(min, e.id).toBeLessThan(40);
    }
  });

  it('la principal no pide material; la de material, solo el que dice', () => {
    for (const e of file.rutines) {
      for (const s of SECTION_IDS) for (const [id] of e.routine[s] ?? []) expect(CATALOG.get(id)!.equip ?? [], `${e.id}: ${id}`).toEqual([]);
      if (!e.amb) continue;
      const own = new Set<string>(e.amb.equip);
      expect(e.amb.equip.length, e.amb.id).toBeGreaterThan(0);
      for (const q of e.amb.equip) expect(EQUIPMENT as readonly string[], e.amb.id).toContain(q);
      let uses = 0;
      for (const s of SECTION_IDS) for (const [id] of e.amb.routine[s] ?? []) {
        const need = CATALOG.get(id)!.equip ?? [];
        if (need.length) uses++;
        for (const alts of need) expect(alts.some((q) => own.has(q)), `${e.amb.id}: ${id}`).toBe(true);
      }
      expect(uses, `${e.amb.id}: casi no usa material`).toBeGreaterThanOrEqual(4);
    }
  });

  it('se enseña la última que ya ha empezado', () => {
    const all = [{ desde: '2026-12-14' }, { desde: '2026-12-28' }, { desde: '2026-12-21' }] as WeeklyEntry[];
    expect(currentEntry(all, '2026-12-13')).toBeUndefined();
    expect(currentEntry(all, '2026-12-14')?.desde).toBe('2026-12-14');
    expect(currentEntry(all, '2026-12-27')?.desde).toBe('2026-12-21');
    expect(currentEntry(all, '2027-03-01')?.desde).toBe('2026-12-28');
    expect(today(new Date(2027, 0, 4, 0, 30))).toBe('2027-01-04');
  });

  it('como tabla hecha: en el idioma de la app y sin los ejercicios que esta versión no tiene', () => {
    const e: WeeklyEntry = { id: 'x', desde: '2026-12-14', icon: 'bolt', nom: { ca: 'Nom', es: 'Nombre' }, desc: { ca: 'Desc' },
      routine: { pesas: [['flexiones', 40], ['no-existe', 40]], abdominales: [['no-existe-2', 30]] } };
    const t = asTemplate(e, (id) => CATALOG.has(id), 'es')!;
    expect(t.name).toBe('Nombre');
    expect(t.desc).toBe('Desc');
    expect(t.routine).toEqual({ pesas: [['flexiones', 40]] });
    expect(asTemplate(e, (id) => CATALOG.has(id), 'gl')!.name).toBe('Nombre');
    expect(asTemplate(e, (id) => CATALOG.has(id), 'eu')!.name).toBe('Nombre');
    expect(asTemplate({ ...e, routine: { pesas: [['no-existe', 40]] } }, (id) => CATALOG.has(id))).toBeUndefined();
  });
});
