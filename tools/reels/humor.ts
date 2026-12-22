/* Publicaciones de humor para Instagram (1080 × 1350) con Fit, en el estilo azul de los anuncios.
   Uso: npm run dev y abrir /tools/reels/humor.html?v=dilluns | deu | torrons | reis | anynou | planxa3 | excuses | descans | noel | cua | ninot | esqui | fitfa-casteller | fitfa-bomber | fitfa-pages | fitfa-muntanyenc | fit1…fit6 (presentació d'en Fit: 1 portada, 2 idiomes, 3 exercicis en 3D…). window.ready dice cuándo está dibujada. */
import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow/latin-600-italic.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-800-italic.css';
import '@fontsource/caveat/latin-700.css';
import * as THREE from 'three';
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import helvetikerBold from './assets/fonts/helvetiker_bold.typeface.json'; // three ja no porta les fonts (des de la 0.18x): còpia de three 0.170
import { CATALOG } from '../../src/data/catalog';
import { MannequinScene, to3D, type Mood } from '../../src/figure/Mannequin';
import { DEFAULT_ANGLES } from '../../src/data/defaultAngles';
import { setLook } from '../../src/figure/look';

// Fit, el de los vídeos y la app: gafas de sol, barba de tres días, camiseta azul de tirantes, mallas granates y bambas rojas
const FIT_LOOK = { skin: '#C68B62', shirt: '#2F5BEA', shorts: '#7A1F2B', shoe: '#E5484D', glasses: 'sun', beard: 'stubble', hair: 'none', top: 'tank', bottom: 'leggings' } as const;
setLook(FIT_LOOK, () => true);

// alçada: 1350 (post 4:5) o 1920 amb ?h=1920 (històries 9:16)
/** Idioma dels textos de les imatges de l'anunci (?lang=gl|eu; per defecte, català). */
const LG = new URLSearchParams(location.search).get('lang') ?? 'ca';
function tl(ca: string, gl: string, eu: string) { return LG === 'gl' ? gl : LG === 'eu' ? eu : ca; }
const SECN = (ca: string) => ({ Escalfament: tl(ca, 'Quecemento', 'Beroketa'), Força: tl(ca, 'Forza', 'Indarra'), Abdominals: tl(ca, 'Abdominais', 'Abdominalak'), Estiraments: tl(ca, 'Estiramentos', 'Luzaketak') } as Record<string, string>)[ca] ?? ca;
const W = 1080, H = Number(new URLSearchParams(location.search).get('h') ?? 1350);
const out = document.getElementById('out') as HTMLCanvasElement;
out.height = H;
let g = out.getContext('2d')!;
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
interface StageOpts { eyesClosed?: boolean; angle?: number; night?: boolean; under?: () => void; over?: () => void; clip?: () => void; dy?: number; dx?: number; scale?: number; noMat?: boolean | 'mat'; bare?: boolean; extra?: (sc: MannequinScene) => void; pre?: (sc: MannequinScene) => void; room?: number }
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
  if (o.noMat) sc.scene.traverse((m) => { if (m instanceof THREE.Mesh && ((!m.castShadow && m.geometry instanceof THREE.BoxGeometry) || (o.noMat === true && m.material instanceof THREE.ShadowMaterial))) m.visible = false; });
  if (o.room !== undefined) room3d(sc, o.room);
  o.pre?.(sc);
  sc.mood = mood;
  if (o.eyesClosed) (sc as unknown as { blinkOffset: number }).blinkOffset = 4300 - (1000 % 4300) + 20;
  sc.update(ms, 1000);
  o.extra?.(sc);
  sc.camera.zoom = zoom;
  sc.camera.updateProjectionMatrix();
  r.render(sc.scene, sc.camera);
  g.save();
  rr(x, y, w, h, 40);
  const st = g.createLinearGradient(0, y, 0, y + h);
  if (o.night) { st.addColorStop(0, '#1B2546'); st.addColorStop(1, '#0B1022'); } else { st.addColorStop(0, '#485261'); st.addColorStop(1, '#282E37'); }
  g.fillStyle = st;
  if (!o.bare) g.fill();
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
function brand(line: string, size = 32) {
  const s = 74, x = 64, y = H - 64 - s - num('bb', 0);
  g.save(); rr(x, y, s, s, 18); g.clip(); g.drawImage(logo, x, y, s, s); g.restore();
  g.font = '700 46px "Barlow Condensed"';
  text('KASA', x + s + 22, y + s - 14, '700 46px "Barlow Condensed"', '#FFFFFF', 'left');
  const kw = g.measureText('KASA ').width;
  text('FIT', x + s + 22 + kw, y + s - 14, '700 46px "Barlow Condensed"', '#F5BE3C', 'left');
  text(line, W - 64, y + s - 16, `${size > 32 ? 600 : 500} ${size}px Barlow`, size > 32 ? '#FFFFFF' : '#DCE2F0', 'right');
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
/** Gorro de Papá Noel puesto: (x, y) = centro de la banda blanca, ancho s, inclinado `rot`. La punta cae hacia la derecha. */
function santaHat(x: number, y: number, s: number, rot: number) {
  g.save(); g.translate(x, y); g.rotate(rot);
  const red = g.createLinearGradient(-s / 2, -s, s / 2, 0);
  red.addColorStop(0, '#E5303F'); red.addColorStop(0.6, '#C41A32'); red.addColorStop(1, '#8E0C22');
  // cuerpo: sube desde la banda y la punta se dobla hacia la derecha
  g.beginPath(); g.moveTo(-s * 0.46, -s * 0.04);
  g.bezierCurveTo(-s * 0.42, -s * 0.6, s * 0.1, -s * 0.78, s * 0.42, -s * 0.5);
  g.quadraticCurveTo(s * 0.62, -s * 0.32, s * 0.7, -s * 0.06);
  g.quadraticCurveTo(s * 0.56, -s * 0.22, s * 0.4, -s * 0.24);
  g.quadraticCurveTo(s * 0.46, -s * 0.12, s * 0.46, -s * 0.04);
  g.closePath(); g.fillStyle = red; g.fill();
  // pliegue de la doblez
  g.strokeStyle = 'rgba(80,0,20,.45)'; g.lineWidth = s * 0.025;
  g.beginPath(); g.moveTo(s * 0.1, -s * 0.5); g.quadraticCurveTo(s * 0.3, -s * 0.44, s * 0.4, -s * 0.26); g.stroke();
  // banda de pelo, curvada como la cabeza
  const fur = g.createLinearGradient(0, -s * 0.16, 0, s * 0.18);
  fur.addColorStop(0, '#FFFFFF'); fur.addColorStop(1, '#C9D1E3');
  g.beginPath(); g.moveTo(-s * 0.52, -s * 0.02);
  g.quadraticCurveTo(0, -s * 0.2, s * 0.52, -s * 0.02);
  g.quadraticCurveTo(s * 0.58, s * 0.08, s * 0.5, s * 0.14);
  g.quadraticCurveTo(0, s * 0.0, -s * 0.5, s * 0.14);
  g.quadraticCurveTo(-s * 0.58, s * 0.08, -s * 0.52, -s * 0.02);
  g.closePath(); g.fillStyle = fur; g.fill();
  // borla
  const pom = g.createRadialGradient(s * 0.68, -s * 0.03, 0, s * 0.7, 0, s * 0.12);
  pom.addColorStop(0, '#FFFFFF'); pom.addColorStop(1, '#D3DAEA');
  g.beginPath(); g.arc(s * 0.72, 0, s * 0.11, 0, Math.PI * 2); g.fillStyle = pom; g.fill();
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
/** Dibuja un objeto 3D (con el mismo renderer que Fit) centrado en (cx, cy), w × h. */
function prop3d(build: (sc: THREE.Scene) => void, cx: number, cy: number, w: number, h: number, cam: [number, number, number], look: [number, number, number] = [0, 0, 0], fov = 28) {
  const sc = new THREE.Scene();
  sc.add(new THREE.HemisphereLight(0xffffff, 0x4a5270, 1.0));
  const sun = new THREE.DirectionalLight(0xfff4e0, 2.4); sun.position.set(3, 7, 5); sc.add(sun);
  const rim = new THREE.DirectionalLight(0xb8c8ff, 0.8); rim.position.set(-5, 3, -4); sc.add(rim);
  build(sc);
  const c = new THREE.PerspectiveCamera(fov, w / h, 0.1, 100);
  c.position.set(...cam); c.lookAt(...look);
  r.setSize(w * 2, h * 2, false);
  r.render(sc, c);
  g.drawImage(glc, cx - w / 2, cy - h / 2, w, h);
}
const std = (color: string, rough = 0.6, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
/** Pseudoaleatorio fijo, para que la imagen salga siempre igual. */
function rnd(seed: number) { let x = seed; return () => ((x = (x * 16807) % 2147483647) / 2147483647); }
function mesh(sc: THREE.Scene, geo: THREE.BufferGeometry, m: THREE.Material, p: [number, number, number], sc3: [number, number, number] = [1, 1, 1], rot: [number, number, number] = [0, 0, 0]) {
  const x = new THREE.Mesh(geo, m); x.position.set(...p); x.scale.set(...sc3); x.rotation.set(...rot); sc.add(x); return x;
}
/** Textura de parquet (lamas de madera), dibujada una vez. */
let parquetTex: THREE.CanvasTexture | null = null;
function parquet() {
  if (parquetTex) return parquetTex;
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const x = c.getContext('2d')!;
  const rn = rnd(7); const lw = 64;
  for (let col = 0; col < 8; col++) {
    let yy = -rn() * 300;
    while (yy < 512) {
      const L = 180 + rn() * 220, t = 0.85 + rn() * 0.3;
      x.fillStyle = `rgb(${Math.round(176 * t)},${Math.round(124 * t)},${Math.round(80 * t)})`; x.fillRect(col * lw, yy, lw, L);
      x.strokeStyle = 'rgba(70,40,20,.35)'; x.lineWidth = 2; x.strokeRect(col * lw + 1, yy, lw - 2, L);
      for (let k = 0; k < 5; k++) { x.strokeStyle = `rgba(90,55,25,${0.08 + rn() * 0.1})`; x.beginPath(); const gx = col * lw + 6 + rn() * (lw - 12); x.moveTo(gx, yy); x.bezierCurveTo(gx + 4, yy + L / 3, gx - 4, yy + 2 * L / 3, gx, yy + L); x.stroke(); }
      yy += L;
    }
  }
  parquetTex = new THREE.CanvasTexture(c); parquetTex.wrapS = parquetTex.wrapT = THREE.RepeatWrapping; parquetTex.repeat.set(6, 6); parquetTex.colorSpace = THREE.SRGBColorSpace;
  return parquetTex;
}
/** Habitació 3D al voltant d'en Fit: terra de parquet i un racó amb dues parets (finestra i planta).
 *  `turn` gira el racó (graus) respecte de la càmera. */
function room3d(sc: MannequinScene, turn = 0) {
  const S3 = sc.scene, cam = sc.camera;
  const c = (sc as unknown as { center: THREE.Vector3 }).center;
  const f = new THREE.Vector3(c.x - cam.position.x, 0, c.z - cam.position.z).normalize();
  const base = Math.atan2(f.x, f.z) + (turn * Math.PI) / 180;
  const grp = new THREE.Group(); grp.position.set(c.x, 0, c.z); grp.rotation.y = base; S3.add(grp);
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, p: [number, number, number], s3: [number, number, number], ry = 0, shadow = true) => { const ms = new THREE.Mesh(geo, m); ms.position.set(...p); ms.scale.set(...s3); ms.rotation.y = ry; ms.receiveShadow = shadow; ms.castShadow = false; grp.add(ms); return ms; };
  const box = new THREE.BoxGeometry(1, 1, 1);
  // terra
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200), new THREE.MeshStandardMaterial({ map: parquet(), roughness: 0.55 }));
  fl.rotation.x = -Math.PI / 2; fl.position.y = -0.6; fl.receiveShadow = true; grp.add(fl);
  // racó: dues parets a ±45° darrere d'en Fit (eix +z del grup = cap enrere)
  const D = 175, H2 = 520, L = 900;
  const corner = new THREE.Vector3(0, 0, D * Math.SQRT2);
  const wallA = std('#F6EBDD', 0.95), wallB = std('#DCE6F2', 0.95), skirt = std('#F4EFE8', 0.6);
  const dirOf = (sgn: number) => new THREE.Vector3(-sgn * Math.SQRT1_2, 0, -Math.SQRT1_2);   // del racó cap endavant
  const nrmOf = (sgn: number) => new THREE.Vector3(sgn * Math.SQRT1_2, 0, -Math.SQRT1_2);    // cap a dins
  for (const [sgn, m] of [[1, wallA], [-1, wallB]] as const) {
    const mid = corner.clone().addScaledVector(dirOf(sgn), L / 2);
    add(box, m, [mid.x, H2 / 2, mid.z], [L, H2, 4], -sgn * Math.PI / 4);
    const sk = mid.clone().addScaledVector(nrmOf(sgn), 4);
    add(box, skirt, [sk.x, 6, sk.z], [L, 12, 4], -sgn * Math.PI / 4);
  }
  // punt sobre una paret: distància `t` des del racó, altura `yy`, separació `off` de la paret
  const onWall = (sgn: number, t: number, yy: number, off = 3) => { const p = corner.clone().addScaledVector(dirOf(sgn), t).addScaledVector(nrmOf(sgn), off); p.y = yy; return p; };
  // finestra a la paret A
  const wp = onWall(1, 125, 165, 3);
  add(box, std('#FFFFFF', 0.4), [wp.x, wp.y, wp.z], [120, 150, 4], -Math.PI / 4);
  const glass = new THREE.MeshStandardMaterial({ color: '#BFE3FF', emissive: '#9FD3FF', emissiveIntensity: 0.55, roughness: 0.15 });
  const gp = onWall(1, 125, 165, 5);
  add(box, glass, [gp.x, gp.y, gp.z], [106, 136, 2], -Math.PI / 4, false);
  const mp = onWall(1, 125, 165, 7);
  add(box, std('#FFFFFF', 0.4), [mp.x, mp.y, mp.z], [4, 136, 2], -Math.PI / 4);
  add(box, std('#FFFFFF', 0.4), [mp.x, mp.y, mp.z], [106, 4, 2], -Math.PI / 4);
  // planta, a la paret B
  const pc = onWall(-1, 160, 0, 32);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(17, 13, 36, 24), std('#D9D2C7', 0.7)); pot.position.set(pc.x, 18, pc.z); pot.castShadow = true; pot.receiveShadow = true; grp.add(pot);
  const leaf = std('#3E8E55', 0.7), leaf2 = std('#2F7244', 0.7), rn = rnd(3), sph = new THREE.SphereGeometry(1, 14, 10);
  for (let i = 0; i < 14; i++) { const a = rn() * Math.PI * 2, rr2 = 6 + rn() * 16, hy = 50 + rn() * 55; const l = new THREE.Mesh(sph, i % 2 ? leaf : leaf2); l.position.set(pc.x + Math.cos(a) * rr2, hy, pc.z + Math.sin(a) * rr2); l.scale.set(9, 20, 5); l.rotation.set(rn() - 0.5, a, (rn() - 0.5) * 1.2); l.castShadow = true; grp.add(l); }
}
/** Torró d'Alacant: barra de miel y almendras enteras, con la oblea blanca arriba y abajo, y un trozo cortado. */
function torro3d(cx: number, cy: number) {
  prop3d((sc) => {
    const honey = std('#D29A4C', 0.35), wafer = std('#FFFDF6', 0.95), almond = std('#7A4320', 0.45), inside = std('#F3E2B8', 0.6);
    const box = new THREE.BoxGeometry(1, 1, 1), egg = new THREE.SphereGeometry(1, 18, 12);
    const bar = (x0: number, len: number) => {
      mesh(sc, box, honey, [x0, 0, 0], [len, 0.62, 1]);
      mesh(sc, box, wafer, [x0, 0.325, 0], [len + 0.02, 0.03, 1.02]);
      mesh(sc, box, wafer, [x0, -0.325, 0], [len + 0.02, 0.03, 1.02]);
      const rn = rnd(7 + len * 10);
      // almendras que asoman por delante y por el lado
      for (let i = 0; i < len * 9; i++) mesh(sc, egg, almond, [x0 - len / 2 + 0.1 + rn() * (len - 0.2), -0.22 + rn() * 0.44, 0.49], [0.15, 0.09, 0.06], [0, 0, rn() * 3]);
      for (let i = 0; i < len * 6; i++) mesh(sc, egg, almond, [x0 - len / 2 + 0.1 + rn() * (len - 0.2), 0.3, -0.4 + rn() * 0.8], [0.14, 0.04, 0.08], [0, rn() * 3, 0]);
    };
    bar(-0.45, 1.8);
    // el trozo cortado, girado: se ve la cara de corte con almendras partidas
    const g2 = new THREE.Group(); sc.add(g2); g2.position.set(1.15, -0.0, 0.35); g2.rotation.y = -0.5;
    const piece = new THREE.Mesh(box, honey); piece.scale.set(0.42, 0.62, 1); g2.add(piece);
    for (const yy of [0.325, -0.325]) { const wf = new THREE.Mesh(box, wafer); wf.scale.set(0.44, 0.03, 1.02); wf.position.y = yy; g2.add(wf); }
    const rn = rnd(3);
    for (let i = 0; i < 9; i++) { const al = new THREE.Mesh(egg, i % 2 ? almond : inside); al.scale.set(0.02, 0.08, 0.13); al.position.set(0.21, -0.22 + rn() * 0.44, -0.4 + rn() * 0.8); g2.add(al); }
  }, cx, cy, 186, 190, [1.1, 3.0, 6.1], [0.32, -0.05, 0], 30);
}
/** Tortell de Reis: rosco esponjoso con azúcar, almendra laminada y fruta confitada. */
function tortell3d(cx: number, cy: number) {
  prop3d((sc) => {
    const ring = mesh(sc, new THREE.TorusGeometry(1, 0.42, 28, 64), std('#B8682A', 0.35), [0, 0, 0], [1, 1, 0.8], [-Math.PI / 2, 0, 0]);
    void ring;
    const rn = rnd(11), sugar = std('#FFFFFF', 0.9), slice = std('#F2DDB0', 0.6), egg = new THREE.SphereGeometry(1, 14, 10);
    const fruits = [std('#D61F35', 0.25), std('#3FAE5A', 0.25), std('#F2A516', 0.25)];
    const onTop = (a: number, d: number, lift = 0) => { const R = 1 + d; return [Math.cos(a) * R, 0.33 + lift - d * d * 1.2, Math.sin(a) * R] as [number, number, number]; };
    for (let i = 0; i < 320; i++) mesh(sc, egg, sugar, onTop(rn() * Math.PI * 2, (rn() - 0.5) * 0.55, 0.02), [0.03, 0.025, 0.03]);
    for (let i = 0; i < 40; i++) { const a = rn() * Math.PI * 2; mesh(sc, egg, slice, onTop(a, (rn() - 0.5) * 0.45, 0.03), [0.13, 0.02, 0.08], [rn() * 0.6, a, 0]); }
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + rn() * 0.2; mesh(sc, egg, fruits[i % 3], onTop(a, (rn() - 0.5) * 0.12, 0.07), [0.22, 0.08, 0.1], [0, -a, 0]); }
  }, cx, cy, 186, 190, [0, 4.0, 4.9], [0, -0.15, 0], 32);
}
/** Canelons de Sant Esteve: tres canelones con bechamel gratinada en una fuente. */
function canelons3d(cx: number, cy: number) {
  prop3d((sc) => {
    const dish = std('#F4F6FB', 0.3), pasta = std('#F1DDA2', 0.55), meat = std('#7A3E22', 0.8), bech = std('#FBF3DE', 0.5), brown = std('#C9782C', 0.7);
    const box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(1, 1, 1, 28), egg = new THREE.SphereGeometry(1, 16, 12);
    // fuente: base y bordes
    mesh(sc, box, dish, [0, -0.32, 0], [2.6, 0.12, 1.7]);
    for (const [x, z, sx, sz] of [[0, 0.82, 2.6, 0.08], [0, -0.82, 2.6, 0.08], [1.27, 0, 0.08, 1.7], [-1.27, 0, 0.08, 1.7]]) mesh(sc, box, dish, [x, -0.22, z], [sx, 0.2, sz]);
    for (const z of [-0.48, 0, 0.48]) {
      mesh(sc, cyl, pasta, [0, 0, z], [0.22, 2.2, 0.22], [0, 0, Math.PI / 2]);
      // relleno visible por la punta
      mesh(sc, cyl, meat, [1.105, 0, z], [0.17, 0.02, 0.17], [0, 0, Math.PI / 2]);
    }
    // bechamel por encima y puntos gratinados
    const rn = rnd(5);
    for (const z of [-0.48, 0, 0.48]) {
      for (let i = 0; i < 7; i++) mesh(sc, egg, bech, [-0.8 + i * 0.27 + rn() * 0.05, 0.2, z + (rn() - 0.5) * 0.06], [0.2, 0.06, 0.13]);
      for (let i = 0; i < 6; i++) mesh(sc, egg, brown, [-0.8 + rn() * 1.6, 0.25, z + (rn() - 0.5) * 0.12], [0.05 + rn() * 0.04, 0.02, 0.04 + rn() * 0.03]);
    }
  }, cx, cy, 186, 190, [2.3, 3.0, 4.8], [0.1, -0.1, 0], 32);
}
/** Tarjeta de equivalencia: dibujo a la izquierda, texto a la derecha. */
function equivCard(x: number, y: number, w: number, h: number, icon: () => void, label: string, value: string[], color: string) {
  rr(x, y, w, h, 30); g.fillStyle = 'rgba(8,11,24,.72)'; g.fill();
  g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 2; g.stroke();
  icon();
  text(label, x + 196, y + 64, '600 28px Barlow', '#AEB8D6', 'left');
  value.forEach((l, i) => text(l, x + 196, y + 128 + i * 56, '700 58px "Barlow Condensed"', color, 'left'));
}
/** Carta a los Reyes: papel de libreta con letra a mano. */
function letter(x: number, y: number, w: number, h: number, rot: number, lines: Array<[string, string?]>, size = 44, step = 58) {
  g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(rot); g.translate(-w / 2, -h / 2);
  g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 40; g.shadowOffsetY = 18;
  rr(0, 0, w, h, 14); g.fillStyle = '#FBF6E9'; g.fill();
  g.shadowColor = 'transparent';
  // el texto, centrado en el papel (a la derecha del margen rojo)
  g.font = `700 ${size}px Caveat`;
  const bw = Math.max(...lines.map(([t]) => g.measureText(t).width));
  const tx = 76 + (w - 76 - bw) / 2, ty = (h - (lines.length - 1) * step) / 2 + size * 0.3;
  g.strokeStyle = 'rgba(91,134,255,.28)'; g.lineWidth = 2;
  for (let ly = ty + 12 - Math.floor((ty - 30) / step) * step; ly < h - 20; ly += step) { g.beginPath(); g.moveTo(26, ly); g.lineTo(w - 26, ly); g.stroke(); }
  g.strokeStyle = 'rgba(233,70,122,.45)'; g.beginPath(); g.moveTo(76, 0); g.lineTo(76, h); g.stroke();
  lines.forEach(([t, c], i) => text(t, tx, ty + i * step, `700 ${size}px Caveat`, c ?? '#1C2A5E', 'left'));
  g.restore();
}


type Parts = Record<string, THREE.Mesh>;
const partsOf = (sc: MannequinScene) => (sc as unknown as { parts: Parts }).parts;
/** Ejes de la cabeza: centro, arriba, lado y cara (en el mundo). */
function headAxes(sc: MannequinScene) {
  const h = partsOf(sc).head, m = new THREE.Matrix4().makeRotationFromQuaternion(h.quaternion);
  const x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3(); m.extractBasis(x, y, z);
  return { c: h.position.clone(), up: y, lat: x, face: z };
}
/** Aureola 3D dorada sobre la cabeza. */
function halo3d(sc: MannequinScene) {
  const { c } = headAxes(sc), up = new THREE.Vector3(0, 1, 0);
  const m = new THREE.Mesh(new THREE.TorusGeometry(8, 1.1, 12, 48), new THREE.MeshStandardMaterial({ color: '#FFD46B', emissive: '#F5BE3C', emissiveIntensity: 0.9, roughness: 0.3, metalness: 0.4 }));
  m.position.copy(c).addScaledVector(up, 14);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), up);
  sc.scene.add(m);
}
/** Estrella de Oriente en 3D, con cola de cometa. */
function star3d(cx: number, cy: number, size: number) {
  // cola
  const tail = g.createLinearGradient(cx, cy, cx + size * 1.6, cy - size * 0.5);
  tail.addColorStop(0, 'rgba(255,212,107,.55)'); tail.addColorStop(1, 'rgba(255,212,107,0)');
  g.beginPath(); g.moveTo(cx, cy - size * 0.12); g.lineTo(cx + size * 1.7, cy - size * 0.62); g.lineTo(cx + size * 1.5, cy - size * 0.2); g.lineTo(cx, cy + size * 0.12); g.closePath();
  g.fillStyle = tail; g.fill();
  const glow = g.createRadialGradient(cx, cy, 0, cx, cy, size * 0.9);
  glow.addColorStop(0, 'rgba(255,212,107,.55)'); glow.addColorStop(1, 'rgba(255,212,107,0)');
  g.fillStyle = glow; g.fillRect(cx - size, cy - size, size * 2, size * 2);
  prop3d((sc) => {
    const sh = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5, rr2 = i % 2 ? 0.42 : 1; const px = Math.cos(a) * rr2, py = Math.sin(a) * rr2; if (i) sh.lineTo(px, py); else sh.moveTo(px, py); }
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.25, bevelEnabled: true, bevelThickness: 0.18, bevelSize: 0.12, bevelSegments: 3 });
    geo.center();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#FFD46B', emissive: '#F5A516', emissiveIntensity: 0.55, roughness: 0.25, metalness: 0.55 }));
    m.rotation.set(-0.25, 0.45, 0.15); sc.add(m);
  }, cx, cy, size, size, [0, 0, 5.2], [0, 0, 0], 30);
}
/** Corona y capa de Rey Mago. */
function kingProps(sc: MannequinScene, cape: string, gem: string) {
  const { c, up, face } = headAxes(sc);
  const gold = new THREE.MeshStandardMaterial({ color: '#F5BE3C', roughness: 0.25, metalness: 0.7 });
  const crown = new THREE.Group();
  const band = new THREE.Mesh(new THREE.CylinderGeometry(8.4, 8.0, 5, 32, 1, true), gold); band.material.side = THREE.DoubleSide; crown.add(band);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2, tip = new THREE.Mesh(new THREE.ConeGeometry(1.8, 5, 4), gold);
    tip.position.set(Math.cos(a) * 8.2, 5, Math.sin(a) * 8.2); crown.add(tip);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 8), gold); ball.position.set(Math.cos(a) * 8.2, 7.8, Math.sin(a) * 8.2); crown.add(ball);
  }
  const jewel = new THREE.Mesh(new THREE.SphereGeometry(1.6, 14, 10), new THREE.MeshStandardMaterial({ color: gem, roughness: 0.15, metalness: 0.2 }));
  jewel.position.set(0, 0, 8.6); crown.add(jewel);
  crown.position.copy(c).addScaledVector(up, 8.5);
  crown.quaternion.copy(partsOf(sc).head.quaternion);
  sc.scene.add(crown);
  // capa: cono abierto por delante, desde los hombros hasta el suelo
  const neck = partsOf(sc).neck.position.clone(), top = neck.y - 2, hgt = top - 1;
  const capeM = new THREE.MeshStandardMaterial({ color: cape, roughness: 0.7, side: THREE.DoubleSide });
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(12, 24, hgt, 40, 1, true, 1.4, Math.PI * 2 - 2.8), capeM);
  cone.position.set(neck.x, top - hgt / 2, neck.z);
  const f = face.clone(); f.y = 0; f.normalize();
  cone.rotation.y = Math.atan2(f.x, f.z);
  sc.scene.add(cone);
  const trim = new THREE.Mesh(new THREE.TorusGeometry(12, 1.6, 10, 40), gold); trim.rotation.x = Math.PI / 2; trim.position.set(neck.x, top, neck.z); sc.scene.add(trim);
}

