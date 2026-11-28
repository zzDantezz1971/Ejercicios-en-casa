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
for (const t of ts) {
  const c = document.createElement('canvas');
  document.getElementById('g')!.append(c);
  const r = new THREE.WebGLRenderer({ canvas: c, antialias: true, preserveDrawingBuffer: true });
  r.setSize(240, 300, false);
  const s = new MannequinScene(ex.motion);
  s.setAspect(240 / 300);
  if (q.get('az')) s.angleOffset = Number(q.get('az'));
  s.update(t, t);
  r.render(s.scene, s.camera);
}
(window as unknown as { done: boolean }).done = true;
