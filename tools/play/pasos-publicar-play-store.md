# Cómo publicar Kasa Fit en Google Play · guía paso a paso

Guía para David (escrita el 29 nov 2026). Ve marcando cada casilla cuando esté hecha.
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
- [ ] 👤 Comprobar en Play Console › **Panel** que pone que ya se cumplen los requisitos (12 probadores, 14 días).

## Etapa 2 · Subir el build 20 a la prueba cerrada

El **build** es cada versión compilada de la app (el archivo `.aab` que se sube a Google Play).
El **workflow** es el proceso automático de GitHub que fabrica ese archivo a partir del código.

- [ ] 👤 En GitHub: repositorio **Ejercicios-en-casa** › pestaña **Actions** › **App Android** › **Run workflow**.
- [ ] 👤 Cuando acabe (unos minutos), descargar el archivo `.aab` que ha generado.
- [ ] 👤 Play Console › **Prueba** › **Prueba cerrada** › **Crear versión** › subir el `.aab`.
- [ ] 👤 Pegar las **Novetats** (textos más abajo, en «Textos para copiar») › **Guardar** › **Revisar versión** › **Enviar a revisión**.
- [ ] 👤 Cuando llegue al móvil, instalarla y 🤖 te paso la **lista de pruebas** (`tools/play/pruebas-movil.md`, apartado 0e)
      para ir comprobando que todo funciona: modo oscuro, grupos de tablas, ejercicios nuevos, etc.
- [ ] 👤🤖 Si sale algún error, se arregla y se compila otro build antes de seguir.

## Etapa 3 · Dejar preparada la ficha y los formularios (se puede hacer ya)

### 3a. Contenido de la app (Play Console › Política › **Contenido de la app**)
Que **no quede nada en rojo** ni pendiente:
- [ ] **Permisos de salud (Health Connect):** declarar los 4 permisos de escritura (ejercicio, calorías activas,
      frecuencia cardíaca y peso), explicar para qué se usan y poner el enlace a la política de privacidad.
- [ ] **Seguridad de los datos:** que los pagos los gestiona Google Play y la app no guarda datos de pago.
- [ ] **Clasificación de contenido** (cuestionario).
- [ ] **Público objetivo** (mayores de edad).
- [ ] **Anuncios:** «No tiene anuncios».
- [ ] **Acceso a la app:** se puede usar sin registrarse.
- [ ] **Política de privacidad:** enlace puesto.

### 3b. Ficha de la tienda (Play Console › Crecimiento › **Ficha de Play Store**)
- [ ] Nombre, descripción breve y descripción completa en **catalán** (principal) e **inglés**
      (textos en `tools/play/ficha-google-play.md`).
- [ ] **Capturas de pantalla** del móvil (mínimo 2; mejor 4-8).
- [ ] **Icono** (512×512).
- [x] **Gráfico de funciones** (1024×500): hecho el 29 nov 2026 → `tools/play/grafic/grafic-B-mobils.png` (también en el Drive,
      carpeta «Exercicis a casa»). Frase: «Entrena a casa, al teu ritme». 👤 Falta subirlo a Play Console.
- [ ] Categoría: **Salud y forma física**. Correo de contacto.

### 3c. Suscripción
- [x] Suscripción `premium` creada (0,99 €/mes y 9,99 €/año).
- [ ] 👤 Play Console › Configuración › **Pruebas de licencias**: tu cuenta de Google añadida, para probar la compra sin pagar.
- [ ] 👤 Probar la compra en el build 20.

## Etapa 4 · Pedir el acceso a producción (a partir del 2 dic 2026)

- [ ] 👤 Play Console › **Panel** › **Solicitar acceso a producción**.
- [ ] 👤 Responder las preguntas de Google. 🤖 Te preparo las respuestas con lo apuntado en el «Diario de la prueba».
      Preguntan cosas como:
      - ¿Cómo encontraste a los probadores?
      - ¿Qué tal fue la prueba? ¿Usaron la app?
      - ¿Qué opinaron? ¿Qué cambiaste gracias a ellos?
      - ¿Para quién es la app y qué la hace útil?
      - ¿Cómo sabes que está lista para publicarse?
- [ ] 👤 Enviar.

## Etapa 5 · Esperar a Google (hasta unos 7 días)

- [ ] 🔎 Google revisa la petición. Llega un correo con la respuesta.
- Si dicen que **no**: explican el motivo (a menudo, que la prueba no fue suficiente). Se corrige, se sigue con la
  prueba cerrada unos días más y se vuelve a pedir. No pasa nada grave.
- Mientras esperas, los probadores pueden seguir con la app.

## Etapa 6 · Publicar la primera versión

- [ ] 👤 Play Console › **Prueba** › **Prueba cerrada** › en la versión del build 20 › **Promocionar versión** › **Producción**.
      (Así se publica el mismo archivo ya probado, sin compilar otro.)
- [ ] 👤 Pegar las **Novetats** en catalán e inglés.
- [ ] 👤 **Países:** España (y los que quieras).
- [ ] 👤 Opcional: **lanzamiento escalonado** (p. ej. al 20 % de usuarios primero, y luego al 100 %).
- [ ] 👤 Opcional: activar la **publicación gestionada** (Resumen de la publicación). Así, cuando Google lo apruebe,
      eres tú quien pulsa «Publicar» y eliges el día.
- [ ] 👤 **Resumen de la publicación** › **Enviar a revisión**.
- [ ] 🔎 Google revisa la versión (de unas horas a unos días).
- [ ] 🎉 La app aparece en Play Store para todo el mundo.

## Etapa 7 · Después del lanzamiento

- [ ] 👤 Buscar «Kasa Fit» en Play Store desde un móvil y comprobar que sale bien.
- [ ] 👤 Hacer una compra real de la suscripción (y cancelarla si quieres) y probar un código de acceso.
- [ ] 👤 Avisar a los probadores y pedirles una **valoración** en Play Store.
- [ ] 👤🤖 Publicaciones de Instagram (ya escritas en el Drive, carpeta «Exercicis a casa») y campaña de Meta Ads.
- [ ] 🤖 **Versión 21:** gallego y euskera + polea de pesas. Con ella: ficha de Play en gallego y euskera
      y cambiar la última línea de las fichas a «En català, castellà, anglès, gallec i basc».
- Para cada versión nueva: primero a la prueba cerrada, se prueba, y luego «Promocionar versión › Producción».

---

## Textos para copiar

### Novetats del build 20 (catalán)
```
• Pilates: 25 exercicis, 3 taules fetes i objectiu al pla setmanal.
• Exercicis per temps o per repeticions, i sèries dins dels blocs.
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
• Pilates: 25 exercises, 3 ready-made routines and a goal in the weekly plan.
• Exercises by time or by reps, and sets inside blocks.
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

### Ficha de la tienda (nombre y descripciones)
Textos definitivos en `tools/play/ficha-google-play.md` (catalán, inglés y castellano actualizados el 29 nov 2026,
con el apartado «EN FORMA, AL TEU RITME»).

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
- (añadir aquí lo siguiente…)
