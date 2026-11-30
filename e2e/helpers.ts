import { expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import demo from './fixtures/demo-ca.json' with { type: 'json' };

const KEY = 'ejercicios-en-casa';

/** Abre la app con los datos de ejemplo (o vacía, para la bienvenida) y devuelve los errores de la página. */
export async function open(page: Page, o: { data?: boolean; theme?: 'dark' | 'light'; lang?: string; freePreview?: boolean } = {}): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./');
  await page.evaluate(({ key, data, freePreview }) => {
    localStorage.clear();
    if (data) localStorage.setItem(key, JSON.stringify(data));
    if (freePreview) localStorage.setItem('vista-previa-gratis', '1');
  }, {
    key: KEY,
    freePreview: !!o.freePreview,
    data: o.data === false ? null : { ...demo, settings: { ...demo.settings, theme: o.theme ?? 'dark', lang: o.lang ?? 'ca', askWatch: false } },
  });
  await page.reload();
  return errors;
}

/** Pestañas de la barra de abajo: 0 Inici … 5 Configuració. */
export async function tab(page: Page, i: number): Promise<void> {
  await page.locator('.tab-item').nth(i).click();
}

/** Sin fallos de accesibilidad (WCAG 2.2 AA y buenas prácticas). */
export async function expectAccessible(page: Page): Promise<void> {
  await page.waitForTimeout(600);
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}`)).toEqual([]);
}
