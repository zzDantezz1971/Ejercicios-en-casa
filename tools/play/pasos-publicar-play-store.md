# Cómo publicar Kasa Fit en Google Play · guía paso a paso

Guía para David (escrita el 29 nov 2026, actualizada el 30 nov 2026). Ve marcando cada casilla cuando esté hecha.
Al lado de cada paso pone **quién** lo hace: 👤 tú · 🤖 Claude · 🔎 Google.

**Dónde estamos ahora:** la app está en **prueba cerrada** con el build 19 y 12 probadores (desde el 18 nov 2026).
Para cuentas personales, Google no deja publicar hasta que hay **12 probadores durante 14 días seguidos**.

---

## Resumen de un vistazo

| Etapa | Qué pasa | Cuándo (aprox.) |
|---|---|---|
| 1. Acabar la prueba cerrada | Esperar a que se cumplan los 14 días | hasta el **2 dic 2026** |
| 2. Subir el build 20 | Versión con todas las mejoras hechas | justo después |
| 3. Preparar ficha y formularios | Textos, imágenes y apartados de Play Console | mientras tanto |
| 4. Pedir acceso a producción | Responder las preguntas de Google | cuando acaben los 14 días |
| 5. Esperar a Google | Google revisa la petición | hasta ~7 días |
| 6. Publicar | Crear la versión de producción | cuando lo aprueben |
| 7. Después | Comprobar compras, publicidad, versión 21 | después del lanzamiento |

---

## Etapa 1 · Acabar la prueba cerrada (hasta el 2 dic 2026)

- [ ] 👤 Que **ningún probador se salga** del grupo de Google ni desinstale la app antes del 2 dic.
      Si alguno se va, el contador puede volver a empezar: mejor tener 1-2 probadores de más.
- [ ] 👤 Ir **apuntando lo que dicen los probadores** (ver la sección «Diario de la prueba» al final).
      Basta con contármelo y 🤖 lo apunto aquí.
- [x] 👤 Comprobar en Play Console › **Panel** que pone que ya se cumplen los requisitos (12 probadores, 14 días). **Hecho el 2 dic 2026.**

## Etapa 2 · Subir el build 20 a la prueba cerrada

El **build** es cada versión compilada de la app (el archivo `.aab` que se sube a Google Play).
El **workflow** es el proceso automático de GitHub que fabrica ese archivo a partir del código.

- [x] 🤖 En GitHub: repositorio **Ejercicios-en-casa** › pestaña **Actions** › **App Android** › **Run workflow**. **Build 20 hecho el 2 dic 2026.**
- [x] 👤 Cuando acabe (unos minutos), descargar el archivo `.aab` que ha generado (**con la sesión de GitHub iniciada**: si no, no deja descargarlo).
- [x] 👤 Play Console › **Prueba** › **Prueba cerrada** › **Crear versión** › subir el `.aab`.
- [x] 👤 Pegar las **Novetats** (textos más abajo, en «Textos para copiar») › **Guardar** › **Revisar versión** › **Enviar a revisión**
      (si no sale el botón: **Resumen de la publicación** › «Enviar cambios para revisión»). **Enviado el 2 dic 2026.**
- [ ] 👤 Cuando llegue al móvil, instalarla y 🤖 te paso la **lista de pruebas** (`tools/play/pruebas-movil.md`, apartado 0e)
      para ir comprobando que todo funciona: modo oscuro, grupos de tablas, ejercicios nuevos, etc.
- [ ] 👤🤖 Si sale algún error, se arregla y se compila otro build antes de seguir.

## Etapa 3 · Dejar preparada la ficha y los formularios (se puede hacer ya)

### 3a. Contenido de la app (Play Console › Monitorizar y mejorar › Política y programas › **Contenido de la app**)
Que **no quede nada en rojo** ni pendiente. ✅ **3 dic 2026: «Ya estás al día», no falta nada.**
- [ ] **Permisos de salud (Health Connect):** declarar los 4 permisos de escritura (ejercicio, calorías activas,
      frecuencia cardíaca y peso), explicar para qué se usan y poner el enlace a la política de privacidad.
