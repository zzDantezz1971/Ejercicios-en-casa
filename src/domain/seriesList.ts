/*
 * Lista con series en una sola tira: los ejercicios sueltos, y cada serie como su cabecera, sus ejercicios y su pie.
 * Así un ejercicio se puede arrastrar dentro o fuera de una serie (está dentro si queda entre la cabecera y el pie),
 * y la serie entera se mueve arrastrando su cabecera.
 */

export type SeriesTok<T, G> = { t: 'item'; v: T } | { t: 'head'; g: G } | { t: 'foot'; g: G };

/** La serie de cada ejercicio según dónde está (entre la cabecera y el pie de una serie, o fuera: null). */
export function seriesOf<T, G>(toks: ReadonlyArray<SeriesTok<T, G>>): Array<{ v: T; g: G | null }> {
  const out: Array<{ v: T; g: G | null }> = [];
  let cur: G | null = null;
  for (const k of toks) {
    if (k.t === 'head') cur = k.g;
    else if (k.t === 'foot') cur = null;
    else out.push({ v: k.v, g: cur });
  }
  return out;
}

/**
 * Mover la fila `from` al sitio `to` (los índices de la lista entera, como los da la lista ordenable).
 * - Un ejercicio: se mueve y entra o sale de las series según dónde quede.
 * - Una cabecera: se mueve la serie entera (cabecera, ejercicios y pie); si cae dentro de otra serie, se pone después.
 * - Un pie no se mueve (es fijo).
 */
export function moveInSeriesList<T, G>(toks: ReadonlyArray<SeriesTok<T, G>>, from: number, to: number): Array<SeriesTok<T, G>> {
  const a = toks.slice();
  const k = a[from];
  if (!k || from === to || k.t === 'foot') return a;
  if (k.t === 'item') {
    a.splice(from, 1);
    a.splice(to, 0, k);
    return a;
  }
  // la serie entera: de su cabecera a su pie
  const end = a.findIndex((x, i) => i > from && x.t === 'foot' && x.g === k.g);
  const last = end < 0 ? from : end;
  const block = a.slice(from, last + 1);
  // dónde ha quedado la cabecera sola: la fila que tiene justo detrás (sin contar las de su serie)
  const moved = a.slice();
  moved.splice(from, 1);
  moved.splice(to, 0, k);
  const members = new Set(block);
  let anchor: SeriesTok<T, G> | undefined;
  for (let i = to + 1; i < moved.length; i++) if (!members.has(moved[i])) { anchor = moved[i]; break; }
  const rest = a.filter((x) => !members.has(x));
  let at = anchor ? rest.indexOf(anchor) : rest.length;
  // si cae dentro de otra serie (delante de uno de sus ejercicios o de su pie), va después de esa serie
  let open: G | null = null;
  for (let i = 0; i < at; i++) {
    const x = rest[i];
    if (x.t === 'head') open = x.g;
    else if (x.t === 'foot') open = null;
  }
  if (open !== null) {
    const foot = rest.findIndex((x, i) => i >= at && x.t === 'foot' && x.g === open);
    if (foot >= 0) at = foot + 1;
  }
  rest.splice(at, 0, ...block);
  return rest;
}
