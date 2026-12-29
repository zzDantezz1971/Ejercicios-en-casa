import { checkVoiceAfterLangChange } from './ui/components/voiceLangPrompt';
import '@fontsource/barlow/latin-400.css';
import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import './styles/app.css';
import { App } from './ui/App';
import { HistoryScreen } from './ui/screens/HistoryScreen';
import { HomeScreen } from './ui/screens/HomeScreen';
import { SettingsScreen } from './ui/screens/SettingsScreen';
import { MedalsScreen } from './ui/screens/MedalsScreen';
import { ProfileScreen } from './ui/screens/ProfileScreen';
import { TablesScreen } from './ui/screens/TablesScreen';
import { WelcomeScreen } from './ui/screens/WelcomeScreen';
import { firstRunOfNewVersion, initUpdates, onUpdateReady, updatedFrom } from './services/Updates';
import { loadNews, showUpdateDialog } from './ui/components/updateDialog';
import { h } from './ui/dom';
import { startTranslating } from './i18n';
import { IS_ANDROID } from './platform/native';
import { KasaNative } from './platform/kasaNative';

async function start(): Promise<void> {
  const app = new App(document.getElementById('app')!);
  // app de Google Play: suscripción o código (con un límite de tiempo por si Google Play no responde)
  await Promise.race([app.access.init(), new Promise((r) => setTimeout(r, 8000))]);
  // ya se sabe si tiene Prémium: tema de color y aspecto del muñeco
  app.applySettings();
  app.setTabs({
    inicio: () => new HomeScreen(app),
    tablas: () => new TablesScreen(app),
    medallas: () => new MedalsScreen(app),
    historial: () => new HistoryScreen(app),
    datos: () => new ProfileScreen(app),
    ajustes: () => new SettingsScreen(app),
  });
  // primera vez: idioma y datos personales
  if (!app.store.welcomed) app.home(new WelcomeScreen(app));
  else {
    // después de cambiar el idioma (la app se recarga), se vuelve a Ajustes
    let toSettings = false;
    try { toSettings = sessionStorage.getItem('abrir-ajustes') === '1'; sessionStorage.removeItem('abrir-ajustes'); } catch { /* sin almacenamiento */ }
    app.openTab(toSettings ? 'ajustes' : 'inicio');
  }
  // acaba de cambiar de idioma: si el móvil no tiene esa voz, se ofrece instalarla
  void checkVoiceAfterLangChange(app);
  // App Android actualizada desde Google Play: se enseña qué ha cambiado
  if (firstRunOfNewVersion()) void showUpdateDialog();
  // web que se acaba de actualizar sola al abrirla: qué ha cambiado
  const from = updatedFrom();
  if (from) void showUpdateDialog(from);
}

startTranslating();
void start();

// Funciona sin conexión. Cuando hay una versión nueva, un aviso permite aplicarla con un toque
// (no aparece durante un entrenamiento).
initUpdates();
// App Android (Google Play): al abrirla y al volver a ella, si Google Play tiene una versión nueva, sale su pantalla
// «Actualización disponible» (no durante un entrenamiento; como mucho una vez al día por versión, ver checkUpdate).
if (IS_ANDROID) {
  const miraPlay = (): void => {
    if (document.querySelector('.screen.workout')) return;
    void KasaNative.checkUpdate().catch(() => undefined);
  };
  setTimeout(miraPlay, 4000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(miraPlay, 1500); });
}
onUpdateReady(async () => {
  if (document.querySelector('.update-banner')) return;
  // una versión sin novedades nuevas no avisa: se pondrá sola la próxima vez que se abra la app
  if (!(await loadNews()).length) return;
  if (document.querySelector('.update-banner')) return;
  const banner = h('div', { class: 'update-banner', role: 'status' },
    h('span', {}, 'Nueva versión disponible'),
    h('button', { class: 'btn primary small', onclick: () => void showUpdateDialog() }, 'Ver novedades'),
    h('button', { class: 'icon-btn small', 'aria-label': 'Más tarde', onclick: () => banner.remove() }, '✕'));
  document.body.append(banner);
});
