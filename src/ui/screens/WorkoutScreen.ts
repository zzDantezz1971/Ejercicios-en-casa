import type { Step, WorkoutPlan } from '../../domain/WorkoutPlan';
import { IS_NATIVE } from '../../platform/native';
import { KasaNative } from '../../platform/kasaNative';
import { WorkoutSession, type SessionSummary, MIN_HISTORY_SEC } from '../../domain/WorkoutSession';
import { SECTION_TITLES, summarizeHeart, type ExerciseDef, type HistoryEntry, type SavedRoutine, type SectionId } from '../../domain/types';
import { caloriesOf } from '../../domain/calories';
import { FigureView } from '../../figure/FigureView';
import { Coach } from '../../services/Coach';
import type { App, Screen } from '../App';
import { confirmDialog, h, kg, mmss, plural, humanDuration } from '../dom';
import { icon, SECTION_STYLE } from '../icons';
import { SummaryScreen } from './SummaryScreen';

const NS = 'http://www.w3.org/2000/svg';
const RING_R = 52;
const RING_LEN = 2 * Math.PI * RING_R;

/** Pantalla del entrenamiento en marcha. */
export class WorkoutScreen implements Screen {
  readonly el = h('main', { class: 'screen workout' });
  private session: WorkoutSession;
  private coach: Coach;
  private view: FigureView | null = null;
  private shownExercise: string | null = null;
  private timer = 0;
  private started = false;
  private dotsFor: SectionId | 'free' | null = null;
  private fadeTimer = 0;
  private pulsedAt = 0;
  /** Se está mostrando la cuenta atrás del cambio de lado. */
  private switchingShown = false;

  private ui = {
    secChip: h('span', { class: 'w-sec-chip' }),
    /** Vueltas del bloque («x2», «x3»), al lado del nombre del bloque. */
    rounds: h('span', { class: 'w-rounds', hidden: true }),
    position: h('span', { class: 'w-position' }),
    dots: h('div', { class: 'w-dots' }),
    canvas: h('canvas', { class: 'stage-canvas' }),
    phase: h('span', { class: 'w-phase' }),
    name: h('h2', { class: 'w-name' }),
    side: h('span', { class: 'w-side' }),
    next: h('p', { class: 'w-next' }),
    time: document.createElementNS(NS, 'text'),
    /** Debajo del número del anillo: «reps» o «por lado» en los ejercicios por repeticiones. */
    ringSub: document.createElementNS(NS, 'text'),
    ringFg: document.createElementNS(NS, 'circle'),
    pause: h('button', { class: 'ctrl main', 'aria-label': 'Pausar' }),
    breakPanel: h('div', { class: 'w-break', hidden: true }),
    hr: h('button', { class: 'hr-chip', type: 'button' }),
  };
  /** Pulso cada 5 s mientras el entrenamiento está en marcha. */
  private hrSamples: number[] = [];
  /** Segundo de cada muestra desde el inicio (reloj real). */
  private hrTimes: number[] = [];
  private hrLast = 0;
  /** Inicio del entrenamiento (reloj real) y cuándo empezó cada bloque. */
  private startMs = 0;
  private blocks: Array<{ section: SectionId; at: number }> = [];
  private hrOff: (() => void) | null = null;

  /** Abre Spotify (o la app de música del móvil). El entrenamiento se pausa para que no avance mientras se elige
   *  la música; al volver, se reanuda con el botón de siempre. En la web, abre Spotify en otra pestaña. */
  private async openMusic(): Promise<void> {
    this.app.haptics.tap();
    if (this.session.status === 'running') this.session.pause();
    if (IS_NATIVE) {
      // la app de música elegida en «¿Quieres música?»; si no hay (o no se abre), Spotify o la del sistema
      const pkg = this.app.store.settings.musicApp;
      if (pkg && (await KasaNative.openApp({ package: pkg }).catch(() => ({ opened: false }))).opened) return;
      const { opened } = await KasaNative.openMusic().catch(() => ({ opened: false }));
      if (opened) return;
    }
    window.open('https://open.spotify.com/', '_blank', 'noopener');
  }

