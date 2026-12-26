# Política de Privacidad de ChalaText (v0.1.1)

*Última actualización: 26 de diciembre de 2026*

ChalaText es una extensión de navegador de código abierto (Manifest V3) publicada por Joel Rafael Chala García / Coposys SRL bajo licencia MIT.

## Resumen

- **Modo local (IA integrada de Chrome / Gemini Nano):** todo el procesamiento ocurre en tu dispositivo. Ningún texto sale de tu navegador.
- **Modo nube (tu clave de API):** únicamente cuando seleccionas texto y ejecutas una acción usando la nube, el fragmento seleccionado se envía directamente desde tu navegador a la API que hayas elegido (**Google Gemini** `generativelanguage.googleapis.com` u **OpenAI** `api.openai.com`) usando tu propia clave. Ese texto puede incluir contenido de la página o mensajes personales, según lo que selecciones.
- **Modo automático:** usa la IA local si ya está lista en tu equipo; si no lo está (por ejemplo, falta descargarla) y configuraste una clave, usa la nube. Para que ningún texto salga de tu equipo, elige **Solo local** en Configuración.
- ChalaText **no cuenta con servidores propios**, telemetría, analíticas ni rastreadores.

## Almacenamiento local

Tus preferencias (motor seleccionado, proveedor, modelos, idioma de salida y clave de API) se guardan exclusivamente en tu navegador mediante `chrome.storage.local`. La clave nunca se envía al script de contenido de las páginas web ni se registra en consola: solo se envía al proveedor que elegiste, para autenticar tus solicitudes.

Para borrar estos datos, vacía la clave en Configuración o desinstala la extensión.

## Uso limitado de los datos

El texto seleccionado y la clave se usan únicamente para corregir o parafrasear cuando tú lo pides. No se venden, no se usan para publicidad ni para evaluar solvencia, y nadie de ChalaText puede leerlos. El uso de la información cumple la [política de datos de usuario de Chrome Web Store](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq), incluidos los requisitos de uso limitado.

El proveedor que elijas trata el texto según sus propias condiciones: [Google Gemini API](https://ai.google.dev/gemini-api/terms) u [OpenAI](https://openai.com/policies/).

## Permisos solicitados

| Permiso | Propósito |
|---|---|
| `storage` | Guardar tus preferencias y clave de API localmente en `chrome.storage.local` |
| `contextMenus` | Añadir el menú **clic derecho → ChalaText** al seleccionar texto |
| `activeTab` / `scripting` | Inyectar el panel en pestañas abiertas antes de instalar la extensión al usar el menú contextual |
| `<all_urls>` (content script) | Mostrar el botón flotante al seleccionar texto y abrir el panel de corrección sobre cualquier página |
| `https://generativelanguage.googleapis.com/*`, `https://api.openai.com/*` | Enviar solicitudes a tu proveedor de IA únicamente cuando usas el modo nube |

## Contacto

- Sitio web: <https://chaladev.site>
- Repositorio: <https://github.com/joelchala/ChalaText>
- Correo: <mailto:info@chaladev.site>
