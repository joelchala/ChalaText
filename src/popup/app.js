import { getSettings, saveSettings } from "../lib/settings.js";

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

async function detectLocalAIStatus() {
  const candidates = [];
  if ("Rewriter" in self && typeof self.Rewriter?.availability === "function") {
    candidates.push(() => self.Rewriter.availability());
  }
  if ("Proofreader" in self && typeof self.Proofreader?.availability === "function") {
    candidates.push(() => self.Proofreader.availability({ expectedInputLanguages: ["es"] }));
  }
  if ("LanguageModel" in self && typeof self.LanguageModel?.availability === "function") {
    candidates.push(() => self.LanguageModel.availability());
  }

  if (candidates.length === 0) {
    return { state: "muted", text: t("statusUnavailable", "No disponible en este navegador") };
  }

  let hasDownloadable = false;
  for (const check of candidates) {
    try {
      const avail = await check();
      if (avail === "available" || avail === "readily") {
        return { state: "ok", text: t("statusAvailable", "Disponible") };
      }
      if (avail === "downloadable" || avail === "downloading" || avail === "after-download") {
        hasDownloadable = true;
      }
    } catch {
      // Continuar con el siguiente candidato
    }
  }

  if (hasDownloadable) {
    return { state: "warn", text: t("statusDownloadNeeded", "Requiere descarga") };
  }
  return { state: "muted", text: t("statusUnavailable", "No disponible en este navegador") };
}

async function init() {
  applyI18n();

  const engineBadge = document.getElementById("engineBadge");
  const localStatusEl = document.getElementById("localStatus");
  const cloudStatusEl = document.getElementById("cloudStatus");
  const toggleFloating = document.getElementById("toggleFloating");
  const btnOpenOptions = document.getElementById("btnOpenOptions");

  const settings = await getSettings();
  const engineLabels = { auto: "Auto", local: "Local", cloud: "Nube" };
  engineBadge.textContent = engineLabels[settings.engine] || "Auto";

  toggleFloating.checked = Boolean(settings.showFloatingButton);
  toggleFloating.addEventListener("change", async () => {
    await saveSettings({ showFloatingButton: toggleFloating.checked });
  });

  btnOpenOptions.addEventListener("click", () => {
    chrome.runtime.openOptionsPage();
  });

  const hasKey = Boolean(String(settings.apiKey || "").trim());
  const providerName = settings.provider === "openai" ? "OpenAI" : "Gemini";
  if (hasKey) {
    cloudStatusEl.dataset.state = "ok";
    cloudStatusEl.textContent = `Clave configurada (${providerName})`;
  } else {
    cloudStatusEl.dataset.state = "muted";
    cloudStatusEl.textContent = t("statusNoKey", "Sin clave");
  }

  const localRes = await detectLocalAIStatus();
  localStatusEl.dataset.state = localRes.state;
  localStatusEl.textContent = localRes.text;
}

init();