  constructor(private readonly app: App, plan: WorkoutPlan, private readonly table: SavedRoutine) {
    this.session = new WorkoutSession(plan);
    this.coach = new Coach(this.session, app.sounds, app.voice, app.haptics, { countdown: app.store.settings.voiceCount, name: app.store.settings.profile.name });
    const u = this.ui;
    u.pause.addEventListener('click', () => {
      app.haptics.tap();
      // por repeticiones, el botón grande es «Hecho» (cambio de lado o siguiente ejercicio)
      if (this.session.waitingReps) this.session.repDone();
      else this.session.togglePause();
    });
    this.el.append(
      h('header', { class: 'w-top' },
        h('button', { class: 'icon-btn', 'aria-label': 'Terminar', onclick: () => void this.askStop() }, icon('close')),
        h('div', { class: 'w-where' }, h('div', { class: 'w-where-row' }, u.secChip, u.rounds), u.position),
        h('button', { class: 'icon-btn music-btn', 'aria-label': 'Abrir la música', onclick: () => void this.openMusic() }, icon('music'))),
      u.dots,
      h('div', { class: 'stage' }, u.canvas, u.phase, app.heart.available ? u.hr : null),
      h('section', { class: 'w-info' },
        this.ring(),
        h('div', { class: 'w-text' }, u.name, u.side, u.next)),
      h('nav', { class: 'w-controls' },
        h('button', { class: 'ctrl', 'aria-label': 'Anterior', onclick: () => { app.haptics.tap(); this.session.previous(); } }, icon('prev'), h('span', {}, 'Anterior')),
        u.pause,
        h('button', { class: 'ctrl', 'aria-label': 'Saltar', onclick: () => { app.haptics.tap(); this.session.next(); } }, icon('next'), h('span', {}, 'Saltar'))),
      u.breakPanel,
    );
    u.breakPanel.addEventListener('click', () => {
      app.haptics.tap();
      this.session.continue();
    });

    this.session.on('step', ({ step }) => this.onStep(step));
    this.session.on('tick', (t) => this.onTick(t.remaining, t.elapsed, t.duration, t.step, t.switching, t.announcing));
    this.session.on('status', (s) => this.onStatus(s));
    this.session.on('cue', (c) => {
      const step = this.session.current;
      if (c.type === 'switch' && step?.kind === 'exercise') {
        this.setSide(2);
        this.showFigure(step.exercise, 2);
        if (step.reps) this.onStatus(this.session.status);
      }
    });
    this.session.on('finished', (s) => this.onFinished(s));
    this.onStatus('running');
    u.hr.addEventListener('click', () => void this.connectHeart());
    this.hrOff = app.heart.onChange(() => this.paintHeart());
    this.paintHeart();
  }

  /** Anillo de progreso con el tiempo en el centro. */
  private ring(): SVGSVGElement {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 128 128');
    svg.setAttribute('class', 'w-ring');
    const bg = document.createElementNS(NS, 'circle');
    for (const [k, v] of Object.entries({ cx: '64', cy: '64', r: String(RING_R), class: 'ring-bg' })) bg.setAttribute(k, v);
    const fg = this.ui.ringFg;
    for (const [k, v] of Object.entries({ cx: '64', cy: '64', r: String(RING_R), class: 'ring-fg', 'stroke-dasharray': String(RING_LEN), 'stroke-dashoffset': String(RING_LEN), transform: 'rotate(-90 64 64)' })) fg.setAttribute(k, v);
    const t = this.ui.time;
    for (const [k, v] of Object.entries({ x: '64', y: '64', class: 'ring-time', 'text-anchor': 'middle', 'dominant-baseline': 'central' })) t.setAttribute(k, v);
    const sub = this.ui.ringSub;
    for (const [k, v] of Object.entries({ x: '64', y: '90', class: 'ring-sub', 'text-anchor': 'middle', 'dominant-baseline': 'central' })) sub.setAttribute(k, v);
    svg.append(bg, fg, t, sub);
    return svg;
  }

  enter(): void {
    void this.app.awake.enable();
    this.view ??= new FigureView(this.ui.canvas, firstExercise(this.session.plan.steps));
    this.view.start();
    if (!this.started) {
      this.started = true;
      this.session.start();
    }
    this.timer = window.setInterval(() => {
      this.session.tick();
      this.sampleHeart();
    }, 100);
  }