- [x] **Seguridad de los datos:** actualizada y **enviada a revisión el 30 nov 2026** (identificador cifrado del móvil para
      los códigos: recogido, opcional, no compartido). Solo falta que Google la apruebe.
- [ ] **Clasificación de contenido** (cuestionario).
- [ ] **Público objetivo** (mayores de edad).
- [ ] **Anuncios:** «No tiene anuncios».
- [ ] **Acceso a la app:** se puede usar sin registrarse.
- [x] **Política de privacidad:** actualizada el 30 nov 2026 (apartado «Códigos de acceso»). Enlace:
      https://zzdantezz1971.github.io/kasa-fit-privacidad/privacidad.html

### 3b. Ficha de la tienda (Play Console › Crecimiento › **Ficha de Play Store**)
**Orden de los idiomas de la ficha (decidido el 3 dic 2026):** 1) catalán (principal) e inglés; 2) gallego y euskera
(con la versión 21); 3) por último, castellano. Sin ficha en castellano, quien tiene el móvil en castellano ve la catalana
(y la encuentra buscando en catalán). Cuando se añada la castellana: título «Kasa Fitness: Entreno en casa» y una línea
final con las palabras en catalán («Kasa Fit: Exercicis a casa») para no perder esas búsquedas. Añadir un idioma a la
ficha no necesita publicar una versión nueva de la app.
- [ ] Nombre, descripción breve y descripción completa en **catalán** (principal) e **inglés**
      (textos más abajo, en «Textos para copiar»; ya llevan el apartado nuevo «En forma, al teu ritme»).
- [x] **Capturas de pantalla** nuevas (30 nov 2026): 8 en catalán y 8 en inglés, 1080 × 1920, en el Drive
      (carpeta «Exercicis a casa › Kasa Fit · Captures Google Play») y en `tools/play/captures/`. 👤 Falta subirlas a Play Console.
- [ ] **Icono** (512×512).
- [x] **Gráfico de funciones** (1024×500): hecho el 29 nov 2026 → `tools/play/grafic/grafic-B-mobils.png` (también en el Drive,
      carpeta «Exercicis a casa»). Frase: «Entrena a casa, al teu ritme». 👤 Falta subirlo a Play Console.
- [ ] Categoría: **Salud y forma física**. Correo de contacto.

### 3c. Suscripción
- [x] Suscripción `premium` creada: **1,99 €/mes y 19,99 €/año** (subida el 30 nov 2026), con **7 días de prueba gratis**
      (ofertas `prueba-7-dias-mensual` y `prueba-7-dias-anual`).
- [ ] 👤 Play Console › Configuración › **Pruebas de licencias**: tu cuenta de Google añadida, para probar la compra sin pagar.
- [ ] 👤 Probar la compra en el build 20.

### 3d. Servidor de los códigos de acceso (hecho el 30 nov 2026)
- [x] Servidor en Cloudflare (gratis): cada código vale en **2 móviles** como mucho.
- [x] **Página de administración** (ver códigos, liberar un móvil, anular un código):
      https://kasafit-codis.exercicisacasa-app-088.workers.dev/admin (con tu contraseña de administración).
- [ ] 👤 Probarlo con el build 20 (activar un código, un 2.º móvil, un 3.º rechazado).

## Etapa 4 · Pedir el acceso a producción (a partir del 2 dic 2026)

- [x] 👤 Play Console › **Panel** › **Solicitar acceso a producción**. **Pedido el 2 dic 2026.**
- [ ] 👤 Responder las preguntas de Google. 🤖 Te preparo las respuestas con lo apuntado en el «Diario de la prueba».
      Preguntan cosas como:
      - ¿Cómo encontraste a los probadores?
      - ¿Qué tal fue la prueba? ¿Usaron la app?
      - ¿Qué opinaron? ¿Qué cambiaste gracias a ellos?
      - ¿Para quién es la app y qué la hace útil?
      - ¿Cómo sabes que está lista para publicarse?
