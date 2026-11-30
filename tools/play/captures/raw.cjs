// Capturas de la app para la ficha de Google Play (pantallas sueltas, 1170 × 2340):
//   node tools/play/captures/raw.cjs ca|en   (con npx vite --port 5174 en marcha)
// Datos de ejemplo de e2e/fixtures/demo-ca.json, modo oscuro y oro, y el reloj fijado el 17 de noviembre a las 19 h.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const lang = process.argv[2] || 'ca';
const OUT = path.join(__dirname, 'raw', lang);
const demo = JSON.parse(fs.readFileSync(path.join(__dirname, '../../../e2e/fixtures/demo-ca.json'), 'utf8'));
// Fit con el aspecto de los vídeos y del gráfico de la ficha (camiseta de tirantes, mallas granates, gafas de sol y barba)
const FIT = { skin: '#C68B62', shirt: '#2F5BEA', shorts: '#7A1F2B', shoe: '#E5484D', glasses: 'sun', beard: 'stubble', hair: 'none', top: 'tank', bottom: 'leggings', body: 'man', headband: 'none' };
const L = {
  ca: { block: 'Escalfament', crea: 'Crea-la per mi', fetes: 'Taules fetes', nova: 'Nova taula', music: 'Comença sense música', start: 'Comença' },
  en: { block: 'Warm-up', crea: 'Make it for me', fetes: 'Ready-made routines', nova: 'New routine', music: 'Start without music', start: 'Start' },
}[lang];
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 3, locale: lang === 'ca' ? 'ca-ES' : 'en-GB' });
  await ctx.clock.install({ time: new Date('2026-11-17T19:05:00') });
  await ctx.clock.resume(); // el tiempo sigue corriendo (animaciones y cuenta atrás)
  const p = await ctx.newPage();
  const home = async () => {
    await p.goto('http://127.0.0.1:5174/');
    await p.evaluate((d) => { localStorage.clear(); localStorage.setItem('ejercicios-en-casa', JSON.stringify(d)); }, { ...demo, routines: demo.routines.map((r) => ({ ...r, name: lang === 'en' ? 'Full routine' : r.name })), settings: { ...demo.settings, lang, theme: 'dark', askWatch: false, look: FIT } });
    await p.reload(); await p.waitForTimeout(2500);
  };
  const tab = (i) => p.locator('.tab-item').nth(i).click();
  const shot = async (name, wait = 1800) => { await p.waitForTimeout(wait); await p.screenshot({ path: path.join(OUT, name + '.png') }); console.log('ok', name); };
  const steps = {
    '1-inici': async () => {},
    '2-entrenament': async () => { await p.getByRole('button', { name: L.start, exact: true }).first().click(); await p.getByText(L.music).click(); await p.waitForTimeout(16000); },
    '3-exercici': async () => { await p.getByRole('button', { name: new RegExp(L.block) }).first().click(); await p.waitForTimeout(800); await p.locator('.tv-row').nth(2).click(); await p.waitForTimeout(3500); },
    '4-crea': async () => { await tab(1); await p.getByRole('button', { name: L.nova }).click(); await p.waitForTimeout(800); },
    '5-fetes': async () => { await tab(1); await p.getByRole('button', { name: L.nova }).click(); await p.getByText(L.fetes, { exact: true }).first().click(); await p.waitForTimeout(3000); },
    '6-historial': async () => { await tab(2); },
    '7-pes': async () => { await tab(4); await p.locator('.weight-card').first().evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 14)); },
    '8-medalles': async () => { await tab(3); },
    '9-mes': async () => { await tab(2); await p.locator('button').filter({ hasText: /Resum del mes|Monthly summary/ }).first().click(); await p.waitForTimeout(1200); await p.locator('.card').filter({ hasText: /Temps per bloc|Time per block/i }).first().evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 70)); await p.waitForTimeout(2500); },
  };
  for (const [name, go] of Object.entries(steps)) {
    try { await home(); await go(); await shot(name); } catch (e) { console.log('FALLA', name, e.message.split('\n')[0]); }
  }
  await b.close();
})();
