import type { WorkoutSession } from '../domain/WorkoutSession';
import type { Step } from '../domain/WorkoutPlan';
import { SECTION_TITLES } from '../domain/types';
import { tr } from '../i18n';
import type { Haptics } from './Haptics';
import type { Sounds } from './Sounds';
import type { Voice } from './Voice';

type VoiceLang = 'es' | 'ca' | 'en' | 'gl' | 'eu';

/** Frases que dice la voz, en cada idioma. */
const VT: Record<VoiceLang, {
  prepare: string; round: string; set: string; reps: string; repsSide: string; half: string; rest: string; secDone: string; sw: string; done: string; doneEarly: string; time: string; min: string; min1: string; sec: string; sec1: string; hr: string; hr1: string; kcal: string; count: string[];
}> = {
  es: { reps: '{n} repeticiones', repsSide: '{n} por lado', set: 'Serie, vuelta {a} de {b}. ', prepare: '{s}. Prepárate. Primer ejercicio: {x}', round: 'Vuelta {a} de {b}. ', half: '. A mitad, cambio de lado', rest: 'Descanso. Siguiente: {x}',
    secDone: '{a} terminado. Toca la pantalla para seguir con {b}', sw: 'Cambio de lado', done: '¡Buen trabajo{n}! Entrenamiento terminado.', doneEarly: '¡Bien hecho{n}! Entrenamiento terminado.', time: 'Tiempo de ejercicio: {t}.', min: '{m} minutos', min1: 'un minuto', sec: '{m} segundos', sec1: 'un segundo', hr: '{m} horas', hr1: 'una hora', kcal: ' Se han quemado {k} calorías aproximadamente.',  count: ['', 'uno', 'dos', 'tres'] },
  ca: { reps: '{n} repeticions', repsSide: '{n} per costat', set: 'Sèrie, volta {a} de {b}. ', prepare: '{s}. Prepara’t. Primer exercici: {x}', round: 'Volta {a} de {b}. ', half: '. A la meitat, canvi de costat', rest: 'Descans. Següent: {x}',
    secDone: '{a}: fet. Toca la pantalla per continuar amb {b}', sw: 'Canvi de costat', done: 'Bona feina{n}! Entrenament acabat.', doneEarly: 'Ben fet{n}! Entrenament acabat.', time: 'Temps d’exercici: {t}.', min: '{m} minuts', min1: 'un minut', sec: '{m} segons', sec1: 'un segon', hr: '{m} hores', hr1: 'una hora', kcal: ' S’han cremat aproximadament {k} calories.',  count: ['', 'un', 'dos', 'tres'] },
  en: { reps: '{n} reps', repsSide: '{n} each side', set: 'Set, round {a} of {b}. ', prepare: '{s}. Get ready. First exercise: {x}', round: 'Round {a} of {b}. ', half: '. Switch sides halfway', rest: 'Rest. Next up: {x}',
    secDone: '{a} done. Tap the screen to continue with {b}', sw: 'Switch sides', done: 'Great job{n}! Workout complete.', doneEarly: 'Well done{n}! Workout complete.', time: 'Exercise time: {t}.', min: '{m} minutes', min1: 'one minute', sec: '{m} seconds', sec1: 'one second', hr: '{m} hours', hr1: 'one hour', kcal: ' About {k} calories burned.',  count: ['', 'one', 'two', 'three'] },
  gl: { reps: '{n} repeticións', repsSide: '{n} por lado', set: 'Serie, volta {a} de {b}. ', prepare: '{s}. Prepárate. Primeiro exercicio: {x}', round: 'Volta {a} de {b}. ', half: '. Á metade, cambio de lado', rest: 'Descanso. Seguinte: {x}',
    secDone: '{a} rematado. Toca a pantalla para continuar con {b}', sw: 'Cambio de lado', done: 'Bo traballo{n}! Adestramento rematado.', doneEarly: 'Ben feito{n}! Adestramento rematado.', time: 'Tempo de exercicio: {t}.', min: '{m} minutos', min1: 'un minuto', sec: '{m} segundos', sec1: 'un segundo', hr: '{m} horas', hr1: 'unha hora', kcal: ' Queimáronse arredor de {k} calorías.', count: ['', 'un', 'dous', 'tres'] },
  eu: { reps: '{n} errepikapen', repsSide: '{n} alde bakoitzeko', set: 'Seriea, {a}. itzulia, guztira {b}. ', prepare: '{s}. Prest egon. Lehen ariketa: {x}', round: '{a}. itzulia, guztira {b}. ', half: '. Erdian, aldatu aldea', rest: 'Atsedena. Hurrengoa: {x}',
    secDone: '{a}: eginda. Ukitu pantaila jarraitzeko. Hurrengoa: {b}', sw: 'Aldatu aldea', done: 'Lan bikaina{n}! Entrenamendua amaitu da.', doneEarly: 'Ondo egina{n}! Entrenamendua amaitu da.', time: 'Ariketa denbora: {t}.', min: '{m} minutu', min1: 'minutu bat', sec: '{m} segundo', sec1: 'segundo bat', hr: '{m} ordu', hr1: 'ordu bat', kcal: ' Gutxi gorabehera {k} kaloria erre dira.', count: ['', 'bat', 'bi', 'hiru'] },
};