- [x] 👤 Enviar. Respuestas enviadas (máx. 300 caracteres cada una):
      - *Valor:* Kasa Fit ayuda a entrenar en casa con constancia, sin cuenta ni anuncios: más de 200 ejercicios explicados en 3D,
        rutinas propias o hechas por la app, plan semanal, voz guía, historial, calorías y peso. En catalán, castellano e inglés,
        y los datos solo en el móvil.
      - *Audiencia:* Adultos que quieren entrenar en casa sin gimnasio: quien empieza de cero o tiene poco tiempo, quien quiere
        perder peso o ser constante y quien ya entrena con mancuernas o bandas. Especialmente hablantes de catalán, con pocas
        apps de ejercicio en su lengua. No es para menores.
      - *Cambios por la prueba:* Con sus opiniones añadimos la tabla libre (ejercicios de cualquier tipo en el orden que quieras,
        con series y descansos), modo oscuro, Pilates, repeticiones, grupos de tablas y un pulso más claro. Arranca más rápido,
        aclaramos el Prémium y corregimos errores. Llegará la polea de pesas.
      - *Por qué está lista:* Tras 14 días con 12 probadores usándola de verdad, corregimos todo lo que encontraron y ya no
        aparecen errores graves ni cierres. Cada cambio pasa cientos de pruebas automáticas y lo probamos en varios móviles.
        La última versión reúne lo que pidieron y funciona de forma estable.

## Etapa 5 · Esperar a Google (hasta unos 7 días)

✅ **3 dic 2026: acceso a producción concedido.**

- [ ] 🔎 Google revisa la petición. Llega un correo con la respuesta.
- Si dicen que **no**: explican el motivo (a menudo, que la prueba no fue suficiente). Se corrige, se sigue con la
  prueba cerrada unos días más y se vuelve a pedir. No pasa nada grave.
- Mientras esperas, los probadores pueden seguir con la app.

## Etapa 6 · Publicar la primera versión

- [x] 👤 Play Console › **Prueba** › **Prueba cerrada** › en la versión del build 20 › **Promocionar versión** › **Producción**.
      (Si dice «El canal ya tiene una versión en borrador»: Producción › Versiones › editar ese borrador.)
      (Así se publica el mismo archivo ya probado, sin compilar otro.)
- [x] 👤 Pegar las **Novetats** en catalán e inglés (la ficha inglesa es **en-GB**: las notas van con `<en-GB>`).
- [x] 👤 **Países:** España y Ecuador (3 dic 2026; Ecuador a propósito: familia y amigos). Andorra se puede añadir más adelante.
- [ ] 👤 Opcional: **lanzamiento escalonado** (p. ej. al 20 % de usuarios primero, y luego al 100 %).
- [ ] 👤 Opcional: activar la **publicación gestionada** (Resumen de la publicación). Así, cuando Google lo apruebe,
      eres tú quien pulsa «Publicar» y eliges el día.
- [x] 👤 **Resumen de la publicación** › **Enviar a revisión**. **Enviado el 3 dic 2026, 19:55** (lanzamiento completo, 100 %).
- [x] 🔎 Google revisa la versión (de unas horas a unos días). **Aprobada en 9 minutos.**
- [x] 🎉 La app aparece en Play Store para todo el mundo. **¡PUBLICADA el 3 dic 2026 a las 20:03!** (envío 6, España y Ecuador)
      https://play.google.com/store/apps/details?id=cat.exercicisacasa.app

## Etapa 7 · Después del lanzamiento

**Kasa Apps (hecho el 7-8 dic 2026):**
- Dominio propio **kasaapps.cat** (CDmon, 1 año, sin renovación automática: recordatorio el 7 nov 2027).
  DNS: 4 registros A de «@» a GitHub Pages (185.199.108-111.153) y CNAME «www» → zzdantezz1971.github.io.
