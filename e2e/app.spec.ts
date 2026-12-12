/* Recorridos principales de la app (en catalán, con los datos de ejemplo de e2e/fixtures/demo-ca.json). */
import { expect, test } from '@playwright/test';
import { expectAccessible, open, tab } from './helpers';

test('bienvenida: elegir idioma y llegar a Inicio', async ({ page }) => {
  const errors = await open(page, { data: false });
  await page.getByRole('button', { name: /Català/ }).click();
  await page.getByRole('button', { name: 'Continua' }).click();
  // pasos 2 y 3 (datos y material): se pueden saltar o continuar
  for (let i = 0; i < 4 && !(await page.locator('.tab-item').first().isVisible()); i++) {
    const next = page.getByRole('button', { name: /Continua|Comença|Salta|Ara no|Continuar sense|Som-hi/ }).last();
    await next.click();
    await page.waitForTimeout(400);
  }
  await expect(page.locator('.tab-item').first()).toBeVisible();
  expect(errors).toEqual([]);
});

const TABS = ['Bon', 'Les meves taules', 'Historial', 'Medalles', 'Les meves dades', 'Configuració'];
for (const theme of ['dark', 'light'] as const) {
  test(`las 6 pestañas se abren y son accesibles (${theme === 'dark' ? 'modo oscuro' : 'modo claro'})`, async ({ page }) => {
    const errors = await open(page, { theme });
    for (let i = 0; i < 6; i++) {
      await tab(page, i);
      await expect(page.getByRole('heading', { level: 1 }).first()).toContainText(new RegExp(TABS[i], 'i'));
      await expectAccessible(page);
    }
    expect(errors).toEqual([]);
  });
}

test('Configuració: los apartados salen cerrados y se abren y cierran', async ({ page }) => {
  await open(page);
  await tab(page, 5);
  const bodies = page.locator('.set-group-body');
  expect(await bodies.count()).toBeGreaterThanOrEqual(8);
  for (const b of await bodies.all()) await expect(b).toBeHidden();
  const avisos = page.getByRole('button', { name: 'Avisos' });
  await avisos.click();
  await expect(avisos).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByText('Xiulets i vibració')).toBeVisible();
  await avisos.click();
  await expect(avisos).toHaveAttribute('aria-expanded', 'false');
  // «Ninot» abre su pantalla
  await page.getByRole('button', { name: 'Ninot' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/Personalitza el ninot/i);
});

