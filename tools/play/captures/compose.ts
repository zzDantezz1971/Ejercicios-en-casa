/* Monta una captura de la ficha de Google Play (1080 × 1920): titular, frase y la pantalla dentro de un móvil.
   compose.html?img=raw/ca/1-inici.png&t=Titular&s=Frase   (lo usa make.cjs) */
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';

const q = new URLSearchParams(location.search);
document.getElementById('t')!.textContent = q.get('t') ?? '';
document.getElementById('s')!.textContent = q.get('s') ?? '';
if (q.get('big')) document.body.classList.add('big');
if (q.get('card')) document.body.classList.add('card');
if (q.get('tall')) document.body.classList.add('tall');
document.getElementById('f')!.textContent = q.get('f') ?? '';
const img = document.getElementById('img') as HTMLImageElement;
img.src = q.get('img') ?? '';
void Promise.all([document.fonts.load('700 104px "Barlow Condensed"'), document.fonts.load('600 44px Barlow'), img.decode()])
  .then(() => (document.body.dataset.ready = '1'));
