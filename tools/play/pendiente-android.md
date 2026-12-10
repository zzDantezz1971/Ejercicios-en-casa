# Pendiente para la versión Android (antes de subirla a Play Store)

**Guía paso a paso para publicar (con casillas): `tools/play/pasos-publicar-play-store.md`.**

## Build 23 (anotado 10 dic 2026)

- **Imagen de Instagram de la «Rutina de la setmana»** (estilo azul del anuncio «El teu gimnàs a casa»): hacerla
  cuando salga el build 23. Texto: «La tens a l'app: Nova taula › Taules fetes › Rutina de la setmana» (Prèmium).
- **Calendario de Instagram**: retocar la 04 (21 dic, nombra «Taula buida») y cambiar la 14 (20 ene, «Crea una taula
  buida»), porque el build 21 quita la taula buida.

## Para más adelante (anotado 29 nov 2026)

- **Ficha de Google Play en gallego y euskera** (para la versión 21, que trae los dos idiomas): traducir a gl y eu la
  descripción corta y la larga de `tools/play/ficha-google-play.md`, y decidir si se hacen capturas en esos idiomas.
- **Probar en el móvil la voz con AhoTTS** cuando haya build: los 3 toques desde Configuració › Veu y el aviso al
  cambiar de idioma (pruebas en `tools/play/pruebas-movil.md`, apartado 0e).

- ✅ Hecho (falta probarlo en el móvil): **bajar la música cuando habla la app** (foco de audio «transitorio, se puede
  bajar»; `src/services/MusicDuck.ts` + `KasaNativePlugin.java`), con interruptor en Configuració › Avisos; **barras del
  sistema** del color del tema (iconos oscuros en el claro); botón **Música** en el entrenamiento (pausa y abre Spotify
  o la app de música del móvil). Sin controlar Spotify desde la app: Spotify solo lo permite a 25 usuarios en apps de particulares.
- ✅ Gráfico de la ficha de Play nuevo (29 nov 2026): `tools/play/grafic/grafic-B-mobils.png` (falta subirlo a Play Console).
- Compilar con el workflow manual de Android y probar el APK: **lista de pruebas en `tools/play/pruebas-movil.md`**
  (recordársela a David cuando instale la app de prueba).
- Crear la app en Play Console cuando acabe la verificación; prueba cerrada.

## Suscripción (1,99 €/mes o 19,99 €/año, 7 días de prueba gratis; decidido el 30 nov 2026, ver `tools/play/estudio-precio.md`)

**30 nov 2026:** precio subido a 1,99 € / 19,99 € y oferta de prueba gratis de 7 días en los dos planes base
(Play Console). La app ya elige la oferta con prueba si la cuenta puede usarla (`Access.offers()`).

**Estado (17 nov 2026): HECHO en Play Console** — perfil de pagos creado; suscripción `premium` (nombre «Kasa Fit Prèmium»,
ventajas en ca/es/en-GB) con planes base `mensual` (0,99 €) y `anual` (9,99 €) activos, precios convertidos a todos los
países. Notificaciones en tiempo real desactivadas (no hay servidor). Falta: pruebas de licencias y probar la compra en el build 16.

La app ya lo tiene programado (`src/services/Access.ts`, pantalla `PaywallScreen`). Modelo (nov 2026): versión gratis con
todos los ejercicios, una sola tabla (con «Tabla vacía») y el historial de la semana en curso; «Créala por mí»,
tablas hechas, plan de la semana, resúmenes, objetivo de peso, personalizar el muñeco, temas de color, copia de seguridad y algunos avisos
son de Prémium. La suscripción o un código lo desbloquean todo. Solo afecta a la app de Google Play; la web no se cobra (en Configuración hay
una vista previa de la versión gratis). Falta configurarlo en Google:

1. Play Console › Configuración › **Perfil de pagos** (datos fiscales y cuenta bancaria).
2. Subir la app (aunque sea a prueba interna) para que Play Console deje crear productos.
3. Monetización › Productos › **Suscripciones** › crear la suscripción con ID **`premium`**.
4. Dentro, dos **planes base** de renovación automática:
   - ID **`mensual`**: 1 mes, 0,99 €.
   - ID **`anual`**: 1 año, 9,99 €.
5. **Sin oferta de prueba gratis**: la versión gratis de la app ya sirve para probarla. Activar los dos planes.
6. Para probar sin pagar: Configuración › **Pruebas de licencias** › añadir tu cuenta de Google.
7. Ficha de Play: indicar que la app tiene compras dentro de la aplicación; en Seguridad de los datos, que los pagos los
   gestiona Google Play (la app no guarda datos de pago).

## Códigos de acceso gratis

- Generador (privado): https://claude.ai/artifact/EKvF3G6CsbJ1gFWQ4ApaAW — crea la clave y los códigos.
- La clave va como secreto de GitHub **`ACCESS_CODE_SECRET`** (Settings › Secrets and variables › Actions) antes de
  compilar la app con el workflow «App Android». Sin ese secreto, los códigos no funcionan.
