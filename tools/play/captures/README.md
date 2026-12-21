# Capturas de la ficha de Google Play (1080 × 1920)

- `ca/`, `en/`, `gl/` y `eu/`: las capturas finales (titular + pantalla de la app en un móvil), en catalán, inglés, gallego y euskera
  (`gl` y `eu`, para cuando salga la versión con esos idiomas, a principios de 2027).
  Google Play deja subir **8** por idioma: se recomienda dejar fuera `5-fetes` (ya sale en `4-crea`).
- Para rehacerlas (con `npx vite --port 5174 --strictPort --host 127.0.0.1 --force` en marcha):
  1. `node tools/play/captures/raw.cjs ca` (y `en`): saca las pantallas de la app (carpeta `raw/`, no se guarda en git),
     con los datos de ejemplo de `e2e/fixtures/demo-ca.json`, modo oscuro y oro y la fecha fijada el 17 nov 2026.
  2. `node tools/play/captures/make.cjs ca` (y `en`): monta cada captura con su titular (`compose.html`).
- Los titulares están en `make.cjs`.
