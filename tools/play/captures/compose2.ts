/* Captura de la ficha de Google Play amb dues pantalles (1080 × 1920):
   compose2.html?i1=raw/ca/3a-detall.png&i2=raw/ca/3b-detall.png&t=…&s=…&l1=…&l2=…&f=… */
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';

const q = new URLSearchParams(location.search);
for (const k of ['t', 's', 'l1', 'l2']) document.getElementById(k)!.textContent = q.get(k) ?? '';
document.getElementById('foot')!.textContent = q.get('f') ?? '';
const imgs = ['i1', 'i2'].map((k) => { const im = document.getElementById(k) as HTMLImageElement; im.src = q.get(k) ?? ''; return im; });
void Promise.all([document.fonts.load('700 100px "Barlow Condensed"'), document.fonts.load('600 44px Barlow'), ...imgs.map((im) => im.decode())])
  .then(() => (document.body.dataset.ready = '1'));
