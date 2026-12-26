# ChalaText

Corrector ortográfico y parafraseador de texto híbrido (Manifest V3) perteneciente a la **Suite Chala**.

Selecciona texto en cualquier página web (o dentro de campos editables como formularios, correos o chats) y usa el botón flotante o el menú contextual (**clic derecho → ChalaText**) para:

- **Corregir:** ortografía, gramática, puntuación y tildes.
- **Parafrasear:** en 4 tonos/longitudes (**Formal**, **Informal**, **Más corto**, **Más largo**).
- **Copiar** el resultado o **Reemplazar** directamente cuando la selección está en un campo editable (`input`, `textarea`, `contenteditable`).

---

## Cómo funciona (Motor Híbrido)

1. **Modo Local (IA integrada de Chrome — Gemini Nano):** si tu navegador dispone de las APIs integradas (`Proofreader`, `Rewriter` o `LanguageModel`), el texto se procesa 100% en tu equipo sin enviar nada a Internet.
2. **Modo Nube (tu propia clave de API):** si la IA local no está lista (por ejemplo, en Firefox o en Chrome sin Gemini Nano descargado) o si eliges **Solo nube**, puedes configurar tu clave de **Google Gemini** u **OpenAI** en **Configuración**.

---

## Instalación local (Cargar descomprimida)

1. Compila la extensión con Node `>= 22`:
   ```powershell
   npm run icons
   npm run build
   npm test
   ```
   `npm run test:e2e` prueba el reemplazo de texto en Edge o Chrome sin ventana.
   Las imágenes de tienda se regeneran con `npm run assets` ([detalle](store/README-activos.md)).
2. Abre `chrome://extensions` (o `edge://extensions`).
3. Activa **Modo de desarrollador**.
4. Haz clic en **Cargar descomprimida** y selecciona la carpeta `dist/build/ChalaText.chromium`.

En **Firefox**, carga `store/paquetes/ChalaText_0.1.1.firefox.zip` desde `about:debugging#/runtime/this-firefox` (funciona únicamente con tu clave de API en la nube).

---

## Cómo activar Gemini Nano en Chrome (opcional)

Para usar el modo local sin clave de API en Chrome de escritorio (`>= 138`):

1. Abre `chrome://flags` y habilita las banderas experimentales disponibles para la API de reescritura / corrección / Prompt API (`#rewriter-api-for-gemini-nano`, `#proofreader-api-for-gemini-nano`, `#prompt-api-for-gemini-nano`).
2. Reinicia Chrome y verifica en `chrome://on-device-internals` que el modelo **Gemini Nano** esté descargado.

---

## Cómo obtener una clave de API de Gemini (respaldo o Firefox)

1. Entra a [Google AI Studio](https://aistudio.google.com/apikey) e inicia sesión con tu cuenta de Google.
2. Haz clic en **Create API key** y copia la clave generada.
3. Abre el popup de **ChalaText → Configuración**, selecciona **Google Gemini**, pega tu clave y pulsa **Probar conexión**.