/* ---------- Any nou ---------- */
/** Número del año en 3D, dorado. */
function year3d(label: string, cx: number, cy: number, w: number, h: number) {
  const font = new FontLoader().parse(helvetikerBold as unknown as Parameters<FontLoader['parse']>[0]);
  prop3d((sc) => {
    const geo = new TextGeometry(label, { font, size: 1, depth: 0.28, curveSegments: 8, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.035, bevelSegments: 3 });
    geo.center();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#FFD46B', emissive: '#F5A516', emissiveIntensity: 0.6, roughness: 0.25, metalness: 0.5 }));
    m.rotation.set(-0.12, -0.18, 0.04); sc.add(m);
  }, cx, cy, w, h, [0, 0.3, 5.0], [0, 0, 0], 26);
}
/** Gorrito de fiesta 3D sobre la cabeza. */
function partyHat(sc: MannequinScene) {
  const { c, up } = headAxes(sc);
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256;
  const t = cv.getContext('2d')!;
  const cols = ['#E9467A', '#F5BE3C', '#3D6BF5', '#4CD38A'];
  for (let i = 0; i < 8; i++) { t.fillStyle = cols[i % 4]; t.fillRect(0, i * 32, 64, 32); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(3, 1);
  const hat = new THREE.Mesh(new THREE.ConeGeometry(6.2, 15, 32), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 }));
  hat.position.copy(c).addScaledVector(up, 14.5);
  hat.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up);
  sc.scene.add(hat);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(2.2, 16, 12), new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.9 }));
  pom.position.copy(c).addScaledVector(up, 22.5); sc.scene.add(pom);
}
/** Barret de Nadal 3D (con, vora blanca i borla). */
function hat3d(sc: MannequinScene) {
  const { c, up, face } = headAxes(sc);
  const red = new THREE.MeshStandardMaterial({ color: '#D42A3A', roughness: 0.6 }), white = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.95 });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(8.2, 17, 32), red);
  const tip = up.clone().multiplyScalar(0.8).addScaledVector(face, -0.6).normalize();
  cone.position.copy(c).addScaledVector(up, 12).addScaledVector(tip, 5);
  cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tip); sc.scene.add(cone);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(8.4, 2.4, 14, 40), white);
  rim.position.copy(c).addScaledVector(up, 6.5); rim.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), up); sc.scene.add(rim);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(2.8, 16, 12), white);
  pom.position.copy(cone.position).addScaledVector(tip, 9); sc.scene.add(pom);
}
/** El Pare Noel: barret, panxa grossa i cinturó negre amb sivella daurada. */
function santa3d(sc: MannequinScene) {
  hat3d(sc);
  const P = partsOf(sc) as unknown as Record<string, THREE.Mesh>, { face } = headAxes(sc);
  const f = face.clone(); f.y = 0; f.normalize();
  P.belly.scale.multiplyScalar(num('pb', 1.55)); P.belly.position.addScaledVector(f, 4);
  P.chest.scale.multiplyScalar(1.15);
  const bc = P.belly.position.clone(); bc.y -= num('beltY', 3);
  const rad = Math.max(P.belly.scale.x, P.belly.scale.z) * 1.0;
  const belt = new THREE.Mesh(new THREE.TorusGeometry(rad, 2.2, 12, 48), new THREE.MeshStandardMaterial({ color: '#15161C', roughness: 0.4 }));
  belt.position.copy(bc); belt.rotation.x = Math.PI / 2; belt.scale.set(1, P.belly.scale.z / P.belly.scale.x, 1); sc.scene.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(6, 5, 1.2), new THREE.MeshStandardMaterial({ color: '#F5BE3C', roughness: 0.25, metalness: 0.8 }));
  buckle.position.copy(bc).addScaledVector(f, P.belly.scale.z + 1.6); buckle.lookAt(buckle.position.clone().add(f)); sc.scene.add(buckle);
}
/** Un raïm (gra verd), més apagat si ja s'ha menjat. */
function grape(x: number, y: number, s: number, eaten: boolean) {
  for (const [dx, dy] of [[-0.55, -0.35], [0.55, -0.35], [0, 0.45]]) {
    const gx = x + dx * s, gy = y + dy * s, gr = g.createRadialGradient(gx - s * 0.3, gy - s * 0.3, 0, gx, gy, s);
    gr.addColorStop(0, eaten ? '#C9CFD8' : '#D8F58A'); gr.addColorStop(1, eaten ? '#8A93A3' : '#5FA81E');
    g.beginPath(); g.arc(gx, gy, s * 0.72, 0, Math.PI * 2); g.fillStyle = gr; g.fill();
  }
  g.strokeStyle = '#6B4A2A'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y - s * 0.9); g.lineTo(x + s * 0.3, y - s * 1.4); g.stroke();
  if (eaten) { g.strokeStyle = '#3FC98A'; g.lineWidth = 5; g.beginPath(); g.moveTo(x - s * 0.6, y); g.lineTo(x - s * 0.1, y + s * 0.5); g.lineTo(x + s * 0.8, y - s * 0.6); g.stroke(); }
}
/** Ninot de neu: nas de pastanaga, ulls i botons de carbó, barret de copa i bufanda. */
function snowman3d(sc: MannequinScene) {
  const { c, up, face, lat } = headAxes(sc), P = partsOf(sc) as unknown as Record<string, THREE.Mesh>;
  const coal = new THREE.MeshStandardMaterial({ color: '#15161C', roughness: 0.6 });
  const nose = new THREE.Mesh(new THREE.ConeGeometry(1.6, 9, 16), new THREE.MeshStandardMaterial({ color: '#F28C28', roughness: 0.5 }));
  nose.position.copy(c).addScaledVector(face, 11); nose.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), face); sc.scene.add(nose);
  // barret de copa
  const hat = new THREE.Group();
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 1.2, 32), coal); hat.add(brim);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(7, 7.4, 12, 32), coal); crown.position.y = 6.5; hat.add(crown);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 7.5, 2.4, 32), new THREE.MeshStandardMaterial({ color: '#D42A3A', roughness: 0.5 })); band.position.y = 2; hat.add(band);
  hat.position.copy(c).addScaledVector(up, 8); hat.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up); sc.scene.add(hat);
  // bufanda
  const red = new THREE.MeshStandardMaterial({ color: '#D42A3A', roughness: 0.8 });
  const neck = P.neck.position.clone();
  const sc1 = new THREE.Mesh(new THREE.TorusGeometry(5.6, 2.4, 12, 32), red); sc1.position.copy(neck); sc1.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), up); sc.scene.add(sc1);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(4.2, 14, 1.6), red);
  tail.position.copy(neck).addScaledVector(face, 5).addScaledVector(lat, 3).addScaledVector(up, -8); tail.lookAt(tail.position.clone().add(face)); sc.scene.add(tail);
  // botons
  for (const k of [0.2, 0.5, 0.8]) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(1.4, 12, 10), coal);
    const pos = neck.clone().lerp(P.pelvis.position, k);
    b.position.copy(pos).addScaledVector(face, Math.max(P.chest.scale.z, P.belly.scale.z) * 0.98 + 0.6); sc.scene.add(b);
  }
}
/** Gorra de llana amb borla. */
function beanie3d(sc: MannequinScene) {
  const { c, up } = headAxes(sc);
  const wool = new THREE.MeshStandardMaterial({ color: '#F5BE3C', roughness: 0.95 });
  const cap = new THREE.Mesh(new THREE.SphereGeometry(9.4, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), wool);
  cap.position.copy(c).addScaledVector(up, 4.5); cap.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up); sc.scene.add(cap);
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(9.2, 2.0, 12, 40), new THREE.MeshStandardMaterial({ color: '#E5484D', roughness: 0.95 }));
  cuff.position.copy(c).addScaledVector(up, 5.5); cuff.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), up); sc.scene.add(cuff);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(3.2, 16, 12), new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 1 }));
  pom.position.copy(c).addScaledVector(up, 15); sc.scene.add(pom);
}
/** Esquís sota les sabates i un bastó a cada mà. */
function ski3d(sc: MannequinScene) {
  const P = partsOf(sc) as unknown as Record<string, THREE.Mesh>, { face } = headAxes(sc);
  const f = face.clone(); f.y = 0; f.normalize();
  const skiM = new THREE.MeshStandardMaterial({ color: '#E5303F', roughness: 0.35, metalness: 0.2 });
  for (const sd of ['L', 'R']) {
    const so = P['sole' + sd].position.clone();
    const ski = new THREE.Mesh(new THREE.BoxGeometry(5, 1.2, 78), skiM);
    ski.position.copy(so).addScaledVector(f, 8); ski.position.y = so.y - 2.5;
    ski.lookAt(ski.position.clone().add(f)); sc.scene.add(ski);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 5, 16, 1, false, 0, Math.PI), skiM);
    tip.position.copy(ski.position).addScaledVector(f, 39); tip.position.y += 1.6; tip.rotation.set(0, Math.atan2(f.x, f.z) + Math.PI / 2, Math.PI / 2); sc.scene.add(tip);
    // bastó: de la mà cap enrere i avall fins a la neu
    const hand = P['palm' + sd].position.clone(), end = hand.clone().addScaledVector(f, -22); end.y = so.y - 2;
    const len = hand.distanceTo(end), mid = hand.clone().lerp(end, 0.5);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, len, 10), new THREE.MeshStandardMaterial({ color: '#C9D1E3', roughness: 0.3, metalness: 0.8 }));
    pole.position.copy(mid); pole.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.clone().sub(hand).normalize()); sc.scene.add(pole);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.5, 16), new THREE.MeshStandardMaterial({ color: '#1B2033' }));
    disc.position.copy(hand.clone().lerp(end, 0.92)); sc.scene.add(disc);
  }
}
/* ---------- «Fit fa de…»: vestits ---------- */
const mt = (color: string, rough = 0.7, side: THREE.Side = THREE.FrontSide) => new THREE.MeshStandardMaterial({ color, roughness: rough, side });
/** Franja (cilindre obert) al voltant d'una peça del cos, a la fracció `t` de la seva alçada. */
function stripe3d(m: THREE.Mesh, t: number, color: string, hgt = 0.1, grow = 1.08) {
  m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox!;
  const rx = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) / 2, hy = bb.max.y - bb.min.y;
  const s = new THREE.Mesh(new THREE.CylinderGeometry(rx * grow, rx * grow, hy * hgt, 28, 1, true), new THREE.MeshStandardMaterial({ color, roughness: 0.25, metalness: 0.3, emissive: color, emissiveIntensity: 0.25, side: THREE.DoubleSide }));
  s.position.set((bb.max.x + bb.min.x) / 2, bb.min.y + hy * t, (bb.max.z + bb.min.z) / 2); m.add(s);
}
/** Faixa ampla a la cintura. */
function faixa3d(sc: MannequinScene, color: string) {
  const P = partsOf(sc);
  const f = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.1, num('fxh', 0.75), 36, 1, true), mt(color, 0.85, THREE.DoubleSide));
  f.position.set(0, num('fxy', -0.35), 0); P.belly.add(f);
}
/** Mocador lligat al cap (casteller). */
function mocador3d(sc: MannequinScene) {
  const { c, up, face, lat } = headAxes(sc), red = mt('#D42A3A', 0.85);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(9.5, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), red);
  cap.position.copy(c).addScaledVector(up, num('mcy', 4.6)); cap.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up); sc.scene.add(cap);
  for (const sd of [-1, 1]) {
    const tip = new THREE.Mesh(new THREE.ConeGeometry(2.2, 8, 12), red);
    const d = face.clone().multiplyScalar(-1).addScaledVector(up, -0.6).addScaledVector(lat, sd * 0.5).normalize();
    tip.position.copy(c).addScaledVector(up, 4).addScaledVector(face, -9.5).addScaledVector(d, 3.5); tip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); sc.scene.add(tip);
  }
}
/** Casc de bomber amb ràfec i cresta. */
function casc3d(sc: MannequinScene) {
  const { c, up, face } = headAxes(sc), y = mt('#F2C230', 0.3);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), up);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(10.6, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), y);
  dome.position.copy(c).addScaledVector(up, num('ccy', 4)); dome.quaternion.copy(q); sc.scene.add(dome);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(12.6, 12.6, 0.9, 40), y);
  brim.position.copy(dome.position).addScaledVector(face, -1.6); brim.quaternion.copy(q); sc.scene.add(brim);
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3, 18), y);
  ridge.position.copy(dome.position).addScaledVector(up, 9.6); ridge.up.copy(up); ridge.lookAt(ridge.position.clone().add(face)); sc.scene.add(ridge);
  const badge = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.6, 20), new THREE.MeshStandardMaterial({ color: '#C9D1E3', metalness: 0.8, roughness: 0.3 }));
  badge.position.copy(dome.position).addScaledVector(face, 9.4).addScaledVector(up, 4); badge.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), face); sc.scene.add(badge);
}
/** Vestit de bomber: casc i franges reflectants. */
function bomber3d(sc: MannequinScene) {
  casc3d(sc);
  const P = partsOf(sc);
  for (const s of ['L', 'R']) { stripe3d(P['calf' + s], 0.55, '#E8F06A', 0.12); stripe3d(P['calf' + s], 0.3, '#D9DEE8', 0.08); stripe3d(P['fa' + s], 0.5, '#E8F06A', 0.14); }
}
/** Barretina vermella que cau cap a un costat. */
function barretina3d(sc: MannequinScene) {
  const { c, up, lat, face } = headAxes(sc), red = mt('#C8102E', 0.9);
  const base = c.clone().addScaledVector(up, num('bry', 5));
  const band = new THREE.Mesh(new THREE.CylinderGeometry(9.7, 9.9, 3.2, 36), mt('#3A1218', 0.9));
  band.position.copy(base); band.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up); sc.scene.add(band);
  const sd = num('brs', 1);
  const p0 = base.clone(), p1 = base.clone().addScaledVector(up, 16), p2 = base.clone().addScaledVector(up, 10).addScaledVector(lat, 14 * sd).addScaledVector(face, 2);
  for (let i = 0; i <= 14; i++) {
    const t = i / 14, a = p0.clone().multiplyScalar((1 - t) ** 2).addScaledVector(p1, 2 * t * (1 - t)).addScaledVector(p2, t * t);
    const s = new THREE.Mesh(new THREE.SphereGeometry(9.4 - t * 6.4, 20, 14), red); s.position.copy(a); sc.scene.add(s);
  }
}
/** Caixa de fusta plena de tomàquets entre les mans (i sense manuelles). */
function caixa3d(sc: MannequinScene) {
  const D = (sc as unknown as { dumbbells: Array<{ bar: THREE.Mesh; p1: THREE.Mesh; p2: THREE.Mesh }> }).dumbbells;
  for (const d of D) d.bar.visible = d.p1.visible = d.p2.visible = false;
  const P = partsOf(sc), { face } = headAxes(sc), f = face.clone(); f.y = 0; f.normalize();
  const a = P.palmL.position, b = P.palmR.position, mid = a.clone().lerp(b, 0.5), wd = a.distanceTo(b) + 6;
  const box = new THREE.Group();
  const wood = mt('#B9824C', 0.8), dark = mt('#8A5A2E', 0.8);
  const bot = new THREE.Mesh(new THREE.BoxGeometry(wd, 1.2, 20), dark); bot.position.y = -num('cxh', 9); box.add(bot);
  for (const [x, z, w, d] of [[0, 10, wd, 1.2], [0, -10, wd, 1.2], [wd / 2, 0, 1.2, 20], [-wd / 2, 0, 1.2, 20]] as const) {
    for (const yy of [-6.5, -1.5]) { const s = new THREE.Mesh(new THREE.BoxGeometry(w, 3.6, d), wood); s.position.set(x, yy, z); box.add(s); }
  }
  const rn = rnd(4), tom = mt('#E0352B', 0.35), leaf = mt('#3E8E3A', 0.8);
  for (let i = 0; i < 14; i++) {
    const t = new THREE.Mesh(new THREE.SphereGeometry(3.4, 16, 12), tom); t.position.set((rn() - 0.5) * (wd - 8), 0.5 + rn() * 2, (rn() - 0.5) * 14); t.scale.y = 0.85; box.add(t);
    const l = new THREE.Mesh(new THREE.ConeGeometry(1.2, 1.4, 6), leaf); l.position.copy(t.position); l.position.y += 2.8; box.add(l);
  }
  // la caixa, de través davant d'en Fit (eix x = d'una mà a l'altra)
  const ax = b.clone().sub(a); ax.y = 0; ax.normalize();
  box.position.copy(mid).addScaledVector(f, num('cxf', 4)); box.position.y += num('cxy', 0);
  box.rotation.y = Math.atan2(-ax.z, ax.x);
  sc.scene.add(box);
}
/** Gorra, motxilla i bastó de muntanya. */
function muntanya3d(sc: MannequinScene) {
  const { c, up, face } = headAxes(sc), P = partsOf(sc), f = face.clone(); f.y = 0; f.normalize();
  // el step, de roca
  const own = new Set(Object.values(P));
  sc.scene.traverse((m) => { if (m instanceof THREE.Mesh && !own.has(m) && m.visible && m.geometry instanceof THREE.BoxGeometry) m.material = mt('#8F8A82', 1); });
  const g1 = mt('#2E8B57', 0.8), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), up);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(9.5, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), g1);
  cap.position.copy(c).addScaledVector(up, num('gcy', 4.6)); cap.quaternion.copy(q); sc.scene.add(cap);
  const vis = new THREE.Mesh(new THREE.BoxGeometry(12, 0.8, 7), g1);
  vis.position.copy(cap.position).addScaledVector(face, 11); vis.up.copy(up); vis.lookAt(vis.position.clone().add(face)); sc.scene.add(vis);
  // motxilla
  const ch = P.chest, pack = new THREE.Group(), or = mt('#E87B2C', 0.7), dk = mt('#7A3E14', 0.8);
  const body = new THREE.Mesh(new THREE.BoxGeometry(17, 24, 9), or); pack.add(body);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(17.6, 5, 10), dk); lid.position.y = 12; pack.add(lid);
  const pk = new THREE.Mesh(new THREE.BoxGeometry(12, 9, 3), dk); pk.position.set(0, -4, -5.5); pack.add(pk);
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 18, 16), mt('#2F5BEA', 0.8)); roll.rotation.z = Math.PI / 2; roll.position.y = -14; pack.add(roll);
  pack.position.copy(ch.position).addScaledVector(f, -(ch.scale.z + num('mpz', 5.5))); pack.position.y += num('mpy', 2);
  pack.lookAt(pack.position.clone().add(f)); sc.scene.add(pack);
  // bastó a la mà dreta
  const hand = P.palmR.position.clone(), end = hand.clone().addScaledVector(f, num('pole', 8)); end.y = P.soleR.position.y - 1;
  const dir = end.clone().sub(hand).normalize(), len = hand.distanceTo(end) + 6, mid = hand.clone().lerp(end, 0.5).addScaledVector(dir, -3);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, len, 10), new THREE.MeshStandardMaterial({ color: '#C9D1E3', roughness: 0.3, metalness: 0.8 }));
  pole.position.copy(mid); pole.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); sc.scene.add(pole);
}
/** Parteix un text en línies que caben a `maxW`. */
function wrap(s: string, maxW: number, font: string) {
  g.font = font; const res: string[] = []; let cur = '';
  for (const w of s.split(' ')) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { res.push(cur); cur = w; } else cur = t; }
  if (cur) res.push(cur); return res;
}
/** Confeti de colores repartido por la imagen. */
function confetti(n: number, seed: number, area: [number, number, number, number], avoid: Array<[number, number, number, number]> = [], k = 1) {
  const rn = rnd(seed), cols = ['#E9467A', '#F5BE3C', '#5B86FF', '#4CD38A', '#FFFFFF', '#FF7FA8'];
  for (let i = 0; i < n; i++) {
    const x = area[0] + rn() * area[2], y = area[1] + rn() * area[3];
    if (avoid.some(([ax, ay, aw, ah]) => x > ax && x < ax + aw && y > ay && y < ay + ah)) continue;
    g.save(); g.translate(x, y); g.rotate(rn() * Math.PI); g.fillStyle = cols[i % cols.length]; g.globalAlpha = 0.55 + rn() * 0.45;
    if (i % 3 === 0) { g.beginPath(); g.arc(0, 0, 5 * k, 0, Math.PI * 2); g.fill(); } else g.fillRect(-9 * k, -4 * k, 18 * k, 8 * k);
    g.restore();
  }
}
/** Llama de racha. */
function flame(cx: number, cy: number, s: number) {
  const f = g.createLinearGradient(0, cy - s, 0, cy + s * 0.6); f.addColorStop(0, '#F5BE3C'); f.addColorStop(1, '#E9467A');
  g.beginPath(); g.moveTo(cx, cy - s);
  g.bezierCurveTo(cx + s * 0.9, cy - s * 0.2, cx + s * 0.7, cy + s * 0.6, cx, cy + s * 0.6);
  g.bezierCurveTo(cx - s * 0.7, cy + s * 0.6, cx - s * 0.8, cy, cx - s * 0.3, cy - s * 0.4);
  g.quadraticCurveTo(cx - s * 0.1, cy - s * 0.1, cx, cy - s); g.fillStyle = f; g.fill();
  g.beginPath(); g.ellipse(cx, cy + s * 0.25, s * 0.25, s * 0.32, 0, 0, Math.PI * 2); g.fillStyle = '#FFE7A0'; g.fill();
}
/** Calendario de enero con los primeros días hechos. */
function januaryCard(x: number, y: number, w: number, h: number, done: number) {
  rr(x, y, w, h, 30); g.fillStyle = 'rgba(8,11,24,.94)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 2; g.stroke();
  text('GENER 2027', x + 30, y + 58, '700 44px "Barlow Condensed"', '#FFFFFF', 'left');
  flame(x + w - 128, y + 40, 24);
  text(`${done} dies`, x + w - 28, y + 56, '700 34px "Barlow Condensed"', '#F5BE3C', 'right');
  const days = ['Dl', 'Dt', 'Dc', 'Dj', 'Dv', 'Ds', 'Dg'], cw = (w - 40) / 7, top = y + 104;
  days.forEach((d, i) => text(d, x + 20 + cw * (i + 0.5), top, '600 22px Barlow', '#AEB8D6'));
  // l'1 de gener de 2027 és divendres
  for (let d = 1; d <= 31; d++) {
    const k = d + 3, col = k % 7, row = Math.floor(k / 7), cx = x + 20 + cw * (col + 0.5), cy = top + 44 + row * 52;
    if (d <= done) {
      g.beginPath(); g.arc(cx, cy - 8, 21, 0, Math.PI * 2); g.fillStyle = '#3D6BF5'; g.fill();
      g.strokeStyle = '#FFFFFF'; g.lineWidth = 4; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(cx - 9, cy - 8); g.lineTo(cx - 2, cy - 1); g.lineTo(cx + 10, cy - 16); g.stroke();
    } else text(String(d), cx, cy, `600 24px Barlow`, d === done + 1 ? '#F5BE3C' : '#DCE2F0');
  }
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

/* ---------- Presentació d'en Fit (carrusel) ---------- */
/** Fit sense quadre, amb resplendor i ombra suau a terra. `t` = fracció del moviment. */
function fitFree(id: string, t: number, mood: Mood, x: number, y: number, w: number, h: number, zoom: number, o: StageOpts & { glow?: string; shadowY?: number; shadowW?: number } = {}) {
  const ex = CATALOG.get(id)!;
  fitStage(id, t * new MannequinScene(ex.motion).motion.total, mood, x, y, w, h, zoom, {
    bare: true, noMat: true, ...o,
    under: () => {
      const cx = x + w / 2, cy = y + h * 0.45, rad = Math.min(w, h) * 0.5;
      const gl = g.createRadialGradient(cx, cy, 0, cx, cy, rad);
      gl.addColorStop(0, o.glow ?? 'rgba(91,134,255,.30)'); gl.addColorStop(1, 'rgba(91,134,255,0)');
      g.fillStyle = gl; g.fillRect(x, y, w, h);
      if (o.shadowY !== undefined) { g.beginPath(); g.ellipse(cx + (o.dx ?? 0), y + o.shadowY, o.shadowW ?? w * 0.3, (o.shadowW ?? w * 0.3) * 0.15, 0, 0, Math.PI * 2); g.fillStyle = 'rgba(0,0,0,.35)'; g.fill(); }
      o.under?.();
    },
  });
}
/** Fit saluda amb la mà dreta (la que queda a l'esquerra de la imatge): braç obert i avantbraç amunt. */
function wave(sc: MannequinScene) {
  const m = sc.motion as unknown as { jointsAt: (ms: number) => { J: Record<string, [number, number]> } };
  const orig = m.jointsAt.bind(m);
  m.jointsAt = (ms) => {
    const res = orig(ms), J = res.J;
    const s = J.shoL[0] < J.shoR[0] ? 'L' : 'R', sho = J['sho' + s];
    const ua = Math.hypot(J['el' + s][0] - sho[0], J['el' + s][1] - sho[1]), fa = Math.hypot(J['ha' + s][0] - J['el' + s][0], J['ha' + s][1] - J['el' + s][1]);
    const a = num('wa', 8) * Math.PI / 180, b = num('wb', 12) * Math.PI / 180;
    const el: [number, number] = [sho[0] - ua * Math.cos(a), sho[1] - ua * Math.sin(a)];
    J['el' + s] = el; J['ha' + s] = [el[0] - fa * Math.sin(b), el[1] - fa * Math.cos(b)];
    return res;
  };
}
/** Mòbil 3D estirat a terra, amb la pantalla encesa mirant amunt (en Fit en surt com un holograma). */
function phone3d(cx: number, cy: number, w: number, h: number) {
  prop3d((sc) => {
    const sh = new THREE.Shape(), pw = 1.0, ph = 2.05, rad = 0.16;
    sh.moveTo(-pw / 2 + rad, -ph / 2); sh.lineTo(pw / 2 - rad, -ph / 2); sh.quadraticCurveTo(pw / 2, -ph / 2, pw / 2, -ph / 2 + rad);
    sh.lineTo(pw / 2, ph / 2 - rad); sh.quadraticCurveTo(pw / 2, ph / 2, pw / 2 - rad, ph / 2); sh.lineTo(-pw / 2 + rad, ph / 2);
    sh.quadraticCurveTo(-pw / 2, ph / 2, -pw / 2, ph / 2 - rad); sh.lineTo(-pw / 2, -ph / 2 + rad); sh.quadraticCurveTo(-pw / 2, -ph / 2, -pw / 2 + rad, -ph / 2);
    const body = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 4 }), new THREE.MeshStandardMaterial({ color: '#1B2030', roughness: 0.3, metalness: 0.7 }));
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 520;
    const t = cv.getContext('2d')!;
    const gr = t.createRadialGradient(128, 260, 10, 128, 260, 300); gr.addColorStop(0, '#C9D7FF'); gr.addColorStop(0.4, '#5B86FF'); gr.addColorStop(1, '#141E52');
    t.fillStyle = gr; t.fillRect(0, 0, 256, 520);
    t.fillStyle = 'rgba(255,255,255,.18)'; t.fillRect(24, 26, 90, 10); t.fillRect(170, 26, 62, 10);
    t.fillStyle = '#0A0E1C'; t.beginPath(); t.arc(128, 18, 7, 0, Math.PI * 2); t.fill();
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(pw - 0.08, ph - 0.08), new THREE.MeshBasicMaterial({ map: tex }));
    scr.position.z = 0.115;
    const grp = new THREE.Group(); grp.add(body); grp.add(scr);
    grp.rotation.set(-Math.PI / 2, 0, num('prz', 1.68)); sc.add(grp);
  }, cx, cy, w, h, [0, num('pcy', 2.3), num('pcz', 2.6)], [0, 0, 0], 34);
}
/** Rajos de llum de colors que surten d'un punt. */
function rays(cx: number, cy: number, rad: number, n: number) {
  g.save();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, da = Math.PI / n * 0.55;
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, rad);
    const c = i % 2 ? '245,190,60' : '91,134,255';
    gr.addColorStop(0, `rgba(${c},.32)`); gr.addColorStop(1, `rgba(${c},0)`);
    g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, rad, a - da, a + da); g.closePath(); g.fillStyle = gr; g.fill();
  }
  g.restore();
}
/** Serpentina: cinta de paper ondulada que es recargola. */
function streamer(x: number, y: number, len: number, ang: number, color: string, amp = 22, waves = 3.5) {
  const dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx, pts: Array<[number, number]> = [];
  for (let i = 0; i <= 80; i++) { const t = i / 80, w = Math.sin(t * Math.PI * 2 * waves) * amp * (0.6 + 0.4 * t); pts.push([x + dx * len * t + nx * w, y + dy * len * t + ny * w]); }
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  for (const [lw, col, off] of [[11, 'rgba(0,0,0,.25)', 3], [9, color, 0]] as const) {
    g.lineWidth = lw; g.strokeStyle = col; g.beginPath();
    pts.forEach(([px, py], i) => (i ? g.lineTo(px + off, py + off) : g.moveTo(px + off, py + off))); g.stroke();
  }
  g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.35)'; g.beginPath(); pts.forEach(([px, py], i) => (i ? g.lineTo(px - 2, py - 2) : g.moveTo(px - 2, py - 2))); g.stroke();
  g.restore();
}
/** Entorn d'estudi per als reflexos dels metalls (es crea un cop). */
let envTex: THREE.Texture | undefined;
function studioEnv() {
  if (!envTex) { const pm = new THREE.PMREMGenerator(r); envTex = pm.fromScene(new RoomEnvironment(), 0.04).texture; }
  return envTex;
}
/** Medalla realista: disc amb vora alçada, corona de llorer i estrella en relleu, anella i cinta de roba a ratlles. */
function medalReal(cx: number, cy: number, size: number, metal: 'gold' | 'silver' | 'bronze', stripes: string[], rotY = 0, rotZ = 0) {
  const col = { gold: '#F2C04E', silver: '#DCE1E8', bronze: '#C9824F' }[metal];
  prop3d((sc) => {
    sc.environment = studioEnv();
    const met = new THREE.MeshStandardMaterial({ color: col, metalness: 1, roughness: 0.22, envMapIntensity: 1.3 });
    const satin = new THREE.MeshStandardMaterial({ color: col, metalness: 1, roughness: 0.5, envMapIntensity: 1.1 });
    const grp = new THREE.Group(); sc.add(grp);
    // disc amb perfil: camp interior, vora alçada i cantell arrodonit
    const prof = [[0, -0.1], [0.98, -0.1], [1.02, -0.05], [1.02, 0.07], [0.97, 0.15], [0.86, 0.15], [0.8, 0.09], [0.78, 0.06], [0, 0.06]].map(([x, y]) => new THREE.Vector2(x, y));
    const disc = new THREE.Mesh(new THREE.LatheGeometry(prof, 96), met); disc.rotation.x = Math.PI / 2; grp.add(disc);
    const field = new THREE.Mesh(new THREE.CircleGeometry(0.78, 64), satin); field.position.z = 0.061; grp.add(field);
    // corona de llorer: fulles a banda i banda
    const leafG = new THREE.SphereGeometry(1, 12, 8);
    for (const side of [-1, 1]) for (let i = 0; i < 9; i++) {
      const a = Math.PI * (-0.42 + i * 0.1), rr2 = 0.62;
      const lf = new THREE.Mesh(leafG, met);
      lf.position.set(side * Math.cos(a) * rr2, Math.sin(a) * rr2, 0.09);
      lf.scale.set(0.1, 0.045, 0.035); lf.rotation.z = side * (a + Math.PI / 2) + side * 0.5; grp.add(lf);
    }
    // estrella en relleu
    const st = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5, rr2 = i % 2 ? 0.17 : 0.4; const px = Math.cos(a) * rr2, py = Math.sin(a) * rr2; if (i) st.lineTo(px, py); else st.moveTo(px, py); }
    const star = new THREE.Mesh(new THREE.ExtrudeGeometry(st, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 3 }), met);
    star.position.z = 0.06; grp.add(star);
    // anella de dalt
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.04, 12, 32), met); ring.position.set(0, 1.12, 0); grp.add(ring);
    // cinta de roba a ratlles, en V
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 8; const t = cv.getContext('2d')!;
    stripes.forEach((c, i) => { t.fillStyle = c; t.fillRect((i * 128) / stripes.length, 0, 128 / stripes.length + 1, 8); });
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const cloth = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.05, side: THREE.DoubleSide });
    for (const sd of [-1, 1]) {
      const rb = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 1.9), cloth);
      rb.position.set(sd * 0.34, 2.0, -0.05 - (sd > 0 ? 0.02 : 0)); rb.rotation.set(0, sd * 0.35, -sd * 0.33); grp.add(rb);
    }
    grp.rotation.set(0.05, rotY, rotZ);
  }, cx, cy, size, size * 1.6, [0, 1.15, 8.2], [0, 1.15, 0], 30);
}
/** Salt amb els genolls doblegats: en vista de perfil, la cuixa va endavant i la tíbia enrere. */
function tuck(sc: MannequinScene) {
  const m = sc.motion as unknown as { jointsAt: (ms: number) => { J: Record<string, [number, number]> } };
  const orig = m.jointsAt.bind(m);
  m.jointsAt = (ms) => {
    const res = orig(ms), J = res.J;
    for (const s of ['L', 'R']) {
      const hip = J['hip' + s], kn = J['kn' + s], an = J['an' + s], ti = J['ti' + s];
      const th = Math.hypot(kn[0] - hip[0], kn[1] - hip[1]), sh = Math.hypot(an[0] - kn[0], an[1] - kn[1]);
      const fwd = Math.sign(ti[0] - an[0]) || 1, a1 = num('k1', 38) * Math.PI / 180, a2 = num('k2', 48) * Math.PI / 180;
      const k2: [number, number] = [hip[0] + fwd * th * Math.sin(a1), hip[1] + th * Math.cos(a1)];
      const a3: [number, number] = [k2[0] - fwd * sh * Math.sin(a2), k2[1] + sh * Math.cos(a2)];
      J['ti' + s] = [a3[0] + (ti[0] - an[0]), a3[1] + (ti[1] - an[1])];
      J['kn' + s] = k2; J['an' + s] = a3;
    }
    return res;
  };
}
/** En Fit assegut a terra descansant: tronc enrere, cap mirant endavant i mans a terra darrere. */
function restPose(sc: MannequinScene) {
  const m = sc.motion as unknown as { poseAt: (ms: number) => Record<string, number>; jointsAt: (ms: number) => { J: Record<string, [number, number]> } };
  const op = m.poseAt.bind(m);
  m.poseAt = (ms) => ({ ...op(ms), tl: num('tl', -122), tu: num('tu', -108), hd: num('hd', -86), th: num('th', -32), sn: num('sn', 62) });
  const oj = m.jointsAt.bind(m);
  m.jointsAt = (ms) => {
    const res = oj(ms), J = res.J;
    // assegut de debò: la pelvis just damunt de terra
    const dy0 = -num('py', 7) - J.pel[1];
    for (const k in J) J[k] = [J[k][0], J[k][1] + dy0];
    const ik = (S: [number, number], T: [number, number], a: number, b: number, up: boolean): [number, number] => {
      const dx = T[0] - S[0], dy = T[1] - S[1], d0 = Math.hypot(dx, dy), d = Math.min(d0, a + b - 0.01), ux = dx / d0, uy = dy / d0;
      const al = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - al * al));
      const e1: [number, number] = [S[0] + ux * al - uy * h, S[1] + uy * al + ux * h], e2: [number, number] = [S[0] + ux * al + uy * h, S[1] + uy * al - ux * h];
      return up ? (e1[1] < e2[1] ? e1 : e2) : (e1[1] < e2[1] ? e2 : e1);
    };
    for (const s of ['L', 'R']) {
      // peus plans a terra, genolls amunt
      const hip = J['hip' + s], an: [number, number] = [hip[0] + num('ax', 44), -3.4];
      J['kn' + s] = ik(hip, an, 34, 33, true); J['an' + s] = an; J['ti' + s] = [an[0] + 9, -1.2];
    }
    for (const s of ['L', 'R']) {
      const S = J['sho' + s], a = 21 * 0.95, b = 20.5 * 0.95;
      const T: [number, number] = [S[0] - num('hx', 17), -3.5];
      const dx = T[0] - S[0], dy = T[1] - S[1], d = Math.min(Math.hypot(dx, dy), a + b - 0.01), ux = dx / Math.hypot(dx, dy), uy = dy / Math.hypot(dx, dy);
      const al = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - al * al));
      // colze lleugerament doblegat cap enrere
      J['el' + s] = [S[0] + ux * al + uy * h, S[1] + uy * al - ux * h];
      J['ha' + s] = [S[0] + ux * d, S[1] + uy * d];
    }
    return res;
  };
}
/** Articulacions 3D d'en Fit a l'instant `ms` (les mateixes que fa servir el maniquí). */
function joints3d(sc: MannequinScene, ms: number) {
  const m = sc.motion as unknown as { spec: Parameters<typeof to3D>[0]; view: string; jointsAt: (ms: number) => { pose: Record<string, number>; J: Record<string, [number, number]> } };
  const { pose, J } = m.jointsAt(ms);
  return to3D(m.spec, m.view, J, pose);
}
/** Textura de tovallola de rís: fils blancs irregulars i dues franges de color a prop de les puntes. */
function terryTex(base: string, stripe: string) {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 128; const t = cv.getContext('2d')!;
  t.fillStyle = base; t.fillRect(0, 0, 1024, 128);
  for (const u of [0.06, 0.1, 0.9, 0.94]) { t.fillStyle = stripe; t.fillRect(u * 1024 - 14, 0, 28, 128); }
  const rn = rnd(77);
  for (let i = 0; i < 26000; i++) {
    const x = rn() * 1024, y = rn() * 128, l = 0.5 + rn() * 0.9;
    t.fillStyle = `rgba(${rn() < 0.5 ? '0,0,0' : '255,255,255'},${0.05 + rn() * 0.09})`;
    t.beginPath(); t.arc(x, y, l, 0, Math.PI * 2); t.fill();
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const bc = document.createElement('canvas'); bc.width = 512; bc.height = 64; const b = bc.getContext('2d')!;
  b.fillStyle = '#808080'; b.fillRect(0, 0, 512, 64);
  const rb = rnd(91);
  for (let i = 0; i < 9000; i++) { b.fillStyle = rb() < 0.5 ? '#FFFFFF' : '#000000'; b.globalAlpha = 0.35; b.fillRect(rb() * 512, rb() * 64, 1.5, 1.5); }
  const bump = new THREE.CanvasTexture(bc);
  return { tex, bump };
}
/** Tovallola penjada del coll: passa per darrere el clatell i les dues puntes cauen pel pit. */
function towel3d(sc: MannequinScene, ms: number) {
  const J = joints3d(sc, ms);
  const N = J.neck.clone(), up = J.neck.clone().sub(J.mid).normalize();
  const lat = J.shoR.clone().sub(J.shoL); lat.sub(up.clone().multiplyScalar(lat.dot(up))).normalize();
  const fwd = new THREE.Vector3().crossVectors(up, lat).normalize();
  // que "endavant" sigui cap al pit (cap als genolls)
  if (fwd.dot(J.knL.clone().add(J.knR).multiplyScalar(0.5).sub(J.pel)) < 0) fwd.multiplyScalar(-1);
  const gdn = new THREE.Vector3(0, -1, 0);
  const P = (l: number, f: number, u: number) => N.clone().addScaledVector(lat, l).addScaledVector(fwd, f).addScaledVector(up, u);
  // cada punta baixa per damunt del pit, seguint el tronc
  const side = (sg: number) => {
    const fd = num('tf', 9.5), dn = num('td', 26);
    const hang = (k: number) => P(sg * (5.4 - 0.6 * k), fd + 0.8 * k, -4.5 - dn * k);
    return [hang(1.0), hang(0.75), hang(0.5), hang(0.25), hang(0), P(sg * 7.4, 4.2, -2.4), P(sg * 7.0, -1.4, -0.8), P(sg * 3.8, -4.8, 0.2)];
  };
  const pts = [...side(-1), P(0, -5.8, 0.4), ...side(1).reverse()];
  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.4);
  const NS = 220, NJ = 28, hw = num('tw', 4.6), ht = 0.95;
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= NS; i++) {
    const u = i / NS, c = curve.getPointAt(u), tg = curve.getTangentAt(u);
    // normal cap enfora del cos (radial respecte de l'eix del coll), i amplada perpendicular
    const ax = N.clone().addScaledVector(up, c.clone().sub(N).dot(up));
    let nrm = c.clone().sub(ax); nrm.sub(tg.clone().multiplyScalar(nrm.dot(tg)));
    if (nrm.lengthSq() < 1e-4) nrm = fwd.clone(); nrm.normalize();
    const wv = new THREE.Vector3().crossVectors(tg, nrm).normalize();
    for (let j = 0; j <= NJ; j++) {
      const a = (j / NJ) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      // secció de "superel·lipse" una mica arrugada (plecs suaus al llarg de la tovallola)
      const cx2 = Math.sign(ca) * Math.pow(Math.abs(ca), 0.45) * hw;
      const fold = Math.sin(u * 40 + ca * 2.5) * 0.35 + Math.sin(u * 13) * 0.25;
      const cy2 = Math.sign(sa) * Math.pow(Math.abs(sa), 0.6) * ht + fold;
      const p = c.clone().addScaledVector(wv, cx2).addScaledVector(nrm, cy2);
      pos.push(p.x, p.y, p.z); uv.push(u, j / NJ);
    }
  }
  for (let i = 0; i < NS; i++) for (let j = 0; j < NJ; j++) {
    const a = i * (NJ + 1) + j, b = a + NJ + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  geo.computeVertexNormals();
  const { tex, bump } = terryTex(q.get('tc') ?? '#F4F0E8', q.get('ts') ?? '#F5BE3C');
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping; bump.repeat.set(8, 2);
  const mat = new THREE.MeshStandardMaterial({ map: tex, bumpMap: bump, bumpScale: 1.2, roughness: 1, metalness: 0, side: THREE.DoubleSide });
  const mm = new THREE.Mesh(geo, mat); mm.castShadow = true; mm.receiveShadow = true;
  sc.scene.add(mm);
  // vores de les puntes: serrell curt
  for (const u of [0, 1]) {
    const c = curve.getPointAt(u), tg = curve.getTangentAt(u).multiplyScalar(u ? 1 : -1);
    const ax = N.clone().addScaledVector(up, c.clone().sub(N).dot(up)); const nrm = c.clone().sub(ax).normalize();
    const wv = new THREE.Vector3().crossVectors(tg, nrm).normalize();
    for (let k = 0; k < 14; k++) {
      const f = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.12, 1.6, 5), mat);
      f.position.copy(c).addScaledVector(wv, -hw + (k + 0.5) * (2 * hw / 14)).addScaledVector(tg, 0.8);
      f.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tg); sc.scene.add(f);
    }
  }
}
/** Ampolla d'aigua d'acer amb pintura mat, franja d'acer raspallat i tap negre amb nansa. */
function bottle3d(sc: MannequinScene, ms: number, at: THREE.Vector3, color: string) {
  const env = studioEnv();
  const paint = new THREE.MeshPhysicalMaterial({ color, roughness: 0.5, metalness: 0.1, clearcoat: 0.5, clearcoatRoughness: 0.35, envMap: env, envMapIntensity: 0.9 });
  const steel = new THREE.MeshStandardMaterial({ color: '#D9DDE3', roughness: 0.22, metalness: 1, envMap: env, envMapIntensity: 1.2 });
  const cap = new THREE.MeshStandardMaterial({ color: '#1B1E24', roughness: 0.45, metalness: 0.1, envMap: env, envMapIntensity: 0.6 });
  const R = 3.7, grp = new THREE.Group();
  // cos: perfil arrodonit a baix, espatlles i coll
  const prof = [[0, 0], [R - 0.6, 0], [R - 0.15, 0.15], [R, 0.6], [R, 16.4], [R - 0.3, 17.6], [R - 1.0, 18.4], [2.2, 18.9], [2.2, 19.3], [0, 19.3]].map(([x, y]) => new THREE.Vector2(x, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 72), paint); grp.add(body);
  const ring = new THREE.Mesh(new THREE.LatheGeometry([[2.15, 18.75], [2.35, 18.8], [2.4, 19.4], [2.3, 19.6], [0, 19.6]].map(([x, y]) => new THREE.Vector2(x, y)), 64), steel); grp.add(ring);
  // tap amb estries
  const capG = new THREE.CylinderGeometry(2.55, 2.55, 3.0, 64, 1);
  const cp = capG.attributes.position;
  for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), z = cp.getZ(i), a = Math.atan2(z, x), k = 1 + 0.025 * Math.cos(a * 40); cp.setX(i, x * k); cp.setZ(i, z * k); }
  capG.computeVertexNormals();
  const capM = new THREE.Mesh(capG, cap); capM.position.y = 21.1; grp.add(capM);
  const top = new THREE.Mesh(new THREE.SphereGeometry(2.55, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), cap); top.scale.y = 0.25; top.position.y = 22.6; grp.add(top);
  const loop = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.42, 16, 40, Math.PI), cap); loop.position.y = 23.0; grp.add(loop);
  // logo petit: rectangle clar
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const t = cv.getContext('2d')!;
  t.clearRect(0, 0, 256, 128); t.fillStyle = 'rgba(255,255,255,.92)'; t.font = '800 italic 64px "Barlow Condensed"'; t.textAlign = 'center'; t.fillText('KASA FIT', 128, 86);
  const lt = new THREE.CanvasTexture(cv); lt.colorSpace = THREE.SRGBColorSpace;
  const logo = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.02, R + 0.02, 3.4, 64, 1, true, -0.75, 1.5), new THREE.MeshStandardMaterial({ map: lt, transparent: true, roughness: 0.5 }));
  logo.position.y = 9; grp.add(logo);
  grp.position.copy(at); grp.rotation.y = num('bry', 0.9);
  grp.traverse((o) => { if (o instanceof THREE.Mesh) { o.castShadow = true; o.receiveShadow = true; } });
  sc.scene.add(grp);
  return { grp, ms };
}
/** Tires de confeti petites i arrissades (serpentines curtes), repartides per la imatge. */
function curls(n: number, seed: number, area: [number, number, number, number], avoid: Array<[number, number, number, number]> = []) {
  const rn = rnd(seed), cols = ['#E9467A', '#F5BE3C', '#5B86FF', '#4CD38A', '#FFFFFF', '#FF7FA8', '#8B5CF6'];
  for (let i = 0; i < n; i++) {
    const x = area[0] + rn() * area[2], y = area[1] + rn() * area[3];
    if (avoid.some(([ax, ay, aw, ah]) => x > ax && x < ax + aw && y > ay && y < ay + ah)) { rn(); rn(); rn(); continue; }
    const len = 26 + rn() * 34, ang = rn() * Math.PI * 2, amp = 3 + rn() * 4, wv = 1.2 + rn() * 1.3;
    g.save(); g.translate(x, y); g.rotate(ang); g.globalAlpha = 0.6 + rn() * 0.4;
    g.lineCap = 'round'; g.lineWidth = 3.4; g.strokeStyle = cols[i % cols.length];
    g.beginPath();
    for (let k = 0; k <= 24; k++) { const t = k / 24, px = (t - 0.5) * len, py = Math.sin(t * Math.PI * 2 * wv) * amp; if (k) g.lineTo(px, py); else g.moveTo(px, py); }
    g.stroke(); g.restore();
  }
}
/** Gota de suor transparent, amb reflex. */
function sweat(x: number, y: number, s: number) {
  g.save();
  g.beginPath(); g.moveTo(x, y - s); g.quadraticCurveTo(x + s * 0.85, y + s * 0.15, x, y + s * 0.75); g.quadraticCurveTo(x - s * 0.85, y + s * 0.15, x, y - s); g.closePath();
  const gr = g.createRadialGradient(x - s * 0.2, y + s * 0.1, 0, x, y + s * 0.2, s);
  gr.addColorStop(0, 'rgba(225,242,255,.95)'); gr.addColorStop(0.7, 'rgba(140,200,255,.85)'); gr.addColorStop(1, 'rgba(90,160,240,.9)');
  g.fillStyle = gr; g.shadowColor = 'rgba(0,0,0,.25)'; g.shadowBlur = 4; g.fill();
  g.shadowBlur = 0; g.beginPath(); g.ellipse(x - s * 0.22, y + s * 0.05, s * 0.13, s * 0.28, -0.3, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,.9)'; g.fill();
  g.restore();
}
/** Puntets del carrusel (pàgina i de n). */
function dots(i: number, n: number, y = 1196) {
  for (let k = 0; k < n; k++) { g.beginPath(); g.arc(W / 2 + (k - (n - 1) / 2) * 30, y, k === i ? 8 : 6, 0, Math.PI * 2); g.fillStyle = k === i ? '#F5BE3C' : 'rgba(255,255,255,.3)'; g.fill(); }
}
/** Bafarada amb punta cap a (tx, ty); `w` d'amplada, una línia. */
function speech(cx: number, cy: number, label: string, size: number, fill: string, fg: string, tx: number, ty: number) {
  g.font = `700 ${size}px "Barlow Condensed"`;
  const w = g.measureText(label).width + size * 1.1, h = size * 1.55;
  g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 16; g.shadowOffsetY = 6;
  rr(cx - w / 2, cy - h / 2, w, h, h / 2); g.fillStyle = fill; g.fill();
  const bx = Math.max(cx - w / 2 + h * 0.6, Math.min(cx + w / 2 - h * 0.6, tx));
  const by = ty > cy ? cy + h / 2 - 2 : cy - h / 2 + 2;
  g.beginPath(); g.moveTo(bx - size * 0.32, by); g.lineTo(tx, ty); g.lineTo(bx + size * 0.32, by); g.closePath(); g.fill();
  g.restore();
  text(label, cx, cy + size * 0.36, `700 ${size}px "Barlow Condensed"`, fg);
}
/** Medalla 3D amb cinta. */
function medal3d(cx: number, cy: number, size: number, color: string, ribbon: string, num2: string) {
  // cinta 2D (darrere)
  g.save(); g.translate(cx, cy - size * 0.32);
  for (const sgn of [-1, 1]) {
    g.beginPath(); g.moveTo(sgn * size * 0.06, 0); g.lineTo(sgn * size * 0.34, -size * 0.62); g.lineTo(sgn * size * 0.1, -size * 0.62); g.lineTo(-sgn * size * 0.14, 0); g.closePath();
    g.fillStyle = ribbon; g.fill(); g.fillStyle = 'rgba(0,0,0,.18)'; if (sgn > 0) g.fill();
  }
  g.restore();
  prop3d((sc) => {
    const met = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.18, roughness: 0.35, metalness: 0.35 });
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.16, 48), met); disc.rotation.x = Math.PI / 2; sc.add(disc);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.09, 12, 48), met); sc.add(rim);
    const inner = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.04, 10, 48), met); inner.position.z = 0.09; sc.add(inner);
    sc.rotation.set(0.12, -0.35, 0);
  }, cx, cy, size, size, [0, 0, 4.6], [0, 0, 0], 30);
  text(num2, cx, cy + size * 0.13, `800 italic ${Math.round(size * 0.36)}px "Barlow Condensed"`, 'rgba(70,40,0,.55)');
}

