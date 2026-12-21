// Capturas finales para Google Play (1080 × 1920) a partir de raw/<idioma>/: node tools/play/captures/make.cjs ca|en
// (con npx vite --port 5174 en marcha). Salen en tools/play/captures/<idioma>/.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const lang = process.argv[2] || 'ca';
const TEXTS = {
  ca: {
    '1-inici': ['Entrena a casa, al teu ritme', 'La teva taula, a punt amb un toc'],
    '2-entrenament': ['T’acompanya a cada exercici', 'Compte enrere i avisos per veu'],
    '3-exercici': ['Cada exercici, ben explicat', 'Com es fa i quins músculs treballes'],
    '4-crea': ['Taules a la teva mida', 'Lliure, feta per a tu o amb pla setmanal'],
    '5-fetes': ['O tria’n una de feta', 'Esquena, pilates, força, cardio…'],
    '6-historial': ['Cada dia compta', 'Calendari, ratxes i rècords'],
    '7-pes': ['Arriba al teu pes', 'Objectiu, evolució i IMC'],
    '8-medalles': ['Guanya medalles', 'Per la constància i l’esforç'],
    '9-resum': ['Resum setmanal i mensual', 'Dies, temps, calories i músculs treballats'],
  },
  en: {
    '1-inici': ['Train at home, at your own pace', 'Your routine, ready in one tap'],
    '2-entrenament': ['With you in every exercise', 'Countdown and voice cues'],
    '3-exercici': ['Every exercise, clearly explained', 'How to do it and which muscles you work'],
    '4-crea': ['Routines made for you', 'Free, made for you or a weekly plan'],
    '5-fetes': ['Or pick a ready-made one', 'Back care, Pilates, strength, cardio…'],
    '6-historial': ['Every day counts', 'Calendar, streaks and records'],
    '7-pes': ['Reach your weight', 'Goal, progress and BMI'],
    '8-medalles': ['Earn medals', 'For consistency and effort'],
    '9-resum': ['Weekly and monthly summary', 'Days, time, calories and muscles worked'],
  },
}[lang];
const BIG = new Set(['4-crea']); // móvil més gran (només la part de baix de la pantalla)
const CARD = { '9-resum': { ca: 'I compara-ho amb la setmana o el mes anterior.', en: 'And compare it with the previous week or month.' }[lang] }; // un tros de pantalla gran, amb una frase a sota
(async () => {
  const out = path.join(__dirname, lang);
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  for (const [name, [t, s]] of Object.entries(TEXTS)) {
    const q = new URLSearchParams({ img: `raw/${lang}/${name}.png`, t, s, ...(BIG.has(name) ? { big: '1' } : {}), ...(CARD[name] ? { card: '1', f: CARD[name] } : {}) });
    await p.goto(`http://127.0.0.1:5174/tools/play/captures/compose.html?${q}`);
    await p.waitForFunction(() => document.body.dataset.ready === '1');
    await p.locator('#c').screenshot({ path: path.join(out, `${name}.jpg`), type: 'jpeg', quality: 90 });
    console.log('ok', lang, name);
  }
  await b.close();
})();
