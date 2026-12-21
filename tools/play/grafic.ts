/* Herramienta: «gràfic de funcions» de Google Play (1024×500). ?v=fit (con Fit) o ?v=mobil (con capturas de la app).
   Otros idiomas: &f=lema&sub=subtítulo&s=ruta1.png,ruta2.png (p. ej. las capturas de captures/raw/es/).
   Con npm run dev: /tools/play/grafic.html?v=fit. Cuando acaba, body.dataset.ready = '1'. */
import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import * as THREE from 'three';
import { CATALOG } from '../../src/data/catalog';
import { MannequinScene } from '../../src/figure/Mannequin';
import { setLook } from '../../src/figure/look';

const q = new URLSearchParams(location.search);
const V = q.get('v') ?? 'fit';
const W = 1024, H = 500;
const out = document.getElementById('out') as HTMLCanvasElement;
const g = out.getContext('2d')!;

setLook({ skin: '#C68B62', shirt: '#2F5BEA', shorts: '#7A1F2B', shoe: '#E5484D', glasses: 'sun', beard: 'stubble', hair: 'none', top: 'tank', bottom: 'leggings' }, () => true);

const img = (src: string) => new Promise<HTMLImageElement>((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });
function rr(x: number, y: number, w: number, h: number, r: number) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

function background() {
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#1F2F72'); bg.addColorStop(0.55, '#121A3E'); bg.addColorStop(1, '#0A0D18');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  // brillo azul detrás de lo de la derecha
  const glow = g.createRadialGradient(760, 250, 10, 760, 250, 330);
  glow.addColorStop(0, 'rgba(61,107,245,0.45)'); glow.addColorStop(1, 'rgba(61,107,245,0)');
  g.fillStyle = glow; g.fillRect(0, 0, W, H);
}

async function left() {
  const logo = await img('/icon-512.png');
  const x = 70;
  const s = 104;
  g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 24; g.shadowOffsetY = 8;
  rr(x, 70, s, s, s * 0.22); g.fillStyle = '#000'; g.fill(); g.restore();
  g.save(); rr(x, 70, s, s, s * 0.22); g.clip(); g.drawImage(logo, x, 70, s, s); g.restore();
  g.fillStyle = '#fff'; g.font = '700 108px "Barlow Condensed"'; g.textBaseline = 'alphabetic';
  g.fillText('KASA FIT', x - 4, 285);
  g.fillStyle = '#F2C14E'; g.font = '600 40px Barlow';
  g.fillText(q.get('f') ?? 'Entrena a casa, al teu ritme', x, 340);
  // las cuatro barras de colores del logo (los cuatro bloques)
  const cols = ['#F58A3A', '#4A7BFF', '#E9467A', '#22C3A6'];
  cols.forEach((c, i) => { g.fillStyle = c; rr(x + i * 52, 368, 42, 8, 4); g.fill(); });
  g.fillStyle = 'rgba(225,232,250,.85)'; g.font = '500 26px Barlow';
  g.fillText(q.get('sub') ?? 'Sense registres · Sense anuncis', x, 425);
}

async function fit() {
  const ex = CATALOG.get(q.get('ex') ?? 'sentadilla-goblet-con-pesa-rusa')!;
  const SW = 900, SH = 1000;
  const glc = document.createElement('canvas');
  const r = new THREE.WebGLRenderer({ canvas: glc, antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.setSize(SW, SH, false);
  const sc = new MannequinScene(ex.motion);
  sc.setAspect(SW / SH);
  sc.angleOffset = Number(q.get('az') ?? 20);
  sc.mood = 'happy';
  sc.placeCamera();
  const t = Number(q.get('t') ?? 1000);
  sc.update(t, 1000);
  sc.camera.zoom = Number(q.get('zoom') ?? 1);
  sc.camera.updateProjectionMatrix();
  r.render(sc.scene, sc.camera);
  const h = 500 * Number(q.get('k') ?? 1.0), w = h * SW / SH;
  g.drawImage(glc, 770 - w / 2, H - h + Number(q.get('dy') ?? 10), w, h);
}

async function phones() {
  const shots = await Promise.all((q.get('s') ?? 'home,w1').split(',').map((s) => img(s.includes('/') ? s : `/tools/reels/assets/app-${s}.jpg`)));
  const place = [{ x: 666, y: 60, a: -8 }, { x: 862, y: 40, a: 7 }];
  shots.forEach((im, i) => {
    const p = place[i], pw = 190, ph = 400;
    g.save();
    g.translate(p.x, p.y + ph / 2); g.rotate(p.a * Math.PI / 180); g.translate(-pw / 2, -ph / 2);
    g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 40; g.shadowOffsetY = 18;
    rr(0, 0, pw, ph, 30); g.fillStyle = '#05070C'; g.fill();
    g.shadowColor = 'transparent';
    g.strokeStyle = '#2A3554'; g.lineWidth = 2; g.stroke();
    const m = 8;
    g.save(); rr(m, m, pw - 2 * m, ph - 2 * m, 23); g.clip();
    g.fillStyle = '#0B0F19'; g.fillRect(m, m, pw, ph);
    const sw = pw - 2 * m, top = 22, sh = sw * im.height / im.width;
    g.drawImage(im, m, m + top, sw, sh);
    g.restore();
    rr(pw / 2 - 30, 14, 60, 15, 8); g.fillStyle = '#05070C'; g.fill();
    g.restore();
  });
}

async function main() {
  await document.fonts.load('700 108px "Barlow Condensed"');
  await document.fonts.load('600 40px Barlow');
  await document.fonts.load('500 26px Barlow');
  background();
  if (V === 'fit') await fit(); else await phones();
  await left();
  document.body.dataset.ready = '1';
}
void main();
