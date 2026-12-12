/* Ver la animación de un ejercicio en varios instantes (para revisarla): ver.html?ex=<id>&t=0,500,1000,1500 */
import * as THREE from 'three';
import { CATALOG } from '../../src/data/catalog';
import { MannequinScene } from '../../src/figure/Mannequin';
import { Motion } from '../../src/figure/poses';

const q = new URLSearchParams(location.search);
const ex = CATALOG.get(q.get('ex') ?? '')!;
const total = new Motion(ex.motion).total;
const times = (q.get('t') ?? '').split(',').filter(Boolean).map(Number);
const ts = times.length ? times : [0, 0.25, 0.5, 0.75].map((k) => k * total);
const k = Number(q.get('k') ?? 1); // ver más grande (k = 2, 3…)
for (const t of ts) {
  const c = document.createElement('canvas');
  document.getElementById('g')!.append(c);
  const r = new THREE.WebGLRenderer({ canvas: c, antialias: true, preserveDrawingBuffer: true });
  r.setSize(240 * k, 300 * k, false);
  c.style.width = `${240 * k}px`;
  c.style.height = `${300 * k}px`;
  const s = new MannequinScene(ex.motion);
  s.setAspect(240 / 300);
  if (q.get('az')) s.angleOffset = Number(q.get('az'));
  s.update(t, t);
  r.render(s.scene, s.camera);
}
(window as unknown as { done: boolean }).done = true;