- Web **https://kasaapps.cat** (repositorio `kasaapps-web`, GitHub Pages, rama main) con la tarjeta de Kasa Fit.
  Enlace corto **kasaapps.cat/kasafit** → Kasa Fit en Google Play (para Instagram).
- Correo **info@kasaapps.cat** (redirección de CDmon al Gmail de la app). Puesto en Play Console como correo de contacto.
- Play Console: sitio web **https://kasaapps.cat** (cuenta y ficha). Nombre de desarrollador **Kasa Apps**.
- La dirección pública es la de casa (sale porque eres «comerciante», ley europea DSA). Decidido el 8 dic 2026:
  se queda así por ahora. Si algún día se quiere cambiar: una dirección real que no sea la de casa (gestor, oficina
  virtual) desde el perfil de pagos de Google.

- [ ] 👤 **Nombre de desarrollador: «Kasa Apps»** (decidido el 3 dic 2026; antes «DavidRS»). Para todas las apps.
      Play Console › Configuración › Detalles de la cuenta › Nombre de desarrollador.
- [ ] 👤 **Categoría: «Salud y fitness»** (salía «Salud y bienestar»): Presencia en la tienda › Configuración de la
      tienda › Categoría › Resumen de la publicación › Enviar cambios para revisión.
- [ ] 👤 **Añadir Andorra** (catalán, euro): Producción › **Países o regiones** › Añadir › Andorra › Guardar ›
      Resumen de la publicación › Enviar cambios para revisión. Hacerlo cuando la app ya esté publicada (antes reiniciaría la revisión).
- [ ] 👤 Buscar «Kasa Fit» en Play Store desde un móvil y comprobar que sale bien.
- [ ] 👤 Hacer una compra real de la suscripción (y cancelarla si quieres) y probar un código de acceso.
- [ ] 👤 Avisar a los probadores y pedirles una **valoración** en Play Store.
- [ ] 👤🤖 Publicaciones de Instagram (ya escritas en el Drive, carpeta «Exercicis a casa») y campaña de Meta Ads.
- [ ] 🤖 **Versión 21:** gallego y euskera + polea de pesas. Con ella: ficha de Play en gallego y euskera
      y cambiar la última línea de las fichas a «En català, castellà, anglès, gallec i basc».
- Para cada versión nueva: primero a la prueba cerrada, se prueba, y luego «Promocionar versión › Producción».
- [ ] 🤖👤 **Mirar la posibilidad de publicar en Huawei AppGallery** (los Huawei desde 2019 no tienen Google Play).
      Comprobar: normas de AppGallery para suscripciones (si obliga a usar su sistema de pago, Huawei IAP, o si se
      puede publicar con el Prémium solo por códigos), cuenta de desarrollador (gratuita, con verificación de
      identidad), y qué partes de la app dependen de Google (compras, Health Connect, valoración en Play).

---

## Textos para copiar

### Novetats del build 20 (catalán)
```
• Prova el Prèmium 7 dies gratis.
• Pilates: 25 exercicis, 3 taules fetes i objectiu al pla setmanal.
• Exercicis per temps o per repeticions, i sèries dins dels blocs.
• Arrossega exercicis dins i fora de les sèries.
• «Vols música?» abans de començar.
• Mode fosc, i ordena i agrupa les teves taules.
• Gràfica del pols en gran.
• L’app arrenca més de pressa.
• Codis d’accés: valen en dos mòbils.
• Valora Kasa Fit des de Configuració.
• Petites correccions.
```

### Novetats del build 20 (inglés)
```
• Try Premium free for 7 days.
• Pilates: 25 exercises, 3 ready-made routines and a goal in the weekly plan.
• Exercises by time or by reps, and sets inside blocks.
• Drag exercises into and out of sets.
• “Want music?” before you start.
• Dark mode, and sort and group your routines.
• Bigger heart rate chart.
• The app starts faster.
• Access codes: they work on two phones.
• Rate Kasa Fit from Settings.
• Small fixes.
```

