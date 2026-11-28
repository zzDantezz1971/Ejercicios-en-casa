/*
 * Portada (primera imagen) de las publicaciones de Instagram: logo y «Exercicis en català», titular grande, una frase,
 * cuatro etiquetas de colores, el móvil con la app y el botón amarillo. portada.html?v=taules | entreno
 */
import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-800-italic.css';
import { icon, type IconName } from '../../src/ui/icons';

type Cover = { white: string; blue: string[]; sub: string; chips: Array<[IconName, string, string]>; shot: string; shotTop: number; cta: string };
const COVERS: Record<string, Cover> = {
  taules: {
    white: 'Crea la teva', blue: ['Taula', 'd’exercicis'], sub: 'Personalitzada, fàcil i al teu ritme.',
    chips: [['secWeights', 'Força', '#3D6BFF'], ['secWarm', 'Escalfament', '#FF7A33'], ['secAbs', 'Abdominals', '#F0457A'], ['secStretch', 'Estiraments', '#22C7B8']],
    // el menú «Nova taula» (la part de baix de la captura)
    shot: 't-sheet', shotTop: -0.30, cta: 'Crea la teva taula ara',
  },
  entreno: {
    white: 'Un entrenament', blue: ['per dins'], sub: 'Guiat pas a pas i amb veu en català.',
    chips: [['clock', 'Compte enrere', '#FF7A33'], ['volume', 'Avisos per veu', '#3D6BFF'], ['hourglass', 'Descansos', '#22C7B8'], ['trophy', 'Resum final', '#F5BE3C']],
    shot: 'e-ex', shotTop: 0, cta: 'Prova-ho gratis ara',
  },
};
const c = COVERS[new URLSearchParams(location.search).get('v') ?? 'taules'];
const LITE = new URLSearchParams(location.search).get('m') === 'lite';
if (LITE) document.getElementById('stage')!.classList.add('lite');
const $ = (id: string) => document.getElementById(id)!;

const title = $('title');
title.innerHTML = `<div class="w">${c.white}</div>${c.blue.map((l) => `<div class="b">${l}</div>`).join('')}`;
// subrayado amarillo hecho a mano
title.insertAdjacentHTML('beforeend', '<svg class="swoosh" viewBox="0 0 200 18" fill="none" stroke="#F5BE3C" stroke-width="5" stroke-linecap="round"><path d="M4 12 C 60 4, 130 3, 196 7" /><path d="M70 15 C 110 10, 150 9, 180 10" stroke-width="3" /></svg>');
const sub = $('sub'), chips = $('chips');
sub.textContent = c.sub;
for (const [ic, label, color] of c.chips) {
  const chip = document.createElement('div');
  chip.className = 'chip';
  chip.style.setProperty('--c', color);
  chip.append(icon(ic, ''), label);
  chips.append(chip);
}
const cta = $('cta');
cta.append(c.cta);
const arrow = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
arrow.setAttribute('viewBox', '0 0 24 24');
arrow.innerHTML = '<path d="M4 12h15M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />';
cta.append(arrow);
const img = $('shot') as HTMLImageElement;
img.src = new URL(`./assets/app-${c.shot}.jpg`, import.meta.url).href;
img.style.top = `${c.shotTop * 100}%`;

// la frase y las etiquetas, justo debajo del titular (la línea blanca, más pequeña si no cabe)
const ready = Promise.all([document.fonts.ready, img.decode().catch(() => undefined)]).then(() => {
  const w = title.querySelector('.w') as HTMLElement;
  // las líneas azules, más pequeñas si no caben al lado del móvil
  title.querySelectorAll<HTMLElement>('.b').forEach((b) => {
    b.style.display = 'inline-block';
    for (let px = LITE ? 70 : 60; b.offsetWidth > (LITE ? 236 : 300) && px > 34; px -= 2) b.style.fontSize = `${px}px`;
    b.style.display = 'block';
  });
  for (let px = LITE ? 50 : 46; w.offsetWidth > (LITE ? 250 : 238) && px > 30; px -= 2) w.style.fontSize = `${px}px`;
  const y = title.offsetTop + title.offsetHeight + (LITE ? 22 : 16);
  sub.style.top = `${y}px`;
  chips.style.top = `${y + sub.offsetHeight + 20}px`;
});
(window as unknown as { ready: Promise<void> }).ready = ready;
