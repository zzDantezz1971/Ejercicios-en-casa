// Imatge d'Instagram «Rutines de la setmana», estil 3D modern (1080×1350): targetes de vidre, llums i en Fit renderitzat amb Blender.
// Cal Vite en marxa (port 5174) i el Python amb bpy (BPY=/camí/al/python; vegeu tools/reels/blender/).
// Ús: node tools/reels/setmana3d.cjs 2026-12-21 [exercici-de-fit] ["t=0.5&ang=0"] → tools/reels/out/setmana3d-<data>.png
// Amb NOREND=1 reaprofita el render d'en Fit que ja hi hagi (tools/reels/out/blender/fit.png).
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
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
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const b64 = (f) => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');

(async () => {
  const [dia, ex = 'saltos-de-tijera-jumping-jacks', extra = ''] = process.argv.slice(2);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia ?? '')) throw new Error('Falta la data del dilluns (AAAA-MM-DD)');
  const { rutines } = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/rutina-setmana.json'), 'utf8'));
  const e = rutines.find((r) => r.desde === dia);
  if (!e) throw new Error(`No hi ha rutina per al ${dia}`);
  const equip = e.amb?.equip ?? [];
  const [y, m, d] = dia.split('-').map(Number);
  const launch = { ...(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] };

  // 1) dades de les dues targetes de «Taules fetes» (tal com les ensenya l'app aquella setmana)
  const b = await chromium.launch(launch);
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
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
  const cards = await p.evaluate(() => [...document.querySelectorAll('.weekly-box .maker-weekly')].map((c) => {
    const tag = c.querySelector('.maker-weekly-tag');
    return {
      icon: c.querySelector('.maker-opt-icon svg')?.outerHTML ?? '',
      tagIcon: tag?.querySelector('svg')?.outerHTML ?? '', tag: tag?.textContent.trim() ?? '',
      forYou: c.querySelector('.weekly-foryou')?.textContent.trim() ?? '',
      name: c.querySelector('strong')?.textContent.trim() ?? '',
      desc: c.querySelector('.muted')?.textContent.trim() ?? '',
      clock: c.querySelector('.maker-meta > svg')?.outerHTML ?? '',
      min: [...(c.querySelector('.maker-meta')?.childNodes ?? [])].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(' '),
      pills: [...c.querySelectorAll('.sec-pill')].map((s) => ({ sec: (s.getAttribute('style').match(/--sec-(\w+)/) || [])[1], svg: s.querySelector('svg')?.outerHTML ?? '', n: s.textContent.trim() })),
    };
  }));
  await b.close();
  if (cards.length < 2) throw new Error("No s'han trobat les dues targetes de la setmana");

  // 2) en Fit renderitzat amb Blender
  const bdir = path.join(ROOT, 'tools/reels/out/blender');
  if (!process.env.NOREND) {
    execFileSync('node', [path.join(__dirname, 'blender/exporta.cjs'), ex, new URLSearchParams(extra).get('t') ?? '0.5', extra], { stdio: 'inherit' });
    execFileSync(process.env.BPY ?? 'python3', [path.join(__dirname, 'blender/render.py'), bdir, process.env.SAMPLES ?? '128', '900'], { stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, KEY: process.env.KEY ?? '1.1', RIM: process.env.RIM ?? '1.8' } });
  }
  const fit = b64(path.join(bdir, 'fit.png'));
  const logo = b64(path.join(ROOT, 'public/icon-512.png'));

  // 3) la imatge
  const SEC = { warm: ['#FF7A33', '#FFE6D6'], weights: ['#4F78FF', '#DCE5FF'], abs: ['#F24C82', '#FFDCE8'], stretch: ['#17B3A5', '#D3F5F1'] };
  // primer la de sense material (la que tothom pot fer), després la de material
  const order = [cards[1], cards[0]];
  const cardHtml = (c) => `
    <div class="card">
      <div class="tile">${c.icon}</div>
      <div class="body">
        <div class="row">${c.tag ? `<span class="tag">${c.tagIcon}${esc(c.tag)}</span>` : ''}${c.forYou ? `<span class="you">✓ ${esc(c.forYou)}</span>` : ''}</div>
        <h3>${esc(c.name)}</h3>
        <p>${esc(c.desc)}</p>
        <div class="meta">${c.clock}<span>${esc(c.min)}</span></div>
        <div class="pills">${c.pills.map((s) => `<span class="pill" style="--c:${(SEC[s.sec] ?? SEC.weights)[0]};--bg:${(SEC[s.sec] ?? SEC.weights)[1]}">${s.svg}${esc(s.n)}</span>`).join('')}</div>
      </div>
      <span class="chev">›</span>
    </div>`;
  const ico = {
    dumbbell: '<path d="M3 10v4M6 8v8M18 8v8M21 10v4M6 12h12"/>',
    pulse: '<path d="M3 12h4l2-5 4 10 2-5h6"/>',
    cal: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16M9 15l2 2 4-4"/>',
    chart: '<path d="M6 19v-5M12 19V9M18 19V5"/>',
  };
  const float = (k, x, y, s, rot) => `<div class="float" style="left:${x}px;top:${y}px;width:${s}px;height:${s}px;transform:rotate(${rot}deg)"><svg viewBox="0 0 24 24">${ico[k]}</svg></div>`;
  const html = `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,700;0,800;1,700;1,800&family=Barlow:wght@500;600;700&display=block" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0}
body{width:1080px;height:1350px;overflow:hidden;font-family:Barlow,sans-serif;color:#141B33;
 background:radial-gradient(900px 700px at 78% 52%,#22307A 0%,rgba(34,48,122,0) 60%),radial-gradient(700px 600px at 10% 90%,#2A1C6E 0%,rgba(42,28,110,0) 60%),linear-gradient(160deg,#0A1033 0%,#0D1748 45%,#090E2C 100%)}
.waves{position:absolute;inset:0}
.title{position:absolute;left:64px;top:64px;font-family:'Barlow Condensed';font-style:italic;font-weight:800;line-height:.9;letter-spacing:-.5px}
.title .a{font-size:94px;background:linear-gradient(180deg,#FFFFFF,#C9D2F2);-webkit-background-clip:text;color:transparent;filter:drop-shadow(0 4px 0 rgba(0,0,0,.25))}
.title .b{font-size:116px;background:linear-gradient(90deg,#C6A8FF 0%,#8E8CFF 45%,#5CC8FF 100%);-webkit-background-clip:text;color:transparent;filter:drop-shadow(0 0 18px rgba(124,140,255,.55))}
.title .bar{margin-top:22px;width:300px;height:9px;border-radius:9px;background:linear-gradient(90deg,#7C6CFF,#4FC3FF);box-shadow:0 0 22px #5C9CFF}
.chev2{position:absolute;left:462px;top:76px;font:800 54px 'Barlow Condensed';color:#7FA2FF;letter-spacing:-8px;text-shadow:0 0 14px #5B86FF}
.week{position:absolute;right:56px;top:70px;width:440px;padding:22px 26px 26px 120px;border-radius:30px;background:linear-gradient(160deg,rgba(255,255,255,.16),rgba(255,255,255,.05));border:1.5px solid rgba(255,255,255,.28);box-shadow:0 20px 50px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.35)}
.week .cal{position:absolute;left:-14px;top:-14px;width:112px;height:112px;border-radius:30px;display:grid;place-items:center;background:linear-gradient(145deg,#8F7CFF,#4B5BEA);box-shadow:0 14px 30px rgba(60,60,200,.6),inset 0 2px 0 rgba(255,255,255,.5),inset 0 -6px 12px rgba(0,0,0,.25)}
.week .cal svg{width:58px;height:58px;stroke:#fff;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.week .nova{font:italic 800 46px 'Barlow Condensed';color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.3)}
.dates{position:absolute;right:56px;top:178px;padding:14px 34px;border-radius:999px;font:italic 800 46px 'Barlow Condensed';color:#1B1405;background:linear-gradient(180deg,#FFE27A,#F5BE3C 55%,#E39B12);box-shadow:0 0 34px rgba(255,196,60,.55),0 12px 26px rgba(0,0,0,.35),inset 0 2px 0 rgba(255,255,255,.7)}
.cards{position:absolute;left:52px;top:300px;width:548px;display:flex;flex-direction:column;gap:30px}
.card{position:relative;display:flex;gap:20px;align-items:center;padding:28px 54px 28px 24px;border-radius:38px;
 background:linear-gradient(160deg,rgba(255,255,255,.93),rgba(226,233,255,.86));border:2px solid rgba(255,255,255,.9);
 box-shadow:0 0 0 2px rgba(140,160,255,.45),0 0 40px rgba(110,140,255,.35),0 26px 50px rgba(0,0,0,.45),inset 0 -10px 30px rgba(120,140,255,.18)}
.tile{flex:none;width:92px;height:92px;border-radius:26px;display:grid;place-items:center;background:linear-gradient(145deg,#EEF2FF,#C9D4FF);box-shadow:0 10px 18px rgba(60,80,200,.28),inset 0 2px 0 #fff,inset 0 -5px 10px rgba(80,100,220,.25)}
.tile svg{width:52px;height:52px;color:#3D5BEA}
.body{min-width:0}
.row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.tag{display:inline-flex;align-items:center;gap:8px;padding:6px 16px;border-radius:999px;font:700 23px Barlow;letter-spacing:.04em;text-transform:uppercase;color:#fff;background:linear-gradient(90deg,#5B5BF0,#3F7BFF);box-shadow:0 6px 14px rgba(70,90,240,.4)}
.tag svg{width:24px;height:24px}
.you{padding:6px 14px;border-radius:999px;font:700 21px Barlow;color:#0E7A45;background:linear-gradient(180deg,#C9F7DA,#9CEBBB);box-shadow:0 4px 10px rgba(30,160,90,.25)}
h3{margin:12px 0 8px;font:700 36px/1.08 Barlow;color:#121833}
p{font:500 22px/1.35 Barlow;color:#4A5370}
.meta{display:flex;align-items:center;gap:8px;margin-top:12px;font:600 24px Barlow;color:#2B3350}
.meta svg{width:26px;height:26px}
.pills{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}
.pill{display:inline-flex;align-items:center;gap:7px;padding:6px 16px;border-radius:999px;font:700 24px Barlow;color:var(--c);background:var(--bg);box-shadow:0 5px 10px rgba(0,0,0,.12),inset 0 1px 0 rgba(255,255,255,.8)}
.pill svg{width:22px;height:22px}
.chev{position:absolute;right:20px;top:50%;transform:translateY(-50%);width:44px;height:44px;border-radius:50%;display:grid;place-items:center;font:700 34px/1 Barlow;color:#2B3350;background:#fff;box-shadow:0 4px 12px rgba(0,0,0,.18)}
.stage{position:absolute;left:600px;top:300px;width:480px;height:760px}
.podium{position:absolute;left:640px;top:925px;width:400px;height:120px}
.fit{position:absolute;left:var(--fx);top:var(--fy);height:var(--fh)}
.bubble{position:absolute;left:680px;top:290px;padding:18px 34px;border-radius:40px;font:italic 800 50px 'Barlow Condensed';color:#141B33;background:linear-gradient(180deg,#FFFFFF,#DCE4FF);box-shadow:0 0 30px rgba(140,170,255,.45),0 14px 28px rgba(0,0,0,.35)}
.bubble:after{content:'';position:absolute;left:130px;bottom:-26px;border:16px solid transparent;border-top:28px solid #DCE4FF;border-bottom:0}
.float{position:absolute;border-radius:24px;display:grid;place-items:center;background:linear-gradient(150deg,rgba(120,150,255,.38),rgba(60,80,200,.18));border:1.5px solid rgba(160,185,255,.55);box-shadow:0 0 24px rgba(90,130,255,.35),0 12px 24px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.4)}
.float svg{width:56%;height:56%;fill:none;stroke:#D9E3FF;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 0 6px #8FB0FF)}
.prem{position:absolute;left:640px;top:1092px;width:390px;padding:20px 0;border-radius:999px;text-align:center;font:italic 800 48px 'Barlow Condensed';color:#1B1405;background:linear-gradient(180deg,#FFE27A,#F5BE3C 55%,#E39B12);box-shadow:0 0 40px rgba(255,196,60,.55),0 14px 28px rgba(0,0,0,.4),inset 0 2px 0 rgba(255,255,255,.7)}
.trial{position:absolute;left:640px;top:1210px;width:390px;text-align:center;font:italic 600 32px Barlow;color:#DCE2F0}
.brand{position:absolute;left:64px;bottom:56px;display:flex;align-items:center;gap:22px}
.brand img{width:96px;height:96px;border-radius:26px;box-shadow:0 0 0 2px rgba(140,160,255,.5),0 0 28px rgba(90,130,255,.5)}
.brand .sep{width:2px;height:60px;background:rgba(255,255,255,.3)}
.brand b{font:italic 800 58px 'Barlow Condensed';color:#fff}.brand b span{color:#F5BE3C}
</style></head><body>
<svg class="waves" viewBox="0 0 1080 1350" preserveAspectRatio="none">
 <defs>
  <linearGradient id="w1" x1="0" x2="1"><stop offset="0" stop-color="#7C5CFF" stop-opacity="0"/><stop offset=".5" stop-color="#7C6CFF" stop-opacity=".55"/><stop offset="1" stop-color="#3FA9FF" stop-opacity=".2"/></linearGradient>
  <linearGradient id="w2" x1="0" x2="1"><stop offset="0" stop-color="#3F7BFF" stop-opacity=".0"/><stop offset=".6" stop-color="#4F8BFF" stop-opacity=".45"/><stop offset="1" stop-color="#9F7BFF" stop-opacity=".1"/></linearGradient>
  <filter id="bl"><feGaussianBlur stdDeviation="6"/></filter>
 </defs>
 <path d="M0 1240 C 260 1160, 520 1330, 1080 1150 L1080 1350 L0 1350Z" fill="url(#w1)" opacity=".55"/>
 <path d="M0 1290 C 300 1210, 640 1360, 1080 1230" stroke="#8FA8FF" stroke-opacity=".5" stroke-width="3" fill="none" filter="url(#bl)"/>
 <path d="M520 0 C 700 120, 860 40, 1080 160 L1080 0Z" fill="url(#w2)" opacity=".6"/>
 <path d="M0 640 C 200 560, 380 700, 640 600" stroke="#6C7CFF" stroke-opacity=".25" stroke-width="2" fill="none"/>
</svg>
<div class="title"><div class="a">RUTINES DE</div><div class="b">LA SETMANA</div><div class="bar"></div></div>
<div class="chev2">›››</div>
<div class="week"><div class="cal"><svg viewBox="0 0 24 24">${ico.cal}</svg></div><div class="nova">Nova cada dilluns</div></div>
<div class="dates">${esc(rang(dia))}</div>
<div class="cards">${order.map(cardHtml).join('')}</div>
<svg class="podium" viewBox="0 0 400 120">
 <defs><radialGradient id="pd" cx=".5" cy=".4" r=".6"><stop offset="0" stop-color="#3A4FB8"/><stop offset="1" stop-color="#121A4A"/></radialGradient>
 <filter id="gl"><feGaussianBlur stdDeviation="5"/></filter></defs>
 <ellipse cx="200" cy="74" rx="180" ry="36" fill="#0B1030"/>
 <ellipse cx="200" cy="60" rx="180" ry="38" fill="url(#pd)"/>
 <ellipse cx="200" cy="60" rx="180" ry="38" fill="none" stroke="#6FA0FF" stroke-width="4" filter="url(#gl)"/>
 <ellipse cx="200" cy="60" rx="180" ry="38" fill="none" stroke="#B9CEFF" stroke-width="1.5"/>
</svg>
${float('dumbbell', 982, 560, 84, 8)}${float('pulse', 628, 640, 80, -6)}${float('cal', 984, 760, 84, 10)}${float('chart', 632, 820, 76, -8)}
<img class="fit" id="fit" src="${fit}">
<div class="bubble">Tria la teva!</div>
<div class="prem">★ FES-TE PRÈMIUM</div>
<div class="trial">🎁 7 dies de prova gratis</div>
<div class="brand"><img src="${logo}"><span class="sep"></span><b>KASA <span>FIT</span></b></div>
</body></html>`;
  const out = path.join(ROOT, `tools/reels/out/setmana3d-${dia}.png`);
  const b2 = await chromium.launch(launch);
  const r = await b2.newPage({ viewport: { width: 1080, height: 1350 } });
  await r.setContent(html, { waitUntil: 'networkidle' });
  await r.evaluate(() => document.fonts.ready);
  // en Fit: es retalla la part transparent i es posa amb els peus sobre la plataforma
  await r.evaluate(async (q) => {
    const im = document.getElementById('fit'); await im.decode();
    const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
    const g = c.getContext('2d'); g.drawImage(im, 0, 0);
    const a = g.getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, x1 = 0, y0 = c.height, y1 = 0;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (a[(y * c.width + x) * 4 + 3] > 200) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const fh = q.fh, k = fh / (y1 - y0);
    im.style.setProperty('--fh', c.height * k + 'px');
    im.style.setProperty('--fx', (q.cx - ((x0 + x1) / 2) * k) + 'px');
    im.style.setProperty('--fy', (q.feet - y1 * k) + 'px');
  }, { fh: Number(new URLSearchParams(extra).get('fh') ?? 600), cx: Number(new URLSearchParams(extra).get('fx') ?? 830), feet: Number(new URLSearchParams(extra).get('fy') ?? 990) });
  await r.waitForTimeout(300);
  await r.screenshot({ path: out });
  await b2.close();
  console.log(out);
})().catch((err) => { console.error(err.message); process.exit(1); });
