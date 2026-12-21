import { Capacitor } from '@capacitor/core';

/** true dentro de la app Android (Capacitor); false en el navegador. */
export const IS_NATIVE: boolean = Capacitor.isNativePlatform();

/** App de iPhone (App Store). */
export const IS_IOS: boolean = Capacitor.getPlatform() === 'ios';

/** App Android (Google Play): lo que solo existe allí (Health Connect, motores de voz, apps de música…). */
export const IS_ANDROID: boolean = Capacitor.getPlatform() === 'android';