  leave(): void {
    window.clearInterval(this.timer);
    this.view?.stop();
    void this.app.awake.disable();
  }

  dispose(): void {
    this.hrOff?.();
    this.coach.dispose();
    this.app.voice.stop();
    this.view?.dispose();
    this.view = null;
  }

  /** Saliendo sin haber acabado ningún ejercicio (no se guarda nada ni hay resumen). */
  private leaving = false;

  async onBack(): Promise<boolean> {
    if (this.session.status === 'finished') return false;
    await this.askStop(false);
    // si se ha salido sin guardar, que atrás siga y vuelva a la pantalla anterior
    return !this.leaving;
  }

  /**
   * Terminar antes de tiempo. Con 5 min o más de entrenamiento se guarda en el historial; con menos, se avisa de que
   * no se guardará (hacen falta 5 min, o acabar la tabla entera) y, si se termina igualmente, se vuelve atrás sin resumen.
   */
  private async askStop(goBack = true): Promise<void> {
    if (this.session.status === 'finished') return;
    const wasRunning = this.session.status === 'running';
    this.session.pause();
    const enough = this.session.activeSeconds >= MIN_HISTORY_SEC;
    const ok = enough
      ? await confirmDialog('¿Terminar el entrenamiento? Se guardará en el historial lo que hayas hecho.', 'Terminar', 'Seguir')
      : await confirmDialog(`Aún no llevas 5 min de entrenamiento (llevas ${humanDuration(this.session.activeSeconds)}). Para que se guarde en el historial, hay que entrenar como mínimo 5 min o acabar la tabla entera. ¿Terminar sin guardar?`, 'Terminar sin guardar', 'Seguir');
    if (!ok) { if (wasRunning) this.session.resume(); return; }
    if (!enough) {
      this.leaving = true;
      this.session.stop();
      if (goBack) this.app.back();
      return;
    }
    this.session.stop();
  }

  /** Muestra el ejercicio; en los que van por lados, solo el lado que toca. */
  private showFigure(ex: ExerciseDef, side: 1 | 2 = 1): void {
    const s = ex.oneSided ? side : undefined;
    const key = `${ex.id}:${s ?? ''}`;
    if (this.shownExercise === key) return;
    const first = this.shownExercise === null;
    this.shownExercise = key;
    if (first || !this.view) {
      this.view?.setExercise(ex, s);
      return;
    }
    // fundido: el maniquí se desvanece, cambia de ejercicio y vuelve a aparecer
    const c = this.ui.canvas;
    c.classList.add('fading');
    window.clearTimeout(this.fadeTimer);
    this.fadeTimer = window.setTimeout(() => {
      this.view?.setExercise(ex, s);
      c.classList.remove('fading');
    }, 180);
  }

  private setSide(side: 0 | 1 | 2): void {
    const u = this.ui.side;
    u.replaceChildren();
    if (side) u.append(icon('sides'), `Lado ${side} de 2`);
  }

  private setSection(section: SectionId): void {
    const st = SECTION_STYLE[section];
    this.el.style.setProperty('--sec', st.color);
    this.ui.secChip.replaceChildren(icon(st.icon), SECTION_TITLES[section]);
    // si el bloque se repite, «x2», «x3»… al lado de su nombre
    // tabla libre: las vueltas de la serie del ejercicio actual (o del siguiente)
    const first = this.session.plan.free
      ? this.session.plan.steps.slice(this.session.currentIndex).find((x) => x.kind === 'exercise')
      : this.session.plan.steps.find((x) => x.kind === 'exercise' && x.section === section);
    const R = first && first.kind === 'exercise' ? first.rounds : 1;
    this.ui.rounds.textContent = `x${R}`;
    this.ui.rounds.hidden = R <= 1;
    this.ui.rounds.setAttribute('aria-label', plural(R, 'vuelta', 'vueltas'));
  }

  /** Un punto por ejercicio del apartado: hechos, actual y pendientes. */
  private renderDots(section: SectionId, currentIndex: number): void {
    const steps = this.session.plan.steps;
    // tabla libre: un punto por cada ejercicio de toda la tabla
    const free = this.session.plan.free;
    const idx = steps.map((s, i) => ({ s, i })).filter(({ s }) => s.kind === 'exercise' && (free || s.section === section));
    const key = free ? 'free' : section;
    if (this.dotsFor !== key || this.ui.dots.childElementCount !== idx.length) {
      this.dotsFor = key;
      this.ui.dots.replaceChildren(...idx.map(() => h('span', { class: 'dot' })));
    }
    idx.forEach(({ i }, k) => {
      const d = this.ui.dots.children[k] as HTMLElement;
      d.className = 'dot' + (i < currentIndex ? ' done' : i === currentIndex ? ' now' : '');
    });
  }

