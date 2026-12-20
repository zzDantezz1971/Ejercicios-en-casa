// Exporta en Fit (un exercici, en un instant) com a GLB + càmera, per renderitzar-lo amb Blender.
// Cal Vite en marxa (port 5174). Ús: node tools/reels/blender/exporta.cjs <exercici> [t] [paràmetres extra] → tools/reels/out/blender/fit.glb i cam.json
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
(async () => {
  const [ex = 'swing-con-pesa-rusa', t = '0.5', extra = ''] = process.argv.slice(2);
  const out = path.resolve(__dirname, '../out/blender');
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ ...(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage();
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto(`http://127.0.0.1:5174/tools/reels/humor.html?v=glb&ex=${ex}&t=${t}&${extra}`);
  await p.waitForFunction(() => window.glb, null, { timeout: 60000 });
  const { glb, cam } = await p.evaluate(() => ({ glb: window.glb, cam: window.cam }));
  fs.writeFileSync(path.join(out, 'fit.glb'), Buffer.from(glb, 'base64'));
  fs.writeFileSync(path.join(out, 'cam.json'), JSON.stringify(cam));
  await b.close();
  console.log(out);
})().catch((e) => { console.error(e.message); process.exit(1); });
