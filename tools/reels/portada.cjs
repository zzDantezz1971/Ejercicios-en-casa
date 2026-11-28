// Portadas de las publicaciones de Instagram (1080 × 1350): node tools/reels/portada.cjs (con el servidor de desarrollo en marcha)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 540, height: 675 }, deviceScaleFactor: 2 });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  for (const v of ['taules', 'entreno']) {
    await p.goto(`http://127.0.0.1:5174/tools/reels/portada.html?v=${v}&m=lite`);
    await p.waitForFunction(() => window.ready); await p.evaluate(() => window.ready); await p.waitForTimeout(300);
    await p.locator('#stage').screenshot({ path: `/home/user/ejercicios-en-casa/tools/reels/out/${v}-feed/00-entrada.png` });
  }
  await b.close();
})();
