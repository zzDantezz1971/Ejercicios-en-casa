import type { SkinData } from './SkinnedFigure';

/* Cuerpo del maniquí anatomía (malla con piel). Se descarga una vez y la app lo guarda para usarlo sin conexión.
   Si no se puede cargar, las figuras usan el maniquí de piezas como reserva. */
let skin: SkinData | undefined;

/** @public (prueba del cuerpo anatómico: ver tools/maniqui/README.md) */
export async function loadSkin(timeoutMs = 6000): Promise<void> {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeoutMs);
    const res = await fetch(`${import.meta.env.BASE_URL}maniqui.json`, { signal: ctrl.signal });
    clearTimeout(t);
    if (res.ok) skin = (await res.json()) as SkinData;
  } catch {
    skin = undefined;
  }
}

/** @public */
export function getSkin(): SkinData | undefined {
  return skin;
}

/** Estilo del maniquí elegido en Configuración. */
let style: 'real' | 'toon' | 'pieces' = 'pieces';
export function setFigureStyle(s: typeof style): void {
  style = s;
}
export function getFigureStyle(): typeof style {
  return style;
}
/** Cuerpo para dibujar los ejercicios: el de piel, salvo que se haya elegido el maniquí de piezas. */
export function getFigureSkin(): SkinData | undefined {
  return style === 'pieces' ? undefined : skin;
}
