/**
 * Genera las capturas y banners de store/ usando la extensión real (dist/build/ChalaText.chromium)
 * en Edge o Chrome sin ventana, vía CDP. Sin dependencias npm. Ejecutar antes: npm run build.
 *
 * La respuesta de la nube está simulada (no usa clave ni red), pero la interfaz, la selección
 * y el reemplazo son los de la extensión: si el flujo se rompe, el script falla.
 */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const EXT_DIR = path.join(ROOT, "dist", "build", "ChalaText.chromium");
const STORE_DIR = path.join(ROOT, "store");
const ICON_URI = `data:image/svg+xml;base64,${fs.readFileSync(path.join(ROOT, "src", "icons", "icon.svg")).toString("base64")}`;

const BROWSERS = [
  process.env.CHALATEXT_BROWSER,
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
];

const DRAFT =
  "Hola equipo, les escrivo para confirmar que la reunion del jueves se movio a las 3 de la tarde. Porfavor traigan el informe actualisado y avisen si no pueden asistir.";
const FIXED =
  "Hola, equipo: les escribo para confirmar que la reunión del jueves se movió a las 3 de la tarde. Por favor, traigan el informe actualizado y avisen si no pueden asistir.";
const CASUAL = "Oye, necesito que me mandes la factura de este mes, que la contable me está preguntando.";
const FORMAL =
  "Le agradecería que me enviara la factura correspondiente a este mes, ya que el departamento de contabilidad la ha solicitado.";

const PAGE_CSS = `
  * { box-sizing: border-box } body { margin: 0; background: #eef0f3; color: #1f2430; font: 17px/1.6 "Segoe UI", system-ui, sans-serif }
  header { background: #fff; border-bottom: 1px solid #dde1e7; padding: 18px 56px; font-weight: 700; font-size: 18px }
  main { width: 860px; margin: 44px auto; background: #fff; border: 1px solid #dde1e7; border-radius: 12px; padding: 32px 40px }
  h1 { margin: 0 0 18px; font-size: 26px } label { display: block; font-size: 14px; color: #5b6472; margin: 0 0 6px }
  input, textarea, .editor { width: 100%; border: 1px solid #c6ccd6; border-radius: 8px; padding: 12px 14px; font: inherit; color: inherit; margin-bottom: 18px; background: #fff; outline: none }
  textarea { height: 136px; resize: none }`;
const PAGES = {
  "/formulario": `<header>Intranet del equipo</header><main><h1>Nuevo aviso</h1><label>Asunto</label><input value="Cambio de horario">
    <label>Mensaje</label><textarea id="t" spellcheck="false">${DRAFT}</textarea></main>`,
  "/correo": `<header>Correo</header><main><h1>Mensaje nuevo</h1><label>Para</label><input value="proveedor@ejemplo.com">
    <label>Mensaje</label><div id="t" class="editor" contenteditable="true" spellcheck="false">${CASUAL}</div></main>`
};

const banner = ({ w, h, title, text, chips, panel }) => `<!doctype html><meta charset="utf-8"><style>
  * { box-sizing: border-box; margin: 0 }
  body { width: ${w}px; height: ${h}px; overflow: hidden; color: #fff; font-family: "Segoe UI", system-ui, sans-serif;
    background: radial-gradient(circle at 85% 20%, rgba(249,115,22,.22), transparent 55%), #0B0B0E; display: flex; align-items: center }
  b { color: #F97316; font-weight: inherit }
  .txt { flex: 1 } .brand { display: flex; align-items: center; font-weight: 700 } h1 { font-weight: 800; line-height: 1.12 }
  p { color: #D4D4D8 } .chips { display: flex; flex-wrap: wrap } .chips span { background: #1C1C22; border: 1px solid #3F3F46; font-weight: 600 }
  ${
    w >= 1400
      ? ".txt { padding-left: 72px } .brand { font-size: 30px; gap: 16px } .brand img { width: 64px } h1 { font-size: 58px; margin: 26px 0 18px } p { font-size: 22px; line-height: 1.45; max-width: 600px } .chips { gap: 12px; margin-top: 28px } .chips span { font-size: 17px; padding: 9px 16px; border-radius: 10px } .shot { width: 560px; margin: 0 72px 0 40px; border-radius: 17px; box-shadow: 0 24px 70px #000 }"
      : ".txt { padding: 0 6.5% } .brand { font-size: 1.65em; gap: .5em } .brand img { width: 2em } h1 { font-size: 1.85em; margin: .75em 0 .7em } .chips { gap: .5em } .chips span { font-size: .84em; padding: .35em .8em; border-radius: 99px }"
  }
  ${w < 400 ? "body { font-size: 11.5px }" : ""}</style>
  <div class="txt"><div class="brand"><img src="${ICON_URI}">Chala<b style="margin-left:-.5em">Text</b></div><h1>${title}</h1>
  ${text ? `<p>${text}</p>` : ""}<div class="chips">${chips.map((c) => `<span>${c}</span>`).join("")}</div></div>
  ${panel ? `<img class="shot" src="data:image/png;base64,${panel}">` : ""}`;

