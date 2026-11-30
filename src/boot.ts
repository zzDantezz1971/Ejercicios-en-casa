import { restoreDurable } from './platform/durable';
import { applySavedTheme } from './platform/theme';

/* Arranque: en la app Android, primero se recuperan los datos guardados en la propia app
   (antes de que nada lea localStorage, p. ej. el idioma); después el idioma (en gallego y euskera se descargan
   sus textos, porque algunos se traducen al cargar cada módulo) y luego la app. */
void (async () => {
  await restoreDurable();
  applySavedTheme();
  await (await import('./i18n')).i18nReady;
  await import('./main');
})();
