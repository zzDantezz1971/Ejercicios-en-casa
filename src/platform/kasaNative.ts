import { registerPlugin } from '@capacitor/core';

/** Funciones propias de la app Android (android/.../KasaNativePlugin.java). En la web no existen. */
export interface KasaNative {
  /** Pide a Android el foco de audio transitorio: con pause, la música de otras apps se para un momento;
   *  si no, solo baja. */
  duck(o?: { pause?: boolean }): Promise<void>;
  /** Dice la frase con el motor de voz del móvil, pero más fuerte (amplificada). Se cumple al acabar de hablar. */
  speakLoud(o: { text: string; lang: string; rate: number; voice?: string; queue?: boolean; engine?: string; loud?: boolean }): Promise<void>;
  /** Pregunta a cada motor de voz instalado si tiene el idioma (sin cambiar el del móvil). */
  voiceStatus(o: { lang: string }): Promise<{ default: string; engines: EngineStatus[] }>;
  /** Arranca ya un motor de voz (AhoTTS...) para que la primera frase no espere a que cargue. */
  warmVoice(o: { engine?: string }): Promise<void>;
  /** Prepara y guarda frases con un motor de voz (AhoTTS), en segundo plano, para que luego suenen al instante. */
  precache(o: { engine: string; lang: string; voice?: string; items: Array<{ text: string; rate: number }> }): Promise<void>;
  /** Google Play: si hay una versión más nueva, enseña su pantalla «Actualización disponible» (como mucho una vez al día
   *  por versión). Fuera de Google Play no hace nada. */
  checkUpdate(): Promise<{ available?: boolean; shown?: boolean; version?: number }>;
  /** Corta la voz amplificada (y lo que tuviera en cola). */
  stopLoud(): Promise<void>;
  /** Devuelve el foco: la música vuelve a su volumen. */
  release(): Promise<void>;
  /** Color de fondo de las barras del sistema y si sus iconos van oscuros (tema claro). */
  setBars(o: { light: boolean; color: string }): Promise<void>;
  /** ¿Está Spotify instalado? */
  musicApp(): Promise<{ spotify: boolean }>;
  /** Cierra la app de verdad: la quita también de las apps recientes. */
  closeApp(): Promise<void>;
  /** Abre Spotify o, si no está, la app de música del móvil. */
  openMusic(): Promise<{ opened: boolean }>;
  /** Apps de música instaladas (paquete, nombre e icono en PNG). */
  musicApps(): Promise<{ apps: Array<{ package: string; label: string; icon?: string }> }>;
  /** Abre una app concreta por su paquete. */
  openApp(o: { package: string }): Promise<{ opened: boolean }>;
  /** Abre la pantalla del móvil para instalar voces (o los ajustes de texto a voz). Con pkg, la de ese motor de voz:
   *  su ficha de Google Play si no está instalado; si ya lo está, su pantalla para descargar voces. */
  openVoiceInstall(o?: { store?: string; pkg?: string }): Promise<{ opened: boolean; installed?: boolean }>;
  /** Identificador del móvil (ANDROID_ID), para los códigos de acceso. La app lo cifra antes de enviarlo. */
  deviceId(): Promise<{ id: string }>;
}

/** Lo que contesta un motor de voz sobre un idioma (ver KasaNativePlugin.voiceStatus). */
export interface EngineStatus {
  engine: string;
  label: string;
  isDefault: boolean;
  /** isLanguageAvailable de Android: 0, 1 o 2 = lo tiene; -1 = faltan los datos; -2 = no; -9 = no ha contestado. */
  avail: number;
  /** Idioma con que hay que pedírselo («gl-ES», «gl»…). */
  locale?: string;
  voices?: Array<{ name: string; lang: string; installed: boolean; network: boolean }>;
}

export const KasaNative = registerPlugin<KasaNative>('KasaNative');