### Novetats de la versión 21 (catalán)
```
• Ara també en gallec i basc. La veu, amb l’app gratuïta AhoTTS: Kasa Fit t’explica com tenir-la en pocs tocs.
```

### Ficha de la tienda en catalán (principal)
#### Nom de l’app (màx. 30)
Només el títol de la fitxa diu «Kasa Fitness» (per la cerca «fitness»); l’app, la icona i la resta continuen sent Kasa Fit.
```
Kasa Fitness: Exercicis a casa
```

#### Descripció breu (màx. 80)
```
El teu gimnàs a casa: rutines, pilates, estiraments i més. Sense anuncis.
```

#### Descripció completa
```
Entrena a casa amb rutines fetes a la teva mida: escalfament, peses, abdominals, pilates i estiraments.

EN FORMA, AL TEU RITME
Uns quants minuts al dia ja fan molt: guanyes força i flexibilitat, et mous amb més facilitat, tens més energia i acabes l’entrenament amb més bon humor. Tant si comences de zero com si ja entrenes, l’app s’adapta a tu.

Si vols perdre pes, Kasa Fit t’ajuda a ser constant, que és el que de debò funciona: et diu les calories que gastes en cada entrenament, et deixa fixar-te un objectiu de pes i et mostra com avances setmana a setmana. Amb el pla setmanal, els recordatoris i les medalles, entrenar es converteix en un hàbit.

COMENÇA EN SEGONS
Res de registres ni de formularis interminables. Obre l’app, tria l’idioma i a entrenar: en pocs segons ja hi ets. Només et demanem unes poques dades per calcular les calories, i fins i tot aquestes són opcionals.

Cada exercici t’explica com es fa i t’assenyala en vermell els músculs que treballes i en turquesa els que estires.

QUÈ POTS FER
• Crear les teves taules amb més de 200 exercicis, per temps o per repeticions, i triar el pes (manuelles, pesa russa o barra).
• Fer taules lliures, sense blocs: els exercicis que vulguis, en l’ordre que vulguis, amb sèries i descansos.
• Que l’app et faci la taula, triar-ne una de feta o seguir un pla setmanal amb recordatoris.
• Entrenar amb compte enrere, avisos per veu i vibració, la pantalla sempre encesa i la teva música.
• Connectar un rellotge o un pulsòmetre per Bluetooth i veure el pols mentre entrenes.
• Consultar l’historial al calendari, els minuts de cada setmana i el resum de cada mes.
• Apuntar el pes, fixar-te un objectiu i veure’n l’evolució i l’IMC.
• Guanyar medalles per la constància, el temps, les calories i molt més.
• Posar-te objectius setmanals de minuts i calories.
• Ordenar les teves taules i agrupar-les com vulguis.

LES TEVES DADES SÓN TEVES
• No cal crear cap compte.
• Tot es guarda només al teu mòbil, i entra a la còpia automàtica d’Android.
• Sense anuncis i sense seguiment.
• Pots fer i recuperar còpies de seguretat quan vulguis.

GRATIS I PRÈMIUM
Gratis: tots els exercicis, una taula i l’historial de la setmana. Amb Prèmium (mensual o anual) ho tens tot: «Crea-la per mi», taules fetes, pla setmanal, resums, objectiu de pes, temes i més. Prova’l 7 dies gratis: si el cancel·les abans, no pagues res. Es paga i es cancel·la a Google Play.

En català, castellà i anglès.
```

### Ficha de la tienda en inglés
#### App name (max. 30)
```
Kasa Fitness: Home Workout
```

#### Short description (max. 80)
```
Your home gym: routines, Pilates, stretching and more. No ads.
```

