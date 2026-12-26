# Ficha de ChalaText — Mozilla Firefox Add-ons (AMO)

Descripciones: [ficha-tienda.md](ficha-tienda.md). En Firefox no hay Gemini Nano: solo funciona el modo nube con la clave del usuario.

| Campo | Valor |
|---|---|
| Paquete | `store/paquetes/ChalaText_0.1.1.firefox.zip` |
| ID | `chalatext@chaladev.site` |
| Slug | `chalatext` |
| Versión mínima | Firefox 140 (primera con el consentimiento de datos integrado) |
| Licencia | MIT |
| Categoría | Compatibilidad con idiomas |
| Sitio web | `https://chaladev.site` |
| Política de privacidad | `https://github.com/joelchala/ChalaText/blob/main/PRIVACY.md` (requiere el repositorio público) |

## Resumen (≤ 250)

- **es:** Corrige ortografía y parafrasea el texto que seleccionas en cualquier web con tu propia clave de API de Google Gemini u OpenAI.
- **en:** Proofread and paraphrase the text you select on any website with your own Google Gemini or OpenAI API key.

Al pegar la descripción larga, añade al inicio de «QUÉ NECESITAS»: «En Firefox necesitas una clave de API; la IA integrada es exclusiva de Chrome». En inglés: "On Firefox you need an API key; built-in AI is Chrome-only."

## Datos declarados en el manifiesto

`data_collection_permissions.required`: `websiteContent`, `personalCommunications` y `authenticationInfo`. Firefox los muestra al instalar.

## Notas para el revisor (pegar en inglés)

```
Plain JavaScript: no third-party dependencies, no bundler, nothing minified or obfuscated. Every file in the package is copied verbatim from src/, except manifest.json, which tools/make-mv3.mjs adapts for Firefox (background.scripts and browser_specific_settings).
Build: Node >= 22, "npm run build". Output: store/paquetes/ChalaText_0.1.1.firefox.zip.

Data transmission: the selected text and the user's own API key are sent only to the provider the user chose (generativelanguage.googleapis.com or api.openai.com), and only when the user clicks an action. This is declared as websiteContent, personalCommunications and authenticationInfo. There is no ChalaText server and no telemetry.

Firefox has no built-in AI APIs, so an API key is required to test (free Gemini keys: https://aistudio.google.com/apikey):
1. Toolbar icon > Settings > choose Google Gemini, paste the key, Test connection, Save changes.
2. Select text in any text field and click the floating "T" button, or right-click > ChalaText.
3. Click "Replace" to update the field, or "Copy".
```
