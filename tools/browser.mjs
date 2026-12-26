/**
 * Abre la extensión compilada (dist/build/ChalaText.chromium) en Edge o Chrome sin ventana, vía CDP.
 * Sin dependencias npm. Lo usan tools/generate-store-assets.mjs y tests/e2e.mjs.
 */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const EXT_DIR = path.resolve(import.meta.dirname, "..", "dist", "build", "ChalaText.chromium");

const BROWSERS = [
  process.env.CHALATEXT_BROWSER,
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
];

export async function launchExtension() {
  assert.ok(fs.existsSync(path.join(EXT_DIR, "manifest.json")), "Falta la compilación: npm run build");
  const exe = BROWSERS.find((p) => p && fs.existsSync(p));
  assert.ok(exe, "No se encontró Edge ni Chrome (usa CHALATEXT_BROWSER)");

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
  const isolated = new Map();
  proc.stdio[4].setEncoding("utf8");
  proc.stdio[4].on("data", (d) => {
    buf += d;
    for (let i; (i = buf.indexOf("\0")) >= 0; ) {
      const m = JSON.parse(buf.slice(0, i));
      buf = buf.slice(i + 1);
      const context = m.method === "Runtime.executionContextCreated" && m.params.context;
      if (context && context.auxData?.type === "isolated") isolated.set(m.sessionId, context.id);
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
  const ev = async (s, expression, contextId) => {
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true, contextId }, s);
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  // Evalúa en el mundo aislado del script de contenido.
  const evContent = async (s, expression) => ev(s, expression, await until("script de contenido", async () => isolated.get(s)));
  const openTab = async (url, width = 1280, height = 800) => {
    const { targetId } = await send("Target.createTarget", { url });
    const s = await attach(targetId);
    await send("Runtime.enable", {}, s);
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false }, s);
    await until(url.slice(0, 80), () => ev(s, 'location.href !== "about:blank" && document.readyState === "complete"'));
    return s;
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
  const close = async () => {
    await send("Browser.close").catch(() => {});
    if (proc.exitCode === null) await Promise.race([new Promise((r) => proc.once("exit", r)), new Promise((r) => setTimeout(r, 5000))]);
    proc.kill();
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  };

  const { id } = await send("Extensions.loadUnpacked", { path: EXT_DIR });
  const worker = await until("service worker", async () =>
    (await send("Target.getTargets")).targetInfos.find((t) => t.type === "service_worker" && t.url.includes(id))
  );
  const sw = await attach(worker.targetId);
  await until("APIs del service worker", () => ev(sw, "Boolean(globalThis.chrome?.storage)"));

  return { id, sw, send, until, ev, evContent, openTab, find, click, byText, close };
}
