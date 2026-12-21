import { Preferences } from '@capacitor/preferences';
import { INTRO_ELIGIBILITY_STATUS, NativePurchases, PURCHASE_TYPE, type Product } from '@capgo/native-purchases';
import { IS_IOS, IS_NATIVE } from '../platform/native';
import { KasaNative } from '../platform/kasaNative';
import { deviceHash, verifyToken } from './activationToken';

/* Acceso a la app de Google Play: suscripción (1,99 €/mes o 19,99 €/año, con 1 mes de prueba gratis en Google Play)
   o un código de acceso gratis. Sin suscripción ni código se usa la versión gratis: todos los ejercicios y una sola
   tabla (hecha con «Tabla vacía»), y el historial de la semana en curso. «Créala por mí», las tablas hechas,
   el plan de la semana, los resúmenes, el objetivo de peso, personalizar el muñeco, la copia de seguridad y algunos avisos son de Prémium. La versión web no se cobra; ahí se puede activar una vista previa
   de la versión gratis (solo en ese navegador) para ver cómo queda. */

const PREVIEW_KEY = 'vista-previa-gratis';

/** Producto de suscripción en Play Console y sus dos planes base. */
export const SUB_ID = 'premium';
export const PLANS = { mensual: 'mensual', anual: 'anual' } as const;
/** iPhone (App Store): cada plan es un producto propio, los dos en el mismo grupo de suscripciones. */
export const IOS_PRODUCTS = { mensual: 'cat.exercicisacasa.app.premium.mensual', anual: 'cat.exercicisacasa.app.premium.anual' } as const;
const IOS_IDS: readonly string[] = Object.values(IOS_PRODUCTS);
export type PlanId = keyof typeof PLANS;

/*
 * Códigos de acceso: se activan en el servidor de activaciones (Cloudflare, carpeta worker/), que deja usar cada
 * código en 2 móviles como mucho y devuelve una firma. La app guarda la firma y la comprueba sin conexión con la
 * clave pública (VITE_ACTIVATION_PUBKEY, la pone el workflow de Android). Desde la página de administración del
 * servidor se puede liberar un móvil o anular un código: la app lo ve al comprobarlo (cada pocos días, con conexión).
 */
const SERVER: string = import.meta.env.VITE_ACTIVATION_URL || 'https://kasafit-codis.exercicisacasa-app-088.workers.dev';
const PUBKEY: JsonWebKey | null = (() => {
  try { return JSON.parse(import.meta.env.VITE_ACTIVATION_PUBKEY ?? '') as JsonWebKey; } catch { return null; }
})();
/** Cada cuántos días se pregunta al servidor si el código sigue valiendo. */
const RECHECK_DAYS = 3;
const KEY = 'acceso';
const DEVICE_KEY = 'mobil';
/** Sin conexión con Google Play, se mantiene el acceso unos días desde la última comprobación buena. */
const OFFLINE_DAYS = 5;

interface Saved {
  /** Firma de la activación del código (del servidor). */
  token?: string;
  /** Última vez que el servidor dijo que el código sigue valiendo (ms). */
  checkedAt?: number;
  /** Código de una versión anterior (sin servidor): se activa en el servidor en cuanto hay conexión. */
  code?: string;
  subOkUntil?: number;
}

/** Resultado de canjear un código. */
export type RedeemResult =
  | { ok: true; name: string }
  | { ok: false; reason: 'invalid' | 'full' | 'revoked' | 'offline' | 'server' | 'unready' };

export interface PlanOffer {
  plan: PlanId;
  price: string;
  /** Días de prueba gratis de la oferta (0 si no tiene). */
  trialDays: number;
  offerToken?: string;
}

export type AccessKind = 'web' | 'code' | 'sub' | 'none';

/** En la web no se puede pagar ni canjear códigos (solo se ve la pantalla). */
export const CAN_PAY = IS_NATIVE;

export class Access {
  kind: AccessKind = IS_NATIVE ? 'none' : 'web';
  /** Nombre del código con el que se entra (si es por código). */
  codeName: string | null = null;
  private saved: Saved = {};

  /** Con suscripción o código (o en la web): todos los ejercicios. */
  get premium(): boolean {
    return this.kind !== 'none';
  }

  /** En la web: vista previa de la versión gratis (solo en este navegador). */
  get previewing(): boolean {
    return !IS_NATIVE && this.kind === 'none';
  }

  setPreview(on: boolean): void {
    if (IS_NATIVE) return;
    try {
      if (on) localStorage.setItem(PREVIEW_KEY, '1');
      else localStorage.removeItem(PREVIEW_KEY);
    } catch {
      /* sin almacenamiento: solo dura hasta recargar */
    }
    this.kind = on ? 'none' : 'web';
  }

