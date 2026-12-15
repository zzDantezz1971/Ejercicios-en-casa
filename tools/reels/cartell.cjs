// Cartell A4 de Kasa Fit en PDF (per imprimir) i PNG (per enviar).
// Cal el servidor de Vite en marxa: npx vite --port 5174 --strictPort --host 127.0.0.1
// Ús: node tools/reels/cartell.cjs [clar]  → tools/reels/out/cartell-kasa-fit.pdf i .png
const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const clar = process.argv[2] === 'clar'; // versió amb fons blanc
  const nom = clar ? 'cartell-kasa-fit-clar' : 'cartell-kasa-fit';
  const out = path.resolve(__dirname, 'out');
  const b = await chromium.launch({ ...(require('fs').existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader'] });
  const p = await b.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 3 });
  await p.goto('http://127.0.0.1:5174/tools/reels/cartell.html' + (clar ? '?clar' : ''));
  await p.waitForFunction(() => window.ready === true, null, { timeout: 30000 });
  await p.screenshot({ path: path.join(out, nom + '.png') });
  await p.pdf({ path: path.join(out, nom + '.pdf'), format: 'A4', printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
  await b.close();
  console.log(path.join(out, nom + '.pdf'));
})().catch((e) => { console.error(e.message); process.exit(1); });
