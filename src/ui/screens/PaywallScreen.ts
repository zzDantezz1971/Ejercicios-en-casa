import { CAN_PAY, type PlanOffer } from '../../services/Access';
import { IS_IOS } from '../../platform/native';
import type { App, Screen } from '../App';
import { confirmDialog, h } from '../dom';
import { icon } from '../icons';

/* Hacerse prémium (app de Google Play): planes con su prueba gratis, recuperar una compra y canjear un código.
   Se abre al tocar un ejercicio de pago. En la web es solo una vista previa: no se puede pagar. */
export class PaywallScreen implements Screen {
  readonly el = h('main', { class: 'screen welcome paywall' });
  private offers: PlanOffer[] | null = null;
  private error = false;
  private busy = false;
  private showCode = false;

  constructor(private readonly app: App) {}

  enter(): void {
    this.render();
    void this.load();
  }

  private async load(): Promise<void> {
    try {
      this.offers = await this.app.access.offers();
      this.error = !this.offers.length;
    } catch {
      this.offers = [];
      this.error = true;
    }
    this.render();
  }

  private done(): void {
    // todo desbloqueado: se vuelve a empezar desde Inicio para que se vea
    // ya es prémium: temas de color de pago y aspecto completo del muñeco
    this.app.applySettings();
    this.app.openTab('inicio');
  }

