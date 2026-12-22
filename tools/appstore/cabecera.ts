/* Herramienta: capçalera de la pàgina de l'App Store (5244×2950), amb Fit.
   ?text=0 → només Fit i el fons (sense logo ni lletres). &f=lema&sub=subtítol per a altres idiomes.
   Amb npm run dev: /tools/appstore/cabecera.html. Quan acaba, body.dataset.ready = '1'. */
import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import * as THREE from 'three';
import { CATALOG } from '../../src/data/catalog';
import { MannequinScene } from '../../src/figure/Mannequin';
import { setLook } from '../../src/figure/look';

const q = new URLSearchParams(location.search);
const TEXT = q.get('text') !== '0';
const W = 5244, H = 2950;
const out = document.getElementById('out') as HTMLCanvasElement;
const g = out.getContext('2d')!;

setLook({ skin: '#C68B62', shirt: '#2F5BEA', shorts: '#7A1F2B', shoe: '#E5484D', glasses: 'sun', beard: 'stubble', hair: 'none', top: 'tank', bottom: 'leggings' }, () => true);

const img = (src: string) => new Promise<HTMLImageElement>((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });
function rr(x: number, y: number, w: number, h: number, r: number) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
const FX = TEXT ? 3700 : W / 2;

function background() {
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#1F2F72'); bg.addColorStop(0.55, '#121A3E'); bg.addColorStop(1, '#0A0D18');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const glow = g.createRadialGradient(FX, H * 0.48, 40, FX, H * 0.48, 1900);
  glow.addColorStop(0, 'rgba(61,107,245,0.45)'); glow.addColorStop(1, 'rgba(61,107,245,0)');
  g.fillStyle = glow; g.fillRect(0, 0, W, H);
}

async function left() {
  const logo = await img('/icon-512.png');
  const x = 420, s = 520, y0 = 520;
  g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 110; g.shadowOffsetY = 36;
  rr(x, y0, s, s, s * 0.22); g.fillStyle = '#000'; g.fill(); g.restore();
  g.save(); rr(x, y0, s, s, s * 0.22); g.clip(); g.drawImage(logo, x, y0, s, s); g.restore();
  g.fillStyle = '#fff'; g.font = '700 540px "Barlow Condensed"'; g.textBaseline = 'alphabetic';
  g.fillText('KASA FIT', x - 20, 1560);
  g.fillStyle = '#F2C14E'; g.font = '600 196px Barlow';
  g.fillText(q.get('f') ?? 'Entrena a casa, al teu ritme', x, 1840);
  const cols = ['#F58A3A', '#4A7BFF', '#E9467A', '#22C3A6'];
  cols.forEach((c, i) => { g.fillStyle = c; rr(x + i * 260, 1980, 210, 40, 20); g.fill(); });
  g.fillStyle = 'rgba(225,232,250,.85)'; g.font = '500 128px Barlow';
  g.fillText(q.get('sub') ?? 'Sense registres · Sense anuncis', x, 2260);
}

async function fit() {
  const ex = CATALOG.get(q.get('ex') ?? 'sentadilla-goblet-con-pesa-rusa')!;
  const SW = 2400, SH = 2667;
  const glc = document.createElement('canvas');
  const r = new THREE.WebGLRenderer({ canvas: glc, antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.setSize(SW, SH, false);
  const sc = new MannequinScene(ex.motion);
  sc.setAspect(SW / SH);
  sc.angleOffset = Number(q.get('az') ?? 20);
  sc.mood = 'happy';
  sc.placeCamera();
  sc.update(Number(q.get('t') ?? 1000), 1000);
  sc.camera.zoom = Number(q.get('zoom') ?? 1.25);
  sc.camera.updateProjectionMatrix();
  r.render(sc.scene, sc.camera);
  const h = H * Number(q.get('k') ?? 0.95), w = h * SW / SH;
  g.drawImage(glc, FX - w / 2, H - h + Number(q.get('dy') ?? -120), w, h);
}

async function main() {
  await document.fonts.load('700 540px "Barlow Condensed"');
  await document.fonts.load('600 196px Barlow');
  await document.fonts.load('500 128px Barlow');
  background();
  await fit();
  if (TEXT) await left();
  document.body.dataset.ready = '1';
}
void main();