  /** Al arrancar: código guardado o suscripción activa. */
  async init(): Promise<void> {
    if (!IS_NATIVE) {
      try {
        if (localStorage.getItem(PREVIEW_KEY) === '1') this.kind = 'none';
      } catch {
        /* sin almacenamiento */
      }
      return;
    }
    try {
      const { value } = await Preferences.get({ key: KEY });
      this.saved = value ? (JSON.parse(value) as Saved) : {};
    } catch {
      this.saved = {};
    }
    if (this.saved.token && PUBKEY) {
      const device = await this.device();
      const t = await verifyToken(PUBKEY, this.saved.token, device);
      if (t) {
        this.kind = 'code';
        this.codeName = t.n;
        // de vez en cuando (con conexión): ¿se ha anulado o se ha liberado este móvil?
        if (Date.now() - (this.saved.checkedAt ?? 0) > RECHECK_DAYS * 864e5) void this.recheck(t.n, device);
        return;
      }
    }
    if (this.saved.code) {
      // código canjeado con una versión anterior: sigue valiendo y se activa en el servidor (en este móvil)
      this.kind = 'code';
      this.codeName = this.saved.code.split('-')[0] || null;
      void this.migrate(this.saved.code);
      return;
    }
    await this.checkSubscription();
  }

  /** Mira en Google Play si hay una suscripción activa (incluida la prueba gratis). */
  async checkSubscription(): Promise<boolean> {
    try {
      const { purchases } = await NativePurchases.getPurchases({ productType: PURCHASE_TYPE.SUBS });
      const ok = IS_IOS
        ? purchases.some((p) => IOS_IDS.includes(p.productIdentifier) && p.isActive === true)
        : purchases.some((p) => p.productIdentifier === SUB_ID && String(p.purchaseState ?? '').toUpperCase() !== 'PENDING');
      if (ok) {
        this.kind = 'sub';
        await this.save({ ...this.saved, subOkUntil: Date.now() + OFFLINE_DAYS * 864e5 });
      } else {
        this.kind = this.codeName ? 'code' : 'none';
        if (this.saved.subOkUntil) await this.save({ ...this.saved, subOkUntil: undefined });
      }
      return ok;
    } catch {
      // sin conexión o Google Play no disponible: vale la última comprobación buena durante unos días
      const ok = (this.saved.subOkUntil ?? 0) > Date.now();
      if (ok) this.kind = 'sub';
      return ok;
    }
  }

  /** Precios y prueba gratis de los dos planes, tal como los da Google Play (en la web, de muestra). */
  async offers(): Promise<PlanOffer[]> {
    if (!IS_NATIVE) return [{ plan: 'anual', price: '19,99 €', trialDays: 30 }, { plan: 'mensual', price: '1,99 €', trialDays: 30 }];
    if (IS_IOS) {
      const { products } = await NativePurchases.getProducts({ productIdentifiers: [...IOS_IDS], productType: PURCHASE_TYPE.SUBS });
      const out: PlanOffer[] = [];
      for (const plan of ['anual', 'mensual'] as PlanId[]) {
        const p = products.find((x) => x.identifier === IOS_PRODUCTS[plan]);
        if (!p) continue;
        // Apple solo da la prueba gratis una vez por grupo: si esta cuenta ya la usó, el plan sin prueba
        const used = p.introEligibility === INTRO_ELIGIBILITY_STATUS.INTRO_ELIGIBILITY_STATUS_INELIGIBLE;
        out.push({ plan, price: p.priceString, trialDays: used ? 0 : trialDays(p) });
      }
      return out;
    }
    const { products } = await NativePurchases.getProducts({ productIdentifiers: [SUB_ID], productType: PURCHASE_TYPE.SUBS });
    const out: PlanOffer[] = [];
    for (const plan of Object.keys(PLANS) as PlanId[]) {
      const list = products.filter((p) => p.identifier === PLANS[plan]);
      if (!list.length) continue;
      // con la oferta de prueba gratis de Play Console (1 mes), si esta cuenta de Google todavía puede usarla
      // (Google solo la da una vez); si no, el plan base sin prueba
      const p = list.find((x) => trialDays(x) > 0) ?? list[0];
      out.push({ plan, price: p.priceString, trialDays: trialDays(p), offerToken: p.offerToken });
    }
    return out;
  }

