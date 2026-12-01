import { describe, expect, it } from 'vitest';
import { moveInSeriesList, seriesOf, type SeriesTok } from '../src/domain/seriesList';

const I = (v: string): SeriesTok<string, string> => ({ t: 'item', v });
const H = (g: string): SeriesTok<string, string> => ({ t: 'head', g });
const F = (g: string): SeriesTok<string, string> => ({ t: 'foot', g });
const show = (toks: Array<SeriesTok<string, string>>) => toks.map((k) => (k.t === 'item' ? k.v : k.t === 'head' ? `[${k.g}` : `${k.g}]`)).join(' ');

// a [S b c S] d [T e T]
const base = () => [I('a'), H('S'), I('b'), I('c'), F('S'), I('d'), H('T'), I('e'), F('T')];

describe('lista con series', () => {
  it('dice la serie de cada ejercicio por su sitio', () => {
    expect(seriesOf(base()).map((x) => `${x.v}:${x.g ?? '-'}`)).toEqual(['a:-', 'b:S', 'c:S', 'd:-', 'e:T']);
  });

  it('un ejercicio suelto entra en una serie al soltarlo dentro', () => {
    // d (5) entre b y c (posición 3)
    expect(show(moveInSeriesList(base(), 5, 3))).toBe('a [S b d c S] [T e T]');
    // a (0) justo después de la cabecera de S
    expect(show(moveInSeriesList(base(), 0, 1))).toBe('[S a b c S] d [T e T]');
  });

  it('un ejercicio de una serie sale al soltarlo fuera, o pasa a otra serie', () => {
    expect(show(moveInSeriesList(base(), 2, 0))).toBe('b a [S c S] d [T e T]');
    // c (3) dentro de T, delante de e (queda en la posición 6)
    expect(show(moveInSeriesList(base(), 3, 6))).toBe('a [S b S] d [T c e T]');
  });

  it('arrastrando la cabecera se mueve la serie entera', () => {
    // [S al final
    expect(show(moveInSeriesList(base(), 1, 8))).toBe('a d [T e T] [S b c S]');
    // [T arriba del todo
    expect(show(moveInSeriesList(base(), 6, 0))).toBe('[T e T] a [S b c S] d');
  });

  it('una serie que cae dentro de otra se pone después de esa', () => {
    // [T soltada entre b y c
    expect(show(moveInSeriesList(base(), 6, 3))).toBe('a [S b c S] [T e T] d');
  });

  it('el pie no se mueve', () => {
    expect(show(moveInSeriesList(base(), 4, 0))).toBe(show(base()));
  });
});
