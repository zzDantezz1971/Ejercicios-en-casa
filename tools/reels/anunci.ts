/*
 * Vídeos de Kasa Fit para Instagram (vertical), sin Fit (?v=anunci, ?v=taules…): una entrada con el logo y, después, un móvil
 * inclinado (en 3D, moviéndose despacio) con la app de verdad en modo oscuro. Cada pantalla tiene su titular y una
 * frase que explica qué hace. Acaba con la pantalla final azul «Gratis a Google Play».
 * Las capturas están en tools/reels/assets (app-*.jpg, hechas con tools/play/demo-data.ts en modo oscuro).
 * Se graba igual que los otros: node tools/reels/record.cjs anunci <carpeta>.
 */
import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';

// ── los guiones (?v=anunci, ?v=taules…) ──────────────────────────────────────────
type Screen = { ms: number; shots: string[]; k: string; h: string; p: string };
/** ad: versión para anuncios de pago (textos en la zona segura de Instagram, sin barra de abajo, más corto). */
type Video = { intro: string; introSub?: string; play: string; screens: Screen[]; ad?: boolean; introMs?: number; endMs?: number };
const VIDEOS: Record<string, Video> = {
  // anuncio general
  anunci: {
    intro: 'Exercicis a casa,<br /><em>en català</em>', play: 'Gratis a Google Play',
    screens: [
      { ms: 4500, shots: ['home'], k: 'La teva taula', h: 'Tot a punt<br /><em>en un toc</em>', p: 'Obre l’app, prem «Comença» i a entrenar. Sense pensar què toca avui.' },
      { ms: 5000, shots: ['w1', 'w3'], k: 'Entrenament guiat', h: 'Et diu què fer<br /><em>i quan</em>', p: 'Cada exercici en 3D, amb compte enrere i avisos per veu en català.' },
      { ms: 4500, shots: ['forca'], k: '+200 exercicis', h: 'Amb o sense<br /><em>material</em>', p: 'Tria el que tens a casa: manuelles, pesa russa, bandes, fitball…' },
      { ms: 4500, shots: ['hist'], k: 'Historial', h: 'Cada dia<br /><em>compta</em>', p: 'Calendari, ratxes, temps i calories de cada entrenament.' },
      { ms: 4500, shots: ['med'], k: 'Medalles', h: 'Motivació<br /><em>per seguir</em>', p: '72 medalles per anar guanyant mentre et poses en forma.' },
    ],
  },
  // anuncio de pago (15 s): lo importante dentro de la zona segura de los anuncios de Reels
  publi: {
    intro: 'Entrena a casa,<br /><em>en català</em>', play: 'Gratis a Google Play', ad: true, introMs: 1500, endMs: 2600,
    screens: [
      { ms: 3800, shots: ['w1', 'w3'], k: 'Entrenament guiat', h: 'Et diu què fer<br /><em>i quan</em>', p: 'Cada exercici en 3D, amb avisos per veu en català.' },
      { ms: 3300, shots: ['forca'], k: '+200 exercicis', h: 'Amb o sense<br /><em>material</em>', p: 'Manuelles, pesa russa, bandes, fitball…' },
      { ms: 3300, shots: ['hist'], k: 'Historial', h: 'Cada dia<br /><em>compta</em>', p: 'Ratxes, temps i calories de cada entrenament.' },
    ],
  },
  // un entrenamiento por dentro
  entreno: {
    intro: 'Un entrenament<br /><em>per dins</em>', introSub: 'Exercicis en català', play: 'Gratis a Google Play',
    screens: [
      { ms: 4500, shots: ['e-musica'], k: 'Abans de començar', h: 'Posa la teva<br /><em>música</em>', p: 'Obre la teva app de música i torna: l’entrenament t’espera.' },
      { ms: 4500, shots: ['e-prepara'], k: 'Prepara’t', h: 'Uns segons<br /><em>per col·locar-te</em>', p: 'Compte enrere i l’exercici que toca, abans de començar.' },
      { ms: 4500, shots: ['e-ex'], k: 'Exercici guiat', h: 'Mira-ho<br /><em>i fes-ho</em>', p: 'L’exercici en 3D i el temps que queda. La veu t’avisa en català.' },
      { ms: 4500, shots: ['e-pes'], k: 'Força', h: 'Amb el teu<br /><em>pes</em>', p: 'Cada exercici amb els quilos que fas servir i el que ve després.' },
      { ms: 4500, shots: ['e-rest'], k: 'Descans', h: 'Respira<br /><em>i continua</em>', p: 'Descansos curts entre exercicis, amb l’avís del següent.' },
      { ms: 4500, shots: ['e-reps'], k: 'Per repeticions', h: 'Fes-ne 12<br /><em>i prem «Fet»</em>', p: 'Si un exercici va per repeticions, l’app t’espera.' },
      { ms: 4500, shots: ['e-break'], k: 'Bloc acabat', h: 'Un bloc<br /><em>darrere l’altre</em>', p: 'Escalfament, força, abdominals i estiraments, en ordre.' },
      { ms: 4500, shots: ['e-end'], k: 'Entrenament acabat', h: 'Bona feina!<br /><em>I queda desat</em>', p: 'Temps, exercicis, calories i ratxa: tot va a l’historial.' },
    ],
  },
  // el material: elegir lo que tienes y ver los ejercicios que puedes hacer
  material: {
    intro: 'Tria el teu<br /><em>material</em>', introSub: 'Exercicis en català', play: 'Gratis a Google Play',
    screens: [
      { ms: 4500, shots: ['m-mat'], k: 'El meu material', h: 'Marca el que<br /><em>tens a casa</em>', p: 'Manuelles, pesa russa, bandes, fitball… o res: també hi ha exercicis sense material.' },
      { ms: 4500, shots: ['m-list'], k: '+200 exercicis', h: 'Només el que<br /><em>pots fer</em>', p: 'Veus els exercicis que pots fer amb el teu material, amb la icona de cadascun.' },
      { ms: 4500, shots: ['m-sort'], k: 'Ordena la llista', h: 'Per material<br /><em>o per zona</em>', p: 'Com et vagi millor: per zona, per múscul, per material o de la A a la Z.' },
      { ms: 4500, shots: ['m-detail'], k: 'Cada exercici', h: 'Què necessites<br /><em>i què treballa</em>', p: 'El material, els músculs que treballa i com es fa, pas a pas.' },
      { ms: 4500, shots: ['m-note'], k: 'Més material', h: 'Més exercicis<br /><em>per triar</em>', p: 'Si afegeixes material a Les meves dades, apareixen més exercicis a les llistes.' },
    ],
  },
  // cada ejercicio explicado: el 3D, los músculos y cómo se hace
  explicat: {
    intro: 'Cada exercici<br /><em>explicat</em>', introSub: 'Exercicis en català', play: 'Gratis a Google Play',
    screens: [
      { ms: 4500, shots: ['d-top'], k: 'En 3D', h: 'Mira com<br /><em>es fa</em>', p: 'En Fit fa cada exercici tal com s’ha de fer, sense parar.' },
      { ms: 4500, shots: ['d-rot'], k: 'Gira’l', h: 'Des de<br /><em>qualsevol angle</em>', p: 'Arrossega el dit per veure’l de cara, de costat o d’esquena.' },
      { ms: 4500, shots: ['d-map'], k: 'Músculs', h: 'Què<br /><em>treballes</em>', p: 'Els músculs de cada exercici, per davant i per darrere.' },
      { ms: 4500, shots: ['d-mid'], k: 'Pas a pas', h: 'Com es fa<br /><em>i què evitar</em>', p: 'Posició inicial, moviment, consell, errors habituals i una versió més fàcil.' },
    ],
  },
  // «Crea-la per mi» paso a paso
  creaperMi: {
    intro: 'Crea-la<br /><em>per mi</em>', introSub: 'Exercicis en català', play: 'Gratis a Google Play',
    screens: [
      { ms: 4500, shots: ['c-obj'], k: 'Pas 1 · Objectiu', h: 'Què vols<br /><em>aconseguir?</em>', p: 'Posar-te en forma, perdre pes, guanyar força, flexibilitat, esquena sana o pilates.' },
      { ms: 4500, shots: ['c-zona'], k: 'Pas 2 · Zona', h: 'Què vols<br /><em>treballar?</em>', p: 'Cos sencer, tren superior, cames i glutis o abdomen.' },
      { ms: 4500, shots: ['c-temps'], k: 'Pas 3 · Temps', h: 'Quant temps<br /><em>tens?</em>', p: 'De 10 a 45 minuts. L’app hi encaixa els exercicis.' },
      { ms: 4500, shots: ['c-nivell'], k: 'Pas 4 · Nivell', h: 'Al teu<br /><em>ritme</em>', p: 'Suau per començar, normal o intens.' },
      { ms: 4500, shots: ['c-res'], k: 'La teva taula', h: 'Feta en<br /><em>uns segons</em>', p: 'Amb el teu material. Si no t’agrada, demana una altra proposta.' },
      { ms: 4500, shots: ['c-bloc'], k: 'I si vols…', h: 'Canvia el<br /><em>que vulguis</em>', p: 'Canvia un exercici per un altre, treu-lo, mou-lo o posa-hi temps o repeticions.' },
    ],
  },
  // el plan de la semana
  pla: {
    intro: 'El teu pla<br /><em>setmanal</em>', introSub: 'Exercicis en català', play: 'Gratis a Google Play',
    screens: [
      { ms: 4500, shots: ['p-obj'], k: 'Pas 1 · Objectiu', h: 'Què vols<br /><em>aconseguir?</em>', p: 'Posar-te en forma, perdre pes, guanyar força, flexibilitat, esquena sana o pilates.' },
      { ms: 4500, shots: ['p-dies'], k: 'Pas 2 · Dies', h: 'Quins dies<br /><em>entrenes?</em>', p: 'De 2 a 6 dies, com et vagi millor. Els altres, descans.' },
      { ms: 4500, shots: ['p-temps'], k: 'Pas 3 · Temps', h: 'Quant temps<br /><em>cada dia?</em>', p: 'De 15 a 45 minuts, i després el nivell: suau, normal o intens.' },
      { ms: 4500, shots: ['p-res'], k: 'La teva setmana', h: 'Una taula<br /><em>per a cada dia</em>', p: 'L’app reparteix les zones perquè descansin entre sessions.' },
      { ms: 4500, shots: ['p-home'], k: 'Cada dia', h: 'Obre i<br /><em>comença</em>', p: 'A l’inici ja tens la taula del dia. I si vols, un avís per no oblidar-te’n.' },
    ],
  },
  // las tablas hechas
  fetes: {
    intro: 'Taules fetes,<br /><em>a punt</em>', introSub: 'Exercicis en català', play: 'Gratis a Google Play',
    screens: [
      { ms: 4500, shots: ['f-list1'], k: 'Taules fetes', h: 'Tria i<br /><em>comença</em>', p: 'Taules preparades per objectiu: matí exprés, esquena sana, cames i glutis, abdominals…' },
      { ms: 4500, shots: ['f-list2'], k: 'Per a cada moment', h: 'Cardio, força<br /><em>o estiraments</em>', p: 'Per suar, amb manuelles, per al dia de descans o després de córrer.' },
      { ms: 4500, shots: ['f-pil'], k: 'Pilates', h: 'També<br /><em>pilates</em>', p: 'Pilates per començar, de core i d’esquena i glutis, sobre una estora.' },
      { ms: 4500, shots: ['f-cardio'], k: 'Abans de començar', h: 'Mira què<br /><em>hi ha dins</em>', p: 'Els blocs, quants exercicis i quant temps. Prem «Fes servir aquesta taula» i a entrenar.' },
      { ms: 4500, shots: ['f-pil-bloc'], k: 'Al teu gust', h: 'Canvia-la<br /><em>si vols</em>', p: 'Canvia un exercici per un altre, treu-lo o posa-hi temps o repeticions.' },
    ],
  },
  // historial y calendario
  historial: {
    intro: 'El teu<br /><em>historial</em>', introSub: 'Exercicis en català', play: 'Gratis a Google Play',
    screens: [
      { ms: 4500, shots: ['h-cal'], k: 'Calendari', h: 'Cada dia que<br /><em>entrenes</em>', p: 'Els dies entrenats, marcats al calendari, i les teves ratxes i rècords.' },
      { ms: 4500, shots: ['h-day'], k: 'Cada entrenament', h: 'Tot el que<br /><em>has fet</em>', p: 'Durada, calories, pulsacions (amb rellotge) i els exercicis de cada bloc.' },
      { ms: 4500, shots: ['h-week'], k: 'Resum setmanal', h: 'Com ha anat<br /><em>la setmana</em>', p: 'Dies, temps, calories i pols, comparats amb la setmana anterior.' },
      { ms: 4500, shots: ['h-month'], k: 'Resum del mes', h: 'I el mes,<br /><em>sencer</em>', p: 'Temps per bloc i els músculs que més has treballat.' },
    ],
  },
  // medallas y rachas
  medalles: {
    intro: 'Medalles<br /><em>i ratxes</em>', introSub: 'Exercicis en català', play: 'Gratis a Google Play',
    screens: [
      { ms: 4500, shots: ['x-med'], k: '72 medalles', h: 'Guanya-les<br /><em>entrenant</em>', p: 'De bronze, de plata i d’or: per entrenaments, constància, temps i calories.' },
      { ms: 4500, shots: ['x-one'], k: 'Cada medalla', h: 'Celebra<br /><em>cada pas</em>', p: 'Quan en guanyes una, l’app t’ho diu i la pots veure quan vulguis.' },
      { ms: 4500, shots: ['x-med2'], k: 'Constància', h: 'Ratxes i<br /><em>setmanes</em>', p: 'Dies seguits, setmanes perfectes, mesos sense parar… Cada dia suma.' },
      { ms: 4500, shots: ['x-week'], k: 'La teva setmana', h: 'Veus com<br /><em>avances</em>', p: 'A l’inici: els dies, els minuts i les calories de la setmana, i la ratxa.' },
    ],
  },
  // mis datos: peso, objetivo y calorías
  dades: {
    intro: 'Les meves<br /><em>dades</em>', introSub: 'Exercicis en català', play: 'Gratis a Google Play',
    screens: [
      { ms: 4500, shots: ['y-obj'], k: 'El teu pes', h: 'Mira com<br /><em>baixa</em>', p: 'La gràfica del pes, el teu objectiu i quant et falta per arribar-hi. També l’IMC.' },
      { ms: 4500, shots: ['y-anota'], k: 'Anota’l', h: 'En un<br /><em>segon</em>', p: 'Toca «Anota el pes», ajusta’l amb + i − i desa’l.' },
      { ms: 4500, shots: ['h-day'], k: 'Calories', h: 'Quantes<br /><em>has cremat</em>', p: 'Calories de cada entrenament, més precises amb el rellotge connectat.' },
      { ms: 4500, shots: ['y-top'], k: 'Les teves dades', h: 'Només per<br /><em>a tu</em>', p: 'Edat, alçada i material, guardats al teu mòbil. Sense comptes ni anuncis.' },
    ],
  },
  // gratis y prémium
  premium: {
    intro: 'Gratis<br /><em>o Prémium?</em>', introSub: 'Exercicis en català', play: 'Gratis a Google Play',
    screens: [
      { ms: 4500, shots: ['m-list'], k: 'Gratis', h: 'Tots els<br /><em>exercicis</em>', p: 'Més de 200 exercicis, explicats pas a pas i en 3D, sense pagar res.' },
      { ms: 4500, shots: ['w1'], k: 'Gratis', h: 'Entrena<br /><em>des del primer dia</em>', p: 'Una taula per entrenar amb veu en català, i l’historial de la setmana. Sense anuncis.' },
      { ms: 4500, shots: ['g-pay'], k: 'Prémium', h: 'Menys de 2 €<br /><em>al mes</em>', p: '1,99 € al mes o 19,99 € l’any. Cancel·la quan vulguis des de Google Play.' },
      { ms: 4500, shots: ['g-pay2'], k: 'Prémium', h: 'Prova-ho<br /><em>7 dies gratis</em>', p: 'Totes les taules, Crea-la per mi, pla setmanal i més. Si el cancel·les abans, no pagues res.' },
    ],
  },
  // cómo crear una tabla libre
  lliure: {
    intro: 'Crea una<br /><em>taula lliure</em>', introSub: 'Exercicis en català', play: 'Gratis a Google Play',
    screens: [
      { ms: 4500, shots: ['l-name'], k: 'Pas 1', h: 'Posa-li<br /><em>un nom</em>', p: 'A Taules › + Taula › Taula lliure, escriu el nom i prem «Crea».' },
      { ms: 4500, shots: ['l-empty'], k: 'Pas 2', h: 'Sense blocs,<br /><em>al teu aire</em>', p: 'Una sola llista amb exercicis de qualsevol tipus, en l’ordre que vulguis.' },
      { ms: 4500, shots: ['l-pick'], k: 'Pas 3', h: 'Tria els<br /><em>exercicis</em>', p: 'De qualsevol bloc: escalfament, força, abdominals o estiraments. Amb temps o repeticions.' },
      { ms: 4500, shots: ['l-list'], k: 'Pas 4', h: 'Ordena’ls<br /><em>com vulguis</em>', p: 'Arrossega per l’ansa per moure’ls. Ajusta el temps, les repeticions i el pes.' },
      { ms: 4500, shots: ['l-rest'], k: 'Pas 5', h: 'Afegeix<br /><em>descansos</em>', p: 'On tu vulguis i dels segons que vulguis.' },
      { ms: 4500, shots: ['t-lliure-res'], k: 'Pas 6', h: 'Fes<br /><em>sèries</em>', p: 'Junta uns quants exercicis en una sèrie i tria quantes voltes es repeteix.' },
    ],
  },
  // el menú Configuración
  config: {
    intro: 'Què pots<br /><em>configurar?</em>', introSub: 'Exercicis en català', play: 'Gratis a Google Play',
    screens: [
      { ms: 4500, shots: ['cf-menu'], k: 'Configuració', h: 'Tot<br /><em>al teu gust</em>', p: 'Idioma, pantalla, el ninot, els temps, els avisos, recordatoris, el rellotge i còpia de seguretat.' },
      { ms: 4500, shots: ['cf-idioma'], k: 'Idioma', h: 'En català<br /><em>i més</em>', p: 'Català, castellà, anglès, gallec i euskera.' },
      { ms: 4500, shots: ['cf-pant'], k: 'Pantalla', h: 'Fosc, clar<br /><em>i colors</em>', p: 'Mode fosc, clar o automàtic, i el tema de color que més t’agradi.' },
      { ms: 4500, shots: ['cf-ninot'], k: 'El ninot', h: 'Fes-te’l<br /><em>teu</em>', p: 'Pell, cabell, barba, roba, ulleres… Que s’assembli a tu.' },
      { ms: 4500, shots: ['cf-temps'], k: 'Temps', h: 'Al teu<br /><em>ritme</em>', p: 'La pausa entre exercicis, el compte enrere de cada bloc i la durada de cada exercici.' },
      { ms: 4500, shots: ['cf-avisos'], k: 'Avisos', h: 'Xiulets<br /><em>i veu</em>', p: 'Xiulets, vibració, la veu que diu cada exercici i el compte enrere, i la música.' },
      { ms: 4500, shots: ['cf-rec'], k: 'Recordatoris', h: 'Que no se’t<br /><em>oblidi</em>', p: 'Avisos per entrenar, per anotar el pes i per fer la còpia de seguretat.' },
      { ms: 4500, shots: ['cf-watch'], k: 'Smartwatch', h: 'Connecta<br /><em>el rellotge</em>', p: 'Veu les teves pulsacions mentre entrenes i calcula millor les calories.' },
      { ms: 4500, shots: ['cf-guia'], k: 'Guia de l’app', h: 'Tot,<br /><em>explicat</em>', p: 'Una guia de cada menú, pas a pas, per treure-li tot el suc.' },
    ],
  },
  // el menú Inici
  inici: {
    intro: 'El menú<br /><em>Inici</em>', introSub: 'Exercicis en català', play: 'Gratis a Google Play',
    screens: [
      { ms: 4500, shots: ['z-i-home'], k: 'La teva taula', h: 'Obre l’app<br /><em>i comença</em>', p: 'La taula que fas servir, amb el que hi ha dins i el botó «Comença».' },
      { ms: 4500, shots: ['x-week'], k: 'La teva setmana', h: 'Dies, minuts<br /><em>i calories</em>', p: 'Els anells de la setmana i la ratxa de dies seguits. I una frase per motivar-te cada dia.' },
      { ms: 4500, shots: ['z-i-canvia'], k: 'Canvia de taula', h: 'Avui,<br /><em>una altra?</em>', p: 'Tria quina taula vols fer servir, o edita la que tens.' },
      { ms: 4500, shots: ['h-week'], k: 'Resums', h: 'Com ha anat<br /><em>la setmana</em>', p: 'Cada setmana, un avís per veure el teu resum: dies, temps, calories i músculs.' },
    ],
  },
  // la tabla vacía paso a paso
  buida: {
    intro: 'Crea una<br /><em>taula buida</em>', introSub: 'Exercicis en català', play: 'Gratis a Google Play',
    screens: [
      { ms: 4500, shots: ['z-b-name'], k: 'Pas 1', h: 'Posa-li<br /><em>un nom</em>', p: 'A Taules › + Taula › Taula buida, escriu el nom i prem «Crea».' },
      { ms: 4500, shots: ['z-b-pick0'], k: 'Pas 2', h: 'Bloc<br /><em>a bloc</em>', p: 'Escalfament, força, abdominals i estiraments: tria els exercicis de cada bloc.' },
      { ms: 4500, shots: ['z-b-pes'], k: 'Pas 3', h: 'Amb quin<br /><em>pes?</em>', p: 'Si l’exercici porta manuelles o pesa, et pregunta el pes. Proposa el de l’últim cop.' },
      { ms: 4500, shots: ['z-b-forca'], k: 'Pas 4', h: 'Temps o<br /><em>repeticions</em>', p: 'A cada exercici triat, tria si va per temps o per repeticions, i quant.' },
      { ms: 4500, shots: ['z-b-triats'], k: 'Pas 5', h: 'Posa’ls<br /><em>en ordre</em>', p: 'A «Triats» veus els exercicis del bloc en l’ordre en què es faran. Arrossega’ls per canviar-lo.' },
      { ms: 4500, shots: ['z-b-taula'], k: 'Fet!', h: 'La teva taula,<br /><em>a punt</em>', p: 'Queda desada a Les meves taules i ja la pots començar.' },
    ],
  },
  // editar una tabla
  edita: {
    intro: 'Edita<br /><em>una taula</em>', introSub: 'Exercicis en català', play: 'Gratis a Google Play',
    screens: [
      { ms: 4500, shots: ['z-e-taula'], k: 'Edita la taula', h: 'Tots els blocs<br /><em>d’un cop d’ull</em>', p: 'Arrossega els blocs per canviar-ne l’ordre. Toca’n un per obrir-lo.' },
      { ms: 4500, shots: ['z-e-bloc'], k: 'Cada bloc', h: 'Tot es<br /><em>pot canviar</em>', p: 'Temps o repeticions, el pes, l’ordre dels exercicis i les voltes del bloc.' },
      { ms: 4500, shots: ['z-e-swap'], k: 'Canvia’l', h: 'Un exercici<br /><em>per un altre</em>', p: 'Toca les fletxes i tria’n un altre de la mateixa zona.' },
      { ms: 4500, shots: ['z-e-serie0'], k: 'Sèries', h: 'Repeteix<br /><em>uns exercicis</em>', p: 'Marca els que vols i crea una sèrie dins del bloc, amb les voltes que vulguis.' },
    ],
  },
  // grupos y orden de las tablas
  grups: {
    intro: 'Les meves<br /><em>taules</em>', introSub: 'Exercicis en català', play: 'Gratis a Google Play',
    screens: [
      { ms: 4500, shots: ['z-g-list'], k: 'Les meves taules', h: 'Totes les teves<br /><em>taules</em>', p: 'La que fas servir, marcada. Toca «Fes-la servir» per canviar-la, o «Edita».' },
      { ms: 4500, shots: ['z-g-new'], k: 'Grups', h: 'Agrupa-les<br /><em>com vulguis</em>', p: 'Crea un grup amb un nom: «Setmana A», «Pilates», «Estiu»…' },
      { ms: 4500, shots: ['z-g-more'], k: 'Mou a un grup', h: 'Cada taula<br /><em>al seu lloc</em>', p: 'Als tres punts d’una taula: mou-la a un grup, duplica-la, canvia-li el nom o esborra-la.' },
      { ms: 4500, shots: ['z-g-open'], k: 'Ordena', h: 'Puja-les<br /><em>i baixa-les</em>', p: 'Arrossega grups i taules per l’ansa per posar-les en l’ordre que vulguis.' },
    ],
  },
  // el reloj
  rellotge: {
    intro: 'Entrena amb<br /><em>el rellotge</em>', introSub: 'Exercicis en català', play: 'Gratis a Google Play',
    screens: [
      { ms: 4500, shots: ['cf-watch'], k: 'Connecta’l', h: 'Les teves<br /><em>pulsacions</em>', p: 'A Configuració › Smartwatch: activa la difusió del pols al rellotge i prova la connexió.' },
      { ms: 4500, shots: ['z-r-day'], k: 'A l’historial', h: 'El pols de<br /><em>cada entrenament</em>', p: 'Mitjana, màxima i mínima, i calories calculades amb el teu pols.' },
      { ms: 4500, shots: ['z-r-chart2'], k: 'En gran', h: 'Mira-ho<br /><em>minut a minut</em>', p: 'Toca la gràfica per veure-la en gran, amb l’hora i els canvis de bloc.' },
      { ms: 4500, shots: ['h-week'], k: 'Resums', h: 'Cada setmana<br /><em>i cada mes</em>', p: 'El pols mitjà comparat amb la setmana i el mes anteriors.' },
    ],
  },
  // los tipos de tablas
  taules: {
    intro: 'Crea la teva<br /><em>taula d’exercicis</em>', introSub: 'Exercicis en català', play: 'Gratis a Google Play',
    screens: [
      { ms: 4300, shots: ['t-sheet'], k: 'Nova taula', h: 'Tria com<br /><em>la vols fer</em>', p: 'Cinc maneres de crear una taula, segons el temps i les ganes que tinguis.' },
      { ms: 4800, shots: ['t-buida-pick'], k: '1 · Taula buida', h: 'Tria tu<br /><em>cada exercici</em>', p: 'Bloc a bloc: escalfament, força, abdominals i estiraments. Per temps o per repeticions.' },
      { ms: 5600, shots: ['t-lliure-pick', 't-lliure-res'], k: '2 · Taula lliure', h: 'Qualsevol exercici,<br /><em>en qualsevol ordre</em>', p: 'Sense blocs: barreja exercicis, fes sèries amb voltes i afegeix descansos.' },
      { ms: 5600, shots: ['t-crea-q', 't-crea-res'], k: '3 · Crea-la per mi', h: 'Digues què vols<br /><em>i la fa l’app</em>', p: 'Objectiu, zona, temps i nivell. Si no t’agrada, demana una altra proposta.' },
      { ms: 5600, shots: ['t-fetes-list', 't-fetes-one'], k: '4 · Taules fetes', h: 'Preparades<br /><em>per començar</em>', p: 'Esquena sana, pilates, cardio, força… Tria’n una i fes-la servir.' },
      { ms: 5600, shots: ['t-pla-days', 't-pla-res'], k: '5 · Pla setmanal', h: 'Una taula<br /><em>per a cada dia</em>', p: 'Tria els dies que entrenes i l’app reparteix les zones perquè descansin.' },
    ],
  },
};
/** ?f=feed: imágenes 4:5 para el feed (más bajas: el móvil, más pequeño). */
const FEED = new URLSearchParams(location.search).get('f') === 'feed';
if (FEED) document.getElementById('stage')!.classList.add('feed');
const VIDEO = VIDEOS[new URLSearchParams(location.search).get('v') ?? 'anunci'];
const INTRO_MS = VIDEO.introMs ?? 2600;
if (VIDEO.ad) document.getElementById('stage')!.classList.add('ad');
const SCREENS = VIDEO.screens;
const END_MS = VIDEO.endMs ?? 2800;
const total = INTRO_MS + SCREENS.reduce((n, s) => n + s.ms, 0) + END_MS;
document.querySelector('#intro h2')!.innerHTML = VIDEO.intro;
if (VIDEO.introSub) document.querySelector('#intro img')!.insertAdjacentHTML('afterend', `<p class="intro-sub">${VIDEO.introSub}</p>`);
document.querySelector('#end .play')!.textContent = VIDEO.play;

