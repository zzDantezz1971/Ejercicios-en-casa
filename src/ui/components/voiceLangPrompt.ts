import { LANG, tr } from '../../i18n';
import { IS_IOS, IS_NATIVE } from '../../platform/native';
import { KasaNative } from '../../platform/kasaNative';
import { AHO_PKG } from '../../services/Voice';
import { confirmDialog, h } from '../dom';
import { icon } from '../icons';
import type { App } from '../App';

const KEY = 'mirar-voz';
const PLAY = `https://play.google.com/store/apps/details?id=${AHO_PKG}`;

/** Al elegir otro idioma (la app se recarga): que al volver a abrir se mire si el móvil tiene esa voz. */
export function markLangChanged(): void {
  try { sessionStorage.setItem(KEY, '1'); } catch { /* sin almacenamiento */ }
}

/** Web: enlace a la ficha de AhoTTS en Google Play (en el móvil abre la tienda). */
export function ahoPlayLink(): HTMLElement {
  return h('a', { class: 'btn small', href: PLAY, target: '_blank', rel: 'noopener' }, icon('download'), 'Instala AhoTTS');
}

/**
 * Gallego y euskera: pasos para tener la voz con AhoTTS. Instalar la app no basta: dentro de AhoTTS hay que
 * descargar la voz del idioma (en la web, además, ponerla de motor preferido del móvil).
 */
export function ahoSteps(installed = false): HTMLElement {
  // app de Android: tres pasos, cada uno con el botón de debajo (que cambia cuando AhoTTS ya está)
  if (IS_NATIVE) {
    return h('ol', { class: 'voice-steps muted small' },
      h('li', { class: installed ? 'done' : '' }, 'Pulsa «Instala AhoTTS» y, en Google Play, «Instalar».'),
      h('li', {}, 'Vuelve a Kasa Fit y pulsa «Descarga la voz».'),
      h('li', {}, h('strong', {}, 'Elige la voz y descárgala.'), ' ', 'Al volver, Kasa Fit la usará sola.'));
  }
  return h('ol', { class: 'voice-steps muted small' },
    h('li', {}, 'En un móvil Android, instala AhoTTS desde Google Play (botón de abajo).'),
    h('li', {}, h('strong', {}, 'Abre AhoTTS e instala las voces que quieras'), ' ', '(galego, euskara…).'),
    h('li', {}, 'En los ajustes del móvil, pon AhoTTS como motor de voz preferido (Idioma › Salida de texto a voz).'),
    h('li', {}, 'Cierra el navegador del todo y vuelve a abrir Kasa Fit.'));
}

/** Frase de prueba en el idioma de la app. */
const SAMPLE: Record<string, string> = { es: 'Hola, así sonarán los avisos.', ca: 'Hola, així sonaran els avisos.', en: 'Hi, this is how the alerts will sound.', gl: 'Ola, así soarán os avisos.', eu: 'Kaixo, horrela entzungo dira abisuak.' };

/** Una sola vez, al volver a la app (de Google Play o de AhoTTS): espera a que se mire otra vez qué voces hay. */
function onReturn(app: App, then: () => void): void {
  const f = () => {
    if (document.visibilityState !== 'visible') return;
    document.removeEventListener('visibilitychange', f);
    void app.voice.checked.then(() => setTimeout(then, 300));
  };
  document.addEventListener('visibilitychange', f);
}

/**
 * App Android, gallego y euskera: AhoTTS ya está, pero falta la voz. Lo dice (con los pasos) y abre AhoTTS para
 * descargarla; al volver con la voz, se oye una frase de prueba.
 */
async function askDownload(app: App): Promise<void> {
  const body = h('div', {},
    h('p', {}, 'AhoTTS ya está instalada: solo falta descargar la voz.'),
    ahoSteps(true));
  if (!(await confirmDialog(body, 'Descarga la voz', 'Ahora no'))) return;
  onReturn(app, () => {
    if (!app.voice.missingOwn) { app.voice.unlock(); void app.voice.preview(undefined, SAMPLE[LANG]); }
  });
  await KasaNative.openVoiceInstall({ pkg: AHO_PKG }).catch(() => undefined);
}

/**
 * Después de cambiar de idioma: si el móvil no tiene voz en ese idioma (los avisos saldrían en castellano), lo dice
 * y ofrece instalarla. Gallego y euskera, con AhoTTS (Google no las tiene), explicando que después hay que
 * descargar la voz dentro de AhoTTS; los demás, con las voces de Google.
 * En la web, el navegador no deja saber si la voz gallega o vasca es de verdad (Chrome dice tenerla y lee en
 * castellano): se avisa siempre, una vez, y quien ya la tenga no tiene que hacer nada.
 */
export async function checkVoiceAfterLangChange(app: App): Promise<void> {
  let changed = false;
  try { changed = sessionStorage.getItem(KEY) === '1'; sessionStorage.removeItem(KEY); } catch { /* sin almacenamiento */ }
  if (!changed || LANG === 'es' || !app.store.settings.voice || !app.voice.available) return;
  await app.voice.ready();
  await new Promise((r) => setTimeout(r, 400));
  const v = app.voice;
  const aho = LANG === 'gl' || LANG === 'eu';
  if (!IS_NATIVE) {
    if (!aho) return;
    const body = h('div', {},
      h('p', {}, tr(`Para que los avisos se digan en ${LANG === 'gl' ? 'galego' : 'euskaraz'}, el móvil necesita esa voz.`), ' ',
        'Google no tiene esta voz, pero puedes tenerla gratis con la app AhoTTS.'),
      ahoSteps(),
      h('p', { class: 'muted small' }, 'Si ya habla en tu idioma, no hace falta hacer nada.'));
    if (await confirmDialog(body, 'Instala AhoTTS', 'Ahora no')) window.open(PLAY, '_blank', 'noopener');
    return;
  }
  if (!v.missingOwn) return;
  const name = { es: 'castellano', ca: 'català', en: 'English', gl: 'galego', eu: 'euskarazko' }[LANG];
  const head = h('p', {}, tr(`Tu móvil no tiene voz en ${name}.`), ' ', 'Los avisos se dicen en castellano.');
  // iPhone: no hay AhoTTS ni botón para instalar voces; solo se explica (gallego y euskera: Apple no las tiene)
  if (IS_IOS) {
    await confirmDialog(h('div', {}, head, h('p', {}, aho ? 'Apple no tiene esta voz para el iPhone.' : 'Para instalarla: Ajustes del iPhone › Accesibilidad › Contenido leído › Voces.')), 'Entendido', '');
    return;
  }
  if (aho) {
    if (v.ahoInstalled) { await askDownload(app); return; }
    const body = h('div', {}, head,
      h('p', {}, 'Google no tiene esta voz, pero puedes tenerla gratis con la app AhoTTS.'),
      ahoSteps(false));
    if (!(await confirmDialog(body, 'Instala AhoTTS', 'Ahora no'))) return;
    // al volver de Google Play con AhoTTS instalada, el paso siguiente: descargar la voz
    onReturn(app, () => { if (app.voice.missingOwn && app.voice.ahoInstalled) void askDownload(app); });
    await KasaNative.openVoiceInstall({ pkg: AHO_PKG }).catch(() => undefined);
    return;
  }
  if (await confirmDialog(h('div', {}, head, h('p', {}, '¿Quieres instalarla?')), 'Instalar la voz', 'Ahora no')) {
    await KasaNative.openVoiceInstall().catch(() => undefined);
  }
}
