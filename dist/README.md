# Guía de Instalación Local (`dist/`)

## Google Chrome / Microsoft Edge (carga descomprimida)

1. Genera la compilación ejecutando:
   ```bash
   npm run build
   ```
   (o descarga `ChalaText_<version>.chromium.zip` / `ChalaText_<version>.edge.zip` desde GitHub Releases y descomprímelo).
2. Abre `chrome://extensions/` en Chrome o `edge://extensions/` en Microsoft Edge.
3. Activa el **Modo de desarrollador**.
4. Haz clic en **Cargar descomprimida** y selecciona la carpeta `dist/build/ChalaText.chromium/`.

## Mozilla Firefox (carga temporal)

1. Abre `about:debugging#/runtime/this-firefox`.
2. Haz clic en **Cargar complemento temporal…** y selecciona `store/paquetes/ChalaText_0.1.1.firefox.zip`.

> Nota: En Firefox no existe la IA integrada de Chrome (Gemini Nano), por lo que ChalaText funcionará usando tu clave de API en la nube (Gemini u OpenAI) desde Opciones.

## Compatibilidad

- **Chrome / Edge / Chromium:** versión `>= 138` recomendada para IA integrada (también funciona en versiones anteriores con API en la nube).
- **Mozilla Firefox:** versión `>= 140.0` (solo modo nube).
