/*
 * Portada sencilla de las publicaciones de Instagram (todo centrado): logo, «Exercicis en català», el titular, una
 * frase y el móvil con la app asomando por abajo. portada2.html?v=taules | entreno | gimnas | perami | progres
 */
import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-800-italic.css';

type Cover = { white: string; blue: string; sub: string; shot: string; shotTop: number };
const COVERS: Record<string, Cover> = {
  taules: { white: 'Crea la teva', blue: 'taula d’exercicis', sub: 'Personalitzada, fàcil i al teu ritme.', shot: 't-sheet', shotTop: -0.3 },
  entreno: { white: 'Un entrenament', blue: 'per dins', sub: 'Guiat pas a pas i amb veu en català.', shot: 'e-ex', shotTop: 0 },
  gimnas: { white: 'El teu gimnàs', blue: 'a casa', sub: 'Gratis, sense anuncis i sense registres.', shot: 'home', shotTop: 0 },
  perami: { white: 'Una taula feta', blue: 'per a tu', sub: 'Tria objectiu, zona i temps: la resta, l’app.', shot: 'c-res', shotTop: 0 },
  progres: { white: 'Segueix el teu', blue: 'progrés', sub: 'Resum de la setmana, calendari i medalles.', shot: 'h-week', shotTop: 0 },
};
const c = COVERS[new URLSearchParams(location.search).get('v') ?? 'taules'];
const t = document.getElementById('t')!, sub = document.getElementById('sub')!, phone = document.getElementById('phone')!;
t.innerHTML = `<div class="w">${c.white}</div><div class="b">${c.blue}</div>`
  + '<svg class="swoosh" viewBox="0 0 230 18" fill="none" stroke="#F5BE3C" stroke-width="5" stroke-linecap="round"><path d="M6 12 C 70 4, 150 3, 224 7" /><path d="M80 15 C 120 10, 170 9, 205 10" stroke-width="3" /></svg>';
sub.textContent = c.sub;
const img = document.getElementById('shot') as HTMLImageElement;
img.src = new URL(`./assets/app-${c.shot}.jpg`, import.meta.url).href;
img.style.top = `${c.shotTop * 100}%`;
const ready = Promise.all([document.fonts.ready, img.decode().catch(() => undefined)]).then(() => {
  const y = t.offsetTop + t.offsetHeight + 14;
  sub.style.top = `${y}px`;
  // el móvil, debajo de la frase y cortado por abajo
  phone.style.top = `${y + sub.offsetHeight + 34}px`;
});
(window as unknown as { ready: Promise<void> }).ready = ready;