  private onStep(step: Step): void {
    // el inicio y cada cambio de bloque (para la gráfica del pulso; en la tabla libre no hay bloques)
    if (!this.startMs) this.startMs = Date.now();
    if (!this.session.plan.free && step.kind !== 'sectionBreak' && this.blocks[this.blocks.length - 1]?.section !== step.section) {
      this.blocks.push({ section: step.section, at: Math.round((Date.now() - this.startMs) / 1000) });
    }
    const u = this.ui;
    u.breakPanel.hidden = step.kind !== 'sectionBreak';
    this.el.dataset.phase = step.kind;
    this.setSide(0);
    if (this.switchingShown) {
      this.switchingShown = false;
      this.el.classList.remove('switching', 'announcing');
      this.view?.freeze(false);
    }
    const index = this.session.currentIndex;
    // ejercicio por repeticiones: sin cuenta atrás, con «Hecho»
    const reps = step.kind === 'exercise' && !!step.reps;
    this.el.classList.toggle('reps', reps);
    this.ui.ringSub.textContent = reps && step.kind === 'exercise' ? (step.exercise.oneSided ? 'por lado' : 'reps') : '';
    // el número un poco más arriba, para que quepa «reps» debajo
    this.ui.time.setAttribute('y', reps ? '58' : '64');
    this.onStatus(this.session.status);
    switch (step.kind) {
      case 'countdown':
        this.setSection(step.section);
        this.renderDots(step.section, index);
        u.position.textContent = 'Prepárate';
        u.phase.replaceChildren(icon('hourglass'), 'Prepárate');
        u.name.textContent = step.next.name;
        u.next.textContent = 'Primer ejercicio del bloque';
        this.showFigure(step.next);
        this.view?.setMood('happy');
        break;
      case 'exercise':
        this.setSection(step.section);
        this.renderDots(step.section, index);
        u.position.textContent = `Ejercicio ${step.position} de ${step.totalInSection}` + (step.rounds > 1 ? ` · Vuelta ${step.round} de ${step.rounds}` : '') + (step.sets ? ` · Serie ${step.set} de ${step.sets}` : '');
        u.phase.replaceChildren();
        u.name.replaceChildren(step.exercise.name, step.weight ? h('span', { class: 'w-weight' }, icon('dumbbell'), kg(step.weight)) : '');
        if (step.switchAt !== undefined || (step.reps && step.exercise.oneSided)) this.setSide(1);
        u.next.textContent = nextText(this.session.plan.steps, index);
        this.showFigure(step.exercise, 1);
        this.view?.setMood(step.section === 'pesas' || step.section === 'abdominales' ? 'effort' : 'neutral');
        this.view?.restart();
        break;
      case 'rest':
        this.renderDots(step.section, index);
        u.position.textContent = 'Descanso';
        u.phase.replaceChildren(icon('rest'), 'Descanso');
        u.name.textContent = step.next.name;
        u.next.textContent = 'Prepárate para el siguiente';
        this.showFigure(step.next);
        this.view?.setMood('relaxed');
        break;
      case 'sectionBreak': {
        const done = SECTION_STYLE[step.finished], next = SECTION_STYLE[step.next];
        const count = this.session.plan.steps.filter((s) => s.kind === 'exercise' && s.section === step.next).length;
        const nextCard = h('div', { class: 'w-break-next' },
          h('span', { class: 'sec-icon big' }, icon(next.icon)),
          h('div', {}, h('span', { class: 'muted small' }, 'Siguiente bloque'), h('strong', {}, SECTION_TITLES[step.next]), h('span', { class: 'muted small' }, plural(count, 'ejercicio', 'ejercicios'))));
        nextCard.style.setProperty('--sec', next.color);
        const badge = h('span', { class: 'w-break-badge' }, icon('check'));
        badge.style.setProperty('--sec', done.color);
        u.breakPanel.replaceChildren(
          h('div', { class: 'w-break-inner' },
            badge,
            h('p', { class: 'w-break-done' }, `${SECTION_TITLES[step.finished]} completado`),
            nextCard,
            h('p', { class: 'w-break-tap' }, 'Toca la pantalla para continuar')),
        );
        break;
      }
    }
  }

