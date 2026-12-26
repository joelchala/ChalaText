import { ACTIONS } from "./lib/prompts.js";
import { callCloud } from "./lib/cloud.js";
import { getSettings, stripSecretSettings } from "./lib/settings.js";

const MENU_PARENT_ID = "chalatext_parent";

const MENU_ITEMS = [
  { id: "chalatext_correct", action: "correct", titleKey: "actionCorrect", fallback: "Corregir" },
  { id: "chalatext_formal", action: "formal", titleKey: "actionFormal", fallback: "Formal" },
  { id: "chalatext_casual", action: "casual", titleKey: "actionCasual", fallback: "Informal" },
  { id: "chalatext_shorter", action: "shorter", titleKey: "actionShorter", fallback: "Más corto" },
  { id: "chalatext_longer", action: "longer", titleKey: "actionLonger", fallback: "Más largo" }
];

function t(key, fallback) {
  try {
    return chrome.i18n.getMessage(key) || fallback;
  } catch {
    return fallback;
  }
}

function registerContextMenus() {
  if (!chrome.contextMenus) return;
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU_PARENT_ID,
      title: t("menuParent", "ChalaText"),
      contexts: ["selection"]
    });
    for (const item of MENU_ITEMS) {
      chrome.contextMenus.create({
        id: item.id,
        parentId: MENU_PARENT_ID,
        title: t(item.titleKey, item.fallback),
        contexts: ["selection"]
      });
    }
  });
}

chrome.runtime.onInstalled.addListener(() => {
  registerContextMenus();
});

chrome.contextMenus?.onClicked?.addListener(async (info, tab) => {
  if (!tab?.id) return;
  const item = MENU_ITEMS.find((entry) => entry.id === info.menuItemId);
  if (!item || !ACTIONS.includes(item.action)) return;

  const payload = {
    type: "chalatext:open",
    text: info.selectionText || "",
    action: item.action
  };

  try {
    await chrome.tabs.sendMessage(tab.id, payload);
  } catch {
    try {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ["content/content.js"]
      });
      await chrome.tabs.sendMessage(tab.id, payload);
    } catch {
      // Página restringida (chrome://, etc.) donde no se pueden inyectar scripts.
    }
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || typeof message.type !== "string") return false;

  if (message.type === "chalatext:cloud") {
    (async () => {
      try {
        const settings = await getSettings();
        const result = await callCloud(fetch, settings, message.action, message.text);
        sendResponse(result);
      } catch (err) {
        sendResponse({
          ok: false,
          error: err?.message || "Error inesperado al procesar la solicitud."
        });
      }
    })();
    return true;
  }

  if (message.type === "chalatext:getSettings") {
    (async () => {
      try {
        const settings = await getSettings();
        sendResponse({ ok: true, settings: stripSecretSettings(settings) });
      } catch {
        sendResponse({ ok: false });
      }
    })();
    return true;
  }

  if (message.type === "chalatext:openOptions") {
    chrome.runtime.openOptionsPage();
    sendResponse({ ok: true });
    return false;
  }

  return false;
});
