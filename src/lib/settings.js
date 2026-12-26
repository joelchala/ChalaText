export const DEFAULTS = {
  engine: "auto", // "auto" | "local" | "cloud"
  provider: "gemini", // "gemini" | "openai"
  apiKey: "",
  geminiModel: "gemini-3.5-flash-lite",
  openaiModel: "gpt-6-luna",
  outputLanguage: "auto", // "auto" | "es" | "en" | ...
  showFloatingButton: true
};

const STORAGE_KEY = "chalatext_settings";

export async function getSettings() {
  const stored = await chrome.storage.local.get(STORAGE_KEY);
  const raw = stored?.[STORAGE_KEY];
  return {
    ...DEFAULTS,
    ...(raw && typeof raw === "object" ? raw : {})
  };
}

export async function saveSettings(partial) {
  const current = await getSettings();
  const next = {
    ...current,
    ...(partial && typeof partial === "object" ? partial : {})
  };
  await chrome.storage.local.set({ [STORAGE_KEY]: next });
  return next;
}

export function stripSecretSettings(settings) {
  const { apiKey, ...safe } = settings;
  return {
    ...safe,
    hasKey: Boolean(String(apiKey || "").trim())
  };
}