async function main() {
  assert.ok(fs.existsSync(path.join(EXT_DIR, "manifest.json")), "Falta la compilación: npm run build");
  const exe = BROWSERS.find((p) => p && fs.existsSync(p));
  assert.ok(exe, "No se encontró Edge ni Chrome (usa CHALATEXT_BROWSER)");

  const server = http.createServer((req, res) => {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(`<!doctype html><html lang="es"><meta charset="utf-8"><title>Demo</title><style>${PAGE_CSS}</style>${PAGES[req.url] || ""}`);
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}`;

  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "chalatext-"));
  const proc = spawn(
    exe,
    [
      `--user-data-dir=${profile}`,
      "--headless=new",
      "--remote-debugging-pipe",
      "--enable-unsafe-extension-debugging",
      "--no-first-run",
      "--no-default-browser-check",
      "--lang=es",
      "--hide-scrollbars",
      "about:blank"
    ],
    { stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"] }
  );

  let seq = 0;
  let buf = "";
  const pending = new Map();
  proc.stdio[4].setEncoding("utf8");
  proc.stdio[4].on("data", (d) => {
    buf += d;
    for (let i; (i = buf.indexOf("\0")) >= 0; ) {
      const m = JSON.parse(buf.slice(0, i));
      buf = buf.slice(i + 1);
      const p = pending.get(m.id);
      if (!p) continue;
      pending.delete(m.id);
      if (m.error) p.rej(new Error(`${p.method}: ${m.error.message}`));
      else p.res(m.result);
    }
  });
  const send = (method, params = {}, sessionId) =>
    new Promise((res, rej) => {
      const id = ++seq;
      pending.set(id, { res, rej, method });
      proc.stdio[3].write(`${JSON.stringify({ id, method, params, sessionId })}\0`);
    });
  const until = async (what, fn) => {
    for (const end = Date.now() + 15000; Date.now() < end; await new Promise((r) => setTimeout(r, 100))) {
      const v = await fn().catch(() => null);
      if (v) return v;
    }
    throw new Error(`Tiempo agotado: ${what}`);
  };
  const attach = async (targetId) => (await send("Target.attachToTarget", { targetId, flatten: true })).sessionId;
  const ev = async (s, expression) => {
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }, s);
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  const openTab = async (url, width = 1280, height = 800) => {
    const { targetId } = await send("Target.createTarget", { url });
    const s = await attach(targetId);
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false }, s);
    await until(url.slice(0, 80), () => ev(s, 'location.href !== "about:blank" && document.readyState === "complete"'));
    return s;
  };
  const shot = async (s, file, clip) => {
    await new Promise((r) => setTimeout(r, 300)); // deja terminar las transiciones CSS
    const { data } = await send("Page.captureScreenshot", { format: "png", ...(clip && { clip }) }, s);
    if (file) {
      fs.writeFileSync(path.join(STORE_DIR, file), Buffer.from(data, "base64"));
      console.log(`Generated store/${file}`);
    }
    return data;
  };
  // El panel vive en un shadow root cerrado: solo CDP (pierce) puede verlo.
  const find = async (s, match) => {
    const { root } = await send("DOM.getDocument", { depth: -1, pierce: true }, s);
    const walk = (n) => {
      const attrs = n.attributes || [];
      const cls = attrs[attrs.indexOf("class") + 1] || "";
      const text = (n.children || []).map((c) => c.nodeValue || "").join("");
      if (attrs.includes("class") && !cls.includes("ct-hidden") && match(cls.split(" "), text)) return n;
      for (const c of [...(n.children || []), ...(n.shadowRoots || [])]) {
        const hit = walk(c);
        if (hit) return hit;
      }
      return null;
    };
    const node = walk(root);
    if (!node) return null;
    const { model } = await send("DOM.getBoxModel", { nodeId: node.nodeId }, s);
    const [x, y] = model.border;
    return { x, y, width: model.width, height: model.height, text: (node.children || []).map((c) => c.nodeValue || "").join("") };
  };
  const click = async (s, box) => {
    const at = { x: box.x + box.width / 2, y: box.y + box.height / 2, button: "left", clickCount: 1 };
    await send("Input.dispatchMouseEvent", { type: "mousePressed", ...at }, s);
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", ...at }, s);
  };
  const byText = (label) => (cls, text) => text === label && cls.some((c) => c.endsWith("-btn") || c === "ct-btn");
  const result = (s, expected) =>
    until(`resultado «${expected.slice(0, 30)}…»`, async () => (await find(s, (c) => c.includes("ct-body")))?.text === expected);

  try {
    const { id } = await send("Extensions.loadUnpacked", { path: EXT_DIR });
    const worker = await until("service worker", async () =>
      (await send("Target.getTargets")).targetInfos.find((t) => t.type === "service_worker" && t.url.includes(id))
    );
    const sw = await attach(worker.targetId);
    await until("APIs del service worker", () => ev(sw, "Boolean(globalThis.chrome?.storage)"));
    await ev(
      sw,
      `self.fetch = async (_url, init) => {
        const formal = JSON.parse(init.body).system_instruction.parts[0].text.includes("tono formal");
        const text = formal ? ${JSON.stringify(FORMAL)} : ${JSON.stringify(FIXED)};
        return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }));
      };
      chrome.storage.local.set({ chalatext_settings: { engine: "cloud", provider: "gemini", apiKey: "clave-de-demostracion" } })`
    );

    // Captura 1: corregir dentro de un textarea y reemplazar.
    const form = await openTab(`${base}/formulario`);
    await ev(form, `t.focus(); t.select(); t.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }))`);
    await click(form, await until("botón flotante", () => find(form, (c) => c.includes("ct-fab"))));
    await result(form, FIXED);
    await shot(form, "captura-1-corregir.png");
    const panelBox = await find(form, (c) => c.includes("ct-panel"));
    const panel = await shot(form, null, { ...panelBox, scale: 2 });
    await click(form, await find(form, byText("Reemplazar")));
    await until("reemplazo en textarea", () => ev(form, `t.value === ${JSON.stringify(FIXED)}`));

    // Captura 2: tono formal dentro de un editor contenteditable y reemplazar.
    const mail = await openTab(`${base}/correo`);
    await ev(mail, `t.focus(); getSelection().selectAllChildren(t); t.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }))`);
    await click(mail, await until("botón flotante", () => find(mail, (c) => c.includes("ct-fab"))));
    await click(mail, await until("botón Formal", () => find(mail, byText("Formal"))));
    await result(mail, FORMAL);
    await shot(mail, "captura-2-tono-formal.png");
    await click(mail, await find(mail, byText("Reemplazar")));
    await until("reemplazo en editor", () => ev(mail, `t.textContent.trim() === ${JSON.stringify(FORMAL)}`));

    // Captura 3: configuración.
    const options = await openTab(`chrome-extension://${id}/options/index.html`);
    await until("configuración cargada", () => ev(options, 'document.getElementById("geminiModel").value !== ""'));
    await shot(options, "captura-3-configuracion.png");

    // Banners e iconos adicionales.
    const chips = ["Gemini Nano local", "Tu clave de API", "Sin telemetría"];
    const pieces = [
      ["promo-440x280.png", { w: 440, h: 280, title: "Corrige y reescribe en <b>cualquier web</b>", chips }],
      ["promo-opera-300x188.png", { w: 300, h: 188, title: "Corrige y reescribe en <b>cualquier web</b>", chips: chips.slice(0, 2) }],
      [
        "destacada-1400x560.png",
        {
          w: 1400,
          h: 560,
          title: "Corrige y reescribe en <b>cualquier web</b>",
          text: "Selecciona un texto, elige el tono y reemplázalo sin salir de la página.",
          chips,
          panel
        }
      ]
    ];
    for (const [file, piece] of pieces) {
      const url = `data:text/html;base64,${Buffer.from(banner(piece)).toString("base64")}`;
      await shot(await openTab(url, piece.w, piece.h), file);
    }
  } finally {
    server.close();
    await send("Browser.close").catch(() => {});
    if (proc.exitCode === null) await Promise.race([new Promise((r) => proc.once("exit", r)), new Promise((r) => setTimeout(r, 5000))]);
    proc.kill();
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  }
}

await main();
