// Capturas finales para Google Play (1080 × 1920) a partir de raw/<idioma>/: node tools/play/captures/make.cjs ca|en|gl|eu|es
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
  gl: {
    '1-inici': ['Adestra na casa, ao teu ritmo', 'A túa táboa, lista cun toque'],
    '2-entrenament': ['Acompáñate en cada exercicio', 'Conta atrás e avisos por voz'],
    '4-crea': ['Táboas á túa medida', 'Libre, feita para ti ou con plan semanal'],
    '6-historial': ['Cada día conta', 'Calendario, rachas e récords'],
    '7-pes': ['Chega ao teu peso', 'Obxectivo, evolución e IMC'],
    '8-medalles': ['Gaña medallas', 'Pola constancia e o esforzo'],
    '9-resum': ['Resumo semanal e mensual', 'Días, tempo, calorías e músculos traballados'],
  },
  eu: {
    '1-inici': ['Entrenatu etxean, zure erritmoan', 'Zure taula, prest ukitu batez'],
    '2-entrenament': ['Ariketa guztietan zurekin', 'Atzerako kontaketa eta ahots-abisuak'],
    '4-crea': ['Taulak zure neurrira', 'Librea, zuretzat egina edo asteko planarekin'],
    '6-historial': ['Egun bakoitzak balio du', 'Egutegia, segidak eta errekorrak'],
    '7-pes': ['Iritsi zure pisura', 'Helburua, bilakaera eta GMI'],
    '8-medalles': ['Irabazi dominak', 'Konstantziagatik eta ahaleginagatik'],
    '9-resum': ['Asteko eta hileko laburpena', 'Egunak, denbora, kaloriak eta landutako giharrak'],
  },
  es: { // ficha personalizada para Ecuador (español de Latinoamérica)
    '1-inici': ['Entrena en casa, a tu ritmo', 'Tu rutina, lista con un toque'],
    '2-entrenament': ['Te acompaña en cada ejercicio', 'Cuenta regresiva y avisos por voz'],
    '4-crea': ['Rutinas a tu medida', 'Libre, hecha para ti o con plan semanal'],
    '6-historial': ['Cada día cuenta', 'Calendario, rachas y récords'],
    '7-pes': ['Llega a tu peso', 'Objetivo, progreso e IMC'],
    '8-medalles': ['Gana medallas', 'Por la constancia y el esfuerzo'],
    '9-resum': ['Resumen semanal y mensual', 'Días, tiempo, calorías y músculos trabajados'],
  },
}[lang];
const BIG = new Set(['4-crea']); // móvil més gran (només la part de baix de la pantalla)
const CARD = {}; // un tros de pantalla gran, amb una frase a sota: { nom: 'frase' }
const TALL = new Set(['9-resum']); // pantalla sencera i llarga
(async () => {
  const out = path.join(__dirname, lang);
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  for (const [name, [t, s]] of Object.entries(TEXTS)) {
    const q = new URLSearchParams({ img: `raw/${lang}/${name}.png`, t, s, ...(BIG.has(name) ? { big: '1' } : {}), ...(CARD[name] ? { card: '1', f: CARD[name] } : {}), ...(TALL.has(name) ? { tall: '1' } : {}) });
    await p.goto(`http://127.0.0.1:5174/tools/play/captures/compose.html?${q}`);
    await p.waitForFunction(() => document.body.dataset.ready === '1');
    await p.locator('#c').screenshot({ path: path.join(out, `${name}.jpg`), type: 'jpeg', quality: 90 });
    console.log('ok', lang, name);
  }
  await b.close();
})();
