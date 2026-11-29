import { LANG, tr } from '../../i18n';
import { IS_NATIVE } from '../../platform/native';
import { KasaNative } from '../../platform/kasaNative';
import { AHO_PKG } from '../../services/Voice';
import { confirmDialog } from '../dom';
import type { App } from '../App';

const KEY = 'mirar-voz';

/** Al elegir otro idioma (la app se recarga): que al volver a abrir se mire si el móvil tiene esa voz. */
export function markLangChanged(): void {
  try { sessionStorage.setItem(KEY, '1'); } catch { /* sin almacenamiento */ }
}

/**
 * Después de cambiar de idioma: si el móvil no tiene voz en ese idioma (los avisos saldrían en castellano), lo dice
 * y ofrece instalarla. Gallego y euskera, con AhoTTS (Google no las tiene); los demás, con las voces de Google.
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
  const play = `https://play.google.com/store/apps/details?id=${AHO_PKG}`;
  if (!IS_NATIVE) {
    if (!aho) return;
    const text = [tr(`Para que los avisos se digan en ${LANG === 'gl' ? 'galego' : 'euskaraz'}, el móvil necesita esa voz.`),
      tr('Google no tiene esta voz, pero puedes tenerla gratis con la app AhoTTS.'), tr('Si ya habla en tu idioma, no hace falta hacer nada.')].join(' ');
    if (await confirmDialog(text, 'Instala AhoTTS', 'Ahora no')) window.open(play, '_blank', 'noopener');
    return;
  }
  if (!v.missingOwn) return;
  const name = { es: 'castellano', ca: 'català', en: 'English', gl: 'galego', eu: 'euskarazko' }[LANG];
  const head = [tr(`Tu móvil no tiene voz en ${name}.`), tr('Los avisos se dicen en castellano.')];
  if (aho) {
    const text = [...head, v.ahoInstalled ? tr('AhoTTS ya está instalada: solo falta descargar la voz.') : tr('Google no tiene esta voz, pero puedes tenerla gratis con la app AhoTTS.')].join(' ');
    if (await confirmDialog(text, v.ahoInstalled ? 'Descarga la voz' : 'Instala AhoTTS', 'Ahora no')) {
      await KasaNative.openVoiceInstall({ pkg: AHO_PKG }).catch(() => undefined);
    }
    return;
  }
  if (await confirmDialog([...head, tr('¿Quieres instalarla?')].join(' '), 'Instalar la voz', 'Ahora no')) {
    await KasaNative.openVoiceInstall().catch(() => undefined);
  }
}