test('entrenamiento: empezar, pausar y salir', async ({ page }) => {
  const errors = await open(page);
  await page.getByRole('button', { name: 'Comença', exact: true }).first().click();
  await page.getByText('Comença sense música').click();
  await expect(page.locator('.w-name')).toBeVisible();
  await page.getByRole('button', { name: /Pausa/ }).click();
  await expect(page.getByRole('button', { name: /Continua|Reprèn/ }).first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('ficha de un ejercicio: título, Fit y cómo se hace', async ({ page }) => {
  const errors = await open(page);
  await page.getByRole('button', { name: /Escalfament/ }).first().click();
  await page.locator('.tv-row').first().click();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('canvas').first()).toBeVisible();
  await expectAccessible(page);
  expect(errors).toEqual([]);
});

test('nueva tabla: las opciones y «Crea-la per mi»', async ({ page }) => {
  await open(page);
  await tab(page, 1);
  await page.getByRole('button', { name: 'Nova taula' }).click();
  for (const t of ['Taula lliure', 'Crea-la per mi', 'Taules fetes', 'Pla setmanal']) await expect(page.getByText(t, { exact: true }).first()).toBeVisible();
  // «Taula buida» ya no está: para hacerla tú, la taula lliure
  await expect(page.getByText('Taula buida', { exact: true })).toHaveCount(0);
  await page.getByText('Crea-la per mi', { exact: true }).click();
  await expect(page.getByText(/Quin és el teu objectiu/i)).toBeVisible();
});

test('cambiar un ejercicio: la misma pantalla que para añadir, y se cambia al elegirlo', async ({ page }) => {
  const errors = await open(page);
  await tab(page, 1);
  await page.getByRole('button', { name: 'Nova taula' }).click();
  await page.getByText('Taules fetes', { exact: true }).first().click();
  await page.locator('button').filter({ hasText: /min/ }).first().click();
  await page.getByText('Força', { exact: true }).first().click();
  const swap = page.getByRole('button', { name: /^Canvia .* per un altre$/ }).first();
  const old = (await swap.getAttribute('aria-label'))!.replace(/^Canvia (.*) per un altre$/, '$1');
  await swap.click();
  // la de añadir: bloque, pestañas (sin «Triats»), buscador, «Ordena» y fichas
  await expect(page.getByText('Tria el bloc')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Tots' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Triats/ })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Ordena' })).toBeVisible();
  // los que ya están en la tabla no se pueden elegir
  await expect(page.locator('.ex-card', { hasText: old }).locator('.select-btn')).toBeDisabled();
  await expectAccessible(page);
  const card = page.locator('.ex-card:has(.select-btn:not([disabled]))').filter({ hasNot: page.locator('.equip-marks .missing') }).first();
  const name = (await card.locator('.ex-name').innerText()).trim();
  await card.locator('.select-btn').click();
  const ok = page.getByRole('button', { name: /acord/ });
  if (await ok.isVisible().catch(() => false)) await ok.click();
  await expect(page.locator('.maker-name', { hasText: name })).toBeVisible();
  await expect(page.locator('.maker-name', { hasText: old })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('series: añadir a una serie y arrastrar un ejercicio dentro', async ({ page }) => {
  const errors = await open(page);
  await tab(page, 1);
  await page.getByRole('button', { name: 'Nova taula' }).click();
  await page.getByText('Taules fetes', { exact: true }).first().click();
  await page.locator('button').filter({ hasText: /min/ }).first().click();
  await page.getByText('Escalfament', { exact: true }).first().click();
  await page.getByRole('button', { name: /sèrie\)/ }).click();
  await page.locator('.free-pickrow').nth(1).click();
  await page.locator('.free-pickrow').nth(2).click();
  await page.getByRole('button', { name: /Crea la sèrie/ }).click();
  const rows = page.locator('.series-flat .sortable > li');
  const layout = async () => (await rows.evaluateAll((ls) => ls.map((l) => (l.classList.contains('s-head') ? '[' : l.classList.contains('s-foot') ? ']' : l.classList.contains('s-in') ? 'in' : 'out')))).join(' ');
  await expect.poll(layout).toBe('out [ in in ] out');
  // «Afegeix a la sèrie»: el elegido va al final de la serie
  await page.getByRole('button', { name: 'Afegeix a la sèrie' }).click();
  const card = page.locator('.ex-card:not(:has(.in-table))').filter({ hasNot: page.locator('.equip-marks .missing') }).first();
  const name = (await card.locator('.ex-name').innerText()).trim();
  await card.locator('.select-btn').click();
  const ok = page.getByRole('button', { name: /acord/ });
  if (await ok.isVisible().catch(() => false)) await ok.click();
  await page.locator('.routine-footer .btn.primary').click();
  await expect.poll(layout).toBe('out [ in in in ] out');
  await expect(rows.nth(4).locator('.maker-title')).toHaveText(name);
  // arrastrar el primero (fuera) dentro de la serie
  const handle = await rows.nth(0).locator('.drag-handle').boundingBox();
  const target = await rows.nth(2).boundingBox();
  await page.mouse.move(handle!.x + handle!.width / 2, handle!.y + handle!.height / 2);
  await page.mouse.down();
  const y0 = handle!.y + handle!.height / 2, y1 = target!.y + target!.height * 0.8;
  for (let i = 1; i <= 15; i++) await page.mouse.move(handle!.x + handle!.width / 2, y0 + ((y1 - y0) * i) / 15);
  await page.mouse.up();
  await expect.poll(layout).toBe('[ in in in in ] out');
  // los ejercicios de la serie caben en la pantalla (no se salen por la derecha)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expectAccessible(page);
  expect(errors).toEqual([]);
});

test('Créala por mí › Circuito (HIIT): una tabla libre con una serie que se repite', async ({ page }) => {
  const errors = await open(page);
  await tab(page, 1);
  await page.getByRole('button', { name: 'Nova taula' }).click();
  await page.getByText('Crea-la per mi', { exact: true }).first().click();
  await page.getByText('Circuit (HIIT)', { exact: true }).click();
  await page.getByText('Cos sencer', { exact: true }).first().click();
  await page.getByRole('button', { name: '20 min' }).click();
  await page.getByText('Normal', { exact: true }).first().click();
  // la propuesta: una serie con vueltas y descansos
  await expect(page.locator('.free-preview .free-group')).toHaveCount(1);
  await expect(page.locator('.free-preview .free-group .sec-rounds')).toHaveText(/x[2-8]/);
  await expect(page.locator('.free-preview .free-rest').first()).toBeVisible();
  await expectAccessible(page);
  await page.getByRole('button', { name: /Desa la taula/ }).click();
  await page.getByRole('button', { name: /Desa|Guardar/ }).last().click();
  await expect(page.getByText(/Circuit \(HIIT\) · 20 min/i).first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('Prémium: planes arriba y la prueba gratis de 7 días explicada', async ({ page }) => {
  await open(page, { freePreview: true });
  await tab(page, 1);
  await page.getByRole('button', { name: 'Nova taula' }).click();
  await page.getByText('Crea-la per mi', { exact: true }).click();
  await expect(page.getByText('Toca un pla per començar la prova gratis')).toBeVisible();
  await expect(page.getByText(/Comença amb 7 dies gratis/i)).toBeVisible();
  await expect(page.locator('.pw-plan')).toHaveCount(2);
  await expect(page.getByText('19,99 €').first()).toBeVisible();
  await expectAccessible(page);
});

test('idioma: pasar a castellano', async ({ page }) => {
  await open(page);
  await tab(page, 5);
  await page.getByRole('button', { name: 'Idioma' }).click();
  await page.getByRole('button', { name: 'Castellano' }).click();
  await page.waitForLoadState('load');
  await expect(page.locator('.tab-item').first()).toContainText('Inicio');
});

test('taules fetes: la rutina de la setmana, arriba, y se puede usar', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  const errors = await open(page);
  await tab(page, 1);
  await page.getByRole('button', { name: 'Nova taula' }).click();
  await page.getByText('Taules fetes', { exact: true }).first().click();
  // ara són dues: la sense material i la de material (sense material marcat, la primera és la sense material)
  await expect(page.locator('.weekly-box')).toContainText('Rutines de la setmana');
  await expect(page.locator('.maker-weekly')).toHaveCount(2);
  const card = page.locator('.maker-weekly').first();
  await expect(card).toContainText('Crema els torrons');
  // la primera de la lista
  await expect(page.locator('.maker-tpl').first()).toHaveClass(/maker-weekly/);
  await expectAccessible(page);
  await card.click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Crema els torrons');
  await expect(page.getByRole('button', { name: /Fes servir aquesta taula/ })).toBeVisible();
  expect(errors).toEqual([]);
});
