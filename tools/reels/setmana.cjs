// Imatge d'Instagram «Rutines de la setmana» (una sola imatge, 1080×1350).
// Cal tenir el servidor de Vite en marxa: npx vite --port 5174 --strictPort --host 127.0.0.1
// Ús: node tools/reels/setmana.cjs 2026-12-21 [exercici-de-fit] [paràmetres extra de humor.html, p. ex. "t=0.3&z=1.2"]
// Surt a tools/reels/out/setmana-<data>.png
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');
const BASE = 'http://127.0.0.1:5174';
const MESOS = ['GENER', 'FEBRER', 'MARÇ', 'ABRIL', 'MAIG', 'JUNY', 'JULIOL', 'AGOST', 'SETEMBRE', 'OCTUBRE', 'NOVEMBRE', 'DESEMBRE'];
const CURT = ['GEN.', 'FEB.', 'MARÇ', 'ABR.', 'MAIG', 'JUNY', 'JUL.', 'AG.', 'SET.', 'OCT.', 'NOV.', 'DES.'];
const de = (m) => (/^[AEIOU]/.test(m) ? "D'" : 'DE ') + m;

function rang(d) {
  const a = new Date(d + 'T12:00:00Z'), b = new Date(a.getTime() + 6 * 864e5);
  if (a.getUTCMonth() === b.getUTCMonth()) return `${a.getUTCDate()}–${b.getUTCDate()} ${de(MESOS[a.getUTCMonth()])}`;
  return `${a.getUTCDate()} ${CURT[a.getUTCMonth()]} – ${b.getUTCDate()} ${CURT[b.getUTCMonth()]}`;
}

(async () => {
  const [dia, ex, extra = ''] = process.argv.slice(2);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia ?? '')) throw new Error('Falta la data del dilluns (AAAA-MM-DD)');
  const { rutines } = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/rutina-setmana.json'), 'utf8'));
  const e = rutines.find((r) => r.desde === dia);
  if (!e) throw new Error(`No hi ha rutina per al ${dia}`);
  const equip = e.amb?.equip ?? [];
  const [y, m, d] = dia.split('-').map(Number);
  const assets = path.join(ROOT, 'tools/reels/assets');

  const b = await chromium.launch({ ...(require('fs').existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  // 1) captures de les dues targetes de «Taules fetes», amb la data simulada i el material marcat
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });
  await p.addInitScript((t) => {
    const R = Date, off = t - R.now();
    class D extends R { constructor(...a) { super(...(a.length ? a : [R.now() + off])); } static now() { return R.now() + off; } }
    globalThis.Date = D;
  }, new Date(y, m - 1, d, 10).getTime());
  await p.goto(BASE + '/'); await p.waitForTimeout(3500);
  for (let i = 0; i < 8; i++) {
    if (await p.getByText('Configuració', { exact: true }).count()) break;
    const btn = p.locator('button:visible').filter({ hasText: /continua|comença|ara no|salta|d.acord|endavant|següent/i }).last();
    if (await btn.count()) { await btn.click(); await p.waitForTimeout(1200); } else break;
  }
  await p.evaluate((eq) => { const k = 'ejercicios-en-casa'; const s = JSON.parse(localStorage.getItem(k)); s.settings.equipment = eq; localStorage.setItem(k, JSON.stringify(s)); }, equip);
  await p.reload(); await p.waitForTimeout(3000);
  await p.locator('nav button').nth(1).click({ force: true }); await p.waitForTimeout(800);
  await p.getByLabel(/Nova taula/).click({ force: true }); await p.waitForTimeout(800);
  await p.getByText(/Taules fetes/).first().click({ force: true }); await p.waitForTimeout(2500);
  // només per a la imatge: l'etiqueta i el nom de cada taula, més grans perquè es llegeixin a Instagram
  await p.addStyleTag({ content: `
    .weekly-box .maker-weekly-tag { font-size: 1.05rem; letter-spacing: .04em; }
    .weekly-box .maker-weekly-row { flex-wrap: nowrap; }
    .weekly-box .maker-weekly-tag, .weekly-box .weekly-foryou { white-space: nowrap; flex: none; }
    .weekly-box .weekly-foryou { font-size: .9rem; }
    .weekly-box .maker-weekly-tag .ico { width: 19px; height: 19px; }
    .weekly-box .maker-weekly strong { font-size: 1.4rem; line-height: 1.15; display: block; margin: 2px 0 4px; }` });
  await p.waitForTimeout(300);
  // si l'etiqueta és llarga («Bandes elàstiques») i «Per a tu» no hi cap, es fa una mica més petita
  await p.evaluate(() => document.querySelectorAll('.weekly-box .maker-weekly-row').forEach((r) => {
    const t = r.querySelector('.maker-weekly-tag'), last = r.lastElementChild;
    const fits = () => !last || last.getBoundingClientRect().right <= r.closest('.maker-weekly').getBoundingClientRect().right - 8;
    for (let s = 1.0; t && !fits() && s >= 0.75; s -= 0.05) { t.style.fontSize = s + 'rem'; t.style.letterSpacing = '0'; }
  }));
  await p.waitForTimeout(200);
  const cards = p.locator('.weekly-box .maker-weekly');
  // setmana-0: la de material («Per a tu», surt primer); setmana-1: la sense material
  await cards.nth(0).screenshot({ path: path.join(assets, 'setmana-0.png') });
  await cards.nth(1).screenshot({ path: path.join(assets, 'setmana-1.png') });
  await p.close();

  // 2) la imatge final
  const q = new URLSearchParams(extra);
  q.set('v', 'setw'); q.set('dates', rang(dia));
  if (ex) q.set('ex', ex);
  const r = await b.newPage({ viewport: { width: 1080, height: 1350 } });
  r.on('pageerror', (err) => console.log('ERR', err.message));
  await r.goto(`${BASE}/tools/reels/humor.html?${q}`);
  await r.waitForFunction(() => window.ready); await r.evaluate(() => window.ready);
  const data = await r.evaluate(() => document.getElementById('out').toDataURL('image/png'));
  const out = path.join(ROOT, `tools/reels/out/setmana-${dia}.png`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, Buffer.from(data.split(',')[1], 'base64'));
  await b.close();
  console.log(out);
})().catch((err) => { console.error(err.message); process.exit(1); });