/** Auriculars 3D al cap d'en Fit (arc per sobre i dos auriculars a les orelles). */
function headphones3d(sc: MannequinScene) {
  const { c, up, lat } = headAxes(sc), R = num('hr', 10.6);
  const dark = new THREE.MeshStandardMaterial({ color: '#1B2030', roughness: 0.35, metalness: 0.5 });
  const band = new THREE.Mesh(new THREE.TorusGeometry(R, 1.15, 14, 48, Math.PI), dark);
  band.position.copy(c).addScaledVector(up, num('hu', 1));
  // el semicercle del torus va de +X a -X passant per +Y: s'alinea amb (lat, up)
  band.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(lat, up, lat.clone().cross(up)));
  sc.scene.add(band);
  for (const sgn of [-1, 1]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 3, 28), new THREE.MeshStandardMaterial({ color: '#F5BE3C', roughness: 0.4, metalness: 0.2 }));
    cup.position.copy(c).addScaledVector(lat, sgn * R).addScaledVector(up, num('hu', 1) - 1.5);
    cup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), lat);
    sc.scene.add(cup);
  }
}
/** Micròfon d'estudi amb peu i ones de so. */
function micro(cx: number, top: number, s: number, stand = 330, waves = true) {
  g.save(); g.lineCap = 'round';
  // ones
  for (let k = 1; k <= (waves ? 3 : 0); k++) {
    g.strokeStyle = `rgba(245,190,60,${0.9 - k * 0.22})`; g.lineWidth = 9 * s;
    for (const d of [-1, 1]) { g.beginPath(); g.arc(cx, top + 120 * s, (95 + k * 48) * s, d < 0 ? Math.PI * 0.78 : -Math.PI * 0.22, d < 0 ? Math.PI * 1.22 : Math.PI * 0.22); g.stroke(); }
  }
  // cos del micro
  const mw = 120 * s, mh = 230 * s;
  const gr = g.createLinearGradient(cx - mw / 2, 0, cx + mw / 2, 0);
  gr.addColorStop(0, '#5E6A8A'); gr.addColorStop(0.45, '#E4E9F5'); gr.addColorStop(1, '#4A5470');
  rr(cx - mw / 2, top, mw, mh, mw / 2); g.fillStyle = gr; g.fill();
  g.save(); rr(cx - mw / 2, top, mw, mh * 0.62, mw / 2); g.clip();
  g.strokeStyle = 'rgba(20,27,51,.45)'; g.lineWidth = 3 * s;
  for (let y = top + 14 * s; y < top + mh * 0.62; y += 16 * s) { g.beginPath(); g.moveTo(cx - mw / 2, y); g.lineTo(cx + mw / 2, y); g.stroke(); }
  for (let x = cx - mw / 2 + 14 * s; x < cx + mw / 2; x += 16 * s) { g.beginPath(); g.moveTo(x, top); g.lineTo(x, top + mh * 0.62); g.stroke(); }
  g.restore();
  rr(cx - mw / 2 - 4 * s, top + mh * 0.6, mw + 8 * s, 20 * s, 8 * s); g.fillStyle = '#F5BE3C'; g.fill();
  // forquilla i peu
  g.strokeStyle = '#2A3352'; g.lineWidth = 14 * s;
  g.beginPath(); g.moveTo(cx - mw / 2 - 18 * s, top + mh * 0.45); g.quadraticCurveTo(cx - mw / 2 - 18 * s, top + mh + 50 * s, cx, top + mh + 50 * s); g.quadraticCurveTo(cx + mw / 2 + 18 * s, top + mh + 50 * s, cx + mw / 2 + 18 * s, top + mh * 0.45); g.stroke();
  g.lineWidth = 16 * s; g.beginPath(); g.moveTo(cx, top + mh + 50 * s); g.lineTo(cx, top + mh + stand * s); g.stroke();
  g.beginPath(); g.ellipse(cx, top + mh + (stand + 10) * s, 110 * s, 22 * s, 0, 0, Math.PI * 2); g.fillStyle = '#2A3352'; g.fill();
  g.restore();
}
/** Rètol lluminós «ON AIR». */
function onAir(x: number, y: number) {
  g.save();
  g.shadowColor = 'rgba(255,60,80,.9)'; g.shadowBlur = 50;
  rr(x, y, 250, 92, 20); g.fillStyle = '#E5304A'; g.fill();
  g.shadowBlur = 0;
  g.lineWidth = 5; g.strokeStyle = '#FF8A98'; rr(x + 8, y + 8, 234, 76, 14); g.stroke();
  g.restore();
  text('ON AIR', x + 125, y + 64, '700 58px "Barlow Condensed"', '#FFFFFF');
}
/** Dial de ràdio amb l'agulla a una freqüència. */
function dial(x: number, y: number, w: number, f: number) {
  rr(x, y, w, 96, 18); g.fillStyle = 'rgba(8,11,24,.6)'; g.fill();
  g.strokeStyle = 'rgba(143,174,255,.35)'; g.lineWidth = 2; rr(x, y, w, 96, 18); g.stroke();
  const x0 = x + 34, x1 = x + w - 34, fx = (v: number) => x0 + (v - 88) / 20 * (x1 - x0);
  for (let v = 88; v <= 108; v += 0.5) {
    const big = v % 2 === 0;
    g.strokeStyle = big ? '#DCE2F0' : 'rgba(220,226,240,.45)'; g.lineWidth = big ? 3 : 2;
    g.beginPath(); g.moveTo(fx(v), y + 18); g.lineTo(fx(v), y + (big ? 46 : 36)); g.stroke();
    if (big && v % 4 === 0 && Math.abs(v - f) > 2) text(String(v), fx(v), y + 80, '600 24px Barlow', '#AEB8D6');
  }
  g.save(); g.shadowColor = 'rgba(255,60,80,.9)'; g.shadowBlur = 16;
  g.strokeStyle = '#FF4D63'; g.lineWidth = 6; g.beginPath(); g.moveTo(fx(f), y + 10); g.lineTo(fx(f), y + 86); g.stroke(); g.restore();
}
/** Barres d'equalitzador al fons. */
function equalizer(x: number, y: number, w: number, h: number, n: number, seed: number) {
  const R = rnd(seed), bw = w / n;
  for (let i = 0; i < n; i++) {
    const bh = h * (0.25 + 0.75 * Math.abs(Math.sin(i * 0.45)) * (0.6 + 0.4 * R()));
    const gr = g.createLinearGradient(0, y + h - bh, 0, y + h);
    gr.addColorStop(0, 'rgba(91,134,255,.32)'); gr.addColorStop(1, 'rgba(91,134,255,.03)');
    rr(x + i * bw + 4, y + h - bh, bw - 8, bh, 6); g.fillStyle = gr; g.fill();
  }
}
/** Taula d'estudi de ràdio, amb una petita mesa de mescles. */
function desk(y: number) {
  const top = g.createLinearGradient(0, y, 0, y + 40);
  top.addColorStop(0, '#3A4A80'); top.addColorStop(1, '#26356E');
  g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 30; g.shadowOffsetY = -6;
  g.beginPath(); g.moveTo(-20, y + 40); g.lineTo(40, y); g.lineTo(W - 40, y); g.lineTo(W + 20, y + 40); g.closePath(); g.fillStyle = top; g.fill();
  g.restore();
  const fr = g.createLinearGradient(0, y + 40, 0, H);
  fr.addColorStop(0, '#16204A'); fr.addColorStop(1, '#080B18');
  g.fillStyle = fr; g.fillRect(0, y + 40, W, H - y - 40);
  g.fillStyle = 'rgba(143,174,255,.35)'; g.fillRect(0, y + 40, W, 3);
  // mesa de mescles
  const mx = num('mxx', 450), my = y + 4;
  rr(mx, my - 26, 300, 34, 8); g.fillStyle = '#0E1530'; g.fill();
  for (let k = 0; k < 8; k++) {
    g.fillStyle = 'rgba(220,226,240,.25)'; g.fillRect(mx + 22 + k * 36, my - 20, 4, 22);
    rr(mx + 14 + k * 36, my - 20 + ((k * 7) % 16), 20, 8, 3); g.fillStyle = ['#F5BE3C', '#5B86FF', '#E9467A', '#4CD38A'][k % 4]; g.fill();
  }
}
/** Fila d'etiquetes centrada. */
function chips(list: string[], y: number, size = 30, bg = 'rgba(255,255,255,.08)', fg = '#DCE2F0') {
  g.font = `600 ${size}px Barlow`;
  const pad = size * 0.7, gap = size * 0.45, ws = list.map((t) => g.measureText(t).width + pad * 2);
  let x = (W - ws.reduce((a, b) => a + b, 0) - gap * (list.length - 1)) / 2;
  list.forEach((t, i) => {
    rr(x, y, ws[i], size * 1.9, size * 0.95); g.fillStyle = bg; g.fill();
    g.strokeStyle = 'rgba(143,174,255,.35)'; g.lineWidth = 2; g.stroke();
    text(t, x + ws[i] / 2, y + size * 1.28, `600 ${size}px Barlow`, fg);
    x += ws[i] + gap;
  });
}
/** Títol vertical (vídeo): dues línies a l'esquerra. */
function titleL(white: string, blue: string, y: number, s1 = 96, s2 = 112) {
  text(white.toUpperCase(), 64, y, `700 ${s1}px "Barlow Condensed"`, '#FFFFFF', 'left');
  text(blue.toUpperCase(), 64, y + s2 * 1.0, `italic 800 ${s2}px "Barlow Condensed"`, '#5B86FF', 'left');
}
/** Etiqueta groga petita sobre el títol (tema). */
function kicker(s2: string, y: number) { text(s2.toUpperCase(), 64, y, '700 40px "Barlow Condensed"', '#F5BE3C', 'left'); }
/**
 * Recuadre en 3D: dibuixa `draw` (amb coordenades de la pàgina) en una textura i la posa a la cara d'una placa
 * amb gruix, una mica inclinada en perspectiva i amb ombra sobre el fons.
 */
function card3d(x: number, y: number, w: number, h: number, draw: () => void, rx = -0.08, ry = 0.06, depth = 30) {
  const K = 2, c2 = document.createElement('canvas'); c2.width = w * K; c2.height = h * K;
  const main = g; g = c2.getContext('2d')!; g.scale(K, K); g.translate(-x, -y); draw(); g = main;
  const tex = new THREE.CanvasTexture(c2); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.repeat.set(1 / w, 1 / h);
  const rad = 32, sh = new THREE.Shape();
  sh.moveTo(rad, 0); sh.lineTo(w - rad, 0); sh.quadraticCurveTo(w, 0, w, rad); sh.lineTo(w, h - rad); sh.quadraticCurveTo(w, h, w - rad, h);
  sh.lineTo(rad, h); sh.quadraticCurveTo(0, h, 0, h - rad); sh.lineTo(0, rad); sh.quadraticCurveTo(0, 0, rad, 0);
  const geo = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: 4, bevelSize: 3, bevelSegments: 3, curveSegments: 16 });
  geo.translate(-w / 2, -h / 2, -depth);
  const front = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  const side = new THREE.MeshStandardMaterial({ color: '#2B3A63', roughness: 0.35, metalness: 0.5, envMapIntensity: 1.2 });
  const m = new THREE.Mesh(geo, [front, side]); m.rotation.set(rx, ry, 0);
  const sc = new THREE.Scene(); sc.environment = studioEnv(); sc.add(m);
  sc.add(new THREE.HemisphereLight(0xffffff, 0x223355, 1.2));
  const dl = new THREE.DirectionalLight(0xffffff, 2.2); dl.position.set(-300, 600, 500); sc.add(dl);
  const pad = 70, W2 = w + pad * 2, H2 = h + pad * 2, fov = 22;
  const cam = new THREE.PerspectiveCamera(fov, W2 / H2, 10, 20000);
  const dist = (H2 / 2) / Math.tan((fov * Math.PI) / 360);
  cam.position.set(0, 0, dist); cam.lookAt(0, 0, 0);
  r.setSize(W2 * K, H2 * K, false); r.setClearColor(0x000000, 0); r.render(sc, cam);
  g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 50; g.shadowOffsetY = 28;
  g.drawImage(glc, x - pad, y - pad, W2, H2); g.restore();
  geo.dispose(); tex.dispose();
}
/** Logo i «KASA FIT» a dalt a la dreta. */
function logoTR() {
  const ls = 74; g.font = '700 46px "Barlow Condensed"'; const tw = g.measureText('KASA FIT').width, kw = g.measureText('KASA ').width;
  const lx = W - 64 - tw - 20 - ls, ly = 52;
  g.save(); rr(lx, ly, ls, ls, 18); g.clip(); g.drawImage(logo, lx, ly, ls, ls); g.restore();
  text('KASA', lx + ls + 20, ly + ls - 14, '700 46px "Barlow Condensed"', '#FFFFFF', 'left');
  text('FIT', lx + ls + 20 + kw, ly + ls - 14, '700 46px "Barlow Condensed"', '#F5BE3C', 'left');
}
/** Rellotge intel·ligent en 3D: caixa d'alumini amb reflexos, vidre, corona, corretja de silicona i la pantalla amb el pols. */
function watch3d(cx: number, cy: number, w: number, h: number, bpm: string) {
  // pantalla (textura)
  const tc = document.createElement('canvas'); tc.width = 520; tc.height = 640; const x = tc.getContext('2d')!;
  x.fillStyle = '#000'; x.beginPath(); x.roundRect(0, 0, 520, 640, 70); x.fill();
  x.textAlign = 'right'; x.fillStyle = '#FFFFFF'; x.font = '600 40px Barlow'; x.fillText('18:34', 470, 78);
  x.textAlign = 'left'; x.fillStyle = '#FF4D6A'; x.font = '700 38px "Barlow Condensed"'; x.fillText(tl('PULSACIONS','PULSACIÓNS','TAUPADAK'), 52, 78);
  const hx = 104, hy = 250, hs = 40; x.fillStyle = '#FF2D55'; x.beginPath(); x.moveTo(hx, hy + hs * 0.9); x.bezierCurveTo(hx - hs * 1.6, hy - hs * 0.2, hx - hs * 0.6, hy - hs * 1.3, hx, hy - hs * 0.4); x.bezierCurveTo(hx + hs * 0.6, hy - hs * 1.3, hx + hs * 1.6, hy - hs * 0.2, hx, hy + hs * 0.9); x.fill();
  x.fillStyle = '#FFFFFF'; x.font = 'italic 800 200px "Barlow Condensed"'; x.fillText(bpm, 178, 320);
  x.fillStyle = '#9AA3B5'; x.font = '600 44px Barlow'; x.fillText(tl('ppm','ppm','tpm'), 186, 384);
  x.strokeStyle = '#FF2D55'; x.lineWidth = 9; x.lineJoin = 'round'; x.lineCap = 'round'; x.beginPath();
  const ek = [[40, 0], [150, 0], [180, -40], [210, 40], [245, -110], [280, 60], [310, 0], [480, 0]];
  ek.forEach(([a, b], i) => (i ? x.lineTo(a, 520 + b) : x.moveTo(a, 520 + b))); x.stroke();
  const tex = new THREE.CanvasTexture(tc); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  prop3d((sc) => {
    sc.environment = studioEnv();
    const grp = new THREE.Group(); grp.rotation.set(num('rx', 0.28), num('ry', -0.3), num('rz', 0.05)); sc.add(grp);
    const alu = new THREE.MeshStandardMaterial({ color: '#B8BEC9', metalness: 0.95, roughness: 0.22, envMapIntensity: 1.1 });
    const caseM = new THREE.Mesh(new RoundedBoxGeometry(1.0, 1.2, 0.32, 8, 0.2), alu); grp.add(caseM);
    const glass = new THREE.MeshPhysicalMaterial({ color: '#05070A', metalness: 0.2, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.4 });
    const gl = new THREE.Mesh(new RoundedBoxGeometry(0.94, 1.14, 0.06, 8, 0.18), glass); gl.position.z = 0.15; grp.add(gl);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.985), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: true })); scr.position.z = 0.1801; grp.add(scr);
    // corona i botó
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.09, 32), alu); crown.rotation.z = Math.PI / 2; crown.position.set(0.535, 0.2, 0); grp.add(crown);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 10, 32), new THREE.MeshStandardMaterial({ color: '#E5484D', roughness: 0.4 })); ring.rotation.y = Math.PI / 2; ring.position.set(0.585, 0.2, 0); grp.add(ring);
    const btn = new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.26, 0.09, 4, 0.02), alu); btn.position.set(0.51, -0.18, 0); grp.add(btn);
    // corretja que fa la volta al canell
    const band = new THREE.MeshStandardMaterial({ color: '#222C4C', roughness: 0.5, metalness: 0.0 });
    const R = num('R', 0.78), seg = new RoundedBoxGeometry(0.8, 0.17, 0.09, 3, 0.04);
    for (let i = 0; i < 26; i++) {
      for (const sgn of [1, -1]) {
        const th = 0.62 + i * 0.1; const yy = sgn * R * Math.sin(th), zz = -R + R * Math.cos(th) - 0.02;
        const m = new THREE.Mesh(seg, band); m.position.set(0, yy, zz); m.rotation.x = -sgn * th; grp.add(m);
      }
    }
    // forats de la corretja
    const hole = new THREE.MeshStandardMaterial({ color: '#141A30', roughness: 0.8 });
    for (let k = 0; k < 4; k++) { const th = 0.95 + k * 0.17; const m = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 16), hole); m.rotation.x = Math.PI / 2 + th; m.position.set(0, -R * Math.sin(th) * 1.01, -R + R * Math.cos(th) * 1.01); grp.add(m); }
  }, cx, cy, w, h, [0, 0.25, 4.6], [0, -0.05, 0], 30);
}
/** Rellotge intel·ligent dibuixat, amb el pols. */
function watch(cx: number, cy: number, s: number, bpm: string) {
  g.save();
  // corretja
  const st = g.createLinearGradient(cx - 90 * s, 0, cx + 90 * s, 0); st.addColorStop(0, '#1B2340'); st.addColorStop(0.5, '#2A3560'); st.addColorStop(1, '#1B2340');
  rr(cx - 95 * s, cy - 330 * s, 190 * s, 660 * s, 60 * s); g.fillStyle = st; g.fill();
  for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.arc(cx, cy + (200 + k * 22) * s, 7 * s, 0, Math.PI * 2); g.fill(); }
  // caixa
  g.shadowColor = 'rgba(61,107,245,.55)'; g.shadowBlur = 70 * s;
  rr(cx - 160 * s, cy - 190 * s, 320 * s, 380 * s, 90 * s);
  const bz = g.createLinearGradient(0, cy - 190 * s, 0, cy + 190 * s); bz.addColorStop(0, '#6A7390'); bz.addColorStop(1, '#2B3147');
  g.fillStyle = bz; g.fill(); g.shadowBlur = 0;
  rr(cx - 140 * s, cy - 170 * s, 280 * s, 340 * s, 74 * s); g.fillStyle = '#05070C'; g.fill();
  rr(cx + 158 * s, cy - 70 * s, 18 * s, 60 * s, 8 * s); g.fillStyle = '#8A93AE'; g.fill();
  // pantalla
  text('PULSACIONS', cx, cy - 100 * s, `700 ${30 * s}px "Barlow Condensed"`, '#AEB8D6');
  g.fillStyle = '#E9467A'; g.beginPath();
  const hx = cx - 92 * s, hy = cy - 10 * s, hs = 26 * s;
  g.moveTo(hx, hy + hs * 0.9); g.bezierCurveTo(hx - hs * 1.6, hy - hs * 0.2, hx - hs * 0.6, hy - hs * 1.3, hx, hy - hs * 0.4); g.bezierCurveTo(hx + hs * 0.6, hy - hs * 1.3, hx + hs * 1.6, hy - hs * 0.2, hx, hy + hs * 0.9); g.fill();
  text(bpm, cx + 22 * s, cy + 22 * s, `italic 800 ${120 * s}px "Barlow Condensed"`, '#FFFFFF');
  text('bpm', cx + 22 * s, cy + 70 * s, `600 ${30 * s}px Barlow`, '#AEB8D6');
  g.strokeStyle = '#E9467A'; g.lineWidth = 5 * s; g.lineJoin = 'round'; g.beginPath();
  const y0 = cy + 130 * s, pts = [[-110, 0], [-60, 0], [-40, -22], [-20, 22], [0, -42], [20, 18], [40, 0], [110, 0]];
  pts.forEach(([a, b], i) => (i ? g.lineTo(cx + a * s, y0 + b * s) : g.moveTo(cx + a * s, y0 + b * s))); g.stroke();
  g.restore();
}
/** Botó «Disponible a Google Play». */
function playBadge(cx: number, y: number, s = 1) {
  const w = 520 * s, h = 150 * s;
  g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 30; g.shadowOffsetY = 10;
  rr(cx - w / 2, y, w, h, 28 * s); g.fillStyle = '#05070C'; g.fill(); g.restore();
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3; rr(cx - w / 2, y, w, h, 28 * s); g.stroke();
  const tx = cx - w / 2 + 50 * s, ty = y + h / 2;
  const cols = ['#34A853', '#4285F4', '#FBBC04', '#EA4335'];
  const tri = (a: [number, number], b: [number, number], c: [number, number], col: string) => { g.beginPath(); g.moveTo(tx + a[0] * s, ty + a[1] * s); g.lineTo(tx + b[0] * s, ty + b[1] * s); g.lineTo(tx + c[0] * s, ty + c[1] * s); g.closePath(); g.fillStyle = col; g.fill(); };
  tri([0, -44], [0, 0], [40, -22], cols[0]); tri([0, 0], [0, 44], [40, 22], cols[3]); tri([0, -44], [0, 44], [24, 0], cols[1]); tri([40, -22], [62, 0], [40, 22], cols[2]);
  text(tl('DISPONIBLE A','DISPOÑIBLE EN','ESKURATU HEMEN:'), tx + 100 * s, y + 58 * s, `600 ${28 * s}px Barlow`, '#FFFFFF', 'left');
  text('Google Play', tx + 98 * s, y + 116 * s, `600 ${56 * s}px Barlow`, '#FFFFFF', 'left');
}
const v = new URLSearchParams(location.search).get('v') ?? 'dilluns';
const q = new URLSearchParams(location.search);
const num = (k: string, d: number) => Number(q.get(k) ?? d);

