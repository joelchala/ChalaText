import { ACTIONS, MAX_CHARS, buildInstruction, cleanOutput } from "./prompts.js";
import { DEFAULTS } from "./settings.js";

const DEFAULT_TIMEOUT_MS = 30_000;

export function buildGeminiRequest(settings, action, text) {
  const model = (settings.geminiModel || DEFAULTS.geminiModel).trim();
  const apiKey = String(settings.apiKey || "").trim();
  const instruction = buildInstruction(action, settings.outputLanguage);

  return {
    url: `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    init: {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey
      },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: instruction }]
        },
        contents: [
          {
            role: "user",
            parts: [{ text }]
          }
        ]
      })
    }
  };
}

export function parseGeminiResponse(payload) {
  const parts = payload?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return "";
  return cleanOutput(parts.map((p) => (typeof p?.text === "string" ? p.text : "")).join(""));
}

export function buildOpenAIRequest(settings, action, text) {
  const model = (settings.openaiModel || DEFAULTS.openaiModel).trim();
  const apiKey = String(settings.apiKey || "").trim();
  const instruction = buildInstruction(action, settings.outputLanguage);

  return {
    url: "https://api.openai.com/v1/chat/completions",
    init: {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: instruction },
          { role: "user", content: text }
        ]
      })
    }
  };
}

export function parseOpenAIResponse(payload) {
  const content = payload?.choices?.[0]?.message?.content;
  if (typeof content !== "string") return "";
  return cleanOutput(content);
}

export function mapHttpError(status) {
  if (status === 400 || status === 401 || status === 403) {
    return "Clave de API inválida";
  }
  if (status === 429) {
    return "Límite de uso alcanzado";
  }
  return `Error del servicio (${status})`;
}

export async function callCloud(fetchImpl, settings, action, text) {
  if (!ACTIONS.includes(action)) {
    return { ok: false, error: `Acción no soportada: ${action}` };
  }
  const input = String(text || "");
  if (!input.trim()) {
    return { ok: false, error: "El texto está vacío." };
  }
  if (input.length > MAX_CHARS) {
    return {
      ok: false,
      error: `El texto supera el límite de ${MAX_CHARS} caracteres.`
    };
  }

  const apiKey = String(settings?.apiKey || "").trim();
  if (!apiKey) {
    return { ok: false, error: "NO_KEY" };
  }

  const provider = settings.provider === "openai" ? "openai" : "gemini";
  const req =
    provider === "openai"
      ? buildOpenAIRequest(settings, action, input)
      : buildGeminiRequest(settings, action, input);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);

  try {
    const response = await fetchImpl(req.url, {
      ...req.init,
      signal: controller.signal
    });

    if (!response.ok) {
      return { ok: false, error: mapHttpError(response.status) };
    }

    const payload = await response.json();
    const resultText =
      provider === "openai" ? parseOpenAIResponse(payload) : parseGeminiResponse(payload);

    if (!resultText) {
      return { ok: false, error: "La respuesta de la API llegó vacía." };
    }
    return { ok: true, text: resultText, provider };
  } catch (err) {
    if (err?.name === "AbortError") {
      return { ok: false, error: "Tiempo de espera agotado (30 s)." };
    }
    return { ok: false, error: "No se pudo conectar con el servicio en la nube." };
  } finally {
    clearTimeout(timer);
  }
}
