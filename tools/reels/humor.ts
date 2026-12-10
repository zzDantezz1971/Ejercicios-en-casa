/* Publicaciones de humor para Instagram (1080 × 1350) con Fit, en el estilo azul de los anuncios.
   Uso: npm run dev y abrir /tools/reels/humor.html?v=dilluns | deu. window.ready dice cuándo está dibujada. */
import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-600.css';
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
/** Fit haciendo un ejercicio (instante `ms`) dentro del escenario gris de la app. */
function fitStage(id: string, ms: number, mood: Mood, x: number, y: number, w: number, h: number, zoom: number, eyesClosed = false, angle?: number) {
  const ex = CATALOG.get(id)!;
  const sc = new MannequinScene(ex.motion);
  r.setSize(w, h, false);
  sc.setAspect(w / h);
  sc.angleOffset = angle ?? DEFAULT_ANGLES[id] ?? 0;
  sc.placeCamera();
  sc.mood = mood;
  if (eyesClosed) (sc as unknown as { blinkOffset: number }).blinkOffset = 4300 - (1000 % 4300) + 20;
  sc.update(ms, 1000);
  sc.camera.zoom = zoom;
  sc.camera.updateProjectionMatrix();
  r.render(sc.scene, sc.camera);
  g.save();
  rr(x, y, w, h, 40);
  const st = g.createLinearGradient(0, y, 0, y + h);
  st.addColorStop(0, '#485261'); st.addColorStop(1, '#282E37');
  g.fillStyle = st; g.fill();
  g.clip();
  g.drawImage(glc, x, y, w, h);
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

const v = new URLSearchParams(location.search).get('v') ?? 'dilluns';
const q = new URLSearchParams(location.search);
const num = (k: string, d: number) => Number(q.get(k) ?? d);

async function draw() {
  await Promise.all(['700 86px "Barlow Condensed"', 'italic 800 100px "Barlow Condensed"', '500 32px Barlow'].map((f) => document.fonts.load(f)));
  await document.fonts.ready;
  await new Promise((res) => (logo.complete ? res(0) : (logo.onload = () => res(0))));
  background();
  if (v === 'dilluns') {
    title('Dilluns', 'Expectativa vs. realitat', 150);
    const y = 330, h = 800, w = 460, gap = 32, x1 = (W - 2 * w - gap) / 2, x2 = x1 + w + gap;
    const jj = CATALOG.get('saltos-de-tijera-jumping-jacks')!;
    fitStage('saltos-de-tijera-jumping-jacks', num('jj', 0.5) * new MannequinScene(jj.motion).motion.total, 'happy', x1, y, w, h, num('z1', 1.0));
    fitStage(q.get('sleep') ?? 'torsion-lumbar-tumbado', num('sl', 0), 'relaxed', x2, y, w, h, num('z2', 1.0), true);
    zzz(x2 + w * 0.62, y + h * 0.42);
    pill('EXPECTATIVA', x1 + w / 2, y + 28, '#3D6BF5');
    pill('REALITAT', x2 + w / 2, y + 28, '#E9467A');
    brand('Dilluns, aquí estem.');
  } else {
    title('Quan l’app diu', '«Últims 10 segons»', 150);
    const x = 64, y = 330, w = W - 128, h = 640;
    fitStage(q.get('ex') ?? 'plancha-frontal', num('ms', 1500), 'effort', x, y, w, h, num('z', 1.0), false, q.get('ang') === null ? undefined : num('ang', 0));
    // gotas de sudor alrededor de la cabeza
    for (const [dx, dy, s] of [[0.84, 0.26, 18], [0.92, 0.22, 14], [0.98, 0.34, 12], [0.8, 0.36, 11]]) drop(x + w * dx, y + h * dy, s);
    // el reloj de la app: 0:10 con el arco casi vacío
    const cx = 220, cy = 1090, R = 92;
    g.lineWidth = 18; g.strokeStyle = '#1C2333'; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = '#E9467A'; g.lineCap = 'round'; g.beginPath(); g.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * 0.12); g.stroke();
    text('0:10', cx, cy + 22, '700 70px "Barlow Condensed"', '#FFFFFF');
    text('ELS 10 SEGONS', 360, 1078, '700 56px "Barlow Condensed"', '#FFFFFF', 'left');
    text('MÉS LLARGS DE LA TEVA VIDA', 360, 1136, '700 44px "Barlow Condensed"', '#F5BE3C', 'left');
    brand('Aguanta, que tu pots!');
  }
}
(window as unknown as { ready: Promise<void> }).ready = draw();