#### Full description
```
Train at home with routines made to fit you: warm-up, weights, abs, Pilates and stretching.

GET FIT AT YOUR OWN PACE
A few minutes a day go a long way: you gain strength and flexibility, move more easily, have more energy and finish each workout in a better mood. Whether you’re starting from scratch or already train, the app adapts to you.

If you want to lose weight, Kasa Fit helps you stay consistent, which is what really works: it shows the calories you burn in each workout, lets you set a weight goal and shows your progress week by week. With the weekly plan, reminders and medals, training becomes a habit.

START IN SECONDS
No sign-up and no endless forms. Open the app, pick your language and start training: you’re in within seconds. We only ask for a few details to work out calories, and even those are optional.

Each exercise explains how to do it and highlights in red the muscles you work and in teal the ones you stretch.

WHAT YOU CAN DO
• Build your own routines from over 200 exercises, by time or by reps, and choose the weight (dumbbells, kettlebell or barbell).
• Make free routines without blocks: the exercises you want, in the order you want, with sets and rests.
• Let the app build a routine for you, pick a ready-made one or follow a weekly plan with reminders.
• Train with a countdown, voice and vibration cues, the screen always on and your music.
• Connect a watch or heart rate monitor over Bluetooth and see your heart rate as you train.
• Check your history on the calendar, your minutes each week and your monthly summary.
• Log your weight, set a goal and follow your progress and BMI.
• Earn medals for consistency, time, calories and much more.
• Set weekly goals for minutes and calories.
• Sort your routines and group them as you like.

YOUR DATA IS YOURS
• No account needed.
• Everything is stored only on your phone, and included in Android’s automatic backup.
• No ads and no tracking.
• Make and restore backups whenever you like.

FREE AND PREMIUM
Free: every exercise, one routine and this week’s history. With Premium (monthly or yearly) you get everything: “Make it for me”, ready-made routines, weekly plan, summaries, weight goal, themes and more. Try it free for 7 days: cancel before then and you pay nothing. Payment and cancellation are handled in Google Play.

In Catalan, Spanish and English.
```

---

## Diario de la prueba (para las preguntas de Google)

Apunta aquí todo lo que digan los probadores y lo que se haya cambiado. Fecha · quién · qué dijo · qué se hizo.

- **18 nov 2026:** se llega a los 12 probadores (familia, amigos y conocidos, por un grupo de Google).
- **18 nov 2026:** un probador pide un modo suave para personas con dolor crónico (su hermano tiene fibromialgia).
  → Apuntado para una versión futura.
- **18 nov 2026:** un probador pide la **polea de pesas** como material. → Entra en la versión 21.
- **nov 2026:** cambios hechos durante la prueba (van en el build 20): modo oscuro, grupos de tablas, orden propio de
  los bloques, Pilates, ejercicios nuevos, el botón «atrás» cierra la app de verdad, gráfica del pulso más clara.
- **nov 2026:** se preparan el gallego y el euskera (versión 21), con ayuda para tener la voz con AhoTTS.
- **30 nov 2026:** valoración en Google Play dentro de la app, códigos de acceso limitados a 2 móviles (servidor propio)
  y la app arranca más rápido (de 5 a 3,5 segundos con conexión lenta).
- **30 nov 2026:** a partir de un grupo de opinión, el Prémium pasa a 1,99 €/mes o 19,99 €/año con **7 días de prueba
  gratis**, y la pantalla de Prémium se ordena para que se entienda mejor (los planes arriba, cómo funciona la prueba,
  qué incluye).
- **1 dic 2026:** «Cambiar un ejercicio» usa la misma pantalla que «Añadir ejercicios» (favoritos, Pilates, buscador);
  las series se pueden ampliar y los ejercicios se arrastran dentro o fuera de ellas; la web se actualiza sola al abrirla.
- **2 dic 2026:** arreglado el muñeco del «Crunch amb manuella» (los brazos atravesaban el pecho).
- **2-3 dic 2026:** se cumplen los 14 días de prueba cerrada con 12 probadores.
- (añadir aquí lo siguiente…)
