# Revisión de diseño y accesibilidad (30 nov 2026)

Cómo se hizo: 23 pantallas de la web (con datos de ejemplo, `tools/play/demo-data.ts`), en modo oscuro y claro, tema
oro (el de serie), a 390 px de ancho. Análisis automático con **axe-core 4** (WCAG 2.2 AA + buenas prácticas) y
revisión a ojo de las capturas.

## Resultado general
Bien: sin problemas graves de estructura, todos los botones tienen nombre, tamaños de toque correctos (WCAG 2.2),
la bienvenida, la guía, los avisos, «Crea-la per mi» y «Edita la taula» salen limpias. Lo que más falla es el
**contraste de colores**, casi todo por el tema oro.

## A. Contraste (importante)
1. **Texto blanco sobre oro** (tema oro, el de serie): 2,4:1 en oscuro y 4,0:1 en claro (mínimo 4,5:1).
   Afecta a los botones dorados («Anota el pes», «Pausa», «Desa», «Genial!», «Obre la música»), a las opciones
   marcadas (Home/Dona, chips del ninot, «Tot desbloquejat»), a la etiqueta «En ús» y a los días del calendario.
   Arreglo: texto oscuro sobre oro en modo oscuro y un oro algo más oscuro en modo claro.
2. **Texto dorado sobre fondo claro** (modo claro): fecha de Inicio (3,2), frase del día (3,4), «Mostra-ho tot» (3,5),
   nombre de la tabla en el historial (3,2). Arreglo: un dorado más oscuro solo para textos.
3. **Colores de los bloques como texto en modo claro**: «ESCALFAMENT» naranja (2,4), etiqueta del bloque en el
   entrenamiento (2,1), turquesa (2,7-3,1), rosa (3,0), ámbar de las diferencias del resumen y del % de medallas (2,0),
   rojo de «Esborra» (2,4). Arreglo: versión más oscura de cada color para el texto (el fondo no cambia).
4. Azul de «Força» sobre oscuro: 4,0. Días de otros meses en el calendario: 1,3 (están apagados a propósito).

## B. Estructura para lectores de pantalla (menor)
5. Títulos que saltan de nivel (h1 → h3) en Historial, Medalles, Les meves dades y Ninot; y pantallas sin título
   principal (entrenamiento, día del historial, resúmenes).
6. La ficha de una medalla no tiene nombre de diálogo; los anillos de Inicio usan `role=button` en un `div`.

## C. Diseño (a ojo, para decidir)
7. Inicio: «Edita» y «Canvia de taula» (texto blanco sobre oro translúcido) se leen poco y «Canvia de taula» ocupa
   dos líneas.
8. «Taula lliure» usa el mismo icono ⇄ que «Canvia de taula».
9. Barra inferior: «Les meves dades» va en dos líneas (las demás en una).
10. Miniaturas de los ejercicios en la lista del bloque: Fit sale muy pequeño dentro del cuadro.

Puntos fuertes: jerarquía clara (un solo botón principal por pantalla), tarjetas coherentes, colores de bloque
consistentes en toda la app, pantalla de entrenamiento muy limpia (cronómetro grande, 3 botones grandes).

## Arreglado (30 nov 2026)
- A y B: tokens `--accent-fill` (relleno con texto legible), `--amber`, colores de bloque más oscuros en modo claro,
  oro con texto oscuro en modo oscuro y más oscuro en claro, tarjeta principal del tema oro más oscura, botones de cristal
  con fondo oscuro; títulos en orden (h1 → h2 → h3, los antiguos h3 son h2 con `data-h="3"`) y título principal en
  todas las pantallas; nombre del diálogo de medalla.
- C: «Canvia» en vez de «Canvia de taula», icono propio de la taula lliure (`freeList`), pestaña «Dades», miniaturas
  cuadradas más cerca (`object-view-box`).
- Comprobado con axe: **0 fallos** en las 23 pantallas (oro, claro y oscuro) y en las pestañas y la ficha de ejercicio
  de los 7 temas de color (claro y oscuro).
