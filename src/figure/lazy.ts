/*
 * El motor 3D (three.js, ~460 KB) se descarga solo cuando hace falta ver a Fit: la app arranca antes.
 * FigureView y Thumbnails tienen la misma forma que los de verdad (./FigureView); mientras se carga, las
 * órdenes se guardan y se aplican en cuanto está listo.
 */
import type { ExerciseDef } from '../domain/types';
import type { Mood, Palette } from './Mannequin';
import type { Side } from './poses';

type Mod = typeof import('./FigureView');
let mod: Promise<Mod> | null = null;
/** Carga el motor 3D (una sola vez). */
export function loadFigures(): Promise<Mod> {
  return (mod ??= import('./FigureView'));
}

type Real = InstanceType<Mod['FigureView']>;

export class FigureView {
  private real: Real | null = null;
  private ops: Array<(r: Real) => void> = [];
  private disposed = false;

  constructor(canvas: HTMLCanvasElement, exercise: ExerciseDef, palette?: Palette) {
    void loadFigures().then((m) => {
      if (this.disposed) return;
      this.real = new m.FigureView(canvas, exercise, palette);
      for (const op of this.ops) op(this.real);
      this.ops = [];
    });
  }

  private run(op: (r: Real) => void): void {
    if (this.disposed) return;
    if (this.real) op(this.real);
    else this.ops.push(op);
  }

  start(): void { this.run((r) => r.start()); }
  stop(): void { this.run((r) => r.stop()); }
  freeze(frozen: boolean): void { this.run((r) => r.freeze(frozen)); }
  setMood(mood: Mood): void { this.run((r) => r.setMood(mood)); }
  setExercise(exercise: ExerciseDef, side: Side = undefined, palette?: Palette): void { this.run((r) => r.setExercise(exercise, side, palette)); }
  restart(): void { this.run((r) => r.restart()); }
  closeUp(minSpan: number): void { this.run((r) => r.closeUp(minSpan)); }
  dispose(): void {
    this.real?.dispose();
    this.disposed = true;
    this.ops = [];
  }
}

/** Miniaturas de las listas: el motor 3D se carga con la primera que se pide. */
export class Thumbnails {
  private real: Promise<InstanceType<Mod['Thumbnails']>> | null = null;

  get(ex: ExerciseDef): Promise<string> {
    this.real ??= loadFigures().then((m) => new m.Thumbnails());
    return this.real.then((t) => t.get(ex));
  }
}
