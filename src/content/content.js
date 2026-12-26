(() => {
  if (window.__chalatextLoaded) return;
  window.__chalatextLoaded = true;

  const MAX_CHARS = 8000;
  const SUPPORTED_LOCAL_LANGS = ["en", "es", "ja"];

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

  function buildInstruction(action, outputLanguage = "auto") {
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

  function guessLang(text) {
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

  function cleanOutput(str) {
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

  const PANEL_CSS = `
    :host {
      all: initial;
      position: fixed;
      inset: 0;
      pointer-events: none;
      z-index: 2147483647;
      font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    }
    * {
      box-sizing: border-box;
    }
    .ct-hidden {
      display: none !important;
    }
    .ct-fab {
      position: fixed;
      pointer-events: auto;
      width: 32px;
      height: 32px;
      border-radius: 999px;
      border: 1px solid #3F3F46;
      background: #121216;
      color: #F97316;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.42);
      transition: transform 120ms ease, border-color 120ms ease, background-color 120ms ease;
      font-size: 13px;
      font-weight: 800;
      line-height: 1;
      padding: 0;
    }
    .ct-fab:hover {
      transform: scale(1.06);
      border-color: #F97316;
      background: #1C1C22;
    }
    .ct-panel {
      position: fixed;
      pointer-events: auto;
      width: min(390px, calc(100vw - 24px));
      background: #0B0B0E;
      color: #F4F4F5;
      border: 1px solid #3F3F46;
      border-radius: 12px;
      box-shadow: 0 16px 40px rgba(0, 0, 0, 0.55);
      padding: 10px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      font-size: 12.5px;
      line-height: 1.45;
    }
    .ct-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .ct-title-wrap {
      display: flex;
      align-items: center;
      gap: 7px;
      min-width: 0;
    }
    .ct-brand {
      font-weight: 700;
      font-size: 13px;
      color: #FFFFFF;
    }
    .ct-badge {
      font-size: 10.5px;
      font-weight: 600;
      padding: 2px 7px;
      border-radius: 999px;
      background: #1C1C22;
      color: #A1A1AA;
      border: 1px solid #3F3F46;
    }
    .ct-badge[data-mode="local"] {
      color: #FB923C;
      border-color: #F97316;
      background: rgba(249, 115, 22, 0.14);
    }
    .ct-badge[data-mode="cloud"] {
      color: #93C5FD;
      border-color: #3B82F6;
      background: rgba(59, 130, 246, 0.14);
    }
    .ct-close {
      background: #1C1C22;
      color: #A1A1AA;
      border: 1px solid #3F3F46;
      border-radius: 7px;
      width: 24px;
      height: 24px;
      cursor: pointer;
      font-size: 14px;
      line-height: 1;
      padding: 0;
    }
    .ct-close:hover {
      color: #FFFFFF;
      border-color: #F97316;
    }
    .ct-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
    }
    .ct-action-btn {
      background: #1C1C22;
      color: #E4E4E7;
      border: 1px solid #2A2A32;
      border-radius: 7px;
      padding: 5px 9px;
      font-size: 11.5px;
      font-weight: 600;
      cursor: pointer;
      transition: background-color 120ms ease, border-color 120ms ease, color 120ms ease;
    }
    .ct-action-btn:hover {
      border-color: #52525B;
      color: #FFFFFF;
    }
    .ct-action-btn.active {
      background: rgba(249, 115, 22, 0.18);
      border-color: #F97316;
      color: #FFFFFF;
    }
    .ct-body {
      background: #121216;
      border: 1px solid #2A2A32;
      border-radius: 8px;
      padding: 9px 10px;
      min-height: 74px;
      max-height: 220px;
      overflow-y: auto;
      white-space: pre-wrap;
      word-break: break-word;
      user-select: text;
    }
    .ct-loading {
      display: flex;
      align-items: center;
      gap: 8px;
      color: #A1A1AA;
      font-size: 12px;
    }
    .ct-spinner {
      width: 14px;
      height: 14px;
      border-radius: 999px;
      border: 2px solid #3F3F46;
      border-top-color: #F97316;
      animation: ct-spin 0.8s linear infinite;
      flex-shrink: 0;
    }
    @keyframes ct-spin {
      to { transform: rotate(360deg); }
    }
    .ct-error {
      color: #FCA5A5;
      font-size: 12px;
      display: flex;
      flex-direction: column;
      gap: 7px;
    }
    .ct-footer {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 6px;
    }
    .ct-btn {
      background: #1C1C22;
      color: #F4F4F5;
      border: 1px solid #3F3F46;
      border-radius: 7px;
      padding: 5px 10px;
      font-size: 11.5px;
      font-weight: 600;
      cursor: pointer;
    }
    .ct-btn:hover:not(:disabled) {
      border-color: #F97316;
    }
    .ct-btn:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }
    .ct-btn-primary {
      background: #F97316;
      border-color: #F97316;
      color: #FFFFFF;
    }
    .ct-btn-primary:hover:not(:disabled) {
      background: #EA580C;
      border-color: #EA580C;
    }
  `;

  function msg(key, fallback) {
    try {
      return chrome.i18n?.getMessage?.(key) || fallback;
    } catch {
      return fallback;
    }
  }

  // Se lee al cargar: cuando hace falta mostrarlo, chrome.i18n ya no responde.
  const RELOAD_MSG = msg(
    "errReload",
    "ChalaText se actualizó. Recarga esta página para seguir usándolo."
  );

  let settings = {
    engine: "auto",
    provider: "gemini",
    outputLanguage: "auto",
    showFloatingButton: true,
    hasKey: false
  };

  let hostEl = null;
  let shadow = null;
  let fabEl = null;
  let panelEl = null;
  let badgeEl = null;
  let bodyEl = null;
  let copyBtn = null;
  let replaceBtn = null;
  let retryBtn = null;
  let actionButtons = [];

  let debounceTimer = null;
  let pendingSelection = null;
  let activeContext = null;
  let currentAction = "correct";
  let lastResult = "";
  let requestSeq = 0;

  async function refreshSettings() {
    try {
      const res = await chrome.runtime.sendMessage({ type: "chalatext:getSettings" });
      if (res?.ok && res.settings) {
        settings = res.settings;
      }
    } catch {
      // Ignorar si el contexto fue invalidado
    }
  }

  function ensureUI() {
    if (hostEl && document.documentElement.contains(hostEl)) return;

    hostEl = document.createElement("chalatext-root");
    shadow = hostEl.attachShadow({ mode: "closed" });

    const style = document.createElement("style");
    style.textContent = PANEL_CSS;
    shadow.appendChild(style);

    fabEl = document.createElement("button");
    fabEl.type = "button";
    fabEl.className = "ct-fab ct-hidden";
    fabEl.title = msg("extShortName", "ChalaText");
    fabEl.setAttribute("aria-label", msg("openPanelAria", "Abrir ChalaText"));
    fabEl.textContent = "T";
    fabEl.addEventListener("mousedown", (e) => {
      e.preventDefault();
      e.stopPropagation();
    });
    fabEl.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (pendingSelection) {
        openPanel(pendingSelection, "correct");
      }
    });
    shadow.appendChild(fabEl);

    panelEl = document.createElement("div");
    panelEl.className = "ct-panel ct-hidden";
    panelEl.setAttribute("role", "dialog");
    panelEl.setAttribute("aria-label", "ChalaText");
    panelEl.addEventListener("mousedown", (e) => {
      e.stopPropagation();
    });

    const head = document.createElement("div");
    head.className = "ct-head";

    const titleWrap = document.createElement("div");
    titleWrap.className = "ct-title-wrap";
    const brand = document.createElement("span");
    brand.className = "ct-brand";
    brand.textContent = "ChalaText";
    badgeEl = document.createElement("span");
    badgeEl.className = "ct-badge ct-hidden";
    titleWrap.append(brand, badgeEl);

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "ct-close";
    closeBtn.textContent = "×";
    closeBtn.title = msg("btnClose", "Cerrar");
    closeBtn.addEventListener("click", hidePanel);
    head.append(titleWrap, closeBtn);

    const actionsBar = document.createElement("div");
    actionsBar.className = "ct-actions";
    const defs = [
      ["correct", msg("actionCorrect", "Corregir")],
      ["formal", msg("actionFormal", "Formal")],
      ["casual", msg("actionCasual", "Informal")],
      ["shorter", msg("actionShorter", "Más corto")],
      ["longer", msg("actionLonger", "Más largo")]
    ];
    actionButtons = defs.map(([id, label]) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ct-action-btn";
      btn.dataset.action = id;
      btn.textContent = label;
      btn.addEventListener("click", () => {
        if (!activeContext) return;
        runAction(id);
      });
      actionsBar.appendChild(btn);
      return btn;
    });

    bodyEl = document.createElement("div");
    bodyEl.className = "ct-body";

    const footer = document.createElement("div");
    footer.className = "ct-footer";

    retryBtn = document.createElement("button");
    retryBtn.type = "button";
    retryBtn.className = "ct-btn";
    retryBtn.textContent = msg("btnRetry", "Reintentar");
    retryBtn.addEventListener("click", () => {
      if (activeContext) runAction(currentAction);
    });

    copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "ct-btn";
    copyBtn.textContent = msg("btnCopy", "Copiar");
    copyBtn.addEventListener("click", handleCopy);

    replaceBtn = document.createElement("button");
    replaceBtn.type = "button";
    replaceBtn.className = "ct-btn ct-btn-primary ct-hidden";
    replaceBtn.textContent = msg("btnReplace", "Reemplazar");
    replaceBtn.addEventListener("click", handleReplace);

    footer.append(retryBtn, copyBtn, replaceBtn);
    panelEl.append(head, actionsBar, bodyEl, footer);
    shadow.appendChild(panelEl);

    document.documentElement.appendChild(hostEl);
  }

  function isTextInput(el) {
    if (!el) return false;
    if (el.tagName === "TEXTAREA") return !el.readOnly && !el.disabled;
    if (el.tagName === "INPUT") {
      const type = (el.type || "text").toLowerCase();
      const allowed = ["text", "search", "email", "url", "tel"];
      return allowed.includes(type) && !el.readOnly && !el.disabled;
    }
    return false;
  }

  function captureSelectionContext() {
    let activeEl = document.activeElement;
    while (activeEl?.shadowRoot?.activeElement) activeEl = activeEl.shadowRoot.activeElement;
    if (activeEl?.tagName === "INPUT" && activeEl.type === "password") return null;
    if (isTextInput(activeEl)) {
      // Sin los espacios de los extremos: el doble clic en Windows los incluye y el reemplazo los borraría.
      const raw = activeEl.value.slice(activeEl.selectionStart ?? 0, activeEl.selectionEnd ?? 0);
      const text = raw.trim();
      const start = (activeEl.selectionStart ?? 0) + raw.length - raw.trimStart().length;
      if (text.replace(/\s+/g, "").length < 3) return null;
      const rect = activeEl.getBoundingClientRect();
      return {
        kind: "input",
        el: activeEl,
        start,
        text,
        rect: {
          left: rect.left,
          top: rect.top,
          right: rect.right,
          bottom: rect.bottom
        }
      };
    }

    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return null;
    const text = sel.toString();
    if (text.replace(/\s+/g, "").length < 3) return null;

    const range = sel.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    let anchorNode = sel.anchorNode;
    if (anchorNode && anchorNode.nodeType === Node.TEXT_NODE) {
      anchorNode = anchorNode.parentElement;
    }
    const editableHost =
      anchorNode instanceof HTMLElement ? anchorNode.closest("[contenteditable]") : null;
    const isEditable = Boolean(editableHost && editableHost.isContentEditable);

    return {
      kind: isEditable ? "contenteditable" : "static",
      el: isEditable ? editableHost : null,
      range: isEditable ? range.cloneRange() : null,
      text,
      rect: {
        left: rect.left,
        top: rect.top,
        right: rect.right,
        bottom: rect.bottom
      }
    };
  }

  function showFabAt(rect) {
    ensureUI();
    const x = Math.min(window.innerWidth - 40, Math.max(8, rect.right + 6));
    const y = Math.min(window.innerHeight - 40, Math.max(8, rect.bottom + 6));
    fabEl.style.left = `${x}px`;
    fabEl.style.top = `${y}px`;
    fabEl.classList.remove("ct-hidden");
  }

  function hideFab() {
    if (fabEl) fabEl.classList.add("ct-hidden");
  }

  function positionPanel(rect) {
    const panelWidth = Math.min(390, window.innerWidth - 24);
    const estHeight = 250;
    let left = rect && rect.right ? rect.left : window.innerWidth - panelWidth - 16;
    let top = rect && rect.bottom ? rect.bottom + 10 : 16;

    left = Math.max(12, Math.min(window.innerWidth - panelWidth - 12, left));
    if (top + estHeight > window.innerHeight - 12) {
      top = Math.max(12, (rect?.top || window.innerHeight - 20) - estHeight - 10);
    }
    top = Math.max(12, Math.min(window.innerHeight - 120, top));

    panelEl.style.left = `${left}px`;
    panelEl.style.top = `${top}px`;
  }

  function setLoading(label) {
    bodyEl.innerHTML = "";
    const wrap = document.createElement("div");
    wrap.className = "ct-loading";
    const spin = document.createElement("span");
    spin.className = "ct-spinner";
    const span = document.createElement("span");
    span.textContent = label;
    wrap.append(spin, span);
    bodyEl.appendChild(wrap);
    copyBtn.disabled = true;
    replaceBtn.disabled = true;
  }

  function setBadge(mode, label) {
    if (!label) {
      badgeEl.classList.add("ct-hidden");
      return;
    }
    badgeEl.dataset.mode = mode;
    badgeEl.textContent = label;
    badgeEl.classList.remove("ct-hidden");
  }

  function setError(message, showOptionsBtn = false) {
    lastResult = "";
    bodyEl.innerHTML = "";
    const wrap = document.createElement("div");
    wrap.className = "ct-error";
    const textEl = document.createElement("div");
    textEl.textContent = message;
    wrap.appendChild(textEl);

    if (showOptionsBtn) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ct-btn ct-btn-primary";
      btn.style.alignSelf = "flex-start";
      btn.textContent = msg("openOptionsBtn", "Abrir configuración");
      btn.addEventListener("click", () => {
        chrome.runtime.sendMessage({ type: "chalatext:openOptions" });
      });
      wrap.appendChild(btn);
    }

    bodyEl.appendChild(wrap);
    copyBtn.disabled = true;
    replaceBtn.disabled = true;
  }

  function setResult(text) {
    lastResult = text;
    bodyEl.textContent = text;
    copyBtn.disabled = false;
    replaceBtn.disabled = false;
  }

  function pickLocalLang(text) {
    const outLang = settings.outputLanguage;
    if (outLang && outLang !== "auto" && SUPPORTED_LOCAL_LANGS.includes(outLang)) {
      return outLang;
    }
    const guessed = guessLang(text);
    return SUPPORTED_LOCAL_LANGS.includes(guessed) ? guessed : "en";
  }

  function canUseLocal(availability, allowDownload) {
    return availability === "available" || (allowDownload && availability !== "unavailable");
  }

  async function runWithLanguageModel(action, text, allowDownload, onProgress) {
    if (!("LanguageModel" in self)) return { fallback: true };
    let session = null;
    try {
      const availability = await self.LanguageModel.availability();
      if (!canUseLocal(availability, allowDownload)) return { fallback: true };
      const instr = buildInstruction(action, settings.outputLanguage);
      session = await self.LanguageModel.create({
        initialPrompts: [{ role: "system", content: instr }],
        monitor(m) {
          if (typeof onProgress === "function") {
            m.addEventListener("downloadprogress", (e) => onProgress(e.loaded || 0));
          }
        }
      });
      const raw = await session.prompt(text);
      const cleaned = cleanOutput(raw);
      if (!cleaned) return { fallback: true };
      return { ok: true, text: cleaned };
    } catch {
      return { fallback: true };
    } finally {
      try {
        session?.destroy?.();
      } catch {
        // Ignorar
      }
    }
  }

  async function localRun(action, text, allowDownload, onProgress) {
    const lang = pickLocalLang(text);
    const outLang =
      settings.outputLanguage && settings.outputLanguage !== "auto"
        ? settings.outputLanguage
        : lang;

    if (action === "correct") {
      if ("Proofreader" in self) {
        let proofreader = null;
        try {
          const avail = await self.Proofreader.availability({
            expectedInputLanguages: [lang]
          });
          if (canUseLocal(avail, allowDownload)) {
            if (avail === "downloadable" || avail === "downloading") {
              onProgress?.(0);
            }
            proofreader = await self.Proofreader.create({
              expectedInputLanguages: [lang],
              monitor(m) {
                if (typeof onProgress === "function") {
                  m.addEventListener("downloadprogress", (e) => onProgress(e.loaded || 0));
                }
              }
            });
            const res = await proofreader.proofread(text);
            const cleaned = cleanOutput(res?.correctedInput || "");
            if (cleaned) return { ok: true, text: cleaned };
          }
        } catch {
          // Intentar LanguageModel abajo
        } finally {
          try {
            proofreader?.destroy?.();
          } catch {
            // Ignorar
          }
        }
      }
      return runWithLanguageModel(action, text, allowDownload, onProgress);
    }

    // Acciones de tono / longitud via Rewriter API si no se exige un idioma ajeno a ["en","es","ja"]
    const canUseRewriter =
      "Rewriter" in self &&
      (settings.outputLanguage === "auto" ||
        SUPPORTED_LOCAL_LANGS.includes(settings.outputLanguage));

    if (canUseRewriter) {
      let rewriter = null;
      try {
        const avail = await self.Rewriter.availability();
        if (canUseLocal(avail, allowDownload)) {
          if (avail === "downloadable" || avail === "downloading") {
            onProgress?.(0);
          }
          const tone =
            action === "formal"
              ? "more-formal"
              : action === "casual"
              ? "more-casual"
              : "as-is";
          const length =
            action === "shorter"
              ? "shorter"
              : action === "longer"
              ? "longer"
              : "as-is";

          rewriter = await self.Rewriter.create({
            tone,
            length,
            format: "plain-text",
            sharedContext: "Parafrasea el texto conservando el significado.",
            expectedInputLanguages: [lang],
            outputLanguage: SUPPORTED_LOCAL_LANGS.includes(outLang) ? outLang : lang,
            monitor(m) {
              if (typeof onProgress === "function") {
                m.addEventListener("downloadprogress", (e) => onProgress(e.loaded || 0));
              }
            }
          });
          const raw = await rewriter.rewrite(text);
          const cleaned = cleanOutput(raw);
          if (cleaned) return { ok: true, text: cleaned };
        }
      } catch {
        // Intentar LanguageModel abajo
      } finally {
        try {
          rewriter?.destroy?.();
        } catch {
          // Ignorar
        }
      }
    }

    return runWithLanguageModel(action, text, allowDownload, onProgress);
  }

  async function runAction(action) {
    if (!activeContext) return;
    currentAction = action;
    const seq = ++requestSeq;

    for (const btn of actionButtons) {
      btn.classList.toggle("active", btn.dataset.action === action);
    }

    const inputText = activeContext.text;
    if (!inputText.trim()) {
      setError(msg("errEmpty", "El texto seleccionado está vacío."));
      return;
    }
    if (inputText.length > MAX_CHARS) {
      setError(
        `El texto supera el límite de ${MAX_CHARS} caracteres (${inputText.length}).`
      );
      return;
    }

    await refreshSettings();
    if (seq !== requestSeq) return;

    setBadge("", "");
    setLoading(msg("statusProcessing", "Procesando…"));

    const mode = settings.engine || "auto";

    if (mode === "local" || mode === "auto") {
      // Con una clave configurada, Automático no espera la descarga del modelo local (varios GB).
      const allowDownload = mode === "local" || !settings.hasKey;
      const localRes = await localRun(action, inputText, allowDownload, () => {
        if (seq === requestSeq) {
          setLoading(msg("statusDownloading", "Descargando modelo local…"));
        }
      });
      if (seq !== requestSeq) return;

      if (localRes.ok) {
        setBadge("local", msg("badgeLocal", "Local"));
        setResult(localRes.text);
        return;
      }

      if (mode === "local") {
        setError(
          msg(
            "errLocalUnavailable",
            "La IA local de Chrome no está disponible aquí. Cambia el motor a Automático o Nube en Configuración."
          ),
          true
        );
        return;
      }
    }

    // Modo nube o respaldo desde automático
    let cloudRes;
    try {
      cloudRes = await chrome.runtime.sendMessage({
        type: "chalatext:cloud",
        action,
        text: inputText
      });
    } catch {
      if (!chrome.runtime?.id) cloudRes = { error: RELOAD_MSG };
    }
    if (seq !== requestSeq) return;

    if (cloudRes?.ok) {
      const providerLabel = cloudRes.provider === "openai" ? "OpenAI" : "Gemini";
      setBadge("cloud", providerLabel);
      setResult(cloudRes.text);
      return;
    }

    if (cloudRes?.error === "NO_KEY") {
      setError(
        msg(
          "errNoKey",
          "Configura una clave de API o activa la IA integrada de Chrome"
        ),
        true
      );
      return;
    }

    setError(cloudRes?.error || msg("errGeneric", "No se pudo procesar el texto."));
  }

  function openPanel(ctx, action = "correct") {
    ensureUI();
    hideFab();
    activeContext = ctx;
    replaceBtn.classList.toggle("ct-hidden", ctx.kind === "static");
    positionPanel(ctx.rect);
    panelEl.classList.remove("ct-hidden");
    runAction(action);
  }

  function hidePanel() {
    requestSeq += 1;
    if (panelEl) panelEl.classList.add("ct-hidden");
    activeContext = null;
  }

  async function handleCopy() {
    if (!lastResult) return;
    try {
      await navigator.clipboard.writeText(lastResult);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = lastResult;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    const prev = copyBtn.textContent;
    copyBtn.textContent = msg("btnCopied", "¡Copiado!");
    setTimeout(() => {
      if (copyBtn) copyBtn.textContent = prev;
    }, 1200);
  }

  // Si el texto original ya no está donde se seleccionó, no se toca la página: queda copiar.
  function warnTextChanged() {
    const note = document.createElement("div");
    note.className = "ct-error";
    note.textContent = msg(
      "errTextChanged",
      "El texto de la página cambió. Copia el resultado y pégalo donde corresponda."
    );
    bodyEl.prepend(note);
    replaceBtn.disabled = true;
  }

  // Encoge la selección para no reemplazar espacios ni el salto que la separa del párrafo vecino.
  function trimSelection(sel) {
    const { startContainer, startOffset, endContainer, endOffset } = sel.getRangeAt(0);
    const shrink = (direction, edge) => {
      for (let i = sel.toString().length; i > 0 && edge.test(sel.toString()); i--) {
        sel.modify("extend", direction, "character");
      }
    };
    sel.setBaseAndExtent(startContainer, startOffset, endContainer, endOffset);
    shrink("backward", /\s$/);
    sel.setBaseAndExtent(sel.focusNode, sel.focusOffset, startContainer, startOffset);
    shrink("forward", /^\s/);
  }

  async function handleReplace() {
    if (!activeContext || !lastResult) return;
    const { kind, el, range, text } = activeContext;
    const result = lastResult;

    if (kind === "input") {
      let { start } = activeContext;
      if (el.value.slice(start, start + text.length) !== text) {
        start = el.value.indexOf(text);
        if (start !== el.value.lastIndexOf(text)) start = -1;
      }
      el.focus();
      if (start < 0 || el.getRootNode().activeElement !== el) {
        warnTextChanged();
        return;
      }
      el.setSelectionRange(start, start + text.length);
      // execCommand, a diferencia de setRangeText, permite deshacer con Ctrl+Z.
      if (!document.execCommand("insertText", false, result)) {
        el.setRangeText(result, start, start + text.length, "end");
        el.dispatchEvent(new Event("input", { bubbles: true }));
      }
      hidePanel();
      return;
    }

    if (kind === "contenteditable") {
      const sel = window.getSelection();
      el.focus();
      sel.removeAllRanges();
      sel.addRange(range);
      if (sel.toString() !== text) {
        warnTextChanged();
        return;
      }
      trimSelection(sel);
      hidePanel();
      // Los editores con modelo propio (Slate) leen la selección en selectionchange y solo
      // se enteran del cambio por beforeinput, que execCommand no emite.
      await new Promise((resolve) => setTimeout(resolve, 0));
      const pending = el.dispatchEvent(
        new InputEvent("beforeinput", {
          inputType: "insertText",
          data: result,
          bubbles: true,
          cancelable: true,
          composed: true
        })
      );
      if (pending && !document.execCommand("insertText", false, result)) {
        const target = sel.getRangeAt(0);
        target.deleteContents();
        target.insertNode(document.createTextNode(result));
      }
    }
  }

  function scheduleSelectionCheck() {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      if (!settings.showFloatingButton) {
        hideFab();
        return;
      }
      if (panelEl && !panelEl.classList.contains("ct-hidden")) return;
      const ctx = captureSelectionContext();
      if (!ctx) {
        pendingSelection = null;
        hideFab();
        return;
      }
      pendingSelection = ctx;
      showFabAt(ctx.rect);
    }, 150);
  }

  document.addEventListener("mouseup", scheduleSelectionCheck);
  document.addEventListener("keyup", scheduleSelectionCheck);
  document.addEventListener("scroll", hideFab, true);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      hideFab();
      hidePanel();
    }
  });
  document.addEventListener("mousedown", (e) => {
    if (hostEl && e.composedPath().includes(hostEl)) return;
    hideFab();
    if (panelEl && !panelEl.classList.contains("ct-hidden")) {
      hidePanel();
    }
  });

  chrome.runtime.onMessage.addListener((message) => {
    if (!message || message.type !== "chalatext:open") return;
    const captured = captureSelectionContext();
    const ctx = captured || {
      kind: "static",
      text: String(message.text || ""),
      rect: null
    };
    if (!ctx.text.trim()) return;
    openPanel(ctx, message.action || "correct");
  });

  chrome.storage?.onChanged?.addListener((changes, areaName) => {
    if (areaName !== "local" || !changes.chalatext_settings) return;
    const next = changes.chalatext_settings.newValue;
    if (next && typeof next === "object") {
      settings = {
        ...settings,
        engine: next.engine || settings.engine,
        provider: next.provider || settings.provider,
        outputLanguage: next.outputLanguage || settings.outputLanguage,
        showFloatingButton:
          typeof next.showFloatingButton === "boolean"
            ? next.showFloatingButton
            : settings.showFloatingButton,
        hasKey: Boolean(String(next.apiKey || "").trim())
      };
      if (!settings.showFloatingButton) hideFab();
    }
  });

  refreshSettings();
})();
