// Portada de l'anunci (00-entrada) en gallec o basc: node tools/reels/entrada-lang.cjs gl|eu
// (amb el servidor de desenvolupament en marxa). Fa servir les captures de l'app en aquest idioma
// (assets/app-forca-XX.jpg, app-hist-XX.jpg i app-barra-casa-XX.jpg) i tradueix els textos de l'entrada.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const L = process.argv[2];
const T = {
  gl: { h2: 'Exercicios na casa,<br /><em>en galego</em>', chips: ['Gratis', 'Voces en galego', 'Sen anuncios'] },
  eu: { h2: 'Etxeko ariketak,<br /><em>euskaraz</em>', chips: ['Doan', 'Ahotsak euskaraz', 'Iragarkirik gabe'] },
}[L];
(async () => {
  const out = path.join(__dirname, 'out', 'anunci-imatges');
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ ...(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}) });
  const p = await b.newPage({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 2 });
  await p.goto('http://127.0.0.1:5174/tools/reels/anunci.html?v=anunci');
  await p.waitForFunction(() => window.__reel); await p.evaluate(() => window.__reel.ready);
  await p.evaluate(({ T, L }) => {
    document.querySelector('#intro h2').innerHTML = T.h2;
    document.querySelectorAll('.intro-chips span').forEach((s, i) => { s.textContent = T.chips[i]; });
    const set = (sel, f) => { document.querySelector(sel).style.backgroundImage = `url(./assets/${f})`; };
    set('.mini.l', `app-forca-${L}.jpg`); set('.mini.r', `app-hist-${L}.jpg`); set('.mini.c', `app-barra-casa-${L}.jpg`);
  }, { T, L });
  await Promise.all(['forca', 'hist', 'barra-casa'].map((n) => p.evaluate((u) => new Promise((r) => { const i = new Image(); i.onload = r; i.onerror = r; i.src = u; }), `./assets/app-${n}-${L}.jpg`)));
  await p.evaluate(() => window.__reel.render(1300)); await p.waitForTimeout(300);
  await p.locator('#stage').screenshot({ path: path.join(out, `00-entrada-${L}.png`) });
  await b.close();
  console.log('OK', L);
})();
