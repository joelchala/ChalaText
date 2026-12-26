# Ficha de ChalaText — Microsoft Edge Add-ons y Opera Add-ons

Textos base para todas las tiendas. Lo propio de Chrome está en [ficha-chrome-web-store.md](ficha-chrome-web-store.md) y lo de Firefox, en [ficha-firefox-amo.md](ficha-firefox-amo.md).

> **Antes de enviar:** la política de privacidad y el sitio de soporte apuntan a `github.com/joelchala/ChalaText`. Mientras ese repositorio no sea público, los enlaces dan 404 y la tienda puede rechazar el envío.

| Campo | Valor |
|---|---|
| Nombre | ChalaText — Corrector y Parafraseador IA |
| Paquete (Edge) | `store/paquetes/ChalaText_0.1.1.edge.zip` |
| Paquete (Opera) | `store/paquetes/ChalaText_0.1.1.chromium.zip` |
| Categoría | Productividad |
| Idiomas | Español (predeterminado), inglés |
| Precio | Gratis |
| Sitio web | `https://chaladev.site` |
| Soporte | `info@chaladev.site` |
| Política de privacidad | `https://github.com/joelchala/ChalaText/blob/main/PRIVACY.md` |
| ¿Accede a datos personales o los transmite? | **Sí** (ver «Uso de datos») |
| Imágenes | Ver [README-activos.md](README-activos.md) |

## Descripción corta (≤ 132)

- **es:** Corrige ortografía y parafrasea textos en cualquier web con la IA integrada del navegador o tu clave de API (Gemini / OpenAI).
- **en:** Proofread and paraphrase text on any webpage with your browser's built-in AI or your own Gemini / OpenAI API key.

Edge rechaza las descripciones que nombran a otros navegadores: no menciones «Chrome» en estos textos.

En Edge todavía no hay IA integrada para extensiones (comprobado en Edge 159). Al pegar la descripción larga, añade al inicio de «QUÉ NECESITAS»: «En Microsoft Edge necesitas una clave de API». En inglés: "On Microsoft Edge you need an API key."

## Descripción larga — Español

```
ChalaText corrige y reescribe el texto que seleccionas en cualquier página: formularios, correos, chats o artículos.

CÓMO SE USA
1. Selecciona un texto.
2. Pulsa el botón flotante, o haz clic derecho → ChalaText.
3. Copia el resultado o reemplaza el texto original si está en un campo editable.

QUÉ HACE
• Corregir: ortografía, gramática, puntuación y tildes.
• Parafrasear: tono formal, tono informal, más corto o más largo.
• Mantiene el idioma del texto, o responde en español o inglés si lo prefieres.

QUÉ NECESITAS (una de las dos)
• IA integrada del navegador (Gemini Nano): solo en equipos y navegadores compatibles. El texto se procesa en tu equipo.
• Tu propia clave de API de Google Gemini u OpenAI. El uso de esa clave se rige por los precios y límites de tu proveedor.

PRIVACIDAD
• En modo local, el texto no sale de tu equipo.
• En modo nube, el texto que seleccionas se envía directamente al proveedor que elegiste, y solo cuando ejecutas una acción.
• En modo automático se usa la IA local si ya está lista en tu equipo; si no, y configuraste una clave, se usa la nube.
• Tu clave se guarda únicamente en este navegador. ChalaText no tiene servidores propios, cuentas, telemetría ni publicidad.

LO QUE DEBES SABER
• La IA puede equivocarse: revisa el resultado antes de usarlo.
• Hasta 8000 caracteres por acción.
• No funciona en las páginas internas del navegador ni en las tiendas de extensiones.

Código abierto (MIT). Parte de la Suite Chala.
```

## Descripción larga — English

```
ChalaText proofreads and rewrites the text you select on any page: forms, emails, chats or articles.

HOW TO USE IT
1. Select some text.
2. Click the floating button, or right-click → ChalaText.
3. Copy the result, or replace the original text if it is in an editable field.

WHAT IT DOES
• Proofread: spelling, grammar, punctuation and accents.
• Paraphrase: formal tone, casual tone, shorter or longer.
• Keeps the language of your text, or answers in Spanish or English if you prefer.

WHAT YOU NEED (one of these)
• The browser's built-in AI (Gemini Nano): only on compatible devices and browsers. Text is processed on your device.
• Your own Google Gemini or OpenAI API key. Usage of that key is subject to your provider's pricing and limits.

PRIVACY
• In local mode, your text never leaves your device.
• In cloud mode, the text you select is sent directly to the provider you chose, and only when you run an action.
• Automatic mode uses the local AI if it is ready on your device; if not, and you set up a key, it uses the cloud.
• Your key is stored only in this browser. ChalaText has no servers of its own, no accounts, no telemetry and no ads.

GOOD TO KNOW
• AI can make mistakes: review the result before using it.
• Up to 8000 characters per action.
• It does not work on internal browser pages or extension stores.

Open source (MIT). Part of Suite Chala.
```

## Uso de datos

ChalaText **sí transmite datos** cuando se usa el modo nube; no declares «no recopila datos».

| Dato | Destino | Cuándo |
|---|---|---|
| Texto seleccionado (puede ser contenido web o mensajes personales) | Google Gemini u OpenAI, según lo que elija el usuario | Solo al ejecutar una acción en modo nube |
| Clave de API del usuario | El mismo proveedor, para autenticar la solicitud | Igual que el anterior |

## Justificación de permisos

| Permiso | Justificación |
|---|---|
| `storage` | Guardar las preferencias y la clave de API en `chrome.storage.local`. |
| `contextMenus` | Añadir el menú «ChalaText» al hacer clic derecho sobre un texto seleccionado. |
| `activeTab` y `scripting` | Abrir el panel en pestañas que ya estaban abiertas antes de instalar la extensión, cuando el usuario elige una acción del menú contextual. |
| Script de contenido en `<all_urls>` | Mostrar el botón flotante y el panel donde el usuario seleccione texto. |
| `https://generativelanguage.googleapis.com/*` y `https://api.openai.com/*` | Enviar la solicitud al proveedor elegido en modo nube. |

**Código remoto:** ninguno.

## Notas para certificación (pegar en inglés)

```
No account is needed. ChalaText needs an AI engine: either the browser's built-in AI (Gemini Nano) or the tester's own API key.

How to test with a Gemini API key (free keys are available at https://aistudio.google.com/apikey):
1. Click the ChalaText toolbar icon and open "Configuración" / "Settings".
2. Choose "Google Gemini", paste the key, click "Probar conexión" / "Test connection", then "Guardar cambios" / "Save changes".
3. Open any page with a text field, type a sentence with spelling mistakes and select it.
4. Click the floating "T" button (or right-click > ChalaText > "Corregir" / "Fix grammar"). The panel shows the corrected text.
5. Click "Reemplazar" / "Replace" to update the field, or "Copiar" / "Copy".
6. Try the other actions: Formal, Casual, Shorter, Longer.

Without a key and without built-in AI, the panel shows a message with a button that opens the settings page. This is expected.

Data: in cloud mode the selected text and the user's API key are sent only to the provider the user chose (generativelanguage.googleapis.com or api.openai.com), only when the user runs an action. There is no ChalaText server and no telemetry.

Remote code: none. The package is plain, unminified JavaScript with no third-party libraries.
```
