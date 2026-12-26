# Ficha de ChalaText — Chrome Web Store

Nombre, descripciones y notas de prueba: [ficha-tienda.md](ficha-tienda.md). Aquí va solo lo propio de Chrome.

> **Cupo:** al 14/12/2026 la cuenta admite 3 extensiones y están ocupadas (Chalablock, ChalaVPN y ChalaScrape). Hay que pedir otro aumento en el panel antes de crear este elemento.

- **Paquete:** `store/paquetes/ChalaText_0.1.1.chromium.zip`
- **Categoría:** Herramientas · **Idioma:** Español
- **Política de privacidad:** `https://github.com/joelchala/ChalaText/blob/main/PRIVACY.md` (requiere el repositorio público)

## Prácticas de privacidad

**Propósito único (pegar en inglés):**

> ChalaText proofreads and paraphrases the text the user selects on a web page.

**Justificación de permisos (pegar en inglés):**

| Permiso | Texto |
|---|---|
| `storage` | Stores the user's preferences and their own API key locally in chrome.storage.local. |
| `contextMenus` | Adds the "ChalaText" right-click menu on selected text. |
| `activeTab` | Grants access to the current tab when the user picks an action from the ChalaText context menu, so the panel can open there. |
| `scripting` | Injects the bundled panel script into tabs that were already open before installation, only after the user picks a context menu action. |
| Permisos de host | The content script runs on all sites because users can select text to proofread on any page; it only shows a button and panel on selection. The Google Gemini and OpenAI hosts receive the selected text only when the user runs an action in cloud mode with their own API key. |

**¿Usa código remoto?** No.

**Datos que hay que marcar como recopilados** (Chrome cuenta como tal lo que se transmite fuera del equipo):

- [x] Información de autenticación — la clave de API del usuario, enviada a su proveedor.
- [x] Comunicaciones personales — el texto seleccionado puede venir de un correo o chat.
- [x] Contenido del sitio web — el texto seleccionado.

**Certificaciones:** marcar las tres (no se venden datos, no se usan fuera del propósito único, no se usan para solvencia crediticia).

## Aviso sobre la revisión

El acceso a todos los sitios (`<all_urls>`) puede alargar la revisión. Es necesario para mostrar el botón flotante al seleccionar texto.