/** Captura d'una targeta de l'app (tools/reels/assets), amb les cantonades arrodonides i ombra. */
const shots: Record<string, HTMLImageElement> = {};
function shot(name: string): HTMLImageElement {
  if (!shots[name]) { shots[name] = new Image(); shots[name].src = `/tools/reels/assets/${name.includes('.') ? name : name + '.png'}`; }
  return shots[name];
}
function card(name: string, x: number, y: number, w: number, rot = 0) {
  const im = shot(name), h = w * im.height / im.width, rad = w * 0.06;
  g.save();
  g.translate(x + w / 2, y + h / 2); g.rotate((rot * Math.PI) / 180); g.translate(-w / 2, -h / 2);
  g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 40; g.shadowOffsetY = 16;
  rr(0, 0, w, h, rad); g.fillStyle = '#FFFFFF'; g.fill();
  g.shadowColor = 'transparent';
  rr(0, 0, w, h, rad); g.clip();
  // la captura porta una mica del fons blau a les vores: es retalla
  const m = im.width * 0.012;
  g.drawImage(im, m, m, im.width - 2 * m, im.height - 2 * m, 0, 0, w, h);
  g.restore();
  return h;
}
async function draw() {
  await Promise.all(['700 86px "Barlow Condensed"', 'italic 800 100px "Barlow Condensed"', '500 32px Barlow', '600 24px Barlow', 'italic 600 34px Barlow', '700 44px Caveat', '600 28px Barlow', '600 48px Barlow', '600 40px Barlow', '700 50px Caveat', '700 58px Caveat', 'italic 800 100px "Barlow Condensed"', 'italic 800 88px "Barlow Condensed"', '700 76px "Barlow Condensed"', '600 24px Barlow', '600 22px Barlow', '700 60px "Barlow Condensed"', '700 52px "Barlow Condensed"', '700 44px "Barlow Condensed"', '700 92px "Barlow Condensed"', 'italic 800 170px "Barlow Condensed"', 'italic 800 115px "Barlow Condensed"', 'italic 800 150px "Barlow Condensed"', 'italic 800 190px "Barlow Condensed"', 'italic 800 128px "Barlow Condensed"', '700 70px "Barlow Condensed"', '700 62px "Barlow Condensed"', '700 60px "Barlow Condensed"', '700 54px "Barlow Condensed"', '600 40px Barlow', '700 46px "Barlow Condensed"', 'italic 800 190px "Barlow Condensed"', '700 34px "Barlow Condensed"', '700 30px "Barlow Condensed"', 'italic 600 30px Barlow', '600 42px Barlow', '500 28px Barlow', '600 34px Barlow', '600 36px Barlow', 'italic 800 100px "Barlow Condensed"', '700 50px "Barlow Condensed"', '700 66px "Barlow Condensed"', '700 58px "Barlow Condensed"'].map((f) => document.fonts.load(f)));
  await document.fonts.ready;
  await new Promise((res) => (logo.complete ? res(0) : (logo.onload = () => res(0))));
  const pre: Record<string, string[]> = { vrel: ['app-cf-watch.jpg'], vhist: ['app-h-month.jpg', 'app-hist.jpg'], vfin: ['qr-play'] };
  await Promise.all((pre[v] ?? []).map((n) => { const im = shot(n); return im.complete ? 0 : new Promise((res) => (im.onload = res)); }));
  if (v.startsWith('set')) await Promise.all(['setmana-0', 'setmana-1'].map((n) => { const im = shot(n); return im.complete ? 0 : new Promise((res) => (im.onload = res)); }));
  if (v === 'glb') {
    // en Fit fent un exercici, exportat com a model 3D (GLB) per renderitzar-lo amb Blender (tools/reels/blender/)
    const id = q.get('ex') ?? 'saltos-de-tijera-jumping-jacks', ex = CATALOG.get(id)!;
    // skin=1: el cos d'una sola peça de l'app (public/maniqui.json) en lloc del maniquí de peces
    const skin = q.get('skin') === '1' ? await (await fetch(q.get('skinf') ?? '/maniqui.json')).json() : undefined;
    const sc = new MannequinScene(ex.motion, undefined, undefined, skin);
    sc.setAspect(num('asp', 0.6)); sc.angleOffset = q.get('ang') === null ? DEFAULT_ANGLES[id] ?? 0 : num('ang', 0); sc.placeCamera();
    sc.mood = 'happy';
    sc.update(num('t', 0.5) * sc.motion.total, 1000);
    sc.scene.updateMatrixWorld(true);
    const out = new THREE.Scene(), v3 = new THREE.Vector3();
    sc.scene.traverse((m) => {
      if (!(m instanceof THREE.Mesh) || !m.visible) return;
      if (m.material instanceof THREE.ShadowMaterial || (!m.castShadow && m.geometry instanceof THREE.BoxGeometry)) return; // terra i esterilla
      const geo = m.geometry.clone();
      if (m instanceof THREE.SkinnedMesh) {
        const pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) { m.getVertexPosition(i, v3); pos.setXYZ(i, v3.x, v3.y, v3.z); }
        geo.deleteAttribute('skinIndex'); geo.deleteAttribute('skinWeight');
        geo.computeVertexNormals();
      }
      geo.applyMatrix4(m.matrixWorld);
      if (!geo.attributes.normal) geo.computeVertexNormals();
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      const mat = mats.map((mm) => { const c = (mm as THREE.MeshStandardMaterial).color ?? new THREE.Color('#888'); return new THREE.MeshStandardMaterial({ color: c, roughness: (mm as THREE.MeshStandardMaterial).roughness ?? 0.6, metalness: (mm as THREE.MeshStandardMaterial).metalness ?? 0, transparent: mm.transparent, opacity: mm.opacity, vertexColors: !!geo.attributes.color }); });
      const nm = new THREE.Mesh(geo, mat.length === 1 ? mat[0] : mat); nm.name = m.name || 'part'; out.add(nm);
    });
    const cam = sc.camera;
    (window as unknown as Record<string, unknown>).cam = { pos: cam.position.toArray(), target: (sc as unknown as { center: THREE.Vector3 }).center.toArray(), fov: cam.fov, aspect: cam.aspect, up: cam.up.toArray() };
    const glb = await new GLTFExporter().parseAsync(out, { binary: true }) as ArrayBuffer;
    let bin = ''; const u8 = new Uint8Array(glb); for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode(...u8.subarray(i, i + 0x8000));
    (window as unknown as Record<string, unknown>).glb = btoa(bin);
    return;
  }
  if (v === 'fit') {
    // només en Fit, fons transparent (per a cartells i altres muntatges)
    fitFree(q.get('ex') ?? 'saltos-de-tijera-jumping-jacks', num('t', 0.5), 'happy', 0, 0, W, H, num('z', 1.15), { noMat: 'mat', glow: 'rgba(0,0,0,0)' });
    return;
  }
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
    santaHat(x + num('hx', 218), y + num('hy', 304), num('hs', 96), num('hr', 0.2));
    const cx = 520, cw = W - 64 - cx;
    equivCard(cx, 300, cw, 270, () => torro3d(cx + 98, 300 + 140), '1 tros de torró', ['= 80', 'SENTADILLES'], '#F5BE3C');
    equivCard(cx, 595, cw, 270, () => tortell3d(cx + 98, 595 + 140), '1 tros de tortell', ['= 15 MIN', 'DE BURPEES'], '#8FAEFF');
    equivCard(cx, 890, cw, 290, () => canelons3d(cx + 98, 890 + 150), 'Dinar de Sant Esteve', ['MILLOR NO', 'HO CALCULEM'], '#FF7FA8');
    brand('Bones festes (i bon tiberi)!', 48);
  } else if (v === 'reis') {
    // títol a la columna de la dreta: la carta pot ocupar tota l'alçada
    const tc = num('tc', 858);
    text('LA CARTA', tc, 132, '700 86px "Barlow Condensed"', '#FFFFFF');
    text('ALS REIS', tc, 232, 'italic 800 100px "Barlow Condensed"', '#5B86FF');
    text('D’EN FIT', tc, 330, 'italic 800 100px "Barlow Condensed"', '#5B86FF');
    for (const [sx, sy, s2] of [[690, 60, 16], [1030, 80, 12], [1040, 300, 14], [670, 380, 12], [1040, 820, 16], [690, 860, 12], [1010, 1180, 14], [600, 1215, 10], [660, 200, 10]]) sparkle(sx, sy, s2);
    g.fillStyle = 'rgba(255,255,255,.7)';
    for (const [dx, dy] of [[760, 40], [940, 30], [1050, 180], [680, 290], [1055, 560], [660, 700], [990, 880], [1050, 1120], [700, 1180]]) { g.beginPath(); g.arc(dx, dy, 2.6, 0, Math.PI * 2); g.fill(); }
    star3d(num('sx', 720), num('sy', 410), num('ss', 84));
    // els tres Reis, a la dreta
    const kings: Array<[Partial<Parameters<typeof setLook>[0]>, string, string, number]> = [
      [{ skin: '#EBBE9B', hairColor: '#E8E4DC', shirt: '#F2A516', shorts: '#6B5B45', shoe: '#6B5B45' }, '#7A1F2B', '#E5303F', 745],
      [{ skin: '#E2A983', hairColor: '#6B4A3A', shirt: '#22A06B', shorts: '#2E5E3A', shoe: '#1E2633' }, '#2F5BEA', '#3FAE5A', 870],
      [{ skin: '#6B4430', hairColor: '#141010', shirt: '#8B5CF6', shorts: '#3A4555', shoe: '#F2A516' }, '#F2A516', '#8B5CF6', 995],
    ];
    const ky = num('ky', 390), kw = 150, kh = 470;
    for (const [look, cape, gem, kx] of kings) {
      setLook({ ...look, glasses: 'none', beard: 'full', hair: kx === 745 ? 'long' : 'short', top: 'long', bottom: 'leggings', body: 'man', headband: 'none' }, () => true);
      fitStage(q.get('kex') ?? 'saltos-de-tijera-jumping-jacks', 0, 'happy', kx - kw / 2, ky, kw, kh, num('kz', 2.15), {
        bare: true, noMat: true, dy: 0, angle: num('kang', 0), extra: (sc) => kingProps(sc, cape, gem),
        under: () => { g.beginPath(); g.ellipse(kx, ky + num('kf', 360), 54, 10, 0, 0, Math.PI * 2); g.fillStyle = 'rgba(0,0,0,.4)'; g.fill(); },
      });
    }
    setLook(FIT_LOOK, () => true);
    // la carta, gran i alta
    letter(num('lx', 24), num('ly', 46), num('lw', 610), num('lh', 1146), -0.022, [
      ['Estimats Reis d’Orient:'],
      ['Aquest any m’he portat'],
      ['molt bé. He fet planxa'],
      ['(60 segons, però sencers).'],
      [''],
      ['Us demano:'],
      ['• Unes manuelles'],
      ['• Més ganes de llevar-me'],
      ['• Que el torró no compti', '#B3122E'],
      [''],
      ['Signat: Fit  ♥', '#3D6BF5'],
      ['P.D.: Si porteu carbó,', '#5A6480'],
      ['que sigui de xocolata.', '#5A6480'],
    ], num('lf', 58), num('ls', 80));
    // Fit fent planxa en diagonal, amb els peus damunt la carta i aureola 3D
    const fx = num('fx', 520), fy = num('fy', 880);
    fitStage('plancha-frontal', num('t', 1500), 'happy', fx, fy, num('fw', 560), num('fh', 420), num('z', 1.25), {
      bare: true, noMat: true, angle: num('ang', -62),
      under: () => {
        const sx = fx + num('shx', 300), sy = fy + num('shy', 280), sh = g.createRadialGradient(sx, sy, 0, sx, sy, 260);
        sh.addColorStop(0, 'rgba(0,0,0,.5)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
        g.save(); g.translate(sx, sy); g.scale(1, 0.2); g.translate(-sx, -sy); g.fillStyle = sh; g.fillRect(sx - 260, sy - 260, 520, 520); g.restore();
      }, extra: halo3d,
    });
    brand('Bons Reis! (i que el torró no compti)', 40);
  } else if (v === 'pose') {
    fitFree(q.get('ex') ?? 'inclinaciones-laterales-de-tronco', num('t', 0.25), 'happy', 140, 100, 800, 1100, num('z', 1.1), { angle: q.get('ang') === null ? undefined : num('ang', 0) });
  } else if (v === 'fit1') {
    // més color al fons: rosa a baix a l'esquerra i lila a dalt a la dreta
    for (const [x, y, rad, c] of [[120, 1150, 620, '233,70,122'], [980, 260, 560, '139,92,246']] as const) {
      const gl = g.createRadialGradient(x, y, 0, x, y, rad); gl.addColorStop(0, `rgba(${c},.30)`); gl.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gl; g.fillRect(0, 0, W, H);
    }
    const fx = num('fx', 315), fy = num('fy', 430), fw = num('fw', 780), fh = num('fh', 1300);
    rays(num('rx', 760), num('ry', 740), 760, 18);
    confetti(46, 5, [0, 0, W, H - 140], [[40, 60, 560, 340], [40, 780, 600, 300]]);
    text('HOLA!', 64, 230, 'italic 800 190px "Barlow Condensed"', '#FFFFFF', 'left');
    text('SOC EN FIT', 64, 360, 'italic 800 128px "Barlow Condensed"', '#5B86FF', 'left');
    // el mòbil gegant a terra; en Fit en surt de mig cos cap amunt per un portal de llum
    const pcx = num('pcx', 700), pcy = num('pcy2', 1060);
    phone3d(pcx, pcy, num('pw', 980), num('ph', 545));
    let fsc: MannequinScene | undefined;
    let waist: readonly [number, number] = [0, 0];
    const toPx = (v3: THREE.Vector3) => { const p2 = v3.clone().project(fsc!.camera); return [fx + num('dx', 0) + (p2.x + 1) / 2 * fw, fy + num('dy', 0) + (1 - p2.y) / 2 * fh] as const; };
    const prx = num('prx', 150), pry = num('pry', 42);
    const portal = (front: boolean) => {
      g.save(); g.lineCap = 'round';
      for (const [lw, al] of [[26, 0.25], [12, 0.6], [5, 1]] as const) {
        g.lineWidth = lw; g.strokeStyle = `rgba(200,220,255,${al})`;
        g.beginPath(); g.ellipse(waist[0], waist[1], prx, pry, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2); g.stroke();
      }
      g.restore();
    };
    fitFree('saltos-de-tijera-jumping-jacks', 0, 'happy', fx, fy, fw, fh, num('z', 1.7), {
      pre: wave, extra: (sc) => { fsc = sc; }, angle: num('ang', -18), glow: 'rgba(245,190,60,.0)', dx: num('dx', 0), dy: num('dy', 0),
      clip: () => {
        const pa0 = partsOf(fsc!), mid = pa0.thL.position.clone().add(pa0.thR.position).multiplyScalar(0.5);
        waist = toPx(mid.addScaledVector(new THREE.Vector3(0, 1, 0), num('wu', 13)));
        // llum que puja del portal i la meitat de darrere de l'anell
        g.restore(); g.save();
        const beam = g.createLinearGradient(0, waist[1], 0, waist[1] - 520);
        beam.addColorStop(0, 'rgba(160,190,255,.5)'); beam.addColorStop(1, 'rgba(160,190,255,0)');
        g.save(); g.filter = 'blur(24px)'; g.beginPath(); g.moveTo(waist[0] - prx, waist[1]); g.lineTo(waist[0] + prx, waist[1]); g.lineTo(waist[0] + prx * 1.2, waist[1] - 520); g.lineTo(waist[0] - prx * 1.2, waist[1] - 520); g.closePath(); g.fillStyle = beam; g.fill(); g.restore();
        portal(false);
        g.beginPath(); g.rect(0, 0, W, waist[1]); g.ellipse(waist[0], waist[1], prx, pry, 0, 0, Math.PI);
      },
    });
    portal(true);
    const pa = partsOf(fsc!), hand = [toPx(pa.palmL.position), toPx(pa.palmR.position)].sort((p1, p2) => p1[0] - p2[0])[0];
    for (const [a2, b2, s2] of [[hand[0] - 40, hand[1] - 110, 18], [hand[0] + 150, hand[1] + 40, 14], [980, 560, 22], [90, 1110, 16]]) sparkle(a2, b2, s2);
    const { c, up, face } = headAxes(fsc!);
    const [mx, my] = toPx(c.clone().addScaledVector(face, 7.2).addScaledVector(up, num('mu', -7)));
    speech(mx + num('bx', 120), my - num('by', 210), 'Som-hi!', 60, '#F5BE3C', '#141B33', mx + num('tx2', 75), my - num('ty2', 40));
    text('El teu entrenador 3D,', 64, num('ty', 930), '700 62px "Barlow Condensed"', '#FFFFFF', 'left');
    text('dins del mòbil', 64, num('ty', 930) + 72, '700 62px "Barlow Condensed"', '#F5BE3C', 'left');
    brand('');
  } else if (v === 'fit3') {
    title('Faig cada exercici', 'amb tu, en 3D', 140);
    const sq = 'sentadillas-sin-peso', cu = 'press-de-banca-con-mancuernas', fl = 'flexiones';
    const tot = (id: string) => new MannequinScene(CATALOG.get(id)!.motion).motion.total;
    const lab = (s2: string, x: number, y: number, al: CanvasTextAlign = 'center') => text(s2, x, y, '700 46px "Barlow Condensed"', '#FFFFFF', al);
    fitStage(sq, 0.4 * tot(sq), 'effort', 55, 280, 475, 440, num('z1', 1.3), { angle: 25, dy: num('dy1', -45) });
    lab('Esquats', 55 + 237, 775);
    fitStage(cu, num('tc', 0) * tot(cu), 'effort', 550, 280, 475, 440, num('z2', 1.25), { angle: q.get('ang2') === null ? undefined : num('ang2', 0), dy: num('dy2', 0), dx: num('dx2', 0) });
    lab('Press de banca', 550 + 237, 775);
    fitStage(fl, num('tf', 0.3) * tot(fl), 'effort', 55, 795, 970, 275, num('z3', 0.88), { angle: num('ang3', 0), noMat: 'mat', scale: num('k3', 1.3), dy: num('dy3', -108), dx: num('dx3', -100) });
    lab('Flexions', 100, 950, 'left');
    text('269 EXERCICIS', W / 2, 1170, 'italic 800 76px "Barlow Condensed"', '#F5BE3C');
    brand('Jo te’ls ensenyo, tu només copies', 42);
  } else if (v === 'fit4') {
    // fons més alegre: tocs rosa, verd i lila
    for (const [x, y, rad, c] of [[100, 300, 520, '236,72,153'], [1000, 500, 520, '34,160,107'], [540, 1200, 600, '139,92,246'], [980, 80, 400, '245,190,60']] as const) {
      const gl = g.createRadialGradient(x, y, 0, x, y, rad); gl.addColorStop(0, `rgba(${c},.30)`); gl.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gl; g.fillRect(0, 0, W, H);
    }
    confetti(150, 31, [0, 0, W, H - 130], [[60, 40, 960, 230], [40, 1060, 1000, 140]]);
    for (const [x, y, len, ang, col] of [[-20, 120, 190, 0.3, '#E9467A'], [1100, 330, 210, 3.35, '#F5BE3C'], [-20, 1010, 200, -0.15, '#4CD38A'], [900, 1015, 200, 3.3, '#5B86FF'], [330, 18, 180, 0.08, '#8B5CF6'], [600, 22, 160, -0.1, '#FF7FA8']] as const) streamer(x, y, len, ang, col);
    title('Fes-me', 'a la teva manera', 140);
    const looks = [
      FIT_LOOK,
      { body: 'woman', skin: '#F6D3BC', hair: 'ponytail', hairColor: '#B5482A', shirt: '#EC4899', shorts: '#1E2633', shoe: '#F3F5F8', top: 'tank', bottom: 'leggings', glasses: 'none', beard: 'none' },
      { skin: '#EBBE9B', hair: 'short', hairColor: '#3B2A20', beard: 'full', shirt: '#22A06B', shorts: '#3A4555', shoe: '#F2A516', top: 'tee', bottom: 'shorts', glasses: 'normal' },
      { body: 'woman', skin: '#6B4430', hair: 'bun', hairColor: '#141010', shirt: '#8B5CF6', shorts: '#1E2633', shoe: '#14B8A6', top: 'long', bottom: 'leggings', glasses: 'none', beard: 'none', headband: 'sport' },
    ] as const;
    const ts = [0.5, 0.25, 0.5, 0.25];
    looks.forEach((lk, i) => {
      setLook(lk as Parameters<typeof setLook>[0], () => true);
      fitFree('saltos-de-tijera-jumping-jacks', ts[i], 'happy', 5 + i * 250, 290, 320, 780, num('z', 1.48), { shadowY: num('shy', 590), shadowW: 80, glow: ['rgba(91,134,255,.30)', 'rgba(236,72,153,.28)', 'rgba(34,160,107,.28)', 'rgba(139,92,246,.30)'][i] });
    });
    setLook(FIT_LOOK, () => true);
    text('Pell · Cabell · Barba · Ulleres · Roba · Colors', W / 2, 1100, '600 54px Barlow', '#FFFFFF');
    text('Algunes opcions són prémium', W / 2, 1160, '500 36px Barlow', '#AEB8D6');
    brand('Tria com vols que sigui', 48);
  } else if (v === 'fit5') {
    for (const [x, y, rad, c] of [[300, 600, 560, '245,190,60'], [900, 500, 520, '233,70,122'], [540, 1250, 600, '139,92,246']] as const) {
      const gl = g.createRadialGradient(x, y, 0, x, y, rad); gl.addColorStop(0, `rgba(${c},.26)`); gl.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gl; g.fillRect(0, 0, W, H);
    }
    rays(300, 620, 700, 18);
    confetti(120, 41, [0, 0, W, H - 140], [[60, 20, 960, 230], [30, 1050, 1020, 150]]);
    title('Et motivo', 'cada dia', 110);
    // en Fit, saltant d'alegria (a l'aire: l'ombra queda més avall i petita)
    fitFree('sentadilla-con-salto', num('t', 0.5), 'happy', 20, 130, 560, 1000, num('z', 1.45), { pre: tuck, scale: num('k', 1.15), angle: num('ang', 40), glow: 'rgba(245,190,60,.25)', dx: num('dx', -75), dy: num('dy', 40) });
    g.beginPath(); g.ellipse(252, num('shy', 1048), 110, 15, 0, 0, Math.PI * 2); g.fillStyle = 'rgba(0,0,0,.3)'; g.fill();
    for (const [a2, b2, s2] of [[120, 420, 24], [520, 330, 18], [90, 820, 16], [600, 980, 20], [1010, 300, 18]]) sparkle(a2, b2, s2);
    medalReal(num('gx', 810), num('gy', 490), 330, 'gold', ['#E9467A', '#FFFFFF', '#E9467A'], -0.25, 0.08);
    medalReal(num('sx', 680), num('sy', 830), 230, 'silver', ['#3D6BF5', '#FFFFFF', '#3D6BF5'], 0.3, -0.12);
    medalReal(num('bx', 940), num('by', 850), 230, 'bronze', ['#22A06B', '#F5BE3C', '#22A06B'], -0.35, 0.14);
    // a baix: 72 medalles i la ratxa
    g.font = 'italic 800 150px "Barlow Condensed"'; const w72 = g.measureText('72').width;
    text('72', 64, 1178, 'italic 800 150px "Barlow Condensed"', '#F5BE3C', 'left');
    text('MEDALLES', 64 + w72 + 18, 1118, '700 52px "Barlow Condensed"', '#FFFFFF', 'left');
    text('PER GUANYAR', 64 + w72 + 18, 1172, '700 52px "Barlow Condensed"', '#FFFFFF', 'left');
    rr(600, 1066, 416, 116, 30); g.fillStyle = 'rgba(8,11,24,.88)'; g.fill(); g.strokeStyle = 'rgba(245,190,60,.6)'; g.lineWidth = 3; g.stroke();
    flame(660, 1126, 38);
    text('Ratxa de 12 dies', 712, 1142, '700 50px "Barlow Condensed"', '#FFFFFF', 'left');
    brand('Cada dia compta', 44);
  } else if (v === 'fit6') {
    confetti(num('cn', 260), 61, [0, 0, W, H - 140], [[150, 40, 780, 220], [540, 250, 500, 110], [370, 1095, 340, 95], [num('ax0', 330), num('ay0', 300), num('aw0', 330), num('ah0', 330)]], num('ck', 0.5));
    curls(num('sn', 70), 63, [0, 0, W, H - 140], [[150, 40, 780, 220], [540, 250, 500, 110], [370, 1095, 340, 95], [num('ax0', 330), num('ay0', 300), num('aw0', 330), num('ah0', 330)]]);
    title('Jo ja he', 'entrenat!', 130);
    const t6 = 0;
    let fsc: MannequinScene | undefined;
    fitFree('mesa-invertida', t6, 'happy', num('fx', 0), num('fy', 260), W, num('fh', 860), num('z', 1.1), { angle: num('ang', 30), pre: restPose, over: () => {
      // tres gotes de suor: front, templa i galta
      const cam = fsc!.camera, hd = partsOf(fsc!).head.position;
      const px = (p: THREE.Vector3): [number, number] => { const v = p.clone().project(cam); return [num('fx', 0) + num('dx', 40) + (v.x + 1) / 2 * W, num('fy', 260) + num('dy', -25) + (1 - v.y) / 2 * num('fh', 860)]; };
      const [hx, hy] = px(hd);
      for (const [ox, oy, sz] of [[num('s1x', 24), num('s1y', -41), 18], [num('s2x', -22), num('s2y', -24), 17], [num('s3x', 7), num('s3y', 25), 15]] as const) sweat(hx + ox, hy + oy, sz);
    }, dx: num('dx', 40), dy: num('dy', -25), noMat: 'mat', extra: (sc) => {
      fsc = sc;
      towel3d(sc, t6);
      // les mans, sense ombra pròpia a terra (si no semblen surar)
      const pa = partsOf(sc) as unknown as Record<string, THREE.Object3D>;
      for (const k of Object.keys(pa)) if (/^(palm|fing\d|thumb|wrist)[LR]$/.test(k)) pa[k].castShadow = false;
      const J = joints3d(sc, t6);
      bottle3d(sc, t6, new THREE.Vector3(J.pel.x + num('bx', 8), 0, J.pel.z + num('bz', 44)), q.get('bc') ?? '#E9467A');
    } });
    speech(num('sbx', 800), num('sby', 310), 'I tu, quan comences?', 54, '#FFFFFF', '#141B33', num('stx', 620), num('sty', 400));
    pill('Enllaç a la bio', W / 2, 1110, '#F5BE3C', '#141B33', 50);
    brand('Descarrega-la a Google Play', 40);
  } else if (v === 'set1') {
    // Rutines de la setmana (14-20 de desembre), 1/3: portada
    confetti(60, 71, [0, 0, W, H - 140], [[100, 40, 880, 420], [200, 470, 680, 120]], 0.6);
    title('Rutines de', 'la setmana', 170);
    pill('14–20 DE DESEMBRE', W / 2, 330, '#F5BE3C', '#141B33', 46);
    fitFree(q.get('ex') ?? 'saltos-de-tijera-jumping-jacks', num('t', 0.5), 'happy', 0, num('fy', 420), W, num('fh', 640), num('z', 1.0), { noMat: 'mat', angle: q.get('ang') === null ? undefined : num('ang', 0) });
    speech(num('bx', 230), num('by', 560), 'Sense material', 44, '#FFFFFF', '#141B33', num('btx', 360), num('bty', 640));
    speech(num('cx', 830), num('cy', 640), 'Amb manuelles', 44, '#5B86FF', '#FFFFFF', num('ctx', 720), num('cty', 720));
    text('DUES RUTINES NOVES', W / 2, 1110, '700 62px "Barlow Condensed"', '#FFFFFF');
    text('cada dilluns', W / 2, 1168, 'italic 600 44px Barlow', '#F5BE3C');
    brand('Kasa Fit · Prèmium');
  } else if (v === 'set2') {
    // 2/3: la de sense material
    text('SENSE MATERIAL', 64, 170, 'italic 800 120px "Barlow Condensed"', '#FFFFFF', 'left');
    text('Cos sencer en 15 minuts', 64, 240, '600 48px Barlow', '#F5BE3C', 'left');
    card('setmana-1', 180, 290, 720, -2);
    fitFree(q.get('ex') ?? 'zancada-atras', num('t', 0.75), 'happy', 0, num('fy', 830), W, num('fh', 380), num('z', 1.25), { noMat: 'mat', angle: num('ang', -30), dx: num('dx', 0), dy: num('dy', -35) });
    brand('Taules › Taules fetes');
  } else if (v === 'set3') {
    // 3/3: la de manuelles
    text('AMB MANUELLES', 64, 170, 'italic 800 120px "Barlow Condensed"', '#FFFFFF', 'left');
    text('Si en tens, l’app te la marca «Per a tu»', 64, 240, '600 44px Barlow', '#F5BE3C', 'left');
    card('setmana-0', 64, 320, 660, 2);
    fitFree(q.get('ex') ?? 'curl-de-biceps', num('t', 0.5), 'happy', num('fx', 640), num('fy', 520), num('fw', 440), num('fh', 690), num('z', 1.35), { noMat: 'mat' });
    brand('Descarrega-la a Google Play', 40);
  } else if (v === 'stage') {
    // només l'escenari de l'app amb la habitació (per enganxar-lo a una captura)
    const id = q.get('ex') ?? 'sentadilla-con-barra', ex = CATALOG.get(id)!;
    fitStage(id, num('t', 0) * new MannequinScene(ex.motion).motion.total, 'effort', 0, 0, num('w', 714), num('sh', 1030), num('z', 1), { angle: num('a', 0), room: num('turn', 0) });
  } else if (v === 'vmix') {
    // vídeo: barreja de quantitat + 3D
    kicker(tl('Entrenament guiat en 3D','Adestramento guiado en 3D','3Dko entrenamendu gidatua'), 110);
    g.font = 'italic 800 140px "Barlow Condensed"'; const wn = g.measureText('274').width;
    text('274', 56, 252, 'italic 800 140px "Barlow Condensed"', '#F5BE3C', 'left');
    text(tl('EXERCICIS','EXERCICIOS','ARIKETA'), 56 + wn + 20, 204, '700 48px "Barlow Condensed"', '#FFFFFF', 'left');
    text(tl('GUIATS','GUIADOS','GIDATU'), 56 + wn + 20, 252, 'italic 800 52px "Barlow Condensed"', '#5B86FF', 'left');
    text(tl('Jo els faig amb tu, en 3D','Fágoos contigo, en 3D','Zurekin egiten ditut, 3Dn'), 64, 338, '700 56px Barlow', '#FFFFFF', 'left');
    const tm: Array<[string, string, number, number, number]> = [['saltos-de-tijera-jumping-jacks', 'Escalfament', 0.5, 0, 0.95], ['sentadilla-con-barra', 'Força', 0.4, 25, 1.05], ['plancha-frontal', 'Abdominals', 0.3, 20, 1.02], ['cuadriceps-de-pie', 'Estiraments', 0.2, 150, 0.95]];
    tm.forEach(([id, lab, t, ang, zm], i) => {
      const x = 55 + (i % 2) * 495, y = 385 + Math.floor(i / 2) * 590, w = 475, h = 520;
      const ex = CATALOG.get(id); if (!ex) return;
      fitStage(id, t * new MannequinScene(ex.motion).motion.total, 'effort', x, y, w, h, zm, { angle: ang, room: 0 });
      text(SECN(lab).toUpperCase(), x + w / 2, y + h + 52, '700 46px "Barlow Condensed"', '#DCE2F0');
    });
    chips([tl('Amb material','Con material','Materialarekin'), tl('Sense material','Sen material','Materialik gabe')], 1650, 48);
    chips([tl('Per temps','Por tempo','Denboraz'), tl('Per repeticions','Por repeticións','Errepikapenez')], 1760, 48);
    logoTR();
  } else if (v === 'vq') {
    // vídeo: quantitat d'exercicis
    kicker('Tot el que necessites', 120);
    g.font = 'italic 800 200px "Barlow Condensed"'; const wn = g.measureText('274').width;
    text('274', 56, 330, 'italic 800 200px "Barlow Condensed"', '#F5BE3C', 'left');
    text('EXERCICIS', 56 + wn + 24, 262, '700 66px "Barlow Condensed"', '#FFFFFF', 'left');
    text('GUIATS', 56 + wn + 24, 330, 'italic 800 72px "Barlow Condensed"', '#5B86FF', 'left');
    const tiles: Array<[string, string, number, number, number?]> = [['saltos-de-tijera-jumping-jacks', 'Escalfament', 0.5, 0, 0.95], ['sentadilla-con-barra', 'Força', 0.4, -20, 1.0], ['plancha-frontal', 'Abdominals', 0.3, 20, 1.02], ['cuadriceps-de-pie', 'Estiraments', 0.2, 150, 0.95]];
    tiles.forEach(([id, lab, t, ang, zm], i) => {
      const x = 55 + (i % 2) * 495, y = 385 + Math.floor(i / 2) * 575, w = 475, h = 505;
      const ex = CATALOG.get(id); if (!ex) return;
      fitStage(id, t * new MannequinScene(ex.motion).motion.total, 'effort', x, y, w, h, zm ?? 1.15, { angle: ang, room: 0 });
      // el nom, a sota del quadre (no tapa en Fit)
      text(lab.toUpperCase(), x + w / 2, y + h + 50, '700 38px "Barlow Condensed"', '#DCE2F0');
    });
    chips(['Amb material', 'Sense material'], 1560, 48);
    chips(['Per temps', 'Per repeticions'], 1668, 48);
    brand('Tria’ls tu, o deixa que l’app ho faci', 34);
  } else if (v === 'v3d') {
    kicker('Entrenament guiat', 150);
    titleL('Faig cada exercici', 'amb tu, en 3D', 250);
    const tot = (id: string) => new MannequinScene(CATALOG.get(id)!.motion).motion.total;
    const lab = (s2: string, x: number, y: number, al: CanvasTextAlign = 'center') => text(s2, x, y, '700 46px "Barlow Condensed"', '#FFFFFF', al);
    const t4: Array<[string, string, number, number, number]> = [['sentadilla-con-barra', 'Esquat amb barra', 0.4, 25, 1.05], ['press-de-banca-con-mancuernas', 'Press de banca', 0, 0, 1.1], ['flexiones', 'Flexions', 0.3, -35, 1.0], ['swing-con-pesa-rusa', 'Balanceig amb pesa', 0.5, 25, 1.0]];
    t4.forEach(([id, l2, t, ang, zm], i) => {
      const x = 55 + (i % 2) * 495, y = 430 + Math.floor(i / 2) * 650, w = 475, h = 540;
      fitStage(id, t * tot(id), 'effort', x, y, w, h, zm, { angle: ang, room: 0 });
      lab(l2, x + w / 2, y + h + 58);
    });
    brand('Jo te’ls ensenyo, tu només copies', 42);
  } else if (v === 'fit4') {
    // fons més alegre: tocs rosa, verd i lila
    for (const [x, y, rad, c] of [[100, 300, 520, '236,72,153'], [1000, 500, 520, '34,160,107'], [540, 1200, 600, '139,92,246'], [980, 80, 400, '245,190,60']] as const) {
      const gl = g.createRadialGradient(x, y, 0, x, y, rad); gl.addColorStop(0, `rgba(${c},.30)`); gl.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gl; g.fillRect(0, 0, W, H);
    }
    confetti(150, 31, [0, 0, W, H - 130], [[60, 40, 960, 230], [40, 1060, 1000, 140]]);
    for (const [x, y, len, ang, col] of [[-20, 120, 190, 0.3, '#E9467A'], [1100, 330, 210, 3.35, '#F5BE3C'], [-20, 1010, 200, -0.15, '#4CD38A'], [900, 1015, 200, 3.3, '#5B86FF'], [330, 18, 180, 0.08, '#8B5CF6'], [600, 22, 160, -0.1, '#FF7FA8']] as const) streamer(x, y, len, ang, col);
    title('Fes-me', 'a la teva manera', 140);
    const looks = [
      FIT_LOOK,
      { body: 'woman', skin: '#F6D3BC', hair: 'ponytail', hairColor: '#B5482A', shirt: '#EC4899', shorts: '#1E2633', shoe: '#F3F5F8', top: 'tank', bottom: 'leggings', glasses: 'none', beard: 'none' },
      { skin: '#EBBE9B', hair: 'short', hairColor: '#3B2A20', beard: 'full', shirt: '#22A06B', shorts: '#3A4555', shoe: '#F2A516', top: 'tee', bottom: 'shorts', glasses: 'normal' },
      { body: 'woman', skin: '#6B4430', hair: 'bun', hairColor: '#141010', shirt: '#8B5CF6', shorts: '#1E2633', shoe: '#14B8A6', top: 'long', bottom: 'leggings', glasses: 'none', beard: 'none', headband: 'sport' },
    ] as const;
    const ts = [0.5, 0.25, 0.5, 0.25];
    looks.forEach((lk, i) => {
      setLook(lk as Parameters<typeof setLook>[0], () => true);
      fitFree('saltos-de-tijera-jumping-jacks', ts[i], 'happy', 5 + i * 250, 290, 320, 780, num('z', 1.48), { shadowY: num('shy', 590), shadowW: 80, glow: ['rgba(91,134,255,.30)', 'rgba(236,72,153,.28)', 'rgba(34,160,107,.28)', 'rgba(139,92,246,.30)'][i] });
    });
    setLook(FIT_LOOK, () => true);
    text('Pell · Cabell · Barba · Ulleres · Roba · Colors', W / 2, 1100, '600 54px Barlow', '#FFFFFF');
    text('Algunes opcions són prémium', W / 2, 1160, '500 36px Barlow', '#AEB8D6');
    brand('Tria com vols que sigui', 48);
  } else if (v === 'fit5') {
    for (const [x, y, rad, c] of [[300, 600, 560, '245,190,60'], [900, 500, 520, '233,70,122'], [540, 1250, 600, '139,92,246']] as const) {
      const gl = g.createRadialGradient(x, y, 0, x, y, rad); gl.addColorStop(0, `rgba(${c},.26)`); gl.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gl; g.fillRect(0, 0, W, H);
    }
    rays(300, 620, 700, 18);
    confetti(120, 41, [0, 0, W, H - 140], [[60, 20, 960, 230], [30, 1050, 1020, 150]]);
    title('Et motivo', 'cada dia', 110);
    // en Fit, saltant d'alegria (a l'aire: l'ombra queda més avall i petita)
    fitFree('sentadilla-con-salto', num('t', 0.5), 'happy', 20, 130, 560, 1000, num('z', 1.45), { pre: tuck, scale: num('k', 1.15), angle: num('ang', 40), glow: 'rgba(245,190,60,.25)', dx: num('dx', -75), dy: num('dy', 40) });
    g.beginPath(); g.ellipse(252, num('shy', 1048), 110, 15, 0, 0, Math.PI * 2); g.fillStyle = 'rgba(0,0,0,.3)'; g.fill();
    for (const [a2, b2, s2] of [[120, 420, 24], [520, 330, 18], [90, 820, 16], [600, 980, 20], [1010, 300, 18]]) sparkle(a2, b2, s2);
    medalReal(num('gx', 810), num('gy', 490), 330, 'gold', ['#E9467A', '#FFFFFF', '#E9467A'], -0.25, 0.08);
    medalReal(num('sx', 680), num('sy', 830), 230, 'silver', ['#3D6BF5', '#FFFFFF', '#3D6BF5'], 0.3, -0.12);
    medalReal(num('bx', 940), num('by', 850), 230, 'bronze', ['#22A06B', '#F5BE3C', '#22A06B'], -0.35, 0.14);
    // a baix: 72 medalles i la ratxa
    g.font = 'italic 800 150px "Barlow Condensed"'; const w72 = g.measureText('72').width;
    text('72', 64, 1178, 'italic 800 150px "Barlow Condensed"', '#F5BE3C', 'left');
    text('MEDALLES', 64 + w72 + 18, 1118, '700 52px "Barlow Condensed"', '#FFFFFF', 'left');
    text('PER GUANYAR', 64 + w72 + 18, 1172, '700 52px "Barlow Condensed"', '#FFFFFF', 'left');
    rr(600, 1066, 416, 116, 30); g.fillStyle = 'rgba(8,11,24,.88)'; g.fill(); g.strokeStyle = 'rgba(245,190,60,.6)'; g.lineWidth = 3; g.stroke();
    flame(660, 1126, 38);
    text('Ratxa de 12 dies', 712, 1142, '700 50px "Barlow Condensed"', '#FFFFFF', 'left');
    brand('Cada dia compta', 44);
  } else if (v === 'fit6') {
    confetti(num('cn', 260), 61, [0, 0, W, H - 140], [[150, 40, 780, 220], [540, 250, 500, 110], [370, 1095, 340, 95], [num('ax0', 330), num('ay0', 300), num('aw0', 330), num('ah0', 330)]], num('ck', 0.5));
    curls(num('sn', 70), 63, [0, 0, W, H - 140], [[150, 40, 780, 220], [540, 250, 500, 110], [370, 1095, 340, 95], [num('ax0', 330), num('ay0', 300), num('aw0', 330), num('ah0', 330)]]);
    title('Jo ja he', 'entrenat!', 130);
    const t6 = 0;
    let fsc: MannequinScene | undefined;
    fitFree('mesa-invertida', t6, 'happy', num('fx', 0), num('fy', 260), W, num('fh', 860), num('z', 1.1), { angle: num('ang', 30), pre: restPose, over: () => {
      // tres gotes de suor: front, templa i galta
      const cam = fsc!.camera, hd = partsOf(fsc!).head.position;
      const px = (p: THREE.Vector3): [number, number] => { const v = p.clone().project(cam); return [num('fx', 0) + num('dx', 40) + (v.x + 1) / 2 * W, num('fy', 260) + num('dy', -25) + (1 - v.y) / 2 * num('fh', 860)]; };
      const [hx, hy] = px(hd);
      for (const [ox, oy, sz] of [[num('s1x', 24), num('s1y', -41), 18], [num('s2x', -22), num('s2y', -24), 17], [num('s3x', 7), num('s3y', 25), 15]] as const) sweat(hx + ox, hy + oy, sz);
    }, dx: num('dx', 40), dy: num('dy', -25), noMat: 'mat', extra: (sc) => {
      fsc = sc;
      towel3d(sc, t6);
      // les mans, sense ombra pròpia a terra (si no semblen surar)
      const pa = partsOf(sc) as unknown as Record<string, THREE.Object3D>;
      for (const k of Object.keys(pa)) if (/^(palm|fing\d|thumb|wrist)[LR]$/.test(k)) pa[k].castShadow = false;
      const J = joints3d(sc, t6);
      bottle3d(sc, t6, new THREE.Vector3(J.pel.x + num('bx', 8), 0, J.pel.z + num('bz', 44)), q.get('bc') ?? '#E9467A');
    } });
    speech(num('sbx', 800), num('sby', 310), 'I tu, quan comences?', 54, '#FFFFFF', '#141B33', num('stx', 620), num('sty', 400));
    pill('Enllaç a la bio', W / 2, 1110, '#F5BE3C', '#141B33', 50);
    brand('Descarrega-la a Google Play', 40);
  } else if (v === 'set1') {
    // Rutines de la setmana (14-20 de desembre), 1/3: portada
    confetti(60, 71, [0, 0, W, H - 140], [[100, 40, 880, 420], [200, 470, 680, 120]], 0.6);
    title('Rutines de', 'la setmana', 170);
    pill('14–20 DE DESEMBRE', W / 2, 330, '#F5BE3C', '#141B33', 46);
    fitFree(q.get('ex') ?? 'saltos-de-tijera-jumping-jacks', num('t', 0.5), 'happy', 0, num('fy', 420), W, num('fh', 640), num('z', 1.0), { noMat: 'mat', angle: q.get('ang') === null ? undefined : num('ang', 0) });
    speech(num('bx', 230), num('by', 560), 'Sense material', 44, '#FFFFFF', '#141B33', num('btx', 360), num('bty', 640));
    speech(num('cx', 830), num('cy', 640), 'Amb manuelles', 44, '#5B86FF', '#FFFFFF', num('ctx', 720), num('cty', 720));
    text('DUES RUTINES NOVES', W / 2, 1110, '700 62px "Barlow Condensed"', '#FFFFFF');
    text('cada dilluns', W / 2, 1168, 'italic 600 44px Barlow', '#F5BE3C');
    brand('Kasa Fit · Prèmium');
  } else if (v === 'set2') {
    // 2/3: la de sense material
    text('SENSE MATERIAL', 64, 170, 'italic 800 120px "Barlow Condensed"', '#FFFFFF', 'left');
    text('Cos sencer en 15 minuts', 64, 240, '600 48px Barlow', '#F5BE3C', 'left');
    card('setmana-1', 180, 290, 720, -2);
    fitFree(q.get('ex') ?? 'zancada-atras', num('t', 0.75), 'happy', 0, num('fy', 830), W, num('fh', 380), num('z', 1.25), { noMat: 'mat', angle: num('ang', -30), dx: num('dx', 0), dy: num('dy', -35) });
    brand('Taules › Taules fetes');
  } else if (v === 'set3') {
    // 3/3: la de manuelles
    text('AMB MANUELLES', 64, 170, 'italic 800 120px "Barlow Condensed"', '#FFFFFF', 'left');
    text('Si en tens, l’app te la marca «Per a tu»', 64, 240, '600 44px Barlow', '#F5BE3C', 'left');
    card('setmana-0', 64, 320, 660, 2);
    fitFree(q.get('ex') ?? 'curl-de-biceps', num('t', 0.5), 'happy', num('fx', 640), num('fy', 520), num('fw', 440), num('fh', 690), num('z', 1.35), { noMat: 'mat' });
    brand('Descarrega-la a Google Play', 40);
  } else if (v === 'stage') {
    // només l'escenari de l'app amb la habitació (per enganxar-lo a una captura)
    const id = q.get('ex') ?? 'sentadilla-con-barra', ex = CATALOG.get(id)!;
    fitStage(id, num('t', 0) * new MannequinScene(ex.motion).motion.total, 'effort', 0, 0, num('w', 714), num('sh', 1030), num('z', 1), { angle: num('a', 0), room: num('turn', 0) });
  } else if (v === 'vq') {
    // vídeo: quantitat d'exercicis
    kicker('Tot el que necessites', 120);
    g.font = 'italic 800 200px "Barlow Condensed"'; const wn = g.measureText('274').width;
    text('274', 56, 330, 'italic 800 200px "Barlow Condensed"', '#F5BE3C', 'left');
    text('EXERCICIS', 56 + wn + 24, 262, '700 66px "Barlow Condensed"', '#FFFFFF', 'left');
    text('GUIATS', 56 + wn + 24, 330, 'italic 800 72px "Barlow Condensed"', '#5B86FF', 'left');
    const tiles: Array<[string, string, number, number, number?]> = [['saltos-de-tijera-jumping-jacks', 'Escalfament', 0.5, 0, 0.95], ['sentadilla-con-barra', 'Força', 0.4, -20, 1.0], ['plancha-frontal', 'Abdominals', 0.3, 20, 1.02], ['cuadriceps-de-pie', 'Estiraments', 0.2, 150, 0.95]];
    tiles.forEach(([id, lab, t, ang, zm], i) => {
      const x = 55 + (i % 2) * 495, y = 385 + Math.floor(i / 2) * 575, w = 475, h = 505;
      const ex = CATALOG.get(id); if (!ex) return;
      fitStage(id, t * new MannequinScene(ex.motion).motion.total, 'effort', x, y, w, h, zm ?? 1.15, { angle: ang, room: 0 });
      // el nom, a sota del quadre (no tapa en Fit)
      text(lab.toUpperCase(), x + w / 2, y + h + 50, '700 38px "Barlow Condensed"', '#DCE2F0');
    });
    chips(['Amb material', 'Sense material'], 1560, 48);
    chips(['Per temps', 'Per repeticions'], 1668, 48);
    brand('Tria’ls tu, o deixa que l’app ho faci', 34);
  } else if (v === 'v3d') {
    kicker('Entrenament guiat', 150);
    titleL('Faig cada exercici', 'amb tu, en 3D', 250);
    const tot = (id: string) => new MannequinScene(CATALOG.get(id)!.motion).motion.total;
    const lab = (s2: string, x: number, y: number, al: CanvasTextAlign = 'center') => text(s2, x, y, '700 46px "Barlow Condensed"', '#FFFFFF', al);
    fitStage('sentadilla-con-barra', 0.4 * tot('sentadilla-con-barra'), 'effort', 55, 430, 475, 520, 1.2, { angle: 25, room: 0 });
    lab('Esquat amb barra', 55 + 237, 1010);
    fitStage('press-de-banca-con-mancuernas', 0, 'effort', 550, 430, 475, 520, 1.25, { room: 0 });
    lab('Press de banca', 550 + 237, 1010);
    fitStage('flexiones', 0.3 * tot('flexiones'), 'effort', 55, 1060, 970, 300, 0.88, { noMat: 'mat', scale: 1.3, dy: -118, dx: -100, room: 0 });
    lab('Flexions', 100, 1225, 'left');
    fitStage('swing-con-pesa-rusa', 0.5 * tot('swing-con-pesa-rusa'), 'effort', 55, 1390, 475, 300, 1.25, { angle: 25, room: 0 });
    lab('Balanceig', 55 + 237, 1740);
    fitStage('plancha-lateral', 0.3 * tot('plancha-lateral'), 'effort', 550, 1390, 475, 300, 1.0, { room: 0 });
    lab('Planxa lateral', 550 + 237, 1740);
    brand('Jo te’ls ensenyo, tu només copies', 40);
  } else if (v === 'w3d') {
    watch3d(540, 600, 700, 860, '118');
  } else if (v === 'vrel') {
    for (const [x, y, rad, c] of [[820, 1250, 560, '233,70,122'], [200, 700, 600, '61,107,245']] as const) { const gl = g.createRadialGradient(x, y, 0, x, y, rad); gl.addColorStop(0, `rgba(${c},.18)`); gl.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gl; g.fillRect(0, 0, W, H); }
    kicker(tl('Rellotge i pulsòmetre','Reloxo e pulsómetro','Erlojua eta pultsometroa'), 110);
    titleL(tl('Connecta el teu','Conecta o teu','Konektatu zure'), tl('rellotge','reloxo','erlojua'), 210);
    logoTR();
    // en Fit fent esquats sense pes a l'habitació, amb el pols en directe
    const jj = 'sentadillas-sin-peso', jex = CATALOG.get(jj)!;
    const tx = 55, ty = 370, tw = 970, th = 640;
    fitStage(jj, num('t', 0.5) * new MannequinScene(jex.motion).motion.total, 'effort', tx, ty, tw, th, num('z', 1.0), { room: 0, angle: num('a', 85) });
    // píndola de pols, com a l'app
    rr(tx + 28, ty + 32, 206, 64, 32); g.fillStyle = 'rgba(8,11,20,.78)'; g.fill();
    const heart = (hx: number, hy: number, hs: number, col: string) => { g.fillStyle = col; g.beginPath(); g.moveTo(hx, hy + hs * 0.9); g.bezierCurveTo(hx - hs * 1.6, hy - hs * 0.2, hx - hs * 0.6, hy - hs * 1.3, hx, hy - hs * 0.4); g.bezierCurveTo(hx + hs * 0.6, hy - hs * 1.3, hx + hs * 1.6, hy - hs * 0.2, hx, hy + hs * 0.9); g.fill(); };
    heart(tx + 68, ty + 66, 13, '#E9467A');
    text('118', tx + 94, ty + 80, 'italic 800 42px "Barlow Condensed"', '#FFFFFF', 'left');
    g.font = 'italic 800 42px "Barlow Condensed"'; text(tl('bpm','ppm','tpm'), tx + 94 + g.measureText('118').width + 10, ty + 78, '600 24px Barlow', '#AEB8D6', 'left');
    rr(tx + tw - 236, ty + 32, 208, 64, 32); g.fillStyle = '#FF7A33'; g.fill();
    text(SECN('Escalfament').toUpperCase(), tx + tw - 132, ty + 76, '700 32px "Barlow Condensed"', '#FFFFFF');
    // rellotge
    if (num('watch', 1)) { g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 50; g.shadowOffsetY = 18; watch3d(num('wx', 870), num('wy', 880), num('ww', 360), num('wh', 440), '118'); g.restore(); }
    // gràfica de pulsacions, com la de l'app (Historial › Pulsacions)
    const cx0 = 55, cy0 = 1060, cw = 970, ch = 800;
    rr(cx0, cy0, cw, ch, 32); g.fillStyle = '#141A23'; g.fill(); g.strokeStyle = '#242E3B'; g.lineWidth = 2; g.stroke();
    heart(cx0 + 52, cy0 + 62, 17, '#FF4D6A');
    text(tl('Pulsacions','Pulsacións','Taupadak'), cx0 + 86, cy0 + 78, '800 44px Barlow', '#F1F4F8', 'left');
    text('18:30 – 19:00', cx0 + cw - 36, cy0 + 76, '600 32px Barlow', '#8D99AA', 'right');
    // dades: una mostra cada 5 s durant 30 min
    const rn = rnd(23), N = 360, data: number[] = [];
    let hr = 84, noise = 0;
    for (let i = 0; i < N; i++) {
      const m = (i * 5) / 60; let target: number;
      if (m < 6) target = 92 + m * 5.5;                                                    // escalfament
      else if (m < 20) { const k = (m - 6) % 2.8; target = k < 1.6 ? 128 + k * 14 + (m - 6) * 0.6 : 118 - (k - 1.6) * 4; } // força: sèries i descans
      else if (m < 25) target = 134 + Math.sin(m * 2.1) * 6;                               // abdominals
      else target = 128 - (m - 25) * 7;                                                      // estiraments
      noise = noise * 0.8 + (rn() - 0.5) * 3.2;
      hr += (target - hr) * 0.12 + noise * 0.5;
      data.push(Math.round(hr));
    }
    const avg = Math.round(data.reduce((a2, b2) => a2 + b2, 0) / N), mx = Math.max(...data), mn = Math.min(...data);
    // estadístiques
    const stats: Array<[string, number]> = [[tl('Mitjana','Media','Batez best.'), avg], [tl('Màx.','Máx.','Geh.'), mx], [tl('Mín.','Mín.','Gutx.'), mn]];
    stats.forEach(([k2, val], i) => {
      const sw = (cw - 60 - 2 * 20) / 3, sx = cx0 + 30 + i * (sw + 20), sy = cy0 + 116;
      rr(sx, sy, sw, 92, 20); g.fillStyle = '#1B2330'; g.fill();
      text(k2.toUpperCase(), sx + 22, sy + 36, '700 24px Barlow', '#8D99AA', 'left');
      text(`${val}`, sx + 22, sy + 78, '800 40px Barlow', i === 1 ? '#FF4D6A' : '#F1F4F8', 'left');
      g.font = '800 40px Barlow'; text(tl('ppm','ppm','tpm'), sx + 30 + g.measureText(`${val}`).width, sy + 78, '600 24px Barlow', '#8D99AA', 'left');
    });
    // àrea de la gràfica
    const pl = cx0 + 86, pr = cx0 + cw - 34, pt = cy0 + 290, pb = cy0 + ch - 76;
    const lo = Math.floor((mn - 8) / 10) * 10, hi = Math.ceil((mx + 8) / 10) * 10;
    const X = (i: number) => pl + (i / (N - 1)) * (pr - pl), Y = (b2: number) => pt + (pb - pt) * (1 - (b2 - lo) / (hi - lo));
    for (let b2 = lo; b2 <= hi; b2 += 20) {
      g.strokeStyle = '#242E3B'; g.lineWidth = 2; g.beginPath(); g.moveTo(pl, Y(b2)); g.lineTo(pr, Y(b2)); g.stroke();
      text(`${b2}`, pl - 14, Y(b2) + 9, '600 26px Barlow', '#8D99AA', 'right');
    }
    // hores
    const clock = (min: number) => `${18 + Math.floor((30 + min) / 60)}:${String((30 + min) % 60).padStart(2, '0')}`;
    for (const mm of [10, 20]) { const gx = pl + (mm / 30) * (pr - pl); g.strokeStyle = '#242E3B'; g.beginPath(); g.moveTo(gx, pt); g.lineTo(gx, pb); g.stroke(); text(clock(mm), gx, pb + 48, '600 26px Barlow', '#8D99AA'); }
    text(clock(0), pl, pb + 48, '800 26px Barlow', '#F1F4F8', 'left');
    text(clock(30), pr, pb + 48, '800 26px Barlow', '#F1F4F8', 'right');
    // canvis de bloc
    for (const [mm, lab, col] of [[0, tl('ESC.','QUEC.','BER.'), '#FF7A33'], [6, tl('FORÇA','FORZA','INDARRA'), '#5B83FF'], [20, 'ABD.', '#FF5C8D'], [25, tl('ESTIR.','ESTIR.','LUZ.'), '#22C7B8']] as Array<[number, string, string]>) {
      const bx = pl + (mm / 30) * (pr - pl);
      g.setLineDash([12, 8]); g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.moveTo(bx, pt - 14); g.lineTo(bx, pb); g.stroke(); g.setLineDash([]);
      text(lab, bx, pt - 26, '800 26px Barlow', col, mm === 0 ? 'left' : 'center');
    }
    // mitjana
    g.setLineDash([8, 10]); g.strokeStyle = 'rgba(255,77,106,.55)'; g.lineWidth = 2; g.beginPath(); g.moveTo(pl, Y(avg)); g.lineTo(pr, Y(avg)); g.stroke(); g.setLineDash([]);
    // línia del pols
    g.beginPath(); data.forEach((b2, i) => (i ? g.lineTo(X(i), Y(b2)) : g.moveTo(X(i), Y(b2)))); g.lineTo(X(N - 1), pb); g.lineTo(X(0), pb); g.closePath(); g.fillStyle = 'rgba(255,77,106,.14)'; g.fill();
    g.beginPath(); data.forEach((b2, i) => (i ? g.lineTo(X(i), Y(b2)) : g.moveTo(X(i), Y(b2)))); g.strokeStyle = '#FF4D6A'; g.lineWidth = 4.5; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke();
  } else if (v === 'vhist') {
    kicker(tl('El teu progrés','O teu progreso','Zure aurrerapena'), 110);
    text(tl('HISTORIAL','HISTORIAL','HISTORIALA'), 64, 236, '700 140px "Barlow Condensed"', '#FFFFFF', 'left');
    text(tl('RESUM SETMANAL O MENSUAL','RESUMO SEMANAL OU MENSUAL','ASTEKO EDO HILEKO LABURPENA'), 64, 322, 'italic 800 74px "Barlow Condensed"', '#5B86FF', 'left');
    logoTR();
    const card2 = (x: number, y: number, w: number, h: number) => { rr(x, y, w, h, 32); g.fillStyle = '#141A23'; g.fill(); g.strokeStyle = '#242E3B'; g.lineWidth = 2; g.stroke(); };
    // icona de l'app (camins SVG de 24×24)
    const ico = (d: string, x: number, y: number, sz: number, col: string, fill = false, alpha = 1) => { g.save(); g.translate(x, y); g.scale(sz / 24, sz / 24); g.globalAlpha = alpha; const p2 = new Path2D(d); if (fill) { g.fillStyle = col; g.fill(p2); } else { g.strokeStyle = col; g.lineWidth = 2; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(p2); } g.restore(); };
    const note = (t: string, y: number) => text(t, 64, y, '600 36px Barlow', '#DCE2F0', 'left');
    // 1) calendari de novembre (dades reals)
    note(tl('Els dies que entrenes queden marcats','Os días que adestras quedan marcados','Entrenatzen duzun egunak markatuta geratzen dira'), 400);
    const kx = 55, ky = 430, kw = 970, kh = 700;
    card3d(kx, ky, kw, kh, () => {
    card2(kx, ky, kw, kh);
    text(tl('NOVEMBRE DEL 2026','NOVEMBRO DE 2026','2026KO AZAROA'), kx + kw / 2, ky + 78, '700 46px "Barlow Condensed"', '#F1F4F8');
    for (const [ax, d] of [[kx + 62, -1], [kx + kw - 62, 1]] as const) { rr(ax - 32, ky + 30, 64, 64, 18); g.strokeStyle = '#242E3B'; g.lineWidth = 2; g.stroke(); g.strokeStyle = '#F1F4F8'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(ax - 6 * d, ky + 48); g.lineTo(ax + 6 * d, ky + 62); g.lineTo(ax - 6 * d, ky + 76); g.stroke(); }
    const cwc = (kw - 60) / 7, x0 = kx + 30;
    (LG === 'gl' ? ['L', 'M', 'Mé', 'X', 'V', 'S', 'D'] : LG === 'eu' ? ['Al', 'Ar', 'Az', 'Og', 'Or', 'Lr', 'Ig'] : ['Dl', 'Dt', 'Dc', 'Dj', 'Dv', 'Ds', 'Dg']).forEach((d, i) => text(d, x0 + cwc * (i + 0.5), ky + 145, '700 28px Barlow', '#8D99AA'));
    const done = new Set([4, 5, 6, 7, 9, 10, 11, 12, 13, 15, 16, 17, 18, 19, 23, 24, 25, 26, 27]);
    // l'1 de novembre del 2026 és diumenge: la primera fila comença amb 26-31 d'octubre
    for (let cell = 0; cell < 36; cell++) {
      const col = cell % 7, row = Math.floor(cell / 7), d = cell - 5;
      const cx2 = x0 + cwc * (col + 0.5), cy2 = ky + 220 + row * 88;
      if (d < 1) { text(`${25 + cell + 1}`, cx2, cy2 + 12, '500 34px Barlow', '#6B7686'); continue; }
      if (done.has(d)) {
        rr(cx2 - 54, cy2 - 34, 108, 80, 22); g.fillStyle = '#1E2766'; g.fill();
        rr(cx2 - 54, cy2 - 40, 108, 80, 22);
        const gr = g.createLinearGradient(cx2 - 54, cy2 - 40, cx2 + 54, cy2 + 40); gr.addColorStop(0, '#6B80E6'); gr.addColorStop(1, '#3445A8'); g.fillStyle = gr; g.fill();
        text(`${d}`, cx2, cy2 + 10, '800 36px Barlow', '#FFFFFF');
      } else text(`${d}`, cx2, cy2 + 12, '500 34px Barlow', '#F1F4F8');
    }
    }, -0.12, 0.09, 48);
    // 2) resum del mes (dades reals)
    note(tl('Resum del mes: dies, temps, calories i pols','Resumo do mes: días, tempo, calorías e pulso','Hileko laburpena: egunak, denbora, kaloriak eta pultsua'), 1192);
    const sy = 1222, sw2 = 485, sh2 = 138;
    card3d(55, sy, 970, sh2 * 2, () => {
    card2(55, sy, 970, sh2 * 2);
    g.strokeStyle = '#242E3B'; g.lineWidth = 2; g.beginPath(); g.moveTo(55 + sw2, sy + 14); g.lineTo(55 + sw2, sy + sh2 * 2 - 14); g.moveTo(69, sy + sh2); g.lineTo(1011, sy + sh2); g.stroke();
    const st: Array<[string, string, string, boolean, string]> = [
      ['19', tl('Dies entrenats','Días adestrados','Egun entrenatuta'), '#FF7A33', false, 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4'],
      ['10 h 39 min', tl('En total','En total','Guztira'), '#F5BE3C', false, 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3.5 2'],
      ['4.860', 'Kcal', '#8FA0E8', false, 'M12 3c.8 3 4.5 5 4.5 9.5a4.5 4.5 0 0 1-9 0c0-2.2 1-3.6 2.2-4.6.1 1.8 1 2.9 2.3 3.1-.6-2.7-.8-5.2 0-8z'],
      ['103', tl('Ppm de mitjana','Ppm de media','Tpm batez beste'), '#E5484D', true, 'M12 20.5s-7.5-4.6-9.2-9.4C1.6 7.6 3.9 4.5 7.2 4.5c2 0 3.6 1.1 4.8 2.8 1.2-1.7 2.8-2.8 4.8-2.8 3.3 0 5.6 3.1 4.4 6.6-1.7 4.8-9.2 9.4-9.2 9.4z'],
    ];
    st.forEach(([val, lab, col, fill, d], i) => {
      const ccx = 55 + (i % 2) * sw2 + sw2 / 2, ccy = sy + Math.floor(i / 2) * sh2;
      g.font = '700 58px "Barlow Condensed"'; const vw = g.measureText(val).width, tot = 52 + 16 + vw;
      ico(d, ccx - tot / 2, ccy + 30, 52, col, fill);
      text(val, ccx - tot / 2 + 68, ccy + 76, '700 58px "Barlow Condensed"', '#F1F4F8', 'left');
      text(lab, ccx, ccy + 118, '500 30px Barlow', '#8D99AA');
    });
    }, -0.12, 0.09, 48);
    // 3) temps per bloc (dades reals)
    note(tl('Temps per bloc','Tempo por bloque','Denbora blokeka'), 1555);
    const by = 1585, bh = 295;
    card3d(55, by, 970, bh, () => {
    card2(55, by, 970, bh);
    const SEC: Record<string, Array<[string, number]>> = {
      warm: [['M12 2.5c1.2 3.6 6 5.6 6 11a6 6 0 0 1-12 0c0-2.9 1.4-4.8 3-6.1.1 2.3 1.2 3.7 2.9 4C11 8.8 10.9 5.6 12 2.5z', 0.95], ['M12 11.5c.6 1.7 3 2.7 3 5.2a3 3 0 0 1-6 0c0-1.4.7-2.3 1.5-3 .1 1 .6 1.7 1.4 1.9-.4-1.3-.4-2.8.1-4.1z', 0.45]],
      weights: [['M2.5 9.2a1 1 0 0 1 1-1h1.4v7.6H3.5a1 1 0 0 1-1-1z M19.1 8.2h1.4a1 1 0 0 1 1 1v5.6a1 1 0 0 1-1 1h-1.4z', 0.55], ['M5.6 5.5h2.2a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H5.6a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1z M16.2 5.5h2.2a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-2.2a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1z', 0.95], ['M8.8 11h6.4v2H8.8z', 0.8]],
      abs: [['M7 4.5c2.8-1.3 7.2-1.3 10 0l.8 9.5c-.3 3.4-2.4 5.9-5.8 6.6-3.4-.7-5.5-3.2-5.8-6.6z', 0.35], ['M9.2 6.6h2.3v2.6H9.2zM12.5 6.6h2.3v2.6h-2.3zM9.2 10.2h2.3v2.6H9.2zM12.5 10.2h2.3v2.6h-2.3zM9.6 13.8h1.9v2.8c-.8-.4-1.5-1.3-1.9-2.8zM12.5 13.8h1.9c-.4 1.5-1.1 2.4-1.9 2.8z', 0.95]],
      stretch: [['M12 2.6a2 2 0 1 1 0 4 2 2 0 0 1 0-4z', 0.95], ['M3.6 8.6c.2-.7.9-1 1.6-.8l6.8 1.7 6.8-1.7c.7-.2 1.4.1 1.6.8.2.7-.2 1.4-.9 1.6l-5.3 1.6v3.4l3.4 5.4c.4.6.2 1.4-.4 1.8-.6.4-1.4.2-1.8-.4L12 16.9l-3.4 5.1c-.4.6-1.2.8-1.8.4-.6-.4-.8-1.2-.4-1.8l3.4-5.4v-3.4L4.5 10.2c-.7-.2-1.1-.9-.9-1.6z', 0.9]],
    };
    const bl: Array<[string, string, string, number, string]> = [['warm', 'Escalfament', '46 min', 46, '#FF7A33'], ['weights', 'Força', '2 h 25 min', 145, '#5B83FF'], ['abs', 'Abdominals', '—', 0, '#FF5C8D'], ['stretch', 'Estiraments', '7 h 28 min', 448, '#22C7B8']];
    bl.forEach(([k2, n2, t2, m2, col], i) => {
      const yy = by + 62 + i * 60;
      rr(90, yy - 26, 52, 52, 14); g.fillStyle = col + '2E'; g.fill();
      SEC[k2].forEach(([d, al]) => ico(d, 100, yy - 16, 32, col, true, al));
      text(SECN(n2), 165, yy + 12, '700 34px Barlow', '#F1F4F8', 'left');
      rr(520, yy - 11, 290, 22, 11); g.fillStyle = '#1B2330'; g.fill();
      rr(520, yy - 11, Math.max(22, 290 * (m2 / 448)), 22, 11); g.fillStyle = m2 ? col : '#1B2330'; g.fill();
      if (!m2) { rr(520, yy - 11, 6, 22, 3); g.fillStyle = col; g.fill(); }
      text(t2, 985, yy + 12, '500 32px Barlow', '#8D99AA', 'right');
    });
    }, -0.12, 0.09, 48);
  } else if (v === 'vmed') {
    kicker(tl('Reptes i premis','Retos e premios','Erronkak eta sariak'), 110);
    text(tl('MEDALLES','MEDALLAS','DOMINAK'), 64, 236, '700 140px "Barlow Condensed"', '#FFFFFF', 'left');
    text(tl('ET MOTIVO CADA DIA','MOTÍVOTE CADA DÍA','EGUNERO MOTIBATZEN ZAITUT'), 64, 322, 'italic 800 74px "Barlow Condensed"', '#5B86FF', 'left');
    logoTR();
    const card2 = (x: number, y: number, w: number, h: number) => { rr(x, y, w, h, 32); g.fillStyle = '#141A23'; g.fill(); g.strokeStyle = '#242E3B'; g.lineWidth = 2; g.stroke(); };
    const ico = (d: string, x: number, y: number, sz: number, col: string, alpha = 1) => { g.save(); g.translate(x, y); g.scale(sz / 24, sz / 24); g.globalAlpha = alpha; g.strokeStyle = col; g.lineWidth = 2.2; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(new Path2D(d)); g.restore(); };
    const note = (t: string, y: number) => text(t, 64, y, '600 36px Barlow', '#DCE2F0', 'left');
    const BOLT = 'M13 3 5 13.5h6L10 21l8-10.5h-6z', FLAME = 'M12 3c.8 3 4.5 5 4.5 9.5a4.5 4.5 0 0 1-9 0c0-2.2 1-3.6 2.2-4.6.1 1.8 1 2.9 2.3 3.1-.6-2.7-.8-5.2 0-8z';
    const TROPHY = 'M8 4h8v5.5a4 4 0 0 1-8 0zM8 6H4.5a3.5 3.5 0 0 0 3.8 4M16 6h3.5a3.5 3.5 0 0 1-3.8 4M12 13.5V17M8.5 21h7M10 17h4v4h-4z', CAL = 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4';
    const TIER: Record<string, [string, string, string]> = { bronze: ['#CD8A4F', '#8A5126', '#FFFFFF'], plata: ['#E8EDF3', '#8D99A8', '#26303C'], or: ['#FFE08A', '#D9921A', '#3A2500'] };
    // medalla com a l'app: degradat radial, anell interior clar i icona
    const badge = (cx: number, cy: number, rad: number, tier: string | null, d: string) => {
      g.save();
      if (tier) {
        const [m1, m2, fg] = TIER[tier];
        g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = rad * 0.35; g.shadowOffsetY = rad * 0.12;
        const gr = g.createRadialGradient(cx - rad * 0.36, cy - rad * 0.44, 0, cx, cy, rad * 1.25); gr.addColorStop(0, m1); gr.addColorStop(1, m2);
        g.beginPath(); g.arc(cx, cy, rad, 0, Math.PI * 2); g.fillStyle = gr; g.fill(); g.restore();
        g.beginPath(); g.arc(cx, cy, rad * 0.93, 0, Math.PI * 2); g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = rad * 0.13; g.stroke();
        ico(d, cx - rad * 0.5, cy - rad * 0.5, rad, fg);
      } else {
        g.beginPath(); g.arc(cx, cy, rad, 0, Math.PI * 2); g.fillStyle = '#1B2330'; g.fill();
        g.beginPath(); g.arc(cx, cy, rad - 2, 0, Math.PI * 2); g.strokeStyle = '#2E3949'; g.lineWidth = 4; g.stroke(); g.restore();
        ico(d, cx - rad * 0.5, cy - rad * 0.5, rad, '#8D99AA', 0.35);
      }
    };
    // 1) progrés general
    note(tl('72 medalles d’or, plata i bronze','72 medallas de ouro, prata e bronce','72 domina: urrea, zilarra eta brontzea'), 400);
    const ay = 430, ah = 260;
    card3d(55, ay, 970, ah, () => {
      card2(55, ay, 970, ah);
      g.font = '800 96px "Barlow Condensed"'; const w15 = g.measureText('15').width;
      text('15', 100, ay + 112, '800 96px "Barlow Condensed"', '#F1F4F8', 'left');
      text(tl('de 72','de 72','/ 72'), 100 + w15 + 16, ay + 112, '600 48px Barlow', '#8D99AA', 'left');
      text('21 %', 980, ay + 108, '800 64px "Barlow Condensed"', '#FF7A33', 'right');
      rr(100, ay + 140, 880, 24, 12); g.fillStyle = '#1B2330'; g.fill();
      const pg = g.createLinearGradient(100, 0, 100 + 880 * 0.21, 0); pg.addColorStop(0, '#FF7A33'); pg.addColorStop(1, '#F5BE3C');
      rr(100, ay + 140, 880 * 0.21, 24, 12); g.fillStyle = pg; g.fill();
      ([['or', '1/33', tl('Or','Ouro','Urrea')], ['plata', '5/24', tl('Plata','Prata','Zilarra')], ['bronze', '9/15', tl('Bronze','Bronce','Brontzea')]] as const).forEach(([t, n2, l], i) => {
        const cx = 100 + i * 300; rr(cx, ay + 188, 280, 50, 25); g.fillStyle = '#1B2330'; g.fill();
        const [m1, m2] = TIER[t]; const gr = g.createRadialGradient(cx + 32, ay + 205, 0, cx + 38, ay + 213, 16); gr.addColorStop(0, m1); gr.addColorStop(1, m2);
        g.beginPath(); g.arc(cx + 38, ay + 213, 14, 0, Math.PI * 2); g.fillStyle = gr; g.fill();
        text(n2, cx + 66, ay + 225, '700 32px Barlow', '#F1F4F8', 'left');
        text(l, cx + 260, ay + 225, '500 30px Barlow', '#8D99AA', 'right');
      });
    }, -0.12, 0.09, 48);
    // 2) grup «Entrenaments»
    note(tl('Per entrenaments, constància i molt més','Por adestramentos, constancia e moito máis','Entrenamendu, iraunkortasun eta askoz gehiagogatik'), 780);
    const by = 810, bh = 500;
    card3d(55, by, 970, bh, () => {
      card2(55, by, 970, bh);
      rr(95, by + 34, 64, 64, 18); g.fillStyle = 'rgba(245,190,60,.16)'; g.fill(); ico(BOLT, 107, by + 46, 40, '#F5BE3C');
      text(tl('ENTRENAMENTS','ADESTRAMENTOS','ENTRENAMENDUAK'), 182, by + 82, '700 46px "Barlow Condensed"', '#F1F4F8', 'left');
      text('2/8', 985, by + 82, '700 40px "Barlow Condensed"', '#8D99AA', 'right');
      const names: Array<[string, boolean]> = [[tl('Primer pas','Primeiro paso','Lehen urratsa'), true], [tl('Deu de deu','Dez de dez','Hamar hamarretik'), true], [tl('Constant','Constante','Iraunkorra'), false], [tl('Mig centenar','Medio cento','Berrogeita hamar'), false], [tl('Centenari','Centenario','Ehun'), false], [tl('Llegenda','Lenda','Kondaira'), false], [tl('Un any entrenant','Un ano adestrando','Urtebete entrenatzen'), false], [tl('Cinc-cents','Cincocentos','Bostehun'), false]];
      names.forEach(([n2, ok], i) => {
        const cx = 55 + 970 / 8 + (i % 4) * (970 / 4), cy = by + 185 + Math.floor(i / 4) * 195;
        badge(cx, cy, 52, ok ? 'bronze' : null, BOLT);
        let fs2 = 30; g.font = `${ok ? 600 : 500} ${fs2}px Barlow`; while (g.measureText(n2).width > 220 && fs2 > 22) { fs2--; g.font = `${ok ? 600 : 500} ${fs2}px Barlow`; }
        text(n2, cx, cy + 92, `${ok ? 600 : 500} ${fs2}px Barlow`, ok ? '#F1F4F8' : '#8D99AA');
      });
    }, -0.12, 0.09, 48);
    // 3) fitxa d'una medalla
    note(tl('Cada medalla té la seva fitxa','Cada medalla ten a súa ficha','Domina bakoitzak bere fitxa du'), 1400);
    const cy0 = 1430, ch = 450;
    card3d(55, cy0, 970, ch, () => {
      card2(55, cy0, 970, ch);
      const glow = g.createRadialGradient(540, cy0, 0, 540, cy0, 620); glow.addColorStop(0, 'rgba(205,127,63,.38)'); glow.addColorStop(1, 'rgba(205,127,63,0)');
      g.save(); rr(55, cy0, 970, ch, 32); g.clip(); g.fillStyle = glow; g.fillRect(55, cy0, 970, ch); g.restore();
      const mx = 225, my = cy0 + 165;
      const halo = g.createRadialGradient(mx, my, 60, mx, my, 160); halo.addColorStop(0, 'rgba(205,127,63,.5)'); halo.addColorStop(1, 'rgba(205,127,63,0)');
      g.fillStyle = halo; g.beginPath(); g.arc(mx, my, 160, 0, Math.PI * 2); g.fill();
      for (let k = 0; k < 8; k++) { const a2 = (k / 8) * Math.PI * 2 + 0.3; g.beginPath(); g.arc(mx + Math.cos(a2) * 140, my + Math.sin(a2) * 140, k % 2 ? 4 : 6, 0, Math.PI * 2); g.fillStyle = 'rgba(205,138,79,.85)'; g.fill(); }
      badge(mx, my, 105, 'bronze', FLAME);
      g.save(); g.beginPath(); g.arc(mx, my, 105, 0, Math.PI * 2); g.clip();
      const sh2 = g.createLinearGradient(mx - 80, my - 100, mx + 20, my + 60); sh2.addColorStop(0, 'rgba(255,255,255,0)'); sh2.addColorStop(0.5, 'rgba(255,255,255,.35)'); sh2.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = sh2; g.fillRect(mx - 110, my - 110, 220, 220); g.restore();
      g.save(); g.font = '700 32px Barlow'; (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '4px';
      text(tl('MEDALLA DE BRONZE','MEDALLA DE BRONCE','BRONTZEZKO DOMINA'), 395, cy0 + 105, '700 32px Barlow', '#D99A62', 'left'); g.restore();
      text(tl('EN RATXA','EN RACHA','BOLADA ONEAN'), 392, cy0 + 205, '800 104px "Barlow Condensed"', '#F1F4F8', 'left');
      text(tl('5 dies seguits entrenant.','5 días seguidos adestrando.','5 egun jarraian entrenatzen.'), 395, cy0 + 262, '500 36px Barlow', '#DCE2F0', 'left');
      const facts: Array<[string, string, string]> = [[CAL, tl('17 de novembre','17 de novembro','Azaroaren 17a'), tl('Fa 29 dies','Hai 29 días','Duela 29 egun')], [TROPHY, tl('15 de 72','15 de 72','15 / 72'), tl('medalles aconseguides','medallas conseguidas','domina lortuta')]];
      facts.forEach(([d, t1, t2], i) => {
        const fx = 95 + i * 455, fy = cy0 + 318; rr(fx, fy, 435, 100, 22); g.fillStyle = '#1B2330'; g.fill();
        ico(d, fx + 26, fy + 28, 44, '#D99A62');
        text(t1, fx + 92, fy + 44, '700 32px Barlow', '#F1F4F8', 'left');
        text(t2, fx + 92, fy + 80, '500 28px Barlow', '#8D99AA', 'left');
      });
    }, -0.12, 0.09, 48);
  } else if (v === 'vfin') {
    rays(W / 2, 560, 900, 22);
    const halo = g.createRadialGradient(W / 2, 520, 0, W / 2, 520, 520); halo.addColorStop(0, 'rgba(245,190,60,.30)'); halo.addColorStop(0.4, 'rgba(61,107,245,.20)'); halo.addColorStop(1, 'rgba(61,107,245,0)'); g.fillStyle = halo; g.fillRect(0, 0, W, H);
    const s0 = 280, lx = W / 2 - s0 / 2, ly = 330;
    g.save(); g.shadowColor = 'rgba(245,190,60,.55)'; g.shadowBlur = 80; rr(lx, ly, s0, s0, 64); g.fillStyle = '#000'; g.fill(); g.restore();
    g.save(); rr(lx, ly, s0, s0, 64); g.clip(); g.drawImage(logo, lx, ly, s0, s0); g.restore();
    g.strokeStyle = 'rgba(245,190,60,.7)'; g.lineWidth = 4; rr(lx, ly, s0, s0, 64); g.stroke();
    g.font = '700 120px "Barlow Condensed"'; const kw = g.measureText('KASA ').width, fw2 = g.measureText('KASA FIT').width;
    text('KASA', W / 2 - fw2 / 2, 790, '700 120px "Barlow Condensed"', '#FFFFFF', 'left');
    text('FIT', W / 2 - fw2 / 2 + kw, 790, '700 120px "Barlow Condensed"', '#F5BE3C', 'left');
    const lg = g.createLinearGradient(W / 2 - 70, 0, W / 2 + 70, 0); lg.addColorStop(0, '#F5BE3C'); lg.addColorStop(1, '#6E93FF'); rr(W / 2 - 70, 830, 140, 8, 4); g.fillStyle = lg; g.fill();
    text(tl('EXERCICIS A CASA,','EXERCICIOS NA CASA,','ETXEKO ARIKETAK,'), W / 2, 960, '700 92px "Barlow Condensed"', '#FFFFFF');
    text(tl('EN CATALÀ','EN GALEGO','EUSKARAZ'), W / 2, 1060, 'italic 800 104px "Barlow Condensed"', '#5B86FF');
    chips([tl('Gratis','Gratis','Doan'), tl('Sense anuncis','Sen anuncios','Iragarkirik gabe'), tl('Sense registre','Sen rexistro','Erregistrorik gabe')], 1110, 34);
    playBadge(W / 2, 1270, 1.1);
    const qr = shot('qr-play'); const qs = 230, qx = W / 2 - qs / 2, qy = 1490;
    rr(qx - 18, qy - 18, qs + 36, qs + 36, 24); g.fillStyle = '#FFFFFF'; g.fill(); g.drawImage(qr, qx, qy, qs, qs);
    text(tl('Escaneja’m i descarrega-la','Escanéame e descárgaa','Eskaneatu eta deskargatu'), W / 2, 1790, '600 38px Barlow', '#DCE2F0');
  } else if (v === 'radio') {
    // Kasa Fit a Ràdio Maricel (Sitges): estudi de ràdio, en Fit amb auriculars darrere la taula
    // a les històries (h=1920) es deixa lloc dalt i baix per als controls d'Instagram
    const T = H > 1350 ? 200 : 0, B = H > 1350 ? 230 : 0;
    const dy = num('dk', H - 340 - B);
    equalizer(0, num('eqy', dy - 370), W, 380, 26, 9);
    pill('● A LA RÀDIO', 214, T + 64, '#F5BE3C', '#141B33', 44);
    onAir(num('ox', 766), T + 60);
    text('KASA FIT A', 64, T + 262, '700 92px "Barlow Condensed"', '#FFFFFF', 'left');
    text('RÀDIO MARICEL', 64, T + 380, 'italic 800 128px "Barlow Condensed"', '#5B86FF', 'left');
    text('SITGES', 64, T + 470, 'italic 800 88px "Barlow Condensed"', '#F5BE3C', 'left');
    g.font = 'italic 800 88px "Barlow Condensed"';
    const sw = g.measureText('SITGES').width;
    text('· 107.8 FM', 64 + sw + 18, T + 468, '700 60px "Barlow Condensed"', '#DCE2F0', 'left');
    dial(64, T + num('dly', 510), 560, 107.8);
    fitFree('saltos-de-tijera-jumping-jacks', 0, 'happy', num('fx', 500), num('fy', dy - 410), num('fw', 600), num('fh', 860), num('z', 1.45), {
      pre: wave, extra: headphones3d, angle: num('ang', -18),
    });
    desk(dy);
    micro(num('mx', 330), dy - 330, 0.8, 150, true);
    speech(num('bx', 860), num('by', dy - 490), 'Bon dia, Sitges!', 46, '#FFFFFF', '#141B33', num('btx', 900), num('bty', dy - 370));
    text('Una app per fer exercici a casa,', W / 2, dy + 120, '600 40px Barlow', '#FFFFFF');
    text('pensada en català des del primer dia', W / 2, dy + 172, '600 40px Barlow', '#FFFFFF');
    if (B) { q.set('bb', String(B)); brand('Escolta l’entrevista ↓', 36); } else brand('Escolta l’entrevista · enllaç a la bio', 34);
  } else if (v === 'setw') {
    // Rutines de la setmana en una sola imatge: les dues targetes de l'app i en Fit al costat
    confetti(40, 81, [0, 0, W, H - 140], [[40, 40, 1000, 280], [40, 300, 620, 920]], 0.6);
    text('RUTINES DE', 64, 130, '700 86px "Barlow Condensed"', '#FFFFFF', 'left');
    text('LA SETMANA', 64, 226, 'italic 800 100px "Barlow Condensed"', '#5B86FF', 'left');
    pill(q.get('dates') ?? '14–20 DE DESEMBRE', num('px', 830), num('py', 200), '#F5BE3C', '#141B33', num('ds', 50));
    // si les targetes són altes, s'encongeixen perquè no toquin el logo (de y 290 a y ~1175)
    const ratio = (n: string) => shot(n).height / shot(n).width;
    const cw = Math.min(num('cw', 560), (885 - num('gap', 30)) / (ratio('setmana-0') + ratio('setmana-1')));
    const h1 = card('setmana-1', 64, 290, cw, -1.5);
    card('setmana-0', 64, 290 + h1 + num('gap', 30), cw, 1.5);
    fitFree(q.get('ex') ?? 'saltos-de-tijera-jumping-jacks', num('t', 0.5), 'happy', num('fx', 640), num('fy', 420), num('fw', 440), num('fh', 760), num('z', 1.15), { noMat: 'mat', angle: q.get('ang') === null ? undefined : num('ang', 0) });
    speech(num('bx', 860), num('by', 380), 'Tria la teva!', 46, '#FFFFFF', '#141B33', num('btx', 850), num('bty', 470));
    // crida a fer-se Prèmium (les rutines de la setmana són Prèmium)
    pill('★ FES-TE PRÈMIUM', num('prx', 860), num('pry', 1075), '#F5BE3C', '#141B33', 44);
    text('7 dies de prova gratis', num('prx', 860), num('pry', 1075) + 112, 'italic 600 30px Barlow', '#DCE2F0');
    text('Nova cada dilluns', num('px', 840), num('ny', 172), 'italic 700 66px "Barlow Condensed"', '#FFFFFF');
    brand('', 36);
  } else if (v === 'planxa3') {
    title('Les 3 fases', 'de la planxa', 150);
    const x = 64, w = W - 128, rh = 272, gap = 26, y0 = 292;
    const fases: Array<[string, Mood, string, string, string, number]> = [
      ['0:05', 'happy', 'FASE 1', '«Això està xupat»', '#3FC98A', 0],
      ['0:30', 'neutral', 'FASE 2', '«Per què tremolo?»', '#F5BE3C', 2],
      ['0:55', 'effort', 'FASE 3', '«Qui va inventar això?»', '#E9467A', 5],
    ];
    fases.forEach(([t, mood, fase, frase, color, drops], k) => {
      const y = y0 + k * (rh + gap), fw = num('pw', 520);
      fitStage('plancha-frontal', 1500, mood, x, y, w, rh, num('z', 0.6), {
        dy: num('pdy', -4), dx: num('pdx', -300), angle: num('ang', -12),
        under: () => {
          const gl = g.createRadialGradient(x + fw / 2, y + rh / 2, 0, x + fw / 2, y + rh / 2, 320);
          gl.addColorStop(0, color + '40'); gl.addColorStop(1, color + '00');
          g.fillStyle = gl; g.fillRect(x, y, w, rh);
        },
      });
      for (let d = 0; d < drops; d++) drop(x + 430 + (d % 3) * 34 + (d > 2 ? 18 : 0), y + 40 + (d > 2 ? 40 : 0) + (d % 2) * 14, 13 + (d % 3) * 3);
      const tx = x + fw + 10;
      pill(fase, tx + 70, y + 30, color, k === 1 ? '#1B1405' : '#FFFFFF', 30);
      text(t, tx + 150, y + 140, '700 92px "Barlow Condensed"', '#FFFFFF', 'left');
      text(frase, tx, y + 222, 'italic 600 34px Barlow', '#DCE2F0', 'left');
      // barra de temps
      rr(tx, y + 244, w - fw - 40, 10, 5); g.fillStyle = 'rgba(255,255,255,.12)'; g.fill();
      rr(tx, y + 244, (w - fw - 40) * [0.08, 0.5, 0.92][k], 10, 5); g.fillStyle = color; g.fill();
    });
    brand('Tu també hi has passat, oi?', 40);
  } else if (v === 'excuses') {
    title('Excuses de desembre', 'vs. Kasa Fit', 150);
    const rows: Array<[string, string]> = [
      ['«Fa massa fred»', 'Entrenes a casa, amb mitjons'],
      ['«No tinc temps»', 'Rutines de 10 minuts'],
      ['«No tinc material»', 'N’hi ha de sense material'],
      ['«Ja començaré al gener»', 'El gener també té excuses'],
    ];
    const x = 64, w = 600, rh = 196, gap = 22, y0 = 300;
    rows.forEach(([exc, ans], k) => {
      const y = y0 + k * (rh + gap);
      rr(x, y, w, rh, 30); g.fillStyle = 'rgba(255,255,255,.07)'; g.fill();
      g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 2; rr(x, y, w, rh, 30); g.stroke();
      // excusa ratllada
      text(exc, x + 34, y + 70, '700 50px "Barlow Condensed"', '#FF7FA8', 'left');
      g.font = '700 50px "Barlow Condensed"'; const ew = g.measureText(exc).width;
      g.strokeStyle = '#FF7FA8'; g.lineWidth = 5; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x + 28, y + 54); g.lineTo(x + 40 + ew, y + 48); g.stroke();
      // resposta
      g.beginPath(); g.arc(x + 56, y + 138, 22, 0, Math.PI * 2); g.fillStyle = '#3FC98A'; g.fill();
      g.strokeStyle = '#FFFFFF'; g.lineWidth = 5; g.beginPath(); g.moveTo(x + 45, y + 139); g.lineTo(x + 53, y + 147); g.lineTo(x + 68, y + 129); g.stroke();
      text(ans, x + 96, y + 150, '600 34px Barlow', '#FFFFFF', 'left');
    });
    const fx = 660, fy = 340, fw = 400, fh = 820;
    fitFree(q.get('ex') ?? 'saltos-de-tijera-jumping-jacks', num('t', 0.5), 'happy', fx, fy, fw, fh, num('z', 1.15), { shadowY: num('shy', 625), shadowW: 120 });
    for (const [a, b, s2] of [[700, 380, 18], [1030, 420, 22], [690, 760, 14], [1035, 820, 16]]) sparkle(a, b, s2);
    brand('Zero excuses, 10 minuts.', 40);
  } else if (v === 'descans') {
    title('Quan l’app diu', '«Descans: 10 segons»', 150);
    const x = 64, y = 300, w = W - 128, h = 640;
    fitStage(q.get('ex') ?? 'mariposa-tumbado', num('sl', 0), 'relaxed', x, y, w, h, num('z', 0.95), {
      eyesClosed: true, dy: num('dy', 20), angle: q.get('ang') === null ? undefined : num('ang', 0),
      under: () => {
        const gl = g.createRadialGradient(x + w / 2, y + h * 0.6, 0, x + w / 2, y + h * 0.6, 420);
        gl.addColorStop(0, 'rgba(91,134,255,.28)'); gl.addColorStop(1, 'rgba(91,134,255,0)');
        g.fillStyle = gl; g.fillRect(x, y, w, h);
      },
    });
    zzz(x + num('zx', 640), y + num('zy', 260));
    bubble(x + 34, y + 34, 500, ['«Ja?! Si m’acabo', 'd’estirar…»'], x + num('btx', 200), y + num('bty', 280));
    // rellotge de descans
    const cx = x + 100, cy = 1060, R = 92;
    g.lineWidth = 18; g.strokeStyle = '#1C2333'; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = '#3FC98A'; g.lineCap = 'round'; g.beginPath(); g.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * 0.95); g.stroke();
    text('0:10', cx, cy + 24, '700 72px "Barlow Condensed"', '#FFFFFF');
    text('DESCANS', x + 230, 1000, '700 56px "Barlow Condensed"', '#FFFFFF', 'left');
    stat(x + 230, 1026, 300, 'El que diu l’app', '10 SEGONS', '#FFFFFF');
    stat(x + 550, 1026, w - 550, 'El que necessites', '10 DIES', '#F5BE3C');
    brand('Respira… i cap a la següent!', 40);
  } else if (v === 'noel') {
    title('Pare Noel', 'encallat a la xemeneia', 150);
    const x = 64, y = 300, w = W - 128, h = 840;
    // escena de nit: cel, lluna, neu i teulada
    g.save(); rr(x, y, w, h, 40); g.clip();
    const sky = g.createLinearGradient(0, y, 0, y + h); sky.addColorStop(0, '#1B2546'); sky.addColorStop(1, '#0B1022');
    g.fillStyle = sky; g.fillRect(x, y, w, h);
    stars(x, y, w, h * 0.55); moon(x + 110, y + 110, 48);
    for (const [a, b, s2] of [[0.08, 0.2, 14], [0.3, 0.12, 10], [0.55, 0.3, 12], [0.7, 0.18, 9], [0.9, 0.45, 13], [0.45, 0.5, 10], [0.15, 0.55, 12]]) snowflake(x + a * w, y + b * h, s2, 0.5);
    const roofY = y + num('ry', 690);
    g.beginPath(); g.moveTo(x, roofY + 40); g.lineTo(x + w, roofY - 30); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.closePath();
    const tile = g.createLinearGradient(0, roofY - 30, 0, y + h); tile.addColorStop(0, '#6B2A2F'); tile.addColorStop(1, '#3A1418'); g.fillStyle = tile; g.fill();
    g.beginPath(); g.moveTo(x, roofY + 40); g.lineTo(x + w, roofY - 30); g.lineTo(x + w, roofY - 8); g.lineTo(x, roofY + 62); g.closePath(); g.fillStyle = '#F4F7FF'; g.fill();
    g.restore();
    // el Pare Noel, de cintura en amunt, sortint de la xemeneia
    const cx = x + num('chx', 250), cw = num('chw', 220), ctop = y + num('cty', 520);
    setLook({ skin: '#EBBE9B', hairColor: '#F4F4F4', shirt: '#D42A3A', shorts: '#D42A3A', shoe: '#1E2633', glasses: 'normal', beard: 'full', hair: 'short', top: 'long', bottom: 'leggings', body: 'man', headband: 'none' }, () => true);
    const sw = num('sw', 500), sh = num('sh', 700);
    fitStage('saltos-de-tijera-jumping-jacks', num('st', 0.5) * new MannequinScene(CATALOG.get('saltos-de-tijera-jumping-jacks')!.motion).motion.total, 'effort', cx - sw / 2, ctop - num('sy', 360), sw, sh, num('sz', 1.4), {
      bare: true, noMat: true, extra: santa3d,
      clip: () => { g.beginPath(); g.rect(x, y, w, ctop + 26 - y); },
    });
    setLook(FIT_LOOK, () => true);
    // xemeneia (davant del Pare Noel)
    const cb = roofY + 40 - ((cx - x) / w) * 70 + 30;
    const br = g.createLinearGradient(cx - cw / 2, 0, cx + cw / 2, 0); br.addColorStop(0, '#A8462F'); br.addColorStop(0.5, '#C65A3C'); br.addColorStop(1, '#8A3524');
    g.fillStyle = br; g.fillRect(cx - cw / 2 + 14, ctop + 30, cw - 28, cb - ctop - 30);
    g.strokeStyle = 'rgba(60,20,12,.55)'; g.lineWidth = 3;
    for (let ry = ctop + 30, k = 0; ry < cb; ry += 34, k++) {
      g.beginPath(); g.moveTo(cx - cw / 2 + 14, ry); g.lineTo(cx + cw / 2 - 14, ry); g.stroke();
      for (let bx = cx - cw / 2 + 14 + (k % 2 ? 36 : 0); bx < cx + cw / 2 - 14; bx += 72) { g.beginPath(); g.moveTo(bx, ry); g.lineTo(bx, Math.min(ry + 34, cb)); g.stroke(); }
    }
    rr(cx - cw / 2, ctop, cw, 44, 10); g.fillStyle = '#7A2D20'; g.fill();
    rr(cx - cw / 2 - 6, ctop - 14, cw + 12, 24, 12); g.fillStyle = '#F4F7FF'; g.fill();
    for (const [dx, dy, s2] of [[-0.6, -0.5, 18], [0.7, -0.6, 14], [-0.8, -0.2, 12]]) drop(cx + dx * 160, ctop - 200 + dy * 120, s2);
    // en Fit, a la teulada, amb barret de Nadal
    const fx = x + num('fx', 560), fw = 380, fh = num('fh', 600), fy = y + num('fy', 195);
    fitStage(q.get('ex') ?? 'saltos-de-tijera-jumping-jacks', num('ft', 0.5) * new MannequinScene(CATALOG.get(q.get('ex') ?? 'saltos-de-tijera-jumping-jacks')!.motion).motion.total, 'happy', fx, fy, fw, fh, num('fz', 1.15), {
      bare: true, noMat: true, extra: hat3d,
    });
    bubble(x + num('bx', 400), y + 30, 520, ['«Pare Noel, prova Kasa Fit:', '10 minuts al dia i l’any', 'que ve hi passes de sobres!»'], x + num('btx', 730), y + num('bty', 250));
    caption(x, y + h - 140, w, '«HO, HO… OSTRES, NO PASSO!»', 'Nit de Nadal, primera parada', '#FF7FA8');
    brand('Pare Noel, el regal és per a tu!', 38);
  } else if (v === 'cua') {
    title('2 de gener', 'la cua del gimnàs', 150);
    const x = 64, y = 300, w = W - 128, h = 860, gy = y + num('gy', 690);
    g.save(); rr(x, y, w, h, 40); g.clip();
    const sky = g.createLinearGradient(0, y, 0, y + h); sky.addColorStop(0, '#1B2546'); sky.addColorStop(1, '#0E1430');
    g.fillStyle = sky; g.fillRect(x, y, w, h);
    stars(x, y, w, 200);
    // vorera
    g.fillStyle = '#2A3150'; g.fillRect(x, gy, w, h); g.fillStyle = '#3A4266'; g.fillRect(x, gy, w, 10);
    // el gimnàs (esquerra)
    const bx = x, bw = num('bw', 250);
    g.fillStyle = '#3B4363'; g.fillRect(bx, y + 120, bw, gy - y - 120);
    g.fillStyle = '#2E3552'; for (let k = 0; k < 6; k++) g.fillRect(bx, y + 160 + k * 90, bw, 4);
    const dw = 150, dx = bx + bw - dw - 40, dy = gy - 250;
    rr(dx, dy, dw, 250, 10); g.fillStyle = '#FFE7A8'; g.fill();
    g.strokeStyle = '#1B2033'; g.lineWidth = 8; rr(dx, dy, dw, 250, 10); g.stroke();
    g.beginPath(); g.moveTo(dx + dw / 2, dy); g.lineTo(dx + dw / 2, dy + 250); g.stroke();
    // cartell «PLE»
    g.save(); g.translate(dx + dw / 2, dy + 90); g.rotate(-0.06);
    rr(-62, -34, 124, 68, 8); g.fillStyle = '#FFFFFF'; g.fill();
    text('PLE', 0, 20, '800 50px "Barlow Condensed"', '#E5303F'); g.restore();
    // rètol de neó
    g.save(); g.shadowColor = '#FF5C8D'; g.shadowBlur = 30;
    text('GIMNÀS', bx + bw / 2, y + 200, 'italic 800 78px "Barlow Condensed"', '#FFB3CB'); g.restore();
    text('AFORAMENT COMPLET', bx + bw / 2, y + 245, '700 26px "Barlow Condensed"', '#FF7FA8');
    // la casa d'en Fit (dreta), amb finestra il·luminada
    const hx = x + w - num('hw', 230), hw = num('hw', 230);
    g.fillStyle = '#4A3A5E'; g.fillRect(hx, y + 250, hw, gy - y - 250);
    g.beginPath(); g.moveTo(hx - 24, y + 258); g.lineTo(hx + hw / 2, y + 150); g.lineTo(hx + hw + 24, y + 258); g.closePath(); g.fillStyle = '#6B2A2F'; g.fill();
    g.restore();
    const wx = hx + 30, wy = y + 300, ww = hw - 60, wh = 270;
    // la cua: cinc persones amb abric, mirant cap a la porta
    const looks: Array<Partial<Parameters<typeof setLook>[0]>> = [
      { skin: '#EBBE9B', hairColor: '#6B4A3A', shirt: '#2F9E6A', shorts: '#1E2633', shoe: '#1E2633', hair: 'ponytail', body: 'woman' },
      { skin: '#8A5A3C', hairColor: '#141010', shirt: '#F2A516', shorts: '#3A4555', shoe: '#F2F2F2', hair: 'short', beard: 'stubble' },
      { skin: '#E2A983', hairColor: '#C9772E', shirt: '#8B5CF6', shorts: '#2E2E3A', shoe: '#E5484D', hair: 'bob', body: 'woman' },
      { skin: '#F0C8A8', hairColor: '#D9D4CC', shirt: '#3D6BF5', shorts: '#5A4632', shoe: '#5A4632', hair: 'short', beard: 'full', glasses: 'normal' },
      { skin: '#C68B62', hairColor: '#2A1A12', shirt: '#E9467A', shorts: '#1E2633', shoe: '#FFFFFF', hair: 'bun', body: 'woman' },
    ];
    const qw = num('qw', 150), qh = num('qh', 470), q0 = x + num('q0', 245), qs = num('qs', 80);
    looks.forEach((lk, k) => {
      setLook({ glasses: 'none', beard: 'none', hair: 'short', top: 'long', bottom: 'leggings', body: 'man', headband: 'none', ...lk }, () => true);
      const qx = q0 + k * qs;
      fitStage('saltos-de-tijera-jumping-jacks', 0, k === 4 ? 'neutral' : 'neutral', qx, gy - qh + num('qd', 95), qw, qh, num('qz', 2.1), {
        bare: true, noMat: true, angle: num('qa', 75),
        under: () => { g.beginPath(); g.ellipse(qx + qw / 2, gy + 20, 40, 8, 0, 0, Math.PI * 2); g.fillStyle = 'rgba(0,0,0,.35)'; g.fill(); },
      });
    });
    setLook(FIT_LOOK, () => true);
    // en Fit, dins de casa, fent jumping jacks
    rr(wx - 10, wy - 10, ww + 20, wh + 20, 14); g.fillStyle = '#2A2033'; g.fill();
    fitStage('saltos-de-tijera-jumping-jacks', num('ft', 0.5) * new MannequinScene(CATALOG.get('saltos-de-tijera-jumping-jacks')!.motion).motion.total, 'happy', wx, wy, ww, wh, num('fz', 1.3), {
      noMat: 'mat', dy: num('fdy', 30),
      under: () => { const lg = g.createRadialGradient(wx + ww / 2, wy + wh / 2, 0, wx + ww / 2, wy + wh / 2, 220); lg.addColorStop(0, '#FFE7A8'); lg.addColorStop(1, '#E7A84A'); g.fillStyle = lg; g.fillRect(wx, wy, ww, wh); },
      over: () => { for (const cx2 of [wx, wx + ww - 26]) { g.fillStyle = '#E9467A'; g.fillRect(cx2, wy, 26, wh); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(cx2 + 8, wy, 4, wh); g.fillRect(cx2 + 18, wy, 3, wh); } },
    });
    // bafarades
    speech(num('s1x', 520), num('s1y', 520), '«Quant falta?»', 32, '#FFFFFF', '#121722', num('s1tx', 540), num('s1ty', 690));
    speech(num('s2x', 880), num('s2y', 400), '«Jo ja he acabat!»', 30, '#F5BE3C', '#1B1405', num('s2tx', 870), num('s2ty', 590));
    caption(x, y + h - 140, w, 'EN FIT, A CASA, SENSE CUA', '10 minuts i llestos. Ni abric ni quota.', '#F5BE3C');
    brand('El teu gimnàs, a la sala d’estar.', 34);
  } else if (v === 'ninot') {
    title('Ni el ninot de neu', 'es queda quiet', 150);
    const x = 64, y = 300, w = W - 128, h = 860, gy = y + num('gy', 650);
    g.save(); rr(x, y, w, h, 40); g.clip();
    const sky = g.createLinearGradient(0, y, 0, y + h); sky.addColorStop(0, '#22336E'); sky.addColorStop(1, '#3D5AA8');
    g.fillStyle = sky; g.fillRect(x, y, w, h);
    // pins i turons nevats
    for (const [tx, ts] of [[x + 70, 1], [x + 150, 0.7], [x + w - 90, 1.1], [x + w - 190, 0.75]] as const) {
      g.fillStyle = '#1E4A3A';
      for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(tx, gy - 260 * ts + k * 70 * ts); g.lineTo(tx - (60 + k * 22) * ts, gy - 120 * ts + k * 60 * ts); g.lineTo(tx + (60 + k * 22) * ts, gy - 120 * ts + k * 60 * ts); g.closePath(); g.fill(); }
    }
    g.beginPath(); g.moveTo(x, gy + 20); g.quadraticCurveTo(x + w * 0.3, gy - 50, x + w * 0.6, gy + 10); g.quadraticCurveTo(x + w * 0.85, gy + 50, x + w, gy - 10); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.closePath();
    const sn = g.createLinearGradient(0, gy - 50, 0, y + h); sn.addColorStop(0, '#FFFFFF'); sn.addColorStop(1, '#C9D7F2'); g.fillStyle = sn; g.fill();
    const rn = rnd(5);
    for (let k = 0; k < 60; k++) { g.beginPath(); g.arc(x + rn() * w, y + rn() * h * 0.8, 2 + rn() * 4, 0, Math.PI * 2); g.fillStyle = `rgba(255,255,255,${0.5 + rn() * 0.5})`; g.fill(); }
    g.restore();
    const jj = CATALOG.get('saltos-de-tijera-jumping-jacks')!, tot = new MannequinScene(jj.motion).motion.total;
    // el ninot de neu: el mateix maniquí, tot blanc
    setLook({ skin: '#F4F8FF', hairColor: '#F4F8FF', shirt: '#F4F8FF', shorts: '#EEF3FF', shoe: '#E2EAFA', glasses: 'none', beard: 'none', hair: 'none', top: 'long', bottom: 'leggings', body: 'man', headband: 'none' }, () => true);
    const nx = x + num('nx', 20), nw = 470, ny = y + num('ny', 150), nh = num('nh', 640);
    fitStage(jj.id, num('nt', 0.5) * tot, 'happy', nx, ny, nw, nh, num('nz', 1.05), {
      bare: true, noMat: true, extra: snowman3d, angle: num('na', 12),
      under: () => { g.beginPath(); g.ellipse(nx + nw / 2, ny + num('nsh', 540), 130, 20, 0, 0, Math.PI * 2); g.fillStyle = 'rgba(40,60,120,.25)'; g.fill(); },
    });
    setLook(FIT_LOOK, () => true);
    // en Fit amb gorra de llana
    const fx = x + num('fx', 470), fw = 470, fy = y + num('fy', 150), fh = num('fh', 640);
    fitStage(jj.id, num('ft', 0.5) * tot, 'happy', fx, fy, fw, fh, num('fz', 1.05), {
      bare: true, noMat: true, extra: beanie3d, angle: num('fa', -12),
      under: () => { g.beginPath(); g.ellipse(fx + fw / 2, fy + num('fsh', 535), 130, 20, 0, 0, Math.PI * 2); g.fillStyle = 'rgba(40,60,120,.25)'; g.fill(); },
    });
    bubble(x + 30, y + 28, 480, ['«M’hi apunto, però', 'sense suar… que em fonc!»'], x + num('btx', 240), y + num('bty', 190));
    caption(x, y + h - 140, w, 'FA FRED? ENTRENA A CASA', '10 minuts, al costat del radiador', '#5B86FF');
    brand('L’hivern és més curt fent jumping jacks.', 32);
  } else if (v === 'esqui') {
    title('En Fit també', 'surt de casa', 150);
    const x = 64, y = 300, w = W - 128, h = 860;
    g.save(); rr(x, y, w, h, 40); g.clip();
    const sky = g.createLinearGradient(0, y, 0, y + h); sky.addColorStop(0, '#5FA4F5'); sky.addColorStop(0.6, '#BFDDFB'); sky.addColorStop(1, '#E9F3FF');
    g.fillStyle = sky; g.fillRect(x, y, w, h);
    const sun = g.createRadialGradient(x + w - 150, y + 130, 0, x + w - 150, y + 130, 160); sun.addColorStop(0, 'rgba(255,240,180,1)'); sun.addColorStop(0.35, 'rgba(255,225,140,.8)'); sun.addColorStop(1, 'rgba(255,225,140,0)');
    g.fillStyle = sun; g.fillRect(x, y, w, h);
    // muntanyes amb neu
    for (const [mx, mh, mw, col] of [[x + 180, 330, 300, '#6E86B5'], [x + 520, 400, 360, '#5A72A3'], [x + 860, 300, 280, '#7A91BE']] as const) {
      const top = y + 560 - mh;
      g.beginPath(); g.moveTo(mx - mw, y + 560); g.lineTo(mx, top); g.lineTo(mx + mw, y + 560); g.closePath(); g.fillStyle = col; g.fill();
      g.beginPath(); g.moveTo(mx - mw * 0.28, top + mh * 0.28); g.lineTo(mx, top); g.lineTo(mx + mw * 0.28, top + mh * 0.28);
      g.lineTo(mx + mw * 0.12, top + mh * 0.22); g.lineTo(mx, top + mh * 0.3); g.lineTo(mx - mw * 0.14, top + mh * 0.22); g.closePath(); g.fillStyle = '#FFFFFF'; g.fill();
    }
    // la pista, en baixada cap a l'esquerra
    const sl = num('sl', 0.16);
    g.beginPath(); g.moveTo(x, y + 470 + w * sl); g.lineTo(x + w, y + 470); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.closePath();
    const sn = g.createLinearGradient(0, y + 470, 0, y + h); sn.addColorStop(0, '#FFFFFF'); sn.addColorStop(1, '#D6E3F7'); g.fillStyle = sn; g.fill();
    // pins petits al fons
    for (const [tx, ts] of [[x + 60, 0.6], [x + 120, 0.45], [x + w - 70, 0.7], [x + w - 140, 0.5]] as const) {
      const base = y + 470 + (x + w - tx) * sl + 6; g.fillStyle = '#2C5A46';
      for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(tx, base - 230 * ts + k * 60 * ts); g.lineTo(tx - (50 + k * 18) * ts, base - 110 * ts + k * 52 * ts); g.lineTo(tx + (50 + k * 18) * ts, base - 110 * ts + k * 52 * ts); g.closePath(); g.fill(); }
    }
    g.restore();
    // en Fit esquiant (posició de sentadilla), amb esquís i bastons
    const fx = x + num('fx', 230), fy = y + num('fy', 90), fw = 520, fh = num('fh', 640);
    const rn = rnd(9);
    g.save(); g.translate(fx + fw / 2, fy + fh / 2); g.rotate(-sl * 0.9); g.translate(-(fx + fw / 2), -(fy + fh / 2));
    // esquitxos de neu darrere
    for (let k = 0; k < 40; k++) { const a = rn(), b = rn(); g.beginPath(); g.arc(fx + fw - 200 + a * 160, fy + num('spy', 560) - b * 120 * (a), 3 + rn() * 8, 0, Math.PI * 2); g.fillStyle = `rgba(255,255,255,${0.6 + rn() * 0.4})`; g.fill(); }
    fitStage('sentadillas-sin-peso', num('t', 0.42) * new MannequinScene(CATALOG.get('sentadillas-sin-peso')!.motion).motion.total, 'happy', fx, fy, fw, fh, num('z', 1.05), {
      bare: true, noMat: true, angle: num('ang', 100), extra: (sc) => { beanie3d(sc); ski3d(sc); },
    });
    g.restore();
    bubble(x + num('bx', 300), y + 30, 450, ['«També entreno fora:', 'les sentadilles de casa,', 'ara a la pista!»'], x + num('btx', 500), y + num('bty', 280));
    caption(x, y + h - 140, w, 'LES CAMES, PREPARADES A CASA', '10 minuts al dia i a la pista sense agulletes', '#3D6BF5');
    brand('Entrena a casa. Gaudeix a fora.', 36);
  } else if (v.startsWith('fitfa-')) {
    type Who = { sh: number; name: string; look: Record<string, string>; ex: string; t: number; ang: number; z: number; extra: (sc: MannequinScene) => void; items: Array<[string, string]>; line: string; bg: (x: number, y: number, w: number, h: number) => void; accent: string };
    const WHO: Record<string, Who> = {
      casteller: {
        name: 'Casteller', ex: 'sentadillas-sin-peso', t: 0.5, ang: 25, z: 1.55, sh: 740, accent: '#E5484D',
        look: { skin: '#C68B62', shirt: '#2F5BEA', shorts: '#F4F2EA', shoe: '#E9E4D6', glasses: 'sun', beard: 'stubble', hair: 'none', top: 'long', bottom: 'leggings', body: 'man', headband: 'none' },
        extra: (sc) => { mocador3d(sc); faixa3d(sc, '#15161C'); },
        items: [['Planxa frontal', 'Un core fort, com una faixa ben lligada.'], ['Esquats sense pes', 'Cames de ferro per aguantar la pinya.'], ['Gos de caça', 'Equilibri per pujar fins a dalt de tot.']],
        line: 'Força, equilibri, valor i seny.',
        bg: (x, y, w, h) => {
          const sky = g.createLinearGradient(0, y, 0, y + h); sky.addColorStop(0, '#6FB2F2'); sky.addColorStop(1, '#CFE6FB'); g.fillStyle = sky; g.fillRect(x, y, w, h);
          // façanes de la plaça amb balcons i senyeres
          const cols = ['#E7C28C', '#D9A46C', '#EBD3A8', '#C98E5E', '#E2B57E'];
          for (let k = 0; k < 5; k++) {
            const fx = x + k * (w / 5), fw = w / 5 + 2, top = y + 120 + (k % 2) * 50;
            g.fillStyle = cols[k]; g.fillRect(fx, top, fw, h); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(fx, top, fw, 14);
            for (let r2 = 0; r2 < 4; r2++) {
              const wy = top + 60 + r2 * 150, wx = fx + fw / 2 - 30;
              g.fillStyle = '#3E5A78'; g.fillRect(wx, wy, 60, 96); g.fillStyle = '#5E3B26'; g.fillRect(wx - 6, wy, 6, 96); g.fillRect(wx + 60, wy, 6, 96);
              g.strokeStyle = '#2A2A30'; g.lineWidth = 3; g.strokeRect(wx - 14, wy + 70, 88, 26);
              if ((k + r2) % 3 === 1) for (let s = 0; s < 9; s++) { g.fillStyle = s % 2 ? '#D42A3A' : '#F5C531'; g.fillRect(wx - 10 + s * 9, wy + 96, 9, 70); }
            }
          }
          g.fillStyle = '#B9A58A'; g.fillRect(x, y + h - 200, w, 200);
        },
      },
      bomber: {
        name: 'Bomber', ex: 'zancadas-alternas', t: 0.3, ang: 70, z: 1.55, sh: 750, accent: '#F2C230',
        look: { skin: '#C68B62', shirt: '#1F2B4A', shorts: '#1F2B4A', shoe: '#15161C', glasses: 'sun', beard: 'stubble', hair: 'none', top: 'long', bottom: 'leggings', body: 'man', headband: 'none' },
        extra: bomber3d,
        items: [['Gambades alternes', 'Per pujar escales amb tot l’equip a sobre.'], ['Flexions amb genolls recolzats', 'Braços forts per estirar la mànega.'], ['Burpees', 'Sona l’alarma: de terra a dempeus en un segon.']],
        line: 'Entrena a casa. Apaga el sofà.',
        bg: (x, y, w, h) => {
          const sky = g.createLinearGradient(0, y, 0, y + h); sky.addColorStop(0, '#F3A35C'); sky.addColorStop(1, '#FBD9A6'); g.fillStyle = sky; g.fillRect(x, y, w, h);
          // parc de bombers: maó vermell i portes grans
          const top = y + 130; g.fillStyle = '#A8372E'; g.fillRect(x, top, w, h);
          g.strokeStyle = 'rgba(0,0,0,.14)'; g.lineWidth = 2;
          for (let yy = top; yy < y + h; yy += 26) { g.beginPath(); g.moveTo(x, yy); g.lineTo(x + w, yy); g.stroke(); for (let xx = x + ((yy - top) / 26 % 2) * 30; xx < x + w; xx += 60) { g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx, yy + 26); g.stroke(); } }
          rr(x + 40, top + 24, 300, 70, 10); g.fillStyle = '#F4F2EA'; g.fill();
          text('BOMBERS', x + 190, top + 80, '800 60px "Barlow Condensed"', '#C8102E');
          for (const dx of [70, w - 70 - 300]) {
            g.fillStyle = '#E9E4D6'; g.fillRect(x + dx - 12, top + 150, 324, h); g.fillStyle = '#C8102E'; g.fillRect(x + dx, top + 162, 300, h);
            for (let k = 0; k < 8; k++) { g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(x + dx, top + 200 + k * 60, 300, 4); }
            for (let k = 0; k < 3; k++) { g.fillStyle = '#9FC4E8'; g.fillRect(x + dx + 18 + k * 96, top + 186, 76, 44); }
          }
          g.fillStyle = '#6E6A66'; g.fillRect(x, y + h - 180, w, 180);
          g.fillStyle = '#F2C230'; for (let k = 0; k < 8; k++) g.fillRect(x + 40 + k * 130, y + h - 100, 70, 10);
        },
      },
      pages: {
        name: 'Pagès', ex: 'peso-muerto-con-mancuernas', t: 0.5, ang: 60, z: 1.55, sh: 710, accent: '#4CD38A',
        look: { skin: '#C68B62', shirt: '#F1EBDD', shorts: '#6B4A2A', shoe: '#3A2A1E', glasses: 'sun', beard: 'stubble', hair: 'none', top: 'long', bottom: 'leggings', body: 'man', headband: 'none' },
        extra: (sc) => { barretina3d(sc); faixa3d(sc, '#C8102E'); caixa3d(sc); },
        items: [['Pes mort amb manuelles', 'Per aixecar caixes sense patir per l’esquena.'], ['Gambada lateral', 'Per moure’s àgil entre els solcs.'], ['Nedador suau', 'Esquena forta per a tota la jornada.']],
        line: 'De l’hort a la sala d’estar.',
        bg: (x, y, w, h) => {
          const sky = g.createLinearGradient(0, y, 0, y + h); sky.addColorStop(0, '#8CC6F5'); sky.addColorStop(1, '#FCE9B8'); g.fillStyle = sky; g.fillRect(x, y, w, h);
          const sun = g.createRadialGradient(x + w - 140, y + 120, 0, x + w - 140, y + 120, 150); sun.addColorStop(0, 'rgba(255,236,160,1)'); sun.addColorStop(0.4, 'rgba(255,220,120,.7)'); sun.addColorStop(1, 'rgba(255,220,120,0)'); g.fillStyle = sun; g.fillRect(x, y, w, h);
          const hz = y + 360;
          g.fillStyle = '#7FB360'; g.beginPath(); g.moveTo(x, hz); g.quadraticCurveTo(x + w * 0.3, hz - 90, x + w * 0.6, hz - 20); g.quadraticCurveTo(x + w * 0.8, hz - 70, x + w, hz - 10); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.closePath(); g.fill();
          // masia
          const mx = x + w - 330, my = hz - 120;
          g.fillStyle = '#F3E7CF'; g.fillRect(mx, my, 220, 130); g.fillStyle = '#B5562E'; g.beginPath(); g.moveTo(mx - 16, my + 4); g.lineTo(mx + 110, my - 50); g.lineTo(mx + 236, my + 4); g.closePath(); g.fill();
          g.fillStyle = '#5E3B26'; rr(mx + 90, my + 60, 40, 70, 18); g.fill(); g.fillRect(mx + 30, my + 30, 30, 36); g.fillRect(mx + 160, my + 30, 30, 36);
          // camp llaurat
          g.fillStyle = '#8A5A34'; g.beginPath(); g.moveTo(x, hz + 40); g.lineTo(x + w, hz + 20); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.closePath(); g.fill();
          for (let k = -6; k < 14; k++) { g.strokeStyle = 'rgba(60,35,18,.55)'; g.lineWidth = 6; g.beginPath(); g.moveTo(x + w * 0.45 + k * 30, hz + 30); g.lineTo(x + w * 0.45 + k * 150, y + h); g.stroke(); }
          const rn = rnd(12); for (let k = 0; k < 30; k++) { const px = x + rn() * w, py = hz + 60 + rn() * (h - 400); g.fillStyle = '#3E8E3A'; g.beginPath(); g.ellipse(px, py, 14, 7, -0.4, 0, Math.PI * 2); g.fill(); g.beginPath(); g.ellipse(px + 10, py - 4, 12, 6, 0.5, 0, Math.PI * 2); g.fill(); }
        },
      },
      muntanyenc: {
        name: 'Muntanyenc', ex: 'subida-al-step-con-rodilla-arriba', t: 0.35, ang: 110, z: 1.45, sh: 760, accent: '#E87B2C',
        look: { skin: '#C68B62', shirt: '#E5484D', shorts: '#4B5B3A', shoe: '#6B4A2A', glasses: 'sun', beard: 'stubble', hair: 'none', top: 'long', bottom: 'leggings', body: 'man', headband: 'none' },
        extra: muntanya3d,
        items: [['Pujada a la plataforma amb genoll amunt', 'Per a les pujades més dretes.'], ['Gambades alternes', 'Cames fortes per a tot el desnivell.'], ['Elevació de talons dempeus', 'Bessons a punt per a la baixada.']],
        line: 'Entrena a casa. El cim t’espera.',
        bg: (x, y, w, h) => {
          const sky = g.createLinearGradient(0, y, 0, y + h); sky.addColorStop(0, '#4F95E8'); sky.addColorStop(1, '#D8ECFB'); g.fillStyle = sky; g.fillRect(x, y, w, h);
          for (const [mx, mh, mw, col] of [[x + 200, 420, 340, '#7C8FB0'], [x + 620, 520, 380, '#62769A'], [x + 920, 380, 300, '#8698B8']] as const) {
            const top = y + 620 - mh; g.beginPath(); g.moveTo(mx - mw, y + 620); g.lineTo(mx - mw * 0.1, top + 30); g.lineTo(mx, top); g.lineTo(mx + mw * 0.15, top + 40); g.lineTo(mx + mw, y + 620); g.closePath(); g.fillStyle = col; g.fill();
            g.beginPath(); g.moveTo(mx - mw * 0.25, top + mh * 0.25); g.lineTo(mx - mw * 0.1, top + 30); g.lineTo(mx, top); g.lineTo(mx + mw * 0.15, top + 40); g.lineTo(mx + mw * 0.27, top + mh * 0.25); g.lineTo(mx + mw * 0.08, top + mh * 0.18); g.lineTo(mx - mw * 0.08, top + mh * 0.24); g.closePath(); g.fillStyle = '#FFFFFF'; g.fill();
          }
          g.fillStyle = '#5E8F4E'; g.beginPath(); g.moveTo(x, y + 560); g.quadraticCurveTo(x + w * 0.5, y + 500, x + w, y + 590); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.closePath(); g.fill();
          // camí i roques
          g.fillStyle = '#C9AE82'; g.beginPath(); g.moveTo(x + w * 0.62, y + 560); g.quadraticCurveTo(x + w * 0.4, y + 700, x + w * 0.1, y + h); g.lineTo(x + w * 0.55, y + h); g.quadraticCurveTo(x + w * 0.62, y + 700, x + w * 0.66, y + 560); g.closePath(); g.fill();
          for (const [tx, ts] of [[x + 50, 0.9], [x + 130, 0.65], [x + w - 60, 0.8]] as const) { g.fillStyle = '#2C5A46'; const base = y + 600; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(tx, base - 230 * ts + k * 60 * ts); g.lineTo(tx - (50 + k * 18) * ts, base - 110 * ts + k * 52 * ts); g.lineTo(tx + (50 + k * 18) * ts, base - 110 * ts + k * 52 * ts); g.closePath(); g.fill(); } }
        },
      },
    };
    const who = WHO[v.slice(6)];
    title('En Fit fa de', who.name, 150);
    const x = 64, y = 300, w = W - 128, h = 870;
    g.save(); rr(x, y, w, h, 40); g.clip(); who.bg(x, y, w, h); g.restore();
    // en Fit disfressat, a l'esquerra
    const ex = CATALOG.get(who.ex)!, tot = new MannequinScene(ex.motion).motion.total;
    setLook(who.look as never, () => true);
    const fx = x + num('fx', -10), fy = y + num('fy', 40), fw = 500, fh = num('fh', 820);
    fitStage(ex.id, num('t', who.t) * tot, 'happy', fx, fy, fw, fh, num('z', who.z), {
      bare: true, noMat: num('mat', 0) ? 'mat' : true, angle: num('ang', who.ang), extra: who.extra,
      under: () => { g.beginPath(); g.ellipse(fx + fw / 2, fy + num('sh', who.sh), 150, 22, 0, 0, Math.PI * 2); g.fillStyle = 'rgba(0,0,0,.22)'; g.fill(); },
    });
    setLook(FIT_LOOK, () => true);
    // els 3 exercicis, a la dreta
    const cx = x + w - 440, cw = 410;
    rr(cx - 10, y + 34, cw + 20, 70, 35); g.fillStyle = 'rgba(8,11,24,.86)'; g.fill();
    text('ELS SEUS 3 EXERCICIS', cx + cw / 2, y + 83, '700 38px "Barlow Condensed"', '#F5BE3C');
    let cy = y + 130;
    who.items.forEach(([n, why], k) => {
      const nl = wrap(n.toUpperCase(), cw - 110, '700 40px "Barlow Condensed"'), wl = wrap(why, cw - 110, '500 27px Barlow');
      const ch = 40 + nl.length * 42 + wl.length * 34;
      rr(cx, cy, cw, ch, 26); g.fillStyle = 'rgba(8,11,24,.84)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 2; g.stroke();
      g.beginPath(); g.arc(cx + 50, cy + 52, 30, 0, Math.PI * 2); g.fillStyle = who.accent; g.fill();
      text(String(k + 1), cx + 50, cy + 66, '800 42px "Barlow Condensed"', '#121722');
      nl.forEach((l, i) => text(l, cx + 96, cy + 56 + i * 42, '700 40px "Barlow Condensed"', '#FFFFFF', 'left'));
      wl.forEach((l, i) => text(l, cx + 96, cy + 56 + nl.length * 42 + i * 34, '500 27px Barlow', '#DCE2F0', 'left'));
      cy += ch + 20;
    });
    rr(cx, cy, cw, 62, 31); g.fillStyle = who.accent; g.fill();
    text('Totes a l’app, en català', cx + cw / 2, cy + 42, '700 32px "Barlow Condensed"', '#121722');
    brand(who.line, 34);
  } else if (v === 'gp1' || v === 'gp2' || v === 'gp3') {
    const GOLD = '#F5BE3C', GREEN = '#3FC98A';
    const tick = (cx: number, cy: number, ok: boolean, col = GREEN) => {
      g.beginPath(); g.arc(cx, cy, 21, 0, Math.PI * 2); g.fillStyle = ok ? col : 'rgba(255,255,255,.08)'; g.fill();
      g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = ok ? '#0B1022' : '#7C86A3'; g.beginPath();
      if (ok) { g.moveTo(cx - 10, cy + 1); g.lineTo(cx - 3, cy + 9); g.lineTo(cx + 11, cy - 8); } else { g.moveTo(cx - 8, cy - 8); g.lineTo(cx + 8, cy + 8); g.moveTo(cx + 8, cy - 8); g.lineTo(cx - 8, cy + 8); }
      g.stroke(); g.lineCap = 'butt';
    };
    if (v === 'gp1') {
      title('Gratis', 'o Prèmium?', 150);
      const x = 64, y = 290, w = W - 128, c1 = x + 640, c2 = x + 840;
      const rows: Array<[string, string | boolean, string | boolean]> = [
        ['Més de 200 exercicis en 3D', true, true],
        ['Com es fa i quins músculs treballa', true, true],
        ['Taules d’entrenament', '1', 'Sense límit'],
        ['Taula lliure', true, true],
        ['«Crea-la per mi» i taules fetes', false, true],
        ['Pla setmanal', false, true],
        ['Historial', 'Setmana actual', 'Tot, sempre'],
        ['Resums de la setmana i del mes', false, true],
        ['Objectiu de pes', false, true],
        ['Personalitzar el ninot', 'Colors', 'Complet'],
        ['Temes de color', '2', '7'],
        ['Còpia de seguretat', false, true],
      ];
      const rh = 64, top = y + 104, hh = top + rows.length * rh + 24 - y;
      rr(x, y, w, hh, 36); g.fillStyle = 'rgba(8,11,24,.62)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.10)'; g.lineWidth = 2; g.stroke();
      rr(c2 - 112, y + 14, 224, hh - 28, 28); g.fillStyle = 'rgba(245,190,60,.13)'; g.fill(); g.strokeStyle = 'rgba(245,190,60,.75)'; g.lineWidth = 3; g.stroke();
      text('GRATIS', c1, y + 72, '700 40px "Barlow Condensed"', '#DCE2F0');
      text('PRÈMIUM', c2, y + 72, '800 42px "Barlow Condensed"', GOLD);
      sparkle(c2 + 86, y + 40, 12);
      rows.forEach(([lab, a, b], i) => {
        const cy = top + i * rh + rh / 2;
        if (i) { g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x + 28, cy - rh / 2, c1 - 100 - x - 28 + 200, 2); }
        text(lab, x + 34, cy + 10, '500 29px Barlow', '#FFFFFF', 'left');
        for (const [val, cx, col] of [[a, c1, GREEN], [b, c2, GOLD]] as const) {
          if (typeof val === 'boolean') tick(cx, cy, val, col);
          else text(val, cx, cy + 11, `700 ${val.length > 10 ? 27 : 34}px "Barlow Condensed"`, col === GOLD ? GOLD : '#FFFFFF');
        }
      });
      brand('Prova el Prèmium 1 mes gratis', 34);
    } else if (v === 'gp2') {
      title('Amb la versió', 'gratuïta', 150);
      fitFree('saltos-de-tijera-jumping-jacks', 0, 'happy', num('fx', 20), num('fy', 330), 480, 820, num('z', 1.55), {
        pre: wave, angle: num('ang', -18), shadowY: num('sy', 760), shadowW: 140,
      });
      const items: Array<[string, string]> = [
        ['Més de 200 exercicis', 'Amb el ninot en 3D que t’ensenya com es fa cada un.'],
        ['Una taula teva', 'Munta-la al teu gust amb la «Taula lliure».'],
        ['L’historial de la setmana', 'Mira tot el que has entrenat aquests dies.'],
        ['En català', 'I també en castellà i en anglès.'],
      ];
      const cx = 500, cw = 516; let cy = 330;
      items.forEach(([n, why]) => {
        const wl = wrap(why, cw - 120, '500 28px Barlow'), ch = 96 + wl.length * 36;
        rr(cx, cy, cw, ch, 26); g.fillStyle = 'rgba(8,11,24,.78)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 2; g.stroke();
        tick(cx + 54, cy + 50, true);
        text(n.toUpperCase(), cx + 96, cy + 62, '700 40px "Barlow Condensed"', '#FFFFFF', 'left');
        wl.forEach((l, i) => text(l, cx + 96, cy + 100 + i * 36, '500 28px Barlow', '#DCE2F0', 'left'));
        cy += ch + 22;
      });
      pill('SENSE PAGAR RES', cx + cw / 2, cy + 10, GREEN, '#0B1022', 40);
      brand('Comença avui a entrenar a casa.', 34);
    } else {
      title('I amb el', 'Prèmium…', 150);
      fitFree('saltos-de-tijera-jumping-jacks', 0, 'happy', num("fx", 600), num("fy", 320), 460, 860, num("z", 1.72), {
        angle: num('ang', 18), shadowY: num('sy', 740), shadowW: 140, glow: 'rgba(245,190,60,.35)', extra: (sc) => kingProps(sc, '#7A1F9B', '#E9467A'),
      });
      const items = ['Totes les taules que vulguis', 'Taules fetes a la teva mida: «Crea-la per mi»', 'Pla setmanal: una taula per a cada dia', 'Tot l’historial i els teus rècords', 'Resums de cada setmana i de cada mes', 'Objectiu de pes', 'Ninot a la teva manera i 7 temes de color', 'Còpia de seguretat'];
      const lx = 64, lw = 560; let ly = 322;
      const blocks = items.map((t) => wrap(t, lw - 100, '600 31px Barlow'));
      const lh = blocks.reduce((s, b) => s + 30 + b.length * 38, 0) + 20;
      rr(lx, ly - 10, lw, lh, 30); g.fillStyle = 'rgba(8,11,24,.72)'; g.fill(); g.strokeStyle = 'rgba(245,190,60,.55)'; g.lineWidth = 2.5; g.stroke();
      ly += 14;
      blocks.forEach((b) => {
        const bh = 30 + b.length * 38;
        tick(lx + 48, ly + bh / 2 - 6, true, GOLD);
        b.forEach((l, i) => text(l, lx + 88, ly + 34 + i * 38, '600 31px Barlow', '#FFFFFF', 'left'));
        ly += bh;
      });
      ly += 30;
      rr(lx, ly, lw, 84, 42); g.fillStyle = GOLD; g.fill();
      text('PROVA-HO 1 MES GRATIS', lx + lw / 2, ly + 57, '800 44px "Barlow Condensed"', '#121722');
      text('Després, 1,99 € al mes o 19,99 € l’any', lx + lw / 2, ly + 128, '500 27px Barlow', '#DCE2F0');
      brand('Entrena com un rei, a casa.', 34);
    }
  } else if (v === 'mesgratis') {
    const GOLD = '#F5BE3C';
    confetti(70, 33, [0, 0, W, H - 140], [[64, 280, 600, 560], [64, 980, W - 128, 230], [180, 50, 720, 240]]);
    text('HO HEU DEMANAT…', W / 2, 140, '700 72px "Barlow Condensed"', '#FFFFFF');
    text('1 MES GRATIS!', W / 2, 262, 'italic 800 128px "Barlow Condensed"', GOLD);
    // els missatges que ens arribaven
    const msgs = ['«Una setmana per provar-ho', 'se’m fa curta…»', '«Podríeu donar més', 'dies de prova?»', '«Amb un mes veuria', 'si m’hi enganxo!»'];
    const cols = ['#5B86FF', '#E9467A', '#3FC98A'];
    for (let k = 0; k < 3; k++) {
      const bx = 64 + (k % 2) * 40, by = num('my', 320) + k * 175, bw = 470, bh = 120;
      g.beginPath(); g.arc(bx + 34, by + bh - 10, 30, 0, Math.PI * 2); g.fillStyle = cols[k]; g.fill();
      // silueta de persona (sense cara ni nom)
      g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(bx + 34, by + bh - 18, 10, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(bx + 34, by + bh + 8, 17, 11, 0, Math.PI, 0); g.fill();
      const x0 = bx + 80;
      g.save(); g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = 14; g.shadowOffsetY = 5;
      rr(x0, by, bw, bh, 26); g.fillStyle = '#FFFFFF'; g.fill();
      g.beginPath(); g.moveTo(x0 + 2, by + bh - 40); g.lineTo(x0 - 16, by + bh - 6); g.lineTo(x0 + 30, by + bh - 2); g.closePath(); g.fill();
      g.restore();
      text(msgs[k * 2], x0 + 26, by + 50, 'italic 600 32px Barlow', '#121722', 'left');
      text(msgs[k * 2 + 1], x0 + 26, by + 92, 'italic 600 32px Barlow', '#121722', 'left');
    }
    // en Fit, content, amb barret de festa
    fitFree('saltos-de-tijera-jumping-jacks', num('t', 0.5), 'happy', num('fx', 600), num('fy', 330), 440, 650, num('z', 1.3), {
      extra: partyHat, angle: num('ang', -15), shadowY: num('sy', 640), shadowW: 130, glow: 'rgba(245,190,60,.28)',
    });
    speech(num('sx', 930), num('sy2', 310), '«Fet!»', 54, GOLD, '#121722', num('stx', 900), num('sty', 400));
    // la targeta de l'oferta
    const cy = 990;
    rr(64, cy, W - 128, 190, 34); g.fillStyle = 'rgba(8,11,24,.86)'; g.fill(); g.strokeStyle = 'rgba(245,190,60,.8)'; g.lineWidth = 3; g.stroke();
    text('Prova tot el Prèmium 1 mes, sense pagar res', W / 2, cy + 74, '700 46px "Barlow Condensed"', '#FFFFFF');
    text('Si no et convenç, ho deixes a Google Play i no pagues res.', W / 2, cy + 130, '500 29px Barlow', '#DCE2F0');
    brand('Gràcies per ajudar-nos a millorar!', 32);
  } else if (v === 'crida') {
    const GOLD = '#F5BE3C', GREEN = '#3FC98A';
    // text amb «l·l» per trossos (la font, en català, posaria el punt damunt de la l)
    const textLL = (t: string, x: number, y: number, f: string, c: string) => {
      g.font = f; const parts = t.split(/(·)/), ws = parts.map((q2) => g.measureText(q2).width); let x0 = x - ws.reduce((m, n) => m + n, 0) / 2;
      parts.forEach((q2, i) => { text(q2, x0, y, f, c, 'left'); x0 += ws[i]; });
    };
    text('PER UN 2027', W / 2, 128, '700 74px "Barlow Condensed"', '#FFFFFF');
    text('AMB MÉS CATALÀ', W / 2, 232, 'italic 800 104px "Barlow Condensed"', GOLD);
    // 1) Play Store: cercador i resultat, en un sol bloc blanc
    const X = 64, Wd = W - 128, py = 286;
    g.save(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 30; g.shadowOffsetY = 12;
    rr(X, py, Wd, 300, 34); g.fillStyle = '#FFFFFF'; g.fill(); g.restore();
    rr(X + 24, py + 24, Wd - 48, 84, 42); g.fillStyle = '#EEF1F6'; g.fill();
    g.strokeStyle = '#5F6368'; g.lineWidth = 4.5; g.beginPath(); g.arc(X + 74, py + 62, 15, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(X + 85, py + 73); g.lineTo(X + 97, py + 85); g.stroke();
    text('Exercicis en català', X + 120, py + 80, '500 40px Barlow', '#202124', 'left');
    g.font = '500 40px Barlow'; g.fillStyle = '#1A73E8'; g.fillRect(X + 126 + g.measureText('Exercicis en català').width, py + 42, 4, 44);
    const ry = py + 136;
    g.save(); rr(X + 28, ry, 136, 136, 30); g.clip(); g.drawImage(logo, X + 28, ry, 136, 136); g.restore();
    text('Exercicis en català: Kasa Fit', X + 188, ry + 50, '700 36px Barlow', '#202124', 'left');
    text('Gratis · Tot en català', X + 188, ry + 92, '500 28px Barlow', '#5F6368', 'left');
    rr(X + 188, ry + 108, 220, 28, 14); g.fillStyle = 'rgba(0,0,0,0)'; g.fill();
    rr(X + Wd - 230, ry + 70, 200, 60, 30); g.fillStyle = '#01875F'; g.fill();
    textLL('Instal·la', X + Wd - 130, ry + 111, '600 32px Barlow', '#FFFFFF');
    // 2) els tres passos, en fila
    const sy = 626, gap = 22, cw = (Wd - 2 * gap) / 3, ch = 236;
    const steps: Array<[string, string]> = [['OBRE', 'Play Store'], ['BUSCA', '«Exercicis en català»'], ['DESCARREGA-LA', 'És gratis!']];
    steps.forEach(([a, b], k) => {
      const cx = X + k * (cw + gap);
      rr(cx, sy, cw, ch, 28); g.fillStyle = 'rgba(8,11,24,.82)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 2; g.stroke();
      g.beginPath(); g.arc(cx + cw / 2, sy + 64, 38, 0, Math.PI * 2); g.fillStyle = GOLD; g.fill();
      text(String(k + 1), cx + cw / 2, sy + 82, '800 52px "Barlow Condensed"', '#121722');
      text(a, cx + cw / 2, sy + 156, '700 40px "Barlow Condensed"', '#FFFFFF');
      wrap(b, cw - 30, '500 27px Barlow').forEach((l, i) => text(l, cx + cw / 2, sy + 198 + i * 32, '500 27px Barlow', '#DCE2F0'));
    });
    text('Si no la trobes, busca «Kasa Fit».', 390, sy + ch + 58, 'italic 600 32px Barlow', '#FFFFFF');
    // 3) el missatge, amb en Fit saludant a la dreta
    const my = 980, mh = 190;
    rr(X, my, Wd, mh, 32); g.fillStyle = GREEN; g.fill();
    text('Cada cerca en català', X + 40, my + 66, '800 46px "Barlow Condensed"', '#0B1022', 'left');
    text('ens fa pujar una mica més.', X + 40, my + 114, '800 46px "Barlow Condensed"', '#0B1022', 'left');
    text('Entre tots farem que el català també es trobi.', X + 40, my + 158, '600 26px Barlow', '#0B1022', 'left');
    fitFree('saltos-de-tijera-jumping-jacks', 0, 'happy', num('fx', 700), num('fy', 868), 320, 330, num('z', 1.1), {
      pre: wave, angle: num('ang', -18), glow: 'rgba(0,0,0,0)',
    });
    brand('Comparteix-ho, si us plau!', 34);
  } else if (v === 'trobes') {
    const GOLD = '#F5BE3C', GREEN = '#3FC98A';
    const textLL = (t: string, x: number, y: number, f: string, c: string) => {
      g.font = f; const parts = t.split(/(·)/), ws = parts.map((q2) => g.measureText(q2).width); let x0 = x - ws.reduce((m, n) => m + n, 0) / 2;
      parts.forEach((q2, i) => { text(q2, x0, y, f, c, 'left'); x0 += ws[i]; });
    };
    text('ARA ÉS MÉS FÀCIL', W / 2, 128, '700 78px "Barlow Condensed"', '#FFFFFF');
    text('TROBAR-NOS', W / 2, 236, 'italic 800 108px "Barlow Condensed"', GOLD);
    // Play Store: dues cerques possibles i el resultat
    const X = 64, Wd = W - 128, py = 292;
    g.save(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 30; g.shadowOffsetY = 12;
    rr(X, py, Wd, 444, 34); g.fillStyle = '#FFFFFF'; g.fill(); g.restore();
    const pill = (y: number, t: string) => {
      rr(X + 24, y, Wd - 48, 84, 42); g.fillStyle = '#EEF1F6'; g.fill();
      g.strokeStyle = '#5F6368'; g.lineWidth = 5; g.beginPath(); g.arc(X + 78, y + 40, 16, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.moveTo(X + 90, y + 52); g.lineTo(X + 103, y + 65); g.stroke();
      text(t, X + 130, y + 57, '600 44px Barlow', '#202124', 'left');
    };
    pill(py + 22, 'Exercicis en català');
    g.beginPath(); g.arc(W / 2, py + 138, 24, 0, Math.PI * 2); g.fillStyle = GOLD; g.fill();
    text('o', W / 2, py + 149, '800 36px "Barlow Condensed"', '#121722');
    pill(py + 170, 'Kasa Fit');
    g.fillStyle = '#E3E6EC'; g.fillRect(X + 24, py + 276, Wd - 48, 2);
    const ry = py + 294;
    g.save(); rr(X + 28, ry, 130, 130, 28); g.clip(); g.drawImage(logo, X + 28, ry, 130, 130); g.restore();
    text('Exercicis en català: Kasa Fit', X + 182, ry + 48, '700 36px Barlow', '#202124', 'left');
    text('Gratis · Tot en català', X + 182, ry + 90, '500 28px Barlow', '#5F6368', 'left');
    rr(X + Wd - 230, ry + 66, 200, 60, 30); g.fillStyle = '#01875F'; g.fill();
    textLL('Instal·la', X + Wd - 130, ry + 107, '600 32px Barlow', '#FFFFFF');
    // en Fit saludant, a l'esquerra
    fitFree('saltos-de-tijera-jumping-jacks', 0, 'happy', num('fx', 40), num('fy', 742), 400, 470, num('z', 1.12), {
      pre: wave, angle: num('ang', 18), glow: 'rgba(0,0,0,0)',
    });
    // el missatge, a la dreta
    const tx = num('tx', 470), tw = W - 64 - tx;
    rr(tx, 756, tw, 166, 30); g.fillStyle = 'rgba(8,11,24,.82)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 2; g.stroke();
    text('NOU NOM', tx + 36, 806, '700 34px "Barlow Condensed"', GOLD, 'left');
    text('Exercicis en català:', tx + 36, 858, '700 42px "Barlow Condensed"', '#FFFFFF', 'left');
    text('Kasa Fit', tx + 36, 902, '700 42px "Barlow Condensed"', '#FFFFFF', 'left');
    rr(tx, 942, tw, 230, 30); g.fillStyle = GREEN; g.fill();
    ['La mateixa app', 'de sempre.', 'Ara la trobes', 'busquis com busquis.'].forEach((l, i) => text(l, tx + 36, 1000 + i * 48, '800 44px "Barlow Condensed"', '#0B1022', 'left'));
    brand('Busca-la a Play Store!', 34);
  } else if (v === 'diu') {
    // «Com es diu en català?»: una paraula per imatge (?w=manuelles, pilota, plataforma, estoreta, gambada, esquat, flexions, encongiment, tisora)
    const GOLD = '#F5BE3C', RED = '#FF5A6A', GREEN = '#3FC98A';
    const D: Record<string, { no: string[]; si: string[]; ex: string; t: number; ang?: number; z?: number; mat?: boolean; nota: string }> = {
      manuelles: { no: ['Mancuernas', 'Dumbbells'], si: ['MANUELLES'], ex: 'curl-de-biceps', t: 0.45, z: 1.08, ang: 25, nota: 'Una manuella · dues manuelles' },
      pilota: { no: ['Fitball', 'Swiss ball'], si: ['PILOTA', 'SUÏSSA'], ex: 'crunch-en-fitball', t: 0.3, z: 1.2, nota: 'Encongiment a la pilota suïssa' },
      plataforma: { no: ['Step'], si: ['PLATAFORMA'], ex: 'step-basico', t: 0.25, z: 1.2, nota: 'Puja i baixa de la plataforma' },
      estoreta: { no: ['Esterilla', 'Mat'], si: ['ESTORETA'], ex: 'bird-dog-perro-de-caza', t: 0.3, z: 0.95, mat: true, nota: 'També en diem màrfega' },
      gambada: { no: ['Zancada', 'Lunge'], si: ['GAMBADA'], ex: 'zancadas-alternas', t: 0.3, z: 1.2, nota: 'Gambades alternes, cama a cama' },
      esquat: { no: ['Sentadilla', 'Squat'], si: ['ESQUAT'], ex: 'sentadillas-sin-peso', t: 0.3, z: 1.15, nota: 'Un esquat · deu esquats' },
      flexions: { no: ['Push-ups'], si: ['FLEXIONS', 'DE BRAÇOS'], ex: 'flexiones', t: 0.3, nota: 'O simplement: flexions' },
      encongiment: { no: ['Crunch'], si: ['ENCONGIMENT', 'ABDOMINAL'], ex: 'crunch-abdominal', t: 0.3, nota: 'Puja l’esquena, no el coll' },
      tisora: { no: ['Jumping jacks'], si: ['SALTS', 'DE TISORA'], ex: 'saltos-de-tijera-jumping-jacks', t: 0.5, z: 1.15, nota: 'Obre i tanca, com unes tisores' },
    };
    const d = D[q.get('w') ?? 'manuelles'];
    text('COM ES DIU', W / 2, 118, '700 78px "Barlow Condensed"', '#FFFFFF');
    text('EN CATALÀ?', W / 2, 222, 'italic 800 104px "Barlow Condensed"', GOLD);
    // el que no: ratllat en vermell
    const ny = 296;
    rr(64, ny, W - 128, 150, 30); g.fillStyle = 'rgba(255,90,106,.12)'; g.fill(); g.strokeStyle = 'rgba(255,90,106,.5)'; g.lineWidth = 3; g.stroke();
    g.beginPath(); g.arc(128, ny + 75, 34, 0, Math.PI * 2); g.fillStyle = RED; g.fill();
    g.strokeStyle = '#FFFFFF'; g.lineWidth = 8; g.lineCap = 'round';
    g.beginPath(); g.moveTo(114, ny + 61); g.lineTo(142, ny + 89); g.moveTo(142, ny + 61); g.lineTo(114, ny + 89); g.stroke();
    const nf = `600 ${d.no.length > 1 ? 58 : 66}px Barlow`;
    g.font = nf; const sep = '  ·  ';
    const line = d.no.join(sep), lw = g.measureText(line).width; let x0 = 190 + (W - 64 - 190 - lw) / 2;
    d.no.forEach((w2, i) => {
      g.font = nf; const ww = g.measureText(w2).width;
      text(w2, x0, ny + 96, nf, 'rgba(255,255,255,.75)', 'left');
      g.strokeStyle = RED; g.lineWidth = 7; g.beginPath(); g.moveTo(x0 - 6, ny + 76); g.lineTo(x0 + ww + 6, ny + 76); g.stroke();
      x0 += ww;
      if (i < d.no.length - 1) { g.font = nf; text(sep, x0, ny + 96, nf, 'rgba(255,255,255,.4)', 'left'); x0 += g.measureText(sep).width; }
    });
    // el que sí
    const sy = 478, big = d.si.length > 1 ? 120 : 150;
    g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 20;
    d.si.forEach((w2, i) => text(w2, W / 2 + 40, sy + big * 0.9 + i * big * 0.92, `800 ${big}px "Barlow Condensed"`, '#FFFFFF'));
    g.restore();
    g.font = `800 ${big}px "Barlow Condensed"`; const sw = Math.max(...d.si.map((w2) => g.measureText(w2).width));
    const cx2 = W / 2 + 40 - sw / 2 - 64, cy2 = sy + big * 0.55;
    g.beginPath(); g.arc(cx2, cy2, 36, 0, Math.PI * 2); g.fillStyle = GREEN; g.fill();
    g.strokeStyle = '#0B1022'; g.lineWidth = 9; g.beginPath(); g.moveTo(cx2 - 16, cy2 + 1); g.lineTo(cx2 - 4, cy2 + 14); g.lineTo(cx2 + 17, cy2 - 12); g.stroke();
    const ul = sy + big * 0.9 + (d.si.length - 1) * big * 0.92 + 22;
    const cols = ['#F58A3A', '#4A7BFF', '#E9467A', '#22C3A6'];
    cols.forEach((c, i) => { g.fillStyle = c; rr(W / 2 - 128 + i * 66, ul, 54, 10, 5); g.fill(); });
    // en Fit fent l'exercici
    const fy = ul + 34, fh = H - 150 - fy - 76;
    fitFree(d.ex, num('t', d.t), 'happy', 64, fy, W - 128, fh, num('z', d.z ?? 1.05), { angle: q.get('ang') === null ? d.ang : num('ang', 0), noMat: d.mat ? false : true, dy: num('dy', 0), shadowY: d.mat ? undefined : fh * 0.875, shadowW: 150 });
    // la nota
    g.font = 'italic 600 40px Barlow'; const tw2 = g.measureText(d.nota).width + 80;
    rr(W / 2 - tw2 / 2, H - 150 - 66, tw2, 66, 33); g.fillStyle = 'rgba(8,11,24,.85)'; g.fill(); g.strokeStyle = 'rgba(245,190,60,.5)'; g.lineWidth = 2; g.stroke();
    text(d.nota, W / 2, H - 150 - 20, 'italic 600 40px Barlow', GOLD);
    brand('Tots els exercicis, en català', 32);
  } else if (v === 'anynou') {
    confetti(110, 21, [0, 0, W, H - 120], [[230, 300, 620, 200], [320, 80, 460, 190], [530, 960, 530, 250]]);
    const yg = g.createRadialGradient(W / 2, 170, 0, W / 2, 170, 420); yg.addColorStop(0, 'rgba(245,190,60,.35)'); yg.addColorStop(1, 'rgba(245,190,60,0)'); g.fillStyle = yg; g.fillRect(0, 0, W, 420);
    year3d('2027', W / 2, 172, 900, 300);
    text('EL PROPÒSIT', W / 2, 382, '700 76px "Barlow Condensed"', '#FFFFFF');
    text('QUE SÍ COMPLIRÀS', W / 2, 470, 'italic 800 88px "Barlow Condensed"', '#5B86FF');
    // Fit fent jumping jacks amb barret de festa
    const jj = CATALOG.get('saltos-de-tijera-jumping-jacks')!;
    const fx = num('fx', 20), fy = num('fy', 510), fw = num('fw', 520), fh = num('fh', 690);
    fitStage(jj.id, num('jj', 0.5) * new MannequinScene(jj.motion).motion.total, 'happy', fx, fy, fw, fh, num('z', 1.3), {
      bare: true, noMat: true, extra: partyHat,
      under: () => {
        const glow = g.createRadialGradient(fx + fw / 2, fy + fh * 0.45, 0, fx + fw / 2, fy + fh * 0.45, 250);
        glow.addColorStop(0, 'rgba(245,190,60,.28)'); glow.addColorStop(1, 'rgba(245,190,60,0)');
        g.fillStyle = glow; g.fillRect(fx, fy, fw, fh);
        g.beginPath(); g.ellipse(fx + fw / 2, fy + num('shy', 640), 150, 22, 0, 0, Math.PI * 2); g.fillStyle = 'rgba(0,0,0,.35)'; g.fill();
      },
    });
    for (const [a, b, s2] of [[90, 620, 22], [470, 560, 18], [60, 900, 14], [500, 840, 16]]) sparkle(a, b, s2);
    januaryCard(560, 530, 460, 420, num('done', 6));
    // la frase, sense quadre
    g.save(); g.shadowColor = 'rgba(0,0,0,.65)'; g.shadowBlur = 18;
    const tx = num('tx', 790);
    text('No cal 1 hora al gimnàs.', tx, num('t1', 1022), '700 52px "Barlow Condensed"', '#FFFFFF');
    text('Amb 10 minuts', tx, num('t2', 1110), '700 92px "Barlow Condensed"', '#F5BE3C');
    text('al dia n’hi ha prou.', tx, num('t3', 1186), '700 70px "Barlow Condensed"', '#F5BE3C');
    g.restore();
    brand('Comença l’any amb Kasa Fit!', 40);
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
