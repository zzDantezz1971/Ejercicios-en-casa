/*
 * Portada sencilla de las publicaciones de Instagram (todo centrado): logo, «Exercicis en català», el titular, una
 * frase y el móvil con la app asomando por abajo. portada2.html?v=taules | entreno | gimnas | perami | progres
 */
import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-800-italic.css';

type Cover = { /** frase dorada de arriba (si no, «Exercicis en català»; «|» parte la línea) */ k?: string; white: string; /** con el texto a un lado: dónde parte la línea blanca («|») */ whiteSide?: string; blue: string; sub: string; shot: string; shotTop: number };
const COVERS: Record<string, Cover> = {
  taules: { white: 'Crea la teva', blue: 'taula d’exercicis', sub: 'Personalitzada, fàcil i al teu ritme.', shot: 't-sheet', shotTop: -0.3 },
  entreno: { white: 'Un entrenament', blue: 'per dins', sub: 'Guiat pas a pas i amb veu en català.', shot: 'e-ex', shotTop: 0 },
  gimnas: { k: 'Exercicis i veus|en català', white: 'El teu gimnàs', blue: 'a casa', sub: 'Gratis, sense anuncis i sense registres.', shot: 'e-pes', shotTop: 0 },
  perami: { white: 'Una taula feta', blue: 'per a tu', sub: 'Tria objectiu, zona i temps: la resta, l’app.', shot: 'c-res', shotTop: 0 },
  progres: { white: 'Segueix el teu', whiteSide: 'Segueix|el teu', blue: 'progrés', sub: 'Resum de la setmana, calendari i medalles.', shot: 'h-week', shotTop: 0 },
};
const c = COVERS[new URLSearchParams(location.search).get('v') ?? 'taules'];
const t = document.getElementById('t')!, sub = document.getElementById('sub')!, phone = document.getElementById('phone')!;
const side = new URLSearchParams(location.search).get('lay') === 'side';
t.innerHTML = `<div class="w">${side ? (c.whiteSide ?? c.white.replace(/ (\S+)$/, '|$1')).replace('|', '<br>') : c.white}</div><div class="b">${c.blue}</div>`
  + '<svg class="swoosh" viewBox="0 0 230 18" fill="none" stroke="#F5BE3C" stroke-width="5" stroke-linecap="round"><path d="M6 12 C 70 4, 150 3, 224 7" /><path d="M80 15 C 120 10, 170 9, 205 10" stroke-width="3" /></svg>';
sub.textContent = c.sub;
if (c.k) document.getElementById('k')!.innerHTML = c.k.replace('|', '<br>');
const img = document.getElementById('shot') as HTMLImageElement;
img.src = new URL(`./assets/app-${c.shot}.jpg`, import.meta.url).href;
img.style.top = `${c.shotTop * 100}%`;
const stage = document.getElementById('stage')!;
if (side) stage.classList.add('side');
const ready = Promise.all([document.fonts.ready, img.decode().catch(() => undefined)]).then(() => {
  if (side) {
    // texto a la izquierda (centrado en vertical) y el móvil entero, centrado, a la derecha
    const logo = stage.querySelector('.logo') as HTMLElement, k = stage.querySelector('.k') as HTMLElement;
    const brand = stage.querySelector('.brand') as HTMLElement;
    brand.hidden = false;
    const h = 84 + 22 + k.offsetHeight + 20 + t.offsetHeight + 16 + sub.offsetHeight;
    let y = (stage.offsetHeight - h) / 2;
    logo.style.top = `${y}px`;
    brand.style.top = `${y + 84 - brand.offsetHeight - 4}px`; // alineado con la parte de abajo del logo
    y += 84 + 22;
    k.style.top = `${y}px`; y += k.offsetHeight + 20;
    t.style.top = `${y}px`; y += t.offsetHeight + 16;
    sub.style.top = `${y}px`;
    // el móvil, con la parte de abajo entera dentro de la imagen (si sobra, se corta por arriba)
    phone.style.top = '0px';
    const box = phone.getBoundingClientRect(), st = stage.getBoundingClientRect();
    phone.style.top = `${st.bottom + 14 - box.bottom}px`;
    return;
  }
  const y = t.offsetTop + t.offsetHeight + 14;
  sub.style.top = `${y}px`;
  // el móvil, debajo de la frase y cortado por abajo
  phone.style.top = `${y + sub.offsetHeight + 34}px`;
});
(window as unknown as { ready: Promise<void> }).ready = ready;
