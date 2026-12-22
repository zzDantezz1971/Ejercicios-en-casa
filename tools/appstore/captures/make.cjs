// Capturas para el App Store (iPhone 6,9": 1320 × 2868) a partir de las pantallas de tools/play/captures/raw/<idioma>/:
//   node tools/appstore/captures/make.cjs ca   (con npx vite --port 5174 en marcha). Salen en tools/appstore/captures/<idioma>/.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const lang = process.argv[2] || 'ca';
const TEXTS = {
  ca: {
    '1-inici': ['Entrena a casa, al teu ritme', 'La teva taula, a punt amb un toc'],
    '2-entrenament': ['T’acompanya a cada exercici', 'Compte enrere i avisos per veu'],
    '3-exercici': { t: 'Cada exercici, ben explicat', s: 'Fit t’ensenya com es fa, pas a pas', l1: 'Mira’l en 3D', l2: 'Llegeix com es fa', f: 'Posició inicial, moviment, consells, errors habituals i una versió més fàcil.' },
    '4-crea': ['Taules a la teva mida', 'Lliure, feta per a tu o amb pla setmanal'],
    '6-historial': ['Cada dia compta', 'Calendari, ratxes i rècords'],
    '7-pes': ['Arriba al teu pes', 'Objectiu, evolució i IMC'],
    '8-medalles': ['Guanya medalles', 'Per la constància i l’esforç'],
    '9-resum': ['Resum setmanal i mensual', 'Dies, temps, calories i músculs treballats'],
  },
}[lang];
const BIG = new Set(['4-crea']); // móvil més gran (només la part de baix de la pantalla)
const TALL = new Set(['9-resum']); // pantalla sencera i llarga
const RAW = `/tools/play/captures/raw/${lang}`;
(async () => {
  const out = path.join(__dirname, lang);
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  // 1100 × 2390 a 1,2x = 1320 × 2868
  const p = await b.newPage({ viewport: { width: 1100, height: 2390 }, deviceScaleFactor: 1.2 });
  for (const [name, v] of Object.entries(TEXTS)) {
    const q = Array.isArray(v)
      ? new URLSearchParams({ img: `${RAW}/${name}.png`, t: v[0], s: v[1], ...(BIG.has(name) ? { big: '1' } : {}), ...(TALL.has(name) ? { tall: '1' } : {}) })
      : new URLSearchParams({ i1: `${RAW}/3a-detall.png`, i2: `${RAW}/3b-detall.png`, ...v });
    await p.goto(`http://127.0.0.1:5174/tools/appstore/captures/${Array.isArray(v) ? 'compose' : 'compose2'}.html?${q}`);
    await p.waitForFunction(() => document.body.dataset.ready === '1');
    await p.locator('#c').screenshot({ path: path.join(out, `${name}.jpg`), type: 'jpeg', quality: 90 });
    console.log('ok', lang, name);
  }
  await b.close();
})();
