/* Publicaciones de humor para Instagram (1080 × 1350) con Fit, en el estilo azul de los anuncios.
   Uso: npm run dev y abrir /tools/reels/humor.html?v=dilluns | deu | torrons | reis. window.ready dice cuándo está dibujada. */
import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow/latin-600-italic.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-800-italic.css';
import '@fontsource/caveat/latin-700.css';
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
interface StageOpts { eyesClosed?: boolean; angle?: number; night?: boolean; under?: () => void; over?: () => void; clip?: () => void; dy?: number; dx?: number; scale?: number; noMat?: boolean }
/** Fit haciendo un ejercicio (instante `ms`) dentro del escenario gris de la app (o de noche). */
function fitStage(id: string, ms: number, mood: Mood, x: number, y: number, w: number, h: number, zoom: number, o: StageOpts = {}) {
  const ex = CATALOG.get(id)!;
  const sc = new MannequinScene(ex.motion);
  const k = o.scale ?? 1;
  r.setSize(w * k, h * k, false);
  sc.setAspect(w / h);
  sc.angleOffset = o.angle ?? DEFAULT_ANGLES[id] ?? 0;
  sc.placeCamera();
  // sin esterilla ni sombra del suelo (p. ej. para meterlo en la cama)
  if (o.noMat) sc.scene.traverse((m) => { if (m instanceof THREE.Mesh && ((!m.castShadow && m.geometry instanceof THREE.BoxGeometry) || m.material instanceof THREE.ShadowMaterial)) m.visible = false; });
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
  g.drawImage(glc, x + (o.dx ?? 0), y + (o.dy ?? 0), w * k, h * k);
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

/** Cama de lado: la almohada (detrás de Fit). */
function bedBack(x: number, by: number, w: number) {
  // almohada, justo encima del colchón
  const pcx = x + num('px', 150), pcy = by - num('py', 58);
  const pg = g.createLinearGradient(0, pcy - 34, 0, by); pg.addColorStop(0, '#FFFFFF'); pg.addColorStop(1, '#C3CCE0');
  g.beginPath();
  g.moveTo(pcx - 92, by + 4); g.quadraticCurveTo(pcx - 104, pcy - 30, pcx - 60, pcy - 34);
  g.quadraticCurveTo(pcx, pcy - 24, pcx + 60, pcy - 34); g.quadraticCurveTo(pcx + 104, pcy - 30, pcx + 92, by + 4); g.closePath();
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
  const sx = x + num('ex', 170), ty = by - top;
  const shape = () => {
    g.beginPath(); g.moveTo(sx, by + 90);
    g.bezierCurveTo(sx - 14, by, sx - 10, ty + 6, sx + 30, ty);
    g.bezierCurveTo(sx + 110, ty - 6, x1 - 140, ty + 20, x1, ty + 34);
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

/* ---------- Navidad ---------- */
/** Gorro de Papá Noel centrado en (x, y) = centro de la banda blanca, ancho s, inclinado `rot`. */
function santaHat(x: number, y: number, s: number, rot: number) {
  g.save(); g.translate(x, y); g.rotate(rot);
  const red = g.createLinearGradient(-s / 2, 0, s / 2, 0);
  red.addColorStop(0, '#B3122E'); red.addColorStop(0.5, '#E5303F'); red.addColorStop(1, '#A10F28');
  g.beginPath(); g.moveTo(-s * 0.46, 0);
  g.bezierCurveTo(-s * 0.4, -s * 0.7, s * 0.2, -s * 0.95, s * 0.62, -s * 0.55);
  g.bezierCurveTo(s * 0.4, -s * 0.5, s * 0.36, -s * 0.3, s * 0.46, 0); g.closePath();
  g.fillStyle = red; g.fill();
  const fur = (cx: number, cy: number, rx: number, ry: number) => { g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.fill(); };
  g.fillStyle = '#F4F6FB';
  rr(-s * 0.54, -s * 0.1, s * 1.08, s * 0.24, s * 0.12); g.fill();
  fur(s * 0.64, -s * 0.55, s * 0.13, s * 0.13);
  g.restore();
}
function snowflake(x: number, y: number, s: number, a = 0.8) {
  g.save(); g.translate(x, y); g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = Math.max(2, s / 7); g.lineCap = 'round';
  for (let k = 0; k < 3; k++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(-s, 0); g.lineTo(s, 0); g.stroke(); }
  g.restore();
}
/** Guirnalda de luces de colores de x0 a x1. */
function lights(x0: number, x1: number, y: number, sag: number) {
  g.strokeStyle = '#1E5B3A'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(x0, y); g.quadraticCurveTo((x0 + x1) / 2, y + sag * 2, x1, y); g.stroke();
  const cols = ['#F5BE3C', '#E9467A', '#5B86FF', '#4CD38A'];
  for (let i = 1; i < 12; i++) {
    const t = i / 12, lx = x0 + (x1 - x0) * t, ly = (1 - t) * (1 - t) * y + 2 * (1 - t) * t * (y + sag * 2) + t * t * y;
    const c = cols[i % 4];
    const gl = g.createRadialGradient(lx, ly + 14, 0, lx, ly + 14, 30); gl.addColorStop(0, c + '88'); gl.addColorStop(1, c + '00');
    g.fillStyle = gl; g.fillRect(lx - 30, ly - 16, 60, 60);
    g.beginPath(); g.ellipse(lx, ly + 14, 8, 12, 0, 0, Math.PI * 2); g.fillStyle = c; g.fill();
  }
}
function gift(x: number, y: number, w: number, h: number, box: string, ribbon: string) {
  rr(x, y, w, h, 8); g.fillStyle = box; g.fill();
  g.fillStyle = ribbon; g.fillRect(x + w / 2 - 7, y, 14, h); g.fillRect(x, y + h * 0.35, w, 12);
  g.strokeStyle = ribbon; g.lineWidth = 8;
  g.beginPath(); g.ellipse(x + w / 2 - 16, y - 8, 16, 10, -0.4, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.ellipse(x + w / 2 + 16, y - 8, 16, 10, 0.4, 0, Math.PI * 2); g.stroke();
}
/** Torró de Xixona (pastilla con almendras y un mordisco). */
function torro(cx: number, cy: number, s: number) {
  const c = document.createElement('canvas'); c.width = c.height = Math.ceil(s * 3);
  const t = c.getContext('2d')!, o = s * 1.5;
  t.translate(o, o); t.rotate(-0.12);
  const box = (x: number, y: number, w: number, h: number, rad: number) => { t.beginPath(); t.roundRect(x, y, w, h, rad); };
  box(-s, -s * 0.38, s * 2, s * 0.76, s * 0.12); t.fillStyle = '#E9C98B'; t.fill();
  box(-s, -s * 0.38, s * 2, s * 0.16, s * 0.08); t.fillStyle = '#F6E7C3'; t.fill();
  t.fillStyle = '#B07A42';
  for (const [a, b] of [[-0.6, 0.05], [-0.1, 0.18], [0.45, 0], [0.8, 0.2], [-0.35, -0.05], [0.15, -0.02]]) { t.beginPath(); t.ellipse(a * s, b * s, s * 0.13, s * 0.08, 0.4, 0, Math.PI * 2); t.fill(); }
  t.globalCompositeOperation = 'destination-out';
  for (const [a, b] of [[1, -0.25], [1.05, 0.05], [0.98, 0.32]]) { t.beginPath(); t.arc(a * s, b * s, s * 0.17, 0, Math.PI * 2); t.fill(); }
  g.drawImage(c, cx - o, cy - o);
}
/** Tortell de Reis (rosco con fruta confitada). */
function tortell(cx: number, cy: number, s: number) {
  g.save(); g.translate(cx, cy);
  g.beginPath(); g.ellipse(0, 0, s, s * 0.6, 0, 0, Math.PI * 2); g.ellipse(0, -s * 0.02, s * 0.4, s * 0.22, 0, 0, Math.PI * 2, true);
  const d = g.createLinearGradient(0, -s * 0.6, 0, s * 0.6); d.addColorStop(0, '#E2A458'); d.addColorStop(1, '#A8632A');
  g.fillStyle = d; g.fill('evenodd');
  g.fillStyle = '#FFFFFF';
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; g.beginPath(); g.arc(Math.cos(a) * s * 0.7, Math.sin(a) * s * 0.42 - 4, 3.5, 0, Math.PI * 2); g.fill(); }
  for (const [a, c] of [[0.3, '#E5303F'], [1.5, '#4CD38A'], [2.6, '#F5BE3C'], [3.8, '#E5303F'], [5, '#4CD38A']] as const) {
    g.beginPath(); g.ellipse(Math.cos(a) * s * 0.7, Math.sin(a) * s * 0.42 - 4, s * 0.12, s * 0.07, a, 0, Math.PI * 2); g.fillStyle = c; g.fill();
  }
  g.restore();
}
/** Plato de canelones de Sant Esteve. */
function canelons(cx: number, cy: number, s: number) {
  g.save(); g.translate(cx, cy);
  g.beginPath(); g.ellipse(0, s * 0.1, s * 1.05, s * 0.5, 0, 0, Math.PI * 2); g.fillStyle = '#E8ECF5'; g.fill();
  g.beginPath(); g.ellipse(0, s * 0.05, s * 0.85, s * 0.38, 0, 0, Math.PI * 2); g.fillStyle = '#C9D1E3'; g.fill();
  for (const dx of [-0.42, 0, 0.42]) {
    rr(dx * s - s * 0.2, -s * 0.28, s * 0.4, s * 0.62, s * 0.18); g.fillStyle = '#F3E3B5'; g.fill();
    g.beginPath(); g.ellipse(dx * s, -s * 0.2, s * 0.2, s * 0.1, 0, 0, Math.PI * 2); g.fillStyle = '#FFF6DA'; g.fill();
    g.fillStyle = '#D9822B'; for (const k of [-0.1, 0.05, 0.18]) { g.beginPath(); g.arc(dx * s + k * s * 0.6, -s * 0.12 + k * s, s * 0.04, 0, Math.PI * 2); g.fill(); }
  }
  // vapor
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 5; g.lineCap = 'round';
  for (const dx of [-0.35, 0.05, 0.45]) { g.beginPath(); g.moveTo(dx * s, -s * 0.45); g.bezierCurveTo(dx * s - 14, -s * 0.6, dx * s + 14, -s * 0.75, dx * s, -s * 0.92); g.stroke(); }
  g.restore();
}
/** Tarjeta de equivalencia: dibujo a la izquierda, texto a la derecha. */
function equivCard(x: number, y: number, w: number, h: number, icon: () => void, label: string, value: string[], color: string) {
  rr(x, y, w, h, 30); g.fillStyle = 'rgba(8,11,24,.72)'; g.fill();
  g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 2; g.stroke();
  icon();
  text(label, x + 196, y + 64, '600 28px Barlow', '#AEB8D6', 'left');
  value.forEach((l, i) => text(l, x + 196, y + 128 + i * 56, '700 58px "Barlow Condensed"', color, 'left'));
}
/** Aureola dorada de «m'he portat bé». */
function halo(cx: number, cy: number, rx: number) {
  g.save(); g.shadowColor = 'rgba(245,190,60,.9)'; g.shadowBlur = 24;
  g.strokeStyle = '#FFD46B'; g.lineWidth = 9;
  g.beginPath(); g.ellipse(cx, cy, rx, rx * 0.26, 0, 0, Math.PI * 2); g.stroke();
  g.restore();
}
function crown(cx: number, cy: number, s: number, c: string) {
  g.save(); g.translate(cx, cy);
  g.beginPath(); g.moveTo(-s, s * 0.5); g.lineTo(-s, -s * 0.3); g.lineTo(-s * 0.5, s * 0.1); g.lineTo(0, -s * 0.6); g.lineTo(s * 0.5, s * 0.1); g.lineTo(s, -s * 0.3); g.lineTo(s, s * 0.5); g.closePath();
  g.fillStyle = c; g.fill();
  g.fillStyle = '#E9467A'; g.beginPath(); g.arc(0, s * 0.22, s * 0.14, 0, Math.PI * 2); g.fill();
  for (const dx of [-1, 0, 1]) { g.fillStyle = '#FFF1C2'; g.beginPath(); g.arc(dx * (dx ? s : 0), dx ? -s * 0.34 : -s * 0.64, s * 0.1, 0, Math.PI * 2); g.fill(); }
  g.restore();
}
/** Carta a los Reyes: papel de libreta con letra a mano. */
function letter(x: number, y: number, w: number, h: number, rot: number, lines: Array<[string, string?]>) {
  g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(rot); g.translate(-w / 2, -h / 2);
  g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 40; g.shadowOffsetY = 18;
  rr(0, 0, w, h, 14); g.fillStyle = '#FBF6E9'; g.fill();
  g.shadowColor = 'transparent';
  g.strokeStyle = 'rgba(91,134,255,.28)'; g.lineWidth = 2;
  for (let ly = 120; ly < h - 20; ly += 58) { g.beginPath(); g.moveTo(26, ly); g.lineTo(w - 26, ly); g.stroke(); }
  g.strokeStyle = 'rgba(233,70,122,.45)'; g.beginPath(); g.moveTo(76, 0); g.lineTo(76, h); g.stroke();
  lines.forEach(([t, c], i) => text(t, 92, 110 + i * 58, '700 44px Caveat', c ?? '#1C2A5E', 'left'));
  g.restore();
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
  await Promise.all(['700 86px "Barlow Condensed"', 'italic 800 100px "Barlow Condensed"', '500 32px Barlow', '600 24px Barlow', 'italic 600 34px Barlow', '700 44px Caveat', '600 28px Barlow'].map((f) => document.fonts.load(f)));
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
      eyesClosed: true, night: true, dy: num('dy2', -112), dx: num('dx2', 50), scale: num('k2', 1.2), noMat: true, angle: q.get('ang2') === null ? undefined : num('ang2', 0),
      under: () => {
        stars(x2, y, w, h * 0.6); moon(x2 + w * 0.8, y + 190, 42);
        bedBack(x2, by, w);
      },
      // de Fit solo se ve lo que queda fuera del edredón y encima de la almohada
      clip: () => {
        const cx = x2 + num('cx', 172), bottom = by - num('cy', 72), hx = x2 + num('hx', 170), shoulder = by - num('sh', 150);
        g.beginPath(); g.moveTo(x2, y); g.lineTo(hx, y); g.lineTo(hx - 10, shoulder - 24); g.quadraticCurveTo(hx + 26, shoulder - 6, cx, shoulder + 16); g.lineTo(cx, bottom); g.lineTo(x2 + num('nx', 100), bottom); g.lineTo(x2 + num('nx', 100) - 30, by - 122); g.lineTo(x2, by - 122); g.closePath();
      },
      over: () => bedFront(x2, by, w, num('dt', 130)),
    });
    // despertadores: el de las 6 sonando; el de la realidad, ajornat
    alarm(x1 + w - 78, y + h - 290, 0.5, true, '06:00');
    alarm(x2 + 84, y + 150, 0.55, false, '07:55');
    zzz(x2 + w * 0.36, y + h * 0.4);
    pill('EXPECTATIVA', x1 + w / 2, y + 28, '#3D6BF5');
    pill('REALITAT', x2 + w / 2, y + 28, '#E9467A');
    caption(x1, y + h - 140, w, '45 MIN DE FORÇA', 'i un batut verd per esmorzar', '#F5BE3C');
    caption(x2, y + h - 140, w, '«5 MINUTS MÉS»', 'ajornat per quarta vegada', '#FF7FA8');
    brand('Dilluns, aquí estem.');
  } else if (v === 'torrons') {
    title('Calories de Nadal', 'en sentadilles', 150);
    const x = 64, y = 300, w = 430, h = 880;
    const sq = CATALOG.get(q.get('ex') ?? 'sentadillas-sin-peso')!;
    fitStage(sq.id, num('t', 0.4) * new MannequinScene(sq.motion).motion.total, 'effort', x, y, w, h, num('z', 1.85), {
      dy: num('dy', 10), angle: num('ang', 25),
      under: () => {
        const glow = g.createRadialGradient(x + w / 2, y + 420, 0, x + w / 2, y + 420, 360);
        glow.addColorStop(0, 'rgba(229,48,63,.28)'); glow.addColorStop(1, 'rgba(229,48,63,0)');
        g.fillStyle = glow; g.fillRect(x, y, w, h);
        for (const [a, b, s2] of [[0.12, 0.2, 14], [0.85, 0.28, 18], [0.2, 0.5, 10], [0.9, 0.55, 12], [0.1, 0.72, 16], [0.75, 0.14, 10]]) snowflake(x + a * w, y + b * h, s2, 0.55);
      },
      over: () => {
        lights(x - 10, x + w + 10, y + 6, 30);
        gift(x + 30, y + h - 120, 100, 80, '#3D6BF5', '#F5BE3C');
        gift(x + w - 120, y + h - 100, 80, 64, '#E9467A', '#FFFFFF');
      },
    });
    santaHat(x + num('hx', 214), y + num('hy', 284), num('hs', 128), num('hr', 0.18));
    const cx = 520, cw = W - 64 - cx;
    equivCard(cx, 300, cw, 270, () => torro(cx + 98, 300 + 135, 70), '1 tros de torró', ['= 80', 'SENTADILLES'], '#F5BE3C');
    equivCard(cx, 595, cw, 270, () => tortell(cx + 98, 595 + 135, 74), '1 tros de tortell', ['= 15 MIN', 'DE BURPEES'], '#8FAEFF');
    equivCard(cx, 890, cw, 290, () => canelons(cx + 98, 890 + 160, 72), 'Dinar de Sant Esteve', ['MILLOR NO', 'HO CALCULEM'], '#FF7FA8');
    brand('Bones festes (i bon tiberi)!');
  } else if (v === 'reis') {
    title('La carta', 'als Reis d’en Fit', 150);
    const x = 600, y = 340, w = 416, h = 840;
    const hug = CATALOG.get(q.get('ex') ?? 'abrir-y-cerrar-brazos-abrazos')!;
    fitStage(hug.id, num('t', 0) * new MannequinScene(hug.motion).motion.total, 'happy', x, y, w, h, num('z', 1.3), {
      dy: num('dy', 40), angle: q.get('ang') === null ? undefined : num('ang', 0), noMat: true,
      under: () => {
        const glow = g.createRadialGradient(x + w / 2, y + 380, 0, x + w / 2, y + 380, 340);
        glow.addColorStop(0, 'rgba(245,190,60,.3)'); glow.addColorStop(1, 'rgba(245,190,60,0)');
        g.fillStyle = glow; g.fillRect(x, y, w, h);
        for (const [a, b, s2] of [[0.15, 0.12, 20], [0.85, 0.2, 16], [0.1, 0.45, 12], [0.9, 0.5, 14]]) sparkle(x + a * w, y + b * h, s2);
      },
      over: () => {
        gift(x + 40, y + h - 130, 110, 90, '#E9467A', '#F5BE3C');
        gift(x + w - 150, y + h - 110, 96, 70, '#3D6BF5', '#FFFFFF');
      },
    });
    for (const [dx, c] of [[-110, '#F5BE3C'], [0, '#FFD46B'], [110, '#F5BE3C']] as const) crown(x + w / 2 + dx, y + 70 - (dx ? 0 : 14), dx ? 30 : 38, c);
    halo(x + num('hx', 186), y + num('hy', 184), num('hs', 50));
    letter(70, 330, 520, 860, -0.035, [
      ['Estimats Reis d’Orient:'],
      ['Aquest any m’he portat'],
      ['molt bé. He fet planxa'],
      ['(10 segons, però sencers).'],
      [''],
      ['Us demano:'],
      ['• Unes manuelles'],
      ['• Més ganes de llevar-me'],
      ['• Que el torró no compti', '#B3122E'],
      [''],
      ['Signat: Fit  ♥', '#3D6BF5'],
      ['P.D.: Si porteu carbó,', '#5A6480'],
      ['que sigui de xocolata.', '#5A6480'],
    ]);
    brand('Bons Reis! (i que el torró no compti)');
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