  private onTick(remaining: number, elapsed: number, duration: number, step: Step, switching?: number, announcing = false): void {
    // por repeticiones: en el anillo, las repeticiones; arriba, lo que se lleva (cronómetro)
    if (step.kind === 'exercise' && step.reps) {
      this.ui.time.textContent = String(step.reps);
      this.ui.ringFg.setAttribute('stroke-dashoffset', '0');
      this.ui.phase.replaceChildren(icon('clock'), mmss(Math.floor(elapsed)));
      this.el.classList.remove('last3');
      return;
    }
    // cambio de lado: el tiempo está parado; primero se anuncia y luego el anillo muestra la cuenta atrás de 3 s
    const sw = switching !== undefined;
    if (sw !== this.switchingShown) {
      this.switchingShown = sw;
      this.el.classList.toggle('switching', sw);
      this.ui.phase.replaceChildren(...(sw ? [icon('sides'), 'Cambio de lado'] : []));
      this.view?.freeze(sw);
    }
    this.el.classList.toggle('announcing', announcing);
    this.ui.time.textContent = sw && !announcing ? String(Math.ceil(switching)) : step.kind === 'exercise' ? mmss(Math.ceil(remaining)) : String(Math.ceil(remaining));
    const k = Math.min(1, elapsed / duration);
    this.ui.ringFg.setAttribute('stroke-dashoffset', String(RING_LEN * (1 - k)));
    const left = sw ? (announcing ? Infinity : switching) : remaining;
    const last3 = left <= 3 && left > 0;
    this.el.classList.toggle('last3', last3);
    // un pulso del anillo con cada segundo de la cuenta atrás (final o del cambio de lado)
    const sec = Math.ceil(left) + (sw ? 100 : 0);
    if (last3 && sec !== this.pulsedAt) {
      this.pulsedAt = sec;
      const ring = this.ui.ringFg.ownerSVGElement;
      ring?.classList.remove('pulse');
      void ring?.getBoundingClientRect();
      ring?.classList.add('pulse');
    } else if (!last3) this.pulsedAt = 0;
  }

  private onStatus(s: string): void {
    const paused = s === 'paused';
    if (this.session.waitingReps) {
      // por repeticiones: «Hecho» (en los por lados, el primero cambia de lado)
      const st = this.session.current;
      const side1 = st?.kind === 'exercise' && st.exercise.oneSided && this.session.currentRepSide === 1;
      this.ui.pause.replaceChildren(icon('check'), h('span', {}, side1 ? 'Hecho: cambio de lado' : 'Hecho'));
      this.ui.pause.setAttribute('aria-label', 'Hecho');
      this.ui.pause.classList.add('done-btn');
    } else {
      this.ui.pause.classList.remove('done-btn');
      this.ui.pause.replaceChildren(icon(paused ? 'play' : 'pause'), h('span', {}, paused ? 'Seguir' : 'Pausa'));
      this.ui.pause.setAttribute('aria-label', paused ? 'Reanudar' : 'Pausar');
    }
    this.el.classList.toggle('paused', paused);
    this.view?.freeze(paused || this.switchingShown);
  }

  /** Botón del pulso: conectar el reloj o mostrar las pulsaciones. */
  private paintHeart(): void {
    const hr = this.app.heart, b = this.ui.hr;
    const bpm = hr.current;
    b.className = 'hr-chip ' + hr.status + (bpm ? ' beat' : '');
    if (hr.status === 'on' && bpm) {
      b.replaceChildren(icon('heart'), h('strong', {}, String(bpm)), h('span', {}, 'ppm'));
      b.setAttribute('aria-label', `${bpm} pulsaciones por minuto`);
    } else if (hr.status === 'on') {
      b.replaceChildren(icon('heart'), h('span', {}, 'Esperando pulso…'));
      b.setAttribute('aria-label', 'Reloj conectado, esperando pulso');
    } else if (hr.status === 'connecting' || hr.status === 'lost') {
      b.replaceChildren(icon('heart'), h('span', {}, hr.status === 'lost' ? 'Reconectando…' : 'Conectando…'));
      b.setAttribute('aria-label', 'Conectando con el reloj');
    } else {
      b.replaceChildren(icon('heart'), h('span', {}, 'Conectar reloj'));
      b.setAttribute('aria-label', 'Conectar el reloj para ver las pulsaciones');
    }
  }