function fill(t: string, v: Record<string, string | number>): string {
  return t.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''));
}

/** Frase final: «¡Buen trabajo, David! Entrenamiento terminado. Tiempo de ejercicio: 24 minutos 12 segundos. Se han quemado 69 calorías aproximadamente.» */
export function finishPhrase(lang: VoiceLang, o: { name?: string; completed: boolean; seconds: number; kcal?: number | null }): string {
  const t = VT[lang];
  // tiempo exacto: horas, minutos y segundos (sin las partes que valen cero)
  const total = Math.max(1, Math.round(o.seconds));
  const unit = (n: number, one: string, many: string) => (n === 1 ? one : fill(many, { m: n }));
  const parts = [
    Math.floor(total / 3600) ? unit(Math.floor(total / 3600), t.hr1, t.hr) : '',
    Math.floor(total / 60) % 60 ? unit(Math.floor(total / 60) % 60, t.min1, t.min) : '',
    total % 60 ? unit(total % 60, t.sec1, t.sec) : '',
  ].filter(Boolean);
  const kcal = o.kcal ? fill(t.kcal, { k: o.kcal }) : '';
  return `${fill(o.completed ? t.done : t.doneEarly, { n: o.name ? `, ${o.name}` : '' })} ${fill(t.time, { t: parts.join(' ') })}${kcal}`;
}

/** Une la sesión con los pitidos y la voz: decide qué se dice y cuándo suena cada aviso. */
export class Coach {
  private off: Array<() => void> = [];

  constructor(session: WorkoutSession, sounds: Sounds, voice: Voice, haptics?: Haptics, opts: { countdown?: boolean; name?: string } = {}) {
    const L = (): VoiceLang => voice.lang;
    const T = () => VT[L()];
    // con un motor de voz lento (AhoTTS, gallego y euskera), las frases de este entrenamiento se preparan ya, en segundo plano
    const t = T();
    voice.precache([
      ...(opts.countdown ? [1, 2, 3].map((n) => ({ text: t.count[n], queue: true })) : []),
      { text: t.sw },
      ...session.plan.steps.map((st) => ({ text: stepPhrase(st, L()) })),
    ]);
    this.off.push(
      session.on('cue', (cue) => {
        switch (cue.type) {
          case 'count':
            sounds.count();
            if (opts.countdown && cue.n >= 1 && cue.n <= 3) voice.say(T().count[cue.n], true);
            break;
          case 'go':
            sounds.start();
            haptics?.start();
            break;
          case 'start':
            sounds.start();
            haptics?.start();
            break;
          case 'end':
            sounds.end();
            haptics?.end();
            break;
          case 'switch':
            sounds.switchSide();
            haptics?.switchSide();
            voice.say(T().sw);
            break;
        }
      }),
      session.on('step', ({ step }) => {
        const p = stepPhrase(step, L());
        if (p) voice.say(p);
      }),
      session.on('finished', (s) => {
        // la frase final (con minutos y calorías) la dice la pantalla de resumen: ver finishPhrase
        if (s.completed) {
          sounds.finish();
          haptics?.finish();
        }
      }),
    );
  }

