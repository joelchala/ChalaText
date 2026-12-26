/**
 * Regresiones del reemplazo de texto en un navegador real (Edge o Chrome), con la nube simulada.
 * Ejecutar: npm run build && npm run test:e2e
 */
import assert from "node:assert/strict";
import http from "node:http";
import { launchExtension } from "../tools/browser.mjs";

const PAGE = `<!doctype html><meta charset="utf-8"><textarea id="ta" rows="3" cols="60"></textarea>
<input id="pw" type="password" value="secreto123">
<div id="ce" contenteditable><p>primero</p><p>segundo</p></div>
<div id="modelo" contenteditable><p>editor con modelo propio</p></div>`;
const server = http.createServer((_req, res) => {
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  res.end(PAGE);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));

const { sw, send, until, ev, evContent, openTab, find, click, byText, close } = await launchExtension();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const configure = (settings) =>
  ev(sw, `chrome.storage.local.set({ chalatext_settings: ${JSON.stringify({ provider: "gemini", apiKey: "clave-de-prueba", ...settings })} })`);
const open = () => openTab(`http://127.0.0.1:${server.address().port}/`);
const selectInput = (s, id, value, start, end) =>
  ev(s, `${id}.value = ${JSON.stringify(value)}; ${id}.focus(); ${id}.setSelectionRange(${start}, ${end}); ${id}.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }))`);
const fab = (s) => find(s, (c) => c.includes("ct-fab"));
const body = async (s) => (await find(s, (c) => c.includes("ct-body")))?.text;
const correct = async (s) => {
  await click(s, await until("botón flotante", () => fab(s)));
  await until("resultado", async () => (await body(s)) === "RESULTADO");
};
const replace = async (s) => {
  await click(s, await find(s, byText("Reemplazar")));
  await sleep(100);
};
const tripleClick = async (s, selector) => {
  const [x, y] = await ev(s, `(() => { const r = document.querySelector("${selector}").getBoundingClientRect(); return [r.left + 20, r.top + 8]; })()`);
  for (const clickCount of [1, 2, 3]) {
    for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount }, s);
  }
};

const tests = {
  "conserva los espacios de la selección y Ctrl+Z recupera el original": async (s) => {
    await selectInput(s, "ta", "uno dosss tres", 4, 10);
    await correct(s);
    await replace(s);
    assert.equal(await ev(s, "ta.value"), "uno RESULTADO tres");
    await ev(s, `document.execCommand("undo")`);
    assert.equal(await ev(s, "ta.value"), "uno dosss tres");
  },
  "reemplaza en el lugar correcto si el campo cambió": async (s) => {
    await selectInput(s, "ta", "uno dosss tres", 4, 9);
    await correct(s);
    await ev(s, `ta.value = "nuevo " + ta.value`);
    await replace(s);
    assert.equal(await ev(s, "ta.value"), "nuevo uno RESULTADO tres");
  },
  "no toca la página si el texto original ya no está": async (s) => {
    await selectInput(s, "ta", "uno dosss tres", 4, 9);
    await correct(s);
    await ev(s, `ta.value = "otra cosa"`);
    await replace(s);
    assert.equal(await ev(s, "ta.value"), "otra cosa");
    assert.ok(await find(s, (c) => c.includes("ct-error")), "debe avisar");
  },
  "no une el párrafo seleccionado con el siguiente": async (s) => {
    await tripleClick(s, "#ce p");
    await correct(s);
    await replace(s);
    assert.equal(await ev(s, `ce.innerText.trim().replace(/\\n+/g, "|")`), "RESULTADO|segundo");
  },
  "un editor con modelo propio recibe el cambio por beforeinput, una sola vez": async (s) => {
    await ev(s, `window.seen = []; modelo.addEventListener("beforeinput", (e) => { e.preventDefault(); seen.push(e.data, String(getSelection())); })`);
    await tripleClick(s, "#modelo p");
    await correct(s);
    await replace(s);
    assert.deepEqual(await ev(s, "seen"), ["RESULTADO", "editor con modelo propio"]);
    assert.equal(await ev(s, "modelo.innerText.trim()"), "editor con modelo propio");
  },
  "no aparece en campos de contraseña": async (s) => {
    await ev(s, `pw.focus(); pw.select(); pw.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }))`);
    await sleep(400);
    assert.equal(await fab(s), null);
  },
  "Automático con clave no espera la descarga del modelo local": async (s) => {
    await configure({ engine: "auto" });
    await evContent(s, `self.Proofreader = { availability: async () => "downloadable", create: () => new Promise(() => {}) }; true`);
    await selectInput(s, "ta", "texto con herrores", 0, 18);
    await correct(s);
  },
  // Al final: recargar la extensión deja sin efecto la nube simulada.
  "avisa en las pestañas abiertas antes de una actualización": async (s) => {
    await ev(sw, "setTimeout(() => chrome.runtime.reload(), 50); true");
    await until("extensión recargada", () => evContent(s, "!chrome.runtime?.id"));
    await selectInput(s, "ta", "texto con herrores", 0, 18);
    await click(s, await until("botón flotante", () => fab(s)));
    await until("aviso", () => find(s, (c, text) => c.includes("ct-error") || /Recarga/.test(text)));
  }
};

try {
  await ev(sw, `self.fetch = async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "RESULTADO" }] } }] })); true`);
  await configure({ engine: "cloud" });
  for (const [name, run] of Object.entries(tests)) {
    try {
      await run(await open());
      console.log(`PASS: ${name}`);
    } catch (err) {
      console.error(`FAIL: ${name}`);
      console.error(err);
      process.exitCode = 1;
    }
  }
} finally {
  server.close();
  await close();
}