- ✅ **Servidor de activaciones (30 nov 2026, Cloudflare, plan gratis):** cada código vale en **2 móviles** como mucho.
  - **Administración (ver códigos, liberar un móvil, anular):** https://kasafit-codis.exercicisacasa-app-088.workers.dev/admin
    (contraseña: el secreto `ACTIVATION_ADMIN_PASSWORD`).
  - Código en `worker/`; se sube con el workflow «Servidor d'activacions» (solo y cada vez que cambia el servidor).
    Secretos de GitHub: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `ACCESS_CODE_SECRET`, `ACTIVATION_ADMIN_PASSWORD`.
  - La app lleva solo la clave pública (la saca el workflow de Android de `ACCESS_CODE_SECRET`); la secreta está en el servidor.
  - Para anular un código ya no hace falta publicar versión: botón «Anular» en la administración (la app lo nota en ≤3 días con conexión).
  - Política de privacidad: apartado «Codis d’accés / Códigos de acceso / Access codes» escrito en `public/privacidad.html`
    (30 nov 2026). **Pendiente: copiarlo al repositorio `kasa-fit-privacidad`** (es la dirección que tiene Play Console).
  - **Pendiente, Play Console › Contenido de la app › Seguridad de los datos** (añadir a lo que ya había):
    - Tipo de datos: **Identificadores de dispositivo u otros identificadores** → **Recogidos: sí** · **Compartidos: no**.
    - ¿Se tratan de forma efímera? **No** (se guardan en el servidor).
    - ¿Obligatorio u opcional? **Opcional** (solo si el usuario activa un código).
    - Finalidad: **Funcionalidad de la aplicación** y **Prevención de fraudes, seguridad y cumplimiento**.
    - Datos cifrados en tránsito: **Sí** (HTTPS). Los usuarios pueden pedir que se eliminen sus datos: **Sí** (por correo).

## Prueba cerrada (después del build 19)

Los probadores se apuntan solos a un **Grupo de Google** con el Gmail que usan en Play Store. Requisito de Google
para cuentas personales: **al menos 12 probadores apuntados durante 14 días seguidos** antes de pedir el acceso a producción.

1. **Grupo de Google** (groups.google.com): crear el grupo (p. ej. «Kasa Fit probadors»), tipo de correo
   `...@googlegroups.com`; en Configuración: «Quién puede unirse: cualquier persona en la web» (o «Pedir unirse» si se
   quieren aprobar a mano); que no se pueda ver la lista de miembros. Copiar el enlace del grupo.
2. Play Console › **Contenido de la app**: que no quede nada en rojo (sobre todo **Permisos de salud / Health Connect**,
   Seguridad de los datos, Clasificación de contenido, Público objetivo, Anuncios = no, Acceso a la app).
3. Play Console › Prueba › **Prueba cerrada** › pista «Alpha» (o crear una) › pestaña **Testers**: «Grupos de Google» →
   pegar el correo del grupo. Guardar.
4. **Países**: España (y los que se quieran).
5. **Versión**: en Prueba interna, «Promocionar versión › Prueba cerrada» del build 19 (o subir el mismo .aab).
6. **Resumen de la publicación › Enviar cambios a revisión.** La primera revisión puede tardar unos días.
7. Aprobada: en Testers, copiar el **enlace para unirse** («Unirse en la web» / opt-in).
8. Mensaje a los probadores (orden importante): ① unirse al grupo con su Gmail de Play Store; ② abrir el enlace de
   prueba y pulsar «Convertirse en tester»; ③ instalar desde Play Store (enlace de la ficha). Que no se salgan del
   grupo ni desinstalen durante los 14 días.
9. Prémium para probadores: un **código de acceso** para cada uno (generador) o añadir su Gmail a Pruebas de licencias
   (compras de prueba sin cobro). Si no, la suscripción se cobra de verdad.
10. Pasados 14 días con ≥12 probadores: Panel › **Solicitar acceso a producción** (preguntas sobre la prueba: cuántos,
    qué opinaron, qué se cambió). Mientras tanto, ir subiendo versiones a la prueba cerrada con lo que digan.

## Versión 1.1 (después del lanzamiento)

- **Health Connect: HECHO (adelantado a la 1.0).** Configuració › Apps de salut: interruptor «Desa els entrenaments a
  Health Connect» (solo app Android, Android 9+; en 9-13 con botón para instalarlo). Solo ESCRIBE: sesión de fuerza,
  calorías activas, pulsaciones del reloj y peso. Código: android/.../KasaHealthPlugin.kt y HealthPrivacyActivity.kt,
  src/services/Health.ts. Política de privacidad actualizada (también en kasa-fit-privacidad, sección #health-connect).
  - Pendiente en Play Console: Contenido de la app › Permisos de salud (Health Connect): declarar los 4 permisos de
    escritura (ejercicio, calorías activas, frecuencia cardíaca, peso), explicar el uso y enlazar la política.
- Más adelante, si hace falta: servidor de activaciones de los códigos (ver arriba), app para iPhone, ficha de Play en castellano.

## Ideas para más adelante
- **Lista completa de ideas para versiones futuras: `tools/play/ideas-versiones-futuras.md`.**
- «Mode esquena» dentro de Kasa Fit (o un plan semanal de espalda bien trabajado): ver si se usa antes de pensar en una
  app dedicada. Si un día se hace app aparte: contenido propio (programas progresivos, niveles según el dolor, consejos
  de postura), revisión de un fisioterapeuta, avisos de salud y su propia prueba cerrada de 12 personas y 14 días.