  dispose(): void {
    this.off.forEach((f) => f());
    this.off = [];
  }
}

/** Lo que dice la voz al empezar cada paso del entrenamiento ('' si no dice nada). */
export function stepPhrase(step: Step, lang: VoiceLang): string {
  const T = VT[lang];
  // en la voz, los nombres de los apartados van en su idioma (si la voz cae al castellano, en castellano)
  const sec = (s: keyof typeof SECTION_TITLES) => (lang === 'es' ? SECTION_TITLES[s] : tr(SECTION_TITLES[s]));
  switch (step.kind) {
    case 'countdown':
      return fill(T.prepare, { s: sec(step.section), x: step.next.name });
    case 'exercise':
      return `${step.rounds > 1 && step.position === 1 && (step.set ?? 1) === 1 ? fill(T.round, { a: step.round, b: step.rounds }) : ''}${step.sets && step.setStart ? fill(T.set, { a: step.set ?? 1, b: step.sets }) : ''}${step.exercise.name}${step.weight ? `, ${speakKg(step.weight, lang)}` : ''}. ${step.reps ? fill(step.exercise.oneSided ? T.repsSide : T.reps, { n: step.reps }) : speakSeconds(step.seconds, lang)}${step.switchAt !== undefined ? T.half : ''}`;
    case 'rest':
      return fill(T.rest, { x: step.next.name });
    case 'sectionBreak':
      return fill(T.secDone, { a: sec(step.finished), b: sec(step.next) });
    default:
      return '';
  }
}

/** Frases fijas de la voz (cuenta atrás y cambio de lado), para tenerlas preparadas desde que se abre la app. */
export function fixedPhrases(lang: VoiceLang): Array<{ text: string; queue?: boolean }> {
  const t = VT[lang];
  return [...[1, 2, 3].map((n) => ({ text: t.count[n], queue: true })), { text: t.sw }];
}

/** 8 -> "8 kilos"; 7.5 -> "7 kilos y medio" (en el idioma de la voz). */
export function speakKg(w: number, lang: VoiceLang = 'es'): string {
  const whole = Math.floor(w);
  const half = w - whole >= 0.5;
  const W = {
    es: { half0: 'medio kilo', one: 'un kilo', many: (n: number) => `${n} kilos`, andHalf: (b: string) => `${b} y medio` },
    ca: { half0: 'mig quilo', one: 'un quilo', many: (n: number) => `${n} quilos`, andHalf: (b: string) => `${b} i mig` },
    en: { half0: 'half a kilo', one: 'one kilo', many: (n: number) => `${n} kilos`, andHalf: (_b: string) => `${whole} and a half kilos` },
    gl: { half0: 'medio quilo', one: 'un quilo', many: (n: number) => `${n} quilos`, andHalf: (b: string) => `${b} e medio` },
    eu: { half0: 'kilo erdi', one: 'kilo bat', many: (n: number) => `${n} kilo`, andHalf: (_b: string) => `${whole} kilo eta erdi` },
  }[lang];
  if (whole === 0) return W.half0;
  const base = whole === 1 ? W.one : W.many(whole);
  return half ? W.andHalf(base) : base;
}

function speakSeconds(s: number, lang: VoiceLang = 'es'): string {
  const W = {
    es: { sec: 'segundos', min1: 'un minuto', mins: 'minutos', and: 'y' },
    ca: { sec: 'segons', min1: 'un minut', mins: 'minuts', and: 'i' },
    en: { sec: 'seconds', min1: 'one minute', mins: 'minutes', and: 'and' },
    gl: { sec: 'segundos', min1: 'un minuto', mins: 'minutos', and: 'e' },
    eu: { sec: 'segundo', min1: 'minutu bat', mins: 'minutu', and: 'eta' },
  }[lang];
  if (s < 60) return `${s} ${W.sec}`;
  const m = Math.floor(s / 60);
  const r = s % 60;
  const min = m === 1 ? W.min1 : `${m} ${W.mins}`;
  return r ? `${min} ${W.and} ${r} ${W.sec}` : min;
}