// ── capturas de la app ─────────────────────────────────────────────────────────
const scr = document.getElementById('scr')!;
const imgs = new Map<string, HTMLImageElement>();
for (const s of SCREENS) for (const n of s.shots) {
  if (imgs.has(n)) continue;
  const im = new Image();
  im.src = new URL(`./assets/app-${n}.jpg`, import.meta.url).href;
  im.style.opacity = '0';
  scr.append(im);
  imgs.set(n, im);
}
const loaded = Promise.all([...imgs.values()].map((im) => im.decode().catch(() => undefined)));

const $ = (id: string) => document.getElementById(id)!;
const bg = $('bg'), phone = $('phone'), head = $('head'), intro = $('intro'), end = $('end'), brand = $('brand');
const smooth = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };

function render(ms: number): void {
  bg.hidden = false;
  end.hidden = true; brand.hidden = !!VIDEO.ad;
  // entrada: logo y «Entrena a casa, en català»
  if (ms < INTRO_MS) {
    phone.hidden = true; head.hidden = true; intro.hidden = false;
    // sense fos d'entrada: el primer fotograma ja és la portada (Instagram el fa servir de miniatura)
    const k = 1, out = smooth((ms - (INTRO_MS - 350)) / 350);
    intro.style.opacity = String(k * (1 - out));
    intro.style.transform = `scale(${0.92 + 0.08 * k + 0.05 * out})`;
    brand.hidden = true;
    return;
  }
  intro.hidden = true;
  let t = ms - INTRO_MS, i = 0;
  while (i < SCREENS.length && t >= SCREENS[i].ms) { t -= SCREENS[i].ms; i++; }
  if (i >= SCREENS.length) {
    bg.hidden = true; phone.hidden = true; head.hidden = true;
    end.hidden = false; brand.hidden = true;
    (end.firstElementChild as HTMLElement).style.transform = `scale(${0.9 + 0.1 * Math.min(1, t / 400)})`;
    return;
  }
  const s = SCREENS[i];
  phone.hidden = false; head.hidden = false;
  // el móvil: inclinado en 3D, entra desde abajo al principio y se mueve muy despacio todo el rato
  const since = ms - INTRO_MS, up = smooth(since / 700);
  const sway = since / 1000;
  const ry = (FEED ? -18 : -22) + 5 * Math.sin(sway * 0.35), rx = 10 + 2 * Math.sin(sway * 0.27 + 1), rz = 7 + 1.5 * Math.sin(sway * 0.3 + 2);
  phone.style.transform = `translate(${(FEED ? -4 : 50) + (1 - up) * 40}px, ${(1 - up) * 560}px) perspective(1300px) rotateY(${ry}deg) rotateX(${rx}deg) rotateZ(${rz}deg) scale(${FEED ? 1.06 : VIDEO.ad ? 1.18 : 1.06})`;
  // las capturas: fundido de una a otra (la de antes queda debajo), con un desplazamiento lento hacia arriba
  const per = s.ms / s.shots.length;
  const cur = Math.min(s.shots.length - 1, Math.floor(t / per));
  const first = i === 0;
  const prev = s.shots[cur - 1] ?? (!first ? SCREENS[i - 1].shots.slice(-1)[0] : undefined);
  const k = first && cur === 0 ? 1 : smooth((t - cur * per) / 450);
  imgs.forEach((im, n) => {
    im.style.opacity = String(n === s.shots[cur] ? k : n === prev ? 1 : 0);
    im.style.zIndex = n === s.shots[cur] ? '2' : '1';
    im.style.transform = n === s.shots[cur] ? `translateY(${-6 * ((t - cur * per) / per)}px)` : "";
  });
  // los textos: entran al empezar cada pantalla y salen un poco antes de acabar
  const tin = smooth(t / 500), tout = smooth((t - (s.ms - 350)) / 350);
  $('hk').textContent = s.k;
  $('h2').innerHTML = s.h;
  $('hp').textContent = s.p;
  head.style.opacity = String(tin * (1 - tout));
  head.style.transform = `translateX(${(1 - tin) * -24}px)`;
}

/** Un instante bueno de cada pantalla (para sacar las imágenes fijas): la entrada, cada captura y el final. */
const stills: Array<{ name: string; ms: number }> = [{ name: '00-entrada', ms: 1300 }];
{
  let at = INTRO_MS, n = 1;
  for (const s of SCREENS) {
    const per = s.ms / s.shots.length;
    s.shots.forEach((shot, k) => stills.push({ name: `${String(n++).padStart(2, '0')}-${shot}`, ms: at + k * per + Math.min(per * 0.7, per - 500) }));
    at += s.ms;
  }
  stills.push({ name: `${String(n).padStart(2, '0')}-final`, ms: total - 100 });
}
(window as unknown as { __reel: unknown }).__reel = { total, stills, render, ready: Promise.all([document.fonts.ready, loaded]) };
void Promise.all([document.fonts.ready, loaded]).then(() => render(0));