  /** Abre la compra de Google Play. Devuelve true si queda suscrito. */
  async buy(offer: PlanOffer): Promise<boolean> {
    if (IS_IOS) {
      await NativePurchases.purchaseProduct({ productIdentifier: IOS_PRODUCTS[offer.plan], productType: PURCHASE_TYPE.SUBS });
      return this.checkSubscription();
    }
    await NativePurchases.purchaseProduct({
      productIdentifier: SUB_ID,
      productType: PURCHASE_TYPE.SUBS,
      planIdentifier: PLANS[offer.plan],
      ...(offer.offerToken ? { offerToken: offer.offerToken } : {}),
    });
    return this.checkSubscription();
  }

  /** Recupera una suscripción hecha antes (otro móvil o reinstalación). */
  async restore(): Promise<boolean> {
    try {
      await NativePurchases.restorePurchases();
    } catch {
      /* se comprueba igualmente */
    }
    return this.checkSubscription();
  }

  /** Canjea un código de acceso en el servidor (hace falta conexión). */
  async redeem(code: string): Promise<RedeemResult> {
    if (!PUBKEY || !code.trim()) return { ok: false, reason: PUBKEY ? 'invalid' : 'unready' };
    const device = await this.device();
    let res: Response;
    try {
      res = await fetch(`${SERVER}/activate`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code, device }) });
    } catch {
      return { ok: false, reason: 'offline' };
    }
    const data = (await res.json().catch(() => ({}))) as { token?: string; error?: string };
    if (res.ok && data.token) {
      const t = await verifyToken(PUBKEY, data.token, device);
      if (!t) return { ok: false, reason: 'server' };
      this.kind = 'code';
      this.codeName = t.n;
      await this.save({ ...this.saved, token: data.token, checkedAt: Date.now(), code: undefined });
      return { ok: true, name: t.n };
    }
    const reason = data.error === 'full' || data.error === 'revoked' || data.error === 'invalid' ? data.error : 'server';
    return { ok: false, reason };
  }

  /** Identificador cifrado de este móvil (con el de Android; si no lo hay, uno al azar guardado en la app). */
  private async device(): Promise<string> {
    let raw = '';
    try { raw = (await KasaNative.deviceId()).id; } catch { /* versión sin esta función */ }
    if (!raw) {
      try {
        raw = (await Preferences.get({ key: DEVICE_KEY })).value ?? '';
        if (!raw) {
          raw = crypto.randomUUID();
          await Preferences.set({ key: DEVICE_KEY, value: raw });
        }
      } catch {
        raw = 'sense-id';
      }
    }
    return deviceHash(raw);
  }

  /** ¿Sigue valiendo el código en este móvil? Si el servidor dice que no, se quita (sin conexión, no cambia nada). */
  private async recheck(name: string, device: string): Promise<void> {
    try {
      const res = await fetch(`${SERVER}/status`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, device }) });
      if (!res.ok) return;
      const { ok } = (await res.json()) as { ok?: boolean };
      if (ok) await this.save({ ...this.saved, checkedAt: Date.now() });
      else await this.dropCode();
    } catch {
      /* sin conexión: se vuelve a probar en el próximo arranque */
    }
  }

  /** Código de una versión anterior: se activa en el servidor. Si no se puede usar en este móvil, se quita. */
  private async migrate(code: string): Promise<void> {
    const r = await this.redeem(code);
    if (!r.ok && (r.reason === 'full' || r.reason === 'revoked' || r.reason === 'invalid')) await this.dropCode();
  }

  private async dropCode(): Promise<void> {
    this.codeName = null;
    if (this.kind === 'code') this.kind = 'none';
    await this.save({ ...this.saved, token: undefined, code: undefined, checkedAt: undefined });
    await this.checkSubscription();
  }

  /** Pantalla de Google Play para cambiar de plan o cancelar. */
  async manage(): Promise<void> {
    try {
      await NativePurchases.manageSubscriptions();
    } catch {
      window.open(IS_IOS ? 'https://apps.apple.com/account/subscriptions' : `https://play.google.com/store/account/subscriptions?sku=${SUB_ID}`, '_blank');
    }
  }

  private async save(s: Saved): Promise<void> {
    this.saved = s;
    try {
      await Preferences.set({ key: KEY, value: JSON.stringify(s) });
    } catch {
      /* sin almacenamiento: se vuelve a comprobar en el próximo arranque */
    }
  }
}

/** Días de prueba gratis de una oferta (fase introductoria a precio 0). */
function trialDays(p: Product): number {
  const d = p.introductoryPrice;
  if (!d || d.price > 0) return 0;
  const per = d.subscriptionPeriod;
  const unit = per?.unitString ?? (['day', 'week', 'month', 'year'][per?.unit ?? 0] as string);
  const mult = unit === 'week' ? 7 : unit === 'month' ? 30 : unit === 'year' ? 365 : 1;
  return (per?.numberOfUnits ?? 0) * mult * Math.max(1, d.numberOfPeriods || 1);
}
