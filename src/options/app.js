import { DEFAULTS, getSettings, saveSettings } from "../lib/settings.js";

function t(key, fallback) {
  try {
    return chrome.i18n?.getMessage?.(key) || fallback;
  } catch {
    return fallback;
  }
}

function applyI18n() {
  for (const el of document.querySelectorAll("[data-i18n]")) {
    const key = el.getAttribute("data-i18n");
    const msg = t(key, "");
    if (msg) el.textContent = msg;
  }
}

function showStatus(box, kind, message) {
  box.textContent = message;
  box.className = `status-box ${kind}`;
}

async function init() {
  applyI18n();

  const form = document.getElementById("optionsForm");
  const engineEl = document.getElementById("engine");
  const providerEl = document.getElementById("provider");
  const apiKeyEl = document.getElementById("apiKey");
  const toggleKeyBtn = document.getElementById("toggleKeyBtn");
  const geminiModelEl = document.getElementById("geminiModel");
  const openaiModelEl = document.getElementById("openaiModel");
  const outputLanguageEl = document.getElementById("outputLanguage");
  const testBtn = document.getElementById("testBtn");
  const statusBox = document.getElementById("statusBox");

  const settings = await getSettings();
  engineEl.value = settings.engine;
  providerEl.value = settings.provider;
  apiKeyEl.value = settings.apiKey;
  geminiModelEl.value = settings.geminiModel;
  openaiModelEl.value = settings.openaiModel;
  outputLanguageEl.value = settings.outputLanguage;

  toggleKeyBtn.addEventListener("click", () => {
    const isHidden = apiKeyEl.type === "password";
    apiKeyEl.type = isHidden ? "text" : "password";
    toggleKeyBtn.textContent = isHidden
      ? t("optHideKey", "Ocultar")
      : t("optShowKey", "Mostrar");
  });

  async function persistForm() {
    return saveSettings({
      engine: engineEl.value,
      provider: providerEl.value,
      apiKey: apiKeyEl.value.trim(),
      geminiModel: geminiModelEl.value.trim() || DEFAULTS.geminiModel,
      openaiModel: openaiModelEl.value.trim() || DEFAULTS.openaiModel,
      outputLanguage: outputLanguageEl.value
    });
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    await persistForm();
    showStatus(statusBox, "ok", t("optSavedMsg", "Configuración guardada."));
  });

  testBtn.addEventListener("click", async () => {
    await persistForm();
    showStatus(statusBox, "ok", t("statusProcessing", "Procesando…"));
    const res = await chrome.runtime.sendMessage({
      type: "chalatext:cloud",
      action: "correct",
      text: "Hola mundo"
    });
    if (res?.ok) {
      showStatus(statusBox, "ok", `Conexión correcta (${res.provider}): ${res.text}`);
    } else if (res?.error === "NO_KEY") {
      showStatus(statusBox, "err", "Ingresa una clave de API primero y vuelve a probar.");
    } else {
      showStatus(statusBox, "err", res?.error || "Error al probar la conexión.");
    }
  });
}

init();
