export const ACTIONS = ["correct", "formal", "casual", "shorter", "longer"];

export const MAX_CHARS = 8000;

/* @chalatext:prompts-start */
const ACTION_INSTRUCTIONS = {
  correct:
    "Corrige ortografía, gramática, puntuación y tildes con los cambios mínimos necesarios.",
  formal:
    "Parafrasea el texto con un tono formal, profesional y claro.",
  casual:
    "Parafrasea el texto con un tono cercano, natural e informal.",
  shorter:
    "Parafrasea el texto de forma más breve y concisa sin perder la idea principal.",
  longer:
    "Parafrasea el texto ampliándolo con mayor detalle y fluidez, sin inventar datos."
};

export function buildInstruction(action, outputLanguage = "auto") {
  const task = ACTION_INSTRUCTIONS[action];
  if (!task) {
    throw new Error(`Acción desconocida: ${action}`);
  }
  const langRule =
    outputLanguage && outputLanguage !== "auto"
      ? `Escribe el resultado en idioma "${outputLanguage}".`
      : "Mantén exactamente el idioma del texto original.";

  return [
    task,
    langRule,
    "Conserva el significado, nombres propios, cifras, saltos de línea y formato Markdown.",
    "Devuelve ÚNICAMENTE el texto resultante, sin comillas envolventes, explicaciones ni preámbulos."
  ].join(" ");
}

export function guessLang(text) {
  const sample = String(text || "");
  if (
    /[ñáéíóúü¿¡]/i.test(sample) ||
    /\b(el|la|los|las|de|del|que|y|en|un|una|por|para|con|como|pero|más|esta|este|hola|gracias)\b/i.test(
      sample
    )
  ) {
    return "es";
  }
  if (/[\u3040-\u30ff\u4e00-\u9faf]/.test(sample)) {
    return "ja";
  }
  return "en";
}

export function cleanOutput(str) {
  let out = String(str || "").trim();
  const fenceMatch = out.match(/^```(?:\w+)?\s*\n([\s\S]*?)\n```$/);
  if (fenceMatch) {
    out = fenceMatch[1].trim();
  }
  if (
    (out.startsWith('"') && out.endsWith('"') && out.length >= 2) ||
    (out.startsWith("'") && out.endsWith("'") && out.length >= 2) ||
    (out.startsWith("«") && out.endsWith("»") && out.length >= 2)
  ) {
    const inner = out.slice(1, -1).trim();
    if (inner) out = inner;
  }
  return out;
}
/* @chalatext:prompts-end */
