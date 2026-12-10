/* Publicaciones de humor para Instagram (1080 × 1350) con Fit, en el estilo azul de los anuncios.
   Uso: npm run dev y abrir /tools/reels/humor.html?v=dilluns | deu. window.ready dice cuándo está dibujada. */
import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow/latin-600-italic.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-800-italic.css';
import * as THREE from 'three';
import { CATALOG } from '../../src/data/catalog';
import { MannequinScene, type Mood } from '../../src/figure/Mannequin';
import { DEFAULT_ANGLES } from '../../src/data/defaultAngles';
import { setLook } from '../../src/figure/look';

// Fit, el de los vídeos y la app: gafas de sol, barba de tres días, camiseta azul de tirantes, mallas granates y bambas rojas
setLook({ skin: '#C68B62', shirt: '#2F5BEA', shorts: '#7A1F2B', shoe: '#E5484D', glasses: 'sun', beard: 'stubble', hair: 'none', top: 'tank', bottom: 'leggings' }, () => true);

const W = 1080, H = 1350;
const out = document.getElementById('out') as HTMLCanvasElement;
const g = out.getContext('2d')!;
const glc = document.createElement('canvas');
const r = new THREE.WebGLRenderer({ canvas: glc, antialias: true, alpha: true, preserveDrawingBuffer: true });
r.shadowMap.enabled = true;
r.shadowMap.type = THREE.PCFSoftShadowMap;

function rr(x: number, y: number, w: number, h: number, rad: number) {
  g.beginPath();
  g.moveTo(x + rad, y);
  g.arcTo(x + w, y, x + w, y + h, rad);
  g.arcTo(x + w, y + h, x, y + h, rad);
  g.arcTo(x, y + h, x, y, rad);
  g.arcTo(x, y, x + w, y, rad);
  g.closePath();
}
function text(s: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign = 'center') {
  g.font = font;
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = 'alphabetic';
  g.fillText(s, x, y);
}
/** Fondo azul noche de los anuncios. */
function background() {
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#1A285C'); bg.addColorStop(0.4, '#121C42'); bg.addColorStop(0.7, '#0A1030'); bg.addColorStop(1, '#080B18');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  for (const [x, y, rad, a] of [[W * 0.5, H, 700, 0.5], [W * 0.8, H * 0.1, 500, 0.5]] as const) {
    const gl = g.createRadialGradient(x, y, 0, x, y, rad);
    gl.addColorStop(0, `rgba(61,107,245,${a})`); gl.addColorStop(1, 'rgba(61,107,245,0)');
    g.fillStyle = gl; g.fillRect(0, 0, W, H);
  }
}
interface StageOpts { eyesClosed?: boolean; angle?: number; night?: boolean; under?: () => void; over?: () => void; clip?: () => void; dy?: number; dx?: number }
/** Fit haciendo un ejercicio (instante `ms`) dentro del escenario gris de la app (o de noche). */
function fitStage(id: string, ms: number, mood: Mood, x: number, y: number, w: number, h: number, zoom: number, o: StageOpts = {}) {
  const ex = CATALOG.get(id)!;
  const sc = new MannequinScene(ex.motion);
  r.setSize(w, h, false);
  sc.setAspect(w / h);
  sc.angleOffset = o.angle ?? DEFAULT_ANGLES[id] ?? 0;
  sc.placeCamera();
  sc.mood = mood;
  if (o.eyesClosed) (sc as unknown as { blinkOffset: number }).blinkOffset = 4300 - (1000 % 4300) + 20;
  sc.update(ms, 1000);
  sc.camera.zoom = zoom;
  sc.camera.updateProjectionMatrix();
  r.render(sc.scene, sc.camera);
  g.save();
  rr(x, y, w, h, 40);
  const st = g.createLinearGradient(0, y, 0, y + h);
  if (o.night) { st.addColorStop(0, '#1B2546'); st.addColorStop(1, '#0B1022'); } else { st.addColorStop(0, '#485261'); st.addColorStop(1, '#282E37'); }
  g.fillStyle = st; g.fill();
  g.clip();
  o.under?.();
  if (o.clip) { g.save(); o.clip(); g.clip(); }
  g.drawImage(glc, x + (o.dx ?? 0), y + (o.dy ?? 0), w, h);
  if (o.clip) g.restore();
  o.over?.();
  g.restore();
}
/** Etiqueta redonda (pastilla) centrada en x. */
function pill(s: string, cx: number, y: number, bg: string, fg = '#FFFFFF', size = 40) {
  g.font = `700 ${size}px "Barlow Condensed"`;
  const w = g.measureText(s).width + size * 1.4;
  rr(cx - w / 2, y, w, size * 1.6, size * 0.8); g.fillStyle = bg; g.fill();
  text(s, cx, y + size * 1.15, `700 ${size}px "Barlow Condensed"`, fg);
}
const logo = new Image();
logo.src = '/icon-512.png';
/** Abajo: logo pequeño, «KASA FIT» y la frase. */
function brand(line: string) {
  const s = 74, x = 64, y = H - 64 - s;
  g.save(); rr(x, y, s, s, 18); g.clip(); g.drawImage(logo, x, y, s, s); g.restore();
  g.font = '700 46px "Barlow Condensed"';
  text('KASA', x + s + 22, y + s - 14, '700 46px "Barlow Condensed"', '#FFFFFF', 'left');
  const kw = g.measureText('KASA ').width;
  text('FIT', x + s + 22 + kw, y + s - 14, '700 46px "Barlow Condensed"', '#F5BE3C', 'left');
  text(line, W - 64, y + s - 16, '500 32px Barlow', '#DCE2F0', 'right');
}
function title(white: string, blue: string, y: number) {
  text(white.toUpperCase(), W / 2, y, '700 86px "Barlow Condensed"', '#FFFFFF');
  text(blue.toUpperCase(), W / 2, y + 96, 'italic 800 100px "Barlow Condensed"', '#5B86FF');
}
function zzz(x: number, y: number) {
  [0, 1, 2].forEach((k) => text('Z', x + k * 34, y - k * 46, `700 ${40 + k * 14}px "Barlow Condensed"`, `rgba(255,255,255,${0.9 - k * 0.2})`));
}
function drop(x: number, y: number, s: number) {
  g.beginPath(); g.moveTo(x, y - s); g.quadraticCurveTo(x + s * 0.8, y + s * 0.1, x, y + s * 0.7); g.quadraticCurveTo(x - s * 0.8, y + s * 0.1, x, y - s); g.closePath();
  g.fillStyle = '#8FC8FF'; g.fill();
}