  private async connectHeart(): Promise<void> {
    const hr = this.app.heart;
    if (hr.status === 'on' || hr.status === 'connecting') return;
    try {
      await hr.connect();
    } catch (e) {
      const name = (e as DOMException)?.name;
      if (name === 'NotFoundError' || name === 'AbortError') return; // se cerró la lista sin elegir
      const wasRunning = this.session.status === 'running';
      this.session.pause();
      await confirmDialog(`No se pudo conectar con el reloj. Comprueba que tiene activada la difusión de la frecuencia cardíaca y el Bluetooth del móvil encendido. (${(e as Error).message})`, 'Vale', '');
      if (wasRunning) this.session.resume();
    }
  }

  /** Guarda una muestra del pulso cada 5 s mientras se entrena. */
  private sampleHeart(): void {
    if (this.session.status !== 'running') return;
    const now = Date.now();
    if (now - this.hrLast < 5000) return;
    const bpm = this.app.heart.current;
    if (bpm) {
      this.hrSamples.push(bpm);
      this.hrTimes.push(Math.round((now - (this.startMs || now)) / 1000));
      this.hrLast = now;
    }
    this.paintHeart();
  }

  private onFinished(s: SessionSummary): void {
    window.clearInterval(this.timer);
    const heart = summarizeHeart(this.hrSamples, this.hrTimes);
    // se guarda a partir de 5 min de entrenamiento (sin contar las pausas), haya hecho los ejercicios que haya hecho;
    // y siempre que se acabe la tabla entera, aunque dure menos (una tabla corta hecha de principio a fin cuenta);
    // entera de verdad: todos los ejercicios hechos (llegar al final saltándolos con «Saltar» no cuenta)
    const whole = s.completed && s.exercisesDone > 0 && s.exercisesDone >= s.exercisesPlanned;
    const saved = whole || s.durationSec >= MIN_HISTORY_SEC;
    if (saved) {
      const entry: HistoryEntry = {
        date: s.startedAt.toISOString(),
        durationSec: s.durationSec,
        ...(s.pausedSec > 0 ? { pausedSec: s.pausedSec } : {}),
        exercisesDone: s.exercisesDone,
        exercisesPlanned: s.exercisesPlanned,
        sections: s.sections,
        completed: s.completed,
        routineName: this.table.name,
        routineId: this.table.id,
        items: s.items,
        ...(heart ? { heart } : {}),
        ...(this.blocks.length > 1 ? { blocks: this.blocks } : {}),
      };
      // las calorías se guardan con el peso de hoy: no cambian si luego cambia el peso
      const weight = this.app.store.currentWeight;
      const kcal = caloriesOf(entry, { ...this.app.store.settings.profile, weight });
      if (kcal && weight) Object.assign(entry, { kcal: kcal.kcal, kcalMethod: kcal.method, weightKg: weight });
      this.app.store.addHistory(entry);
      this.app.store.markUsed(this.table.id, s.startedAt);
    }
    // terminado antes de acabar ningún ejercicio: no hay nada que resumir (ya se está volviendo atrás)
    if (this.leaving) return;
    this.app.replace(new SummaryScreen(this.app, s, this.table.name, heart, saved));
  }
}

function firstExercise(steps: readonly Step[]): ExerciseDef {
  for (const s of steps) {
    if (s.kind === 'exercise') return s.exercise;
  }
  throw new Error('Rutina vacía');
}

function nextText(steps: readonly Step[], index: number): string {
  for (let i = index + 1; i < steps.length; i++) {
    const s = steps[i];
    if (s.kind === 'exercise') return `Siguiente: ${s.exercise.name}`;
    if (s.kind === 'sectionBreak') return `Después: ${SECTION_TITLES[s.next]}`;
  }
  return 'Último ejercicio';
}