  private async buy(o: PlanOffer): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    this.render();
    try {
      if (await this.app.access.buy(o)) return this.done();
    } catch {
      /* cancelada o sin conexión */
    }
    this.busy = false;
    this.render();
  }

  private async restore(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    this.render();
    const ok = await this.app.access.restore();
    this.busy = false;
    if (ok) return this.done();
    this.render();
    await confirmDialog('No hemos encontrado ninguna suscripción activa en esta cuenta de Google.', 'Vale', '');
  }

  private render(): void {
    const plans = this.offers;
    const trial = plans?.find((o) => o.trialDays > 0)?.trialDays ?? 0;
    const planCard = (o: PlanOffer) =>
      h('button', { class: 'card pw-plan' + (o.plan === 'anual' ? ' best' : ''), disabled: this.busy || !CAN_PAY, onclick: () => void this.buy(o) },
        h('div', { class: 'pw-plan-txt' },
          o.trialDays ? h('span', { class: 'pw-trial-tag' }, `${o.trialDays} días gratis`) : null,
          h('strong', {}, o.plan === 'anual' ? 'Anual' : 'Mensual'),
          h('span', { class: 'muted small' }, o.trialDays ? `${o.trialDays} días gratis y después ${o.price}` : o.plan === 'anual' ? 'Un pago al año, se renueva cada año' : 'Un pago al mes, se renueva cada mes')),
        h('span', { class: 'pw-price' }, o.price, h('small', {}, o.plan === 'anual' ? '/año' : '/mes')),
        o.plan === 'anual' ? h('span', { class: 'pw-badge' }, 'Ahorras 2 meses') : null);

    const codeInput = h('input', { class: 'text-input', type: 'text', autocomplete: 'off', autocapitalize: 'characters', placeholder: 'NOMBRE-XXXX-XXXX', 'aria-label': 'Código de acceso' });
    const codeMsg = h('p', { class: 'muted small', 'aria-live': 'polite' });
    const redeem = async () => {
      codeMsg.classList.remove('pw-err');
      codeMsg.textContent = 'Comprobando…';
      const r = await this.app.access.redeem(codeInput.value);
      if (r.ok) return this.done();
      codeMsg.textContent = {
        invalid: 'Este código no es válido.',
        full: 'Este código ya se está usando en dos móviles.',
        revoked: 'Este código ya no es válido.',
        offline: 'Sin conexión: para activar el código hace falta internet.',
        server: 'No se ha podido comprobar el código. Vuelve a intentarlo en un rato.',
        unready: 'Esta versión de la app no puede comprobar códigos.',
      }[r.reason];
      codeMsg.classList.add('pw-err');
    };

    this.el.replaceChildren(...[
      h('header', { class: 'bar' },
        h('button', { class: 'icon-btn', 'aria-label': 'Volver', onclick: () => this.app.back() }, icon('back')),
        h('span', { class: 'bar-title' }, 'Prémium')),
      h('div', { class: 'welcome-top pw-top' },
        h('img', { class: 'welcome-logo', src: `${import.meta.env.BASE_URL}icon-192.png`, alt: '' }),
        h('h1', {}, 'Organiza todo tu entrenamiento')),
      CAN_PAY ? null : h('p', { class: 'note pw-preview' }, icon('info'), 'Vista previa: en la versión web no se puede pagar. La suscripción solo funciona en la app de Google Play.'),
      trial && !this.error && plans ? h('p', { class: 'pw-pick' }, 'Toca un plan para empezar la prueba gratis') : null,
      h('section', { class: 'pw-plans' },
        ...(plans === null ? [h('p', { class: 'muted small' }, 'Cargando precios…')]
          : this.error ? [h('p', { class: 'muted small' }, IS_IOS ? 'No se han podido cargar los precios de la App Store. Comprueba la conexión y vuelve a intentarlo.' : 'No se han podido cargar los precios de Google Play. Comprueba la conexión y vuelve a intentarlo.')]
          : [...plans.filter((o) => o.plan === 'anual'), ...plans.filter((o) => o.plan !== 'anual')].map(planCard))),
      this.error ? null : h('ul', { class: 'pw-perks pw-pay' },
        ...['Un solo pago desbloquea toda la app', IS_IOS ? 'Cancela cuando quieras desde los Ajustes del iPhone' : 'Cancela cuando quieras desde Google Play'].map((t) => h('li', {}, icon('check'), t))),
      this.error ? h('button', { class: 'btn ghost block', onclick: () => { this.offers = null; this.error = false; this.render(); void this.load(); } }, 'Reintentar') : null,
      trial && !this.error ? h('section', { class: 'pw-trial', 'aria-label': `Pruébalo ${trial} días gratis` },
        h('h2', { class: 'pw-trial-title' }, `Empieza con ${trial} días gratis`),
        h('ol', { class: 'pw-steps' },
          h('li', {}, h('strong', {}, 'Hoy'), h('span', {}, 'Eliges un plan y empiezas la prueba: todo Prémium, sin pagar nada.')),
          h('li', {}, h('strong', {}, `Día ${trial}`), h('span', {}, 'Si no lo has cancelado, empieza el plan que elijas.')),
          h('li', {}, h('strong', {}, 'Si lo cancelas antes'), h('span', {}, IS_IOS ? 'No pagas nada. Se cancela en los Ajustes del iPhone, en dos toques.' : 'No pagas nada. Se cancela en Google Play, en dos toques.')))) : null,
      h('h2', { 'data-h': '3', class: 'block-title pw-perks-title' }, 'Qué incluye Prémium'),
      h('ul', { class: 'pw-perks' },
        ...['Todas las tablas que quieras', 'Tablas hechas a tu medida según tu objetivo, zona y tiempo, o listas para usar', 'Plan de la semana: una tabla para cada día que entrenas', 'Todo tu historial y tus récords, siempre', 'Resumen de cada semana y de cada mes', 'Objetivo de peso: mira cuánto te falta para llegar', 'Personaliza el muñeco y elige entre siete temas de color', 'Copia de seguridad de tus tablas e historial'].map((t) =>
          h('li', {}, icon('check'), t)),
        h('li', {}, icon('check'), 'Y mucho más 😃')),
      h('p', { class: 'muted small pw-free' }, 'Ahora tienes la versión gratis: todos los ejercicios, una tabla y el historial de la semana en curso.'),
      // condiciones claras (Google y Apple lo exigen): quién cobra, renovación automática y cómo cancelar
      IS_IOS ? h('p', { class: 'muted small pw-legal' }, trial
        ? `Los primeros ${trial} días son gratis. Si no cancelas antes, Apple cobra el plan elegido a tu cuenta de Apple y lo renueva cada mes o cada año, salvo que lo canceles al menos 24 horas antes de que acabe el periodo. Si cancelas durante la prueba, no pagas nada. Se cancela en Ajustes › tu nombre › Suscripciones.`
        : 'Apple cobra el plan elegido a tu cuenta de Apple y lo renueva cada mes o cada año, salvo que lo canceles al menos 24 horas antes de que acabe el periodo. Se cancela en Ajustes › tu nombre › Suscripciones.')
      : h('p', { class: 'muted small pw-legal' }, trial
        ? `Los primeros ${trial} días son gratis. Si no cancelas antes, Google Play cobra el plan elegido con el método de pago de tu cuenta de Google y lo renueva cada mes o cada año hasta que lo canceles. Si cancelas durante la prueba, no pagas nada. Se cancela en Google Play › Pagos y suscripciones.`
        : 'Google Play cobra el plan elegido con el método de pago de tu cuenta de Google y lo renueva cada mes o cada año hasta que lo canceles. Se cancela en Google Play › Pagos y suscripciones.'),
      h('div', { class: 'pw-links' },
        h('button', { class: 'btn ghost small', disabled: this.busy || !CAN_PAY, onclick: () => void this.restore() }, 'Ya estoy suscrito'),
        // en iPhone, Apple no deja desbloquear con códigos propios (solo con sus códigos de oferta)
        IS_IOS ? null : h('button', { class: 'btn ghost small', onclick: () => { this.showCode = !this.showCode; this.render(); } }, 'Tengo un código')),
      // Apple pide enlaces a las condiciones de uso y a la privacidad junto a la suscripción
      IS_IOS ? h('p', { class: 'muted small pw-terms' },
        h('a', { href: 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/', target: '_blank', rel: 'noopener' }, 'Condiciones de uso'), ' · ',
        h('a', { href: 'https://zzdantezz1971.github.io/Ejercicios-en-casa/privacidad.html', target: '_blank', rel: 'noopener' }, 'Privacidad')) : null,
      this.showCode && !IS_IOS
        ? h('section', { class: 'card pw-code' },
          h('label', { class: 'small' }, 'Código de acceso'),
          h('div', { class: 'pw-code-row' }, codeInput, h('button', { class: 'btn primary', disabled: !CAN_PAY, onclick: () => void redeem() }, 'Validar')),
          codeMsg)
        : null,
    ].filter((x): x is HTMLElement => !!x));
    if (this.showCode) codeInput.focus();
  }
}