/** Cama de lado: cabecero acolchado y almohada (detrás de Fit). */
function bedBack(x: number, by: number, w: number) {
  const hx = x + 6, hw = 64, top = by - 250, bot = by + 150;
  // marco de madera con remate redondeado
  const wood = g.createLinearGradient(hx, 0, hx + hw, 0);
  wood.addColorStop(0, '#6B4430'); wood.addColorStop(0.45, '#A47252'); wood.addColorStop(1, '#5C3A26');
  g.beginPath(); g.moveTo(hx, bot); g.lineTo(hx, top + 40); g.quadraticCurveTo(hx, top, hx + hw / 2, top); g.quadraticCurveTo(hx + hw, top, hx + hw, top + 40); g.lineTo(hx + hw, bot); g.closePath();
  g.fillStyle = wood; g.fill();
  // panel tapizado azul con capitoné
  const ix = hx + 12, iw = hw - 24, it = top + 26, ib = by + 20;
  const pad = g.createLinearGradient(ix, 0, ix + iw, 0);
  pad.addColorStop(0, '#22409E'); pad.addColorStop(0.5, '#3D6BF5'); pad.addColorStop(1, '#22409E');
  rr(ix, it, iw, ib - it, 18); g.fillStyle = pad; g.fill();
  g.fillStyle = 'rgba(10,16,48,.55)';
  for (let yy = it + 34; yy < ib - 20; yy += 46) { g.beginPath(); g.arc(ix + iw / 2, yy, 4, 0, Math.PI * 2); g.fill(); }
  g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(ix + 8, it + 20); g.lineTo(ix + 8, ib - 20); g.stroke();
  // pomos
  for (const px of [hx + 6, hx + hw - 6]) { g.beginPath(); g.arc(px, top + 6, 11, 0, Math.PI * 2); g.fillStyle = '#B98361'; g.fill(); }
  // almohada, justo encima del colchón
  const pcx = x + num('px', 150), pcy = by - num('py', 44);
  const pg = g.createLinearGradient(0, pcy - 34, 0, pcy + 30); pg.addColorStop(0, '#FFFFFF'); pg.addColorStop(1, '#C3CCE0');
  g.beginPath();
  g.moveTo(pcx - 92, pcy + 26); g.quadraticCurveTo(pcx - 104, pcy - 30, pcx - 60, pcy - 34);
  g.quadraticCurveTo(pcx, pcy - 24, pcx + 60, pcy - 34); g.quadraticCurveTo(pcx + 104, pcy - 30, pcx + 92, pcy + 26); g.closePath();
  g.fillStyle = pg; g.fill();
}
/** Colchón, edredón liso y patas (delante de Fit). `top` = altura del edredón sobre el colchón. */
function bedFront(x: number, by: number, w: number, top: number) {
  const x0 = x + 40, x1 = x + w + 20;
  rr(x0, by, x1 - x0, 64, 16); g.fillStyle = '#E8ECF5'; g.fill();
  const wood = g.createLinearGradient(0, by + 56, 0, by + 124);
  wood.addColorStop(0, '#8A5A3B'); wood.addColorStop(1, '#5C3A26');
  rr(x0 - 4, by + 56, x1 - x0 + 8, 66, 12); g.fillStyle = wood; g.fill();
  for (const lx of [x0 + 20, x1 - 70]) { rr(lx, by + 116, 26, 36, 6); g.fillStyle = '#4A2E1E'; g.fill(); }
  // edredón: desde el pecho hasta los pies, plano, con una caída por delante
  const sx = x + num('ex', 225), ty = by - top;
  const shape = () => {
    g.beginPath(); g.moveTo(sx, by + 90);
    g.bezierCurveTo(sx - 14, by, sx - 10, ty + 6, sx + 30, ty);
    g.bezierCurveTo(sx + 110, ty - 10, x1 - 120, ty + 6, x1, ty - 4);
    g.lineTo(x1, by + 90); g.closePath();
  };
  shape();
  const dv = g.createLinearGradient(0, ty, 0, by + 90);
  dv.addColorStop(0, '#F0588A'); dv.addColorStop(1, '#A82556');
  g.fillStyle = dv; g.fill();
  g.save(); shape(); g.clip();
  g.fillStyle = 'rgba(255,255,255,.18)';
  for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(sx + 30 + i * 36 + (r % 2) * 18, ty + 22 + r * 38, 6, 0, Math.PI * 2); g.fill(); }
  // pliegues suaves
  g.strokeStyle = 'rgba(90,10,40,.35)'; g.lineWidth = 4;
  for (const fx of [sx + 120, sx + 210]) { g.beginPath(); g.moveTo(fx, ty + 10); g.quadraticCurveTo(fx + 14, by + 30, fx - 6, by + 90); g.stroke(); }
  g.restore();
  // embozo blanco doblado
  g.beginPath(); g.moveTo(sx, by + 90);
  g.bezierCurveTo(sx - 14, by, sx - 10, ty + 6, sx + 30, ty);
  g.lineTo(sx + 56, ty + 2); g.bezierCurveTo(sx + 22, ty + 12, sx + 14, by, sx + 26, by + 90); g.closePath();
  g.fillStyle = '#F4F6FB'; g.fill();
}
/** Despertador (como el del vídeo «Despertador»). */
function alarm(cx: number, cy: number, sc: number, ringing: boolean, label?: string) {
  g.save(); g.translate(cx, cy); g.scale(sc, sc); g.rotate(ringing ? -0.12 : 0);
  g.fillStyle = '#F5C04A';
  for (const s2 of [-1, 1]) { g.beginPath(); g.arc(s2 * 46, -52, 24, 0, Math.PI * 2); g.fill(); }
  g.beginPath(); g.arc(0, 0, 70, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#121722'; g.beginPath(); g.arc(0, 0, 56, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#F5C04A'; g.lineWidth = 8; g.lineCap = 'round';
  g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -38); g.moveTo(0, 0); g.lineTo(26, 0); g.stroke();
  if (ringing) {
    g.strokeStyle = 'rgba(245,192,74,.85)'; g.lineWidth = 7;
    for (const s2 of [-1, 1]) for (const k of [0, 1]) { g.beginPath(); g.arc(0, 0, 96 + k * 24, s2 < 0 ? Math.PI * 0.8 : -Math.PI * 0.2, s2 < 0 ? Math.PI * 1.2 : Math.PI * 0.2); g.stroke(); }
  }
  g.restore();
  if (label) text(label, cx, cy + 70 * sc + 52, '700 40px "Barlow Condensed"', '#F5C04A');
}
function sparkle(x: number, y: number, s: number, c = '#F5BE3C') {
  g.save(); g.translate(x, y); g.fillStyle = c; g.beginPath();
  for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4, rad = k % 2 ? s * 0.28 : s; g.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); }
  g.closePath(); g.fill(); g.restore();
}
function moon(x: number, y: number, s: number) {
  g.fillStyle = '#F3E6B5'; g.beginPath(); g.arc(x, y, s, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#1B2546'; g.beginPath(); g.arc(x + s * 0.45, y - s * 0.25, s * 0.9, 0, Math.PI * 2); g.fill();
}
function stars(x: number, y: number, w: number, h: number) {
  const pts = [[0.12, 0.1], [0.3, 0.2], [0.5, 0.08], [0.78, 0.16], [0.88, 0.32], [0.2, 0.36], [0.62, 0.3], [0.08, 0.5], [0.92, 0.55]];
  g.fillStyle = 'rgba(255,255,255,.75)';
  for (const [a, b] of pts) { g.beginPath(); g.arc(x + a * w, y + b * h, 2.6, 0, Math.PI * 2); g.fill(); }
}
/** Franja de texto oscura abajo de un escenario. */
function caption(x: number, y: number, w: number, big: string, small: string, color = '#FFFFFF') {
  g.save(); rr(x + 18, y, w - 36, 118, 26); g.fillStyle = 'rgba(8,11,24,.78)'; g.fill(); g.restore();
  text(big, x + w / 2, y + 52, '700 44px "Barlow Condensed"', color);
  text(small, x + w / 2, y + 94, '500 27px Barlow', '#DCE2F0');
}
/** Bocadillo de lo que piensa Fit. */
function bubble(x: number, y: number, w: number, lines: string[], tailX: number, tailY: number) {
  const h = 30 + lines.length * 44;
  g.fillStyle = '#FFFFFF';
  rr(x, y, w, h, 26); g.fill();
  g.beginPath(); g.moveTo(x + w * 0.7, y + h - 2); g.lineTo(tailX, tailY); g.lineTo(x + w * 0.84, y + h - 2); g.closePath(); g.fill();
  lines.forEach((l, k) => text(l, x + w / 2, y + 54 + k * 44, 'italic 600 34px Barlow', '#121722'));
}
/** Barra de arriba del entrenamiento: bloque, «Exercici n de m» y progreso. */
function workoutBar(x: number, y: number, w: number) {
  g.font = '700 34px "Barlow Condensed"';
  const lw = g.measureText('ABDOMINALS').width + 60;
  rr(x, y, lw, 54, 27); g.fillStyle = '#E9467A'; g.fill();
  text('ABDOMINALS', x + lw / 2, y + 39, '700 34px "Barlow Condensed"', '#FFFFFF');
  text('Exercici 4 de 4', x + lw + 22, y + 38, '500 30px Barlow', '#DCE2F0', 'left');
  const bw = (w - 3 * 14) / 4;
  for (let k = 0; k < 4; k++) { rr(x + k * (bw + 14), y + 76, bw, 10, 5); g.fillStyle = k < 3 ? '#E9467A' : 'rgba(233,70,122,.45)'; g.fill(); }
}
/** Targeta petita amb una xifra. */
function stat(x: number, y: number, w: number, label: string, value: string, color: string) {
  rr(x, y, w, 108, 22); g.fillStyle = 'rgba(255,255,255,.07)'; g.fill();
  g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 2; rr(x, y, w, 108, 22); g.stroke();
  text(label, x + 22, y + 38, '600 24px Barlow', '#AEB8D6', 'left');
  text(value, x + 22, y + 88, '700 48px "Barlow Condensed"', color, 'left');
}

const v = new URLSearchParams(location.search).get('v') ?? 'dilluns';
const q = new URLSearchParams(location.search);
const num = (k: string, d: number) => Number(q.get(k) ?? d);

async function draw() {
  await Promise.all(['700 86px "Barlow Condensed"', 'italic 800 100px "Barlow Condensed"', '500 32px Barlow', '600 24px Barlow', 'italic 600 34px Barlow'].map((f) => document.fonts.load(f)));
  await document.fonts.ready;
  await new Promise((res) => (logo.complete ? res(0) : (logo.onload = () => res(0))));
  background();
  if (v === 'dilluns') {
    title('Dilluns', 'Expectativa vs. realitat', 150);
    const y = 300, h = 900, w = 470, gap = 28, x1 = (W - 2 * w - gap) / 2, x2 = x1 + w + gap;
    const jj = CATALOG.get('saltos-de-tijera-jumping-jacks')!;
    fitStage('saltos-de-tijera-jumping-jacks', num('jj', 0.5) * new MannequinScene(jj.motion).motion.total, 'happy', x1, y, w, h, num('z1', 1.18), {
      dy: 10,
      under: () => {
        const sun = g.createRadialGradient(x1 + w / 2, y + 380, 0, x1 + w / 2, y + 380, 330);
        sun.addColorStop(0, 'rgba(245,190,60,.35)'); sun.addColorStop(1, 'rgba(245,190,60,0)');
        g.fillStyle = sun; g.fillRect(x1, y, w, h);
        for (const [a, b, s2] of [[0.14, 0.3, 22], [0.86, 0.26, 26], [0.1, 0.56, 16], [0.9, 0.5, 18], [0.22, 0.17, 14]]) sparkle(x1 + a * w, y + b * h, s2);
      },
    });
    const by = y + num('by', 540); // altura del colchón
    fitStage(q.get('sleep') ?? 'mariposa-tumbado', num('sl', 0), 'relaxed', x2, y, w, h, num('z2', 1.2), {
      eyesClosed: true, night: true, dy: num('dy2', 0), dx: num('dx2', 80), angle: q.get('ang2') === null ? undefined : num('ang2', 0),
      under: () => {
        stars(x2, y, w, h * 0.6); moon(x2 + w * 0.8, y + 190, 42);
        bedBack(x2, by, w);
      },
      // de Fit solo se ve lo que queda fuera del edredón y encima de la almohada
      clip: () => {
        const cx = x2 + num('cx', 242), bottom = by - num('cy', 72), hx = x2 + num('hx', 200), shoulder = by - num('sh', 118);
        g.beginPath(); g.moveTo(x2, y); g.lineTo(hx, y); g.lineTo(hx - 10, shoulder - 24); g.quadraticCurveTo(hx + 26, shoulder - 6, cx, shoulder + 16); g.lineTo(cx, bottom); g.lineTo(x2, bottom); g.closePath();
      },
      over: () => bedFront(x2, by, w, num('dt', 100)),
    });
    // despertadores: el de las 6 sonando; el de la realidad, ajornat
    alarm(x1 + w - 78, y + h - 290, 0.5, true, '06:00');
    alarm(x2 + 84, y + 150, 0.55, false, '09:47');
    zzz(x2 + w * 0.36, y + h * 0.4);
    pill('EXPECTATIVA', x1 + w / 2, y + 28, '#3D6BF5');
    pill('REALITAT', x2 + w / 2, y + 28, '#E9467A');
    caption(x1, y + h - 140, w, '45 MIN DE FORÇA', 'i un batut verd per esmorzar', '#F5BE3C');
    caption(x2, y + h - 140, w, '«5 MINUTS MÉS»', 'ajornat per quarta vegada', '#FF7FA8');
    brand('Dilluns, aquí estem.');
  } else {
    title('Quan l’app diu', '«Últims 10 segons»', 150);
    const x = 64, w = W - 128;
    workoutBar(x, 292, w);
    const y = 410, h = 560;
    fitStage(q.get('ex') ?? 'plancha-frontal', num('ms', 1500), 'effort', x, y, w, h, num('z', 1.02), { angle: q.get('ang') === null ? undefined : num('ang', 0), dy: 40 });
    // gotas de sudor alrededor de la cabeza
    for (const [dx, dy, s2] of [[0.8, 0.3, 20], [0.88, 0.24, 16], [0.94, 0.34, 13], [0.76, 0.4, 12]]) drop(x + w * dx, y + h * dy, s2);
    bubble(x + 34, y + 34, 470, ['«Ja no em noto', 'els braços…»'], x + 470 * 0.95, y + 200);
    // el reloj de la app: 0:10 con el arco casi vacío
    const cx = x + 100, cy = 1100, R = 92;
    g.lineWidth = 18; g.strokeStyle = '#1C2333'; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = '#E9467A'; g.lineCap = 'round'; g.beginPath(); g.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * 0.12); g.stroke();
    text('0:10', cx, cy + 24, '700 72px "Barlow Condensed"', '#FFFFFF');
    text('PLANXA FRONTAL', x + 230, 1040, '700 56px "Barlow Condensed"', '#FFFFFF', 'left');
    stat(x + 230, 1066, 300, 'Temps real', '10 SEGONS', '#FFFFFF');
    stat(x + 550, 1066, w - 550, 'Temps que notes', '10 MINUTS', '#F5BE3C');
    brand('Aguanta, que tu pots!');
  }
}
(window as unknown as { ready: Promise<void> }).ready = draw();
