import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { extractZipEntry } from "../tools/make-mv3.mjs";
import { ACTIONS, buildInstruction, cleanOutput, guessLang } from "../src/lib/prompts.js";
import { callCloud } from "../src/lib/cloud.js";
import { DEFAULTS } from "../src/lib/settings.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const SRC = path.join(ROOT, "src");

let passed = 0;

function test(name, fn) {
  return Promise.resolve()
    .then(fn)
    .then(() => {
      passed += 1;
      console.log(`PASS: ${name}`);
    })
    .catch((err) => {
      console.error(`FAIL: ${name}`);
      console.error(err);
      process.exitCode = 1;
    });
}

function assertPngDimensions(filePath, expectedWidth, expectedHeight) {
  const pngSig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.ok(fs.existsSync(filePath), `Missing PNG file: ${filePath}`);
  const buf = fs.readFileSync(filePath);
  assert.ok(buf.length > 24, `PNG too small: ${filePath}`);
  assert.ok(buf.subarray(0, 8).equals(pngSig), `Invalid PNG signature: ${filePath}`);
  assert.equal(buf.subarray(12, 16).toString("ascii"), "IHDR", `Missing IHDR: ${filePath}`);
  assert.equal(buf.readUInt32BE(16), expectedWidth, `${path.basename(filePath)} width mismatch`);
  assert.equal(buf.readUInt32BE(20), expectedHeight, `${path.basename(filePath)} height mismatch`);
}

function readJsonNoBom(filePath) {
  const raw = fs.readFileSync(filePath);
  assert.ok(
    !(raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf),
    `Unexpected UTF-8 BOM in ${path.relative(ROOT, filePath)}`
  );
  return JSON.parse(raw.toString("utf8"));
}

function collectSrcFiles(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectSrcFiles(abs));
    } else if (entry.isFile()) {
      files.push(abs);
    }
  }
  return files;
}

await test("manifest.json, locales (es/en), and referenced files are valid", () => {
  const manifest = readJsonNoBom(path.join(SRC, "manifest.json"));
  const es = readJsonNoBom(path.join(SRC, "_locales", "es", "messages.json"));
  const en = readJsonNoBom(path.join(SRC, "_locales", "en", "messages.json"));

  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.short_name, "ChalaText");
  assert.equal(manifest.default_locale, "es");
  assert.ok(manifest.background?.service_worker);
  assert.ok(manifest.action?.default_popup);
  assert.ok(manifest.options_ui?.page);
  assert.ok(Array.isArray(manifest.content_scripts) && manifest.content_scripts.length > 0);

  // Descripciones <= 132 chars para tiendas
  assert.ok(es.extDescription.message.length <= 132, "es extDescription > 132 chars");
  assert.ok(en.extDescription.message.length <= 132, "en extDescription > 132 chars");

  const esKeys = Object.keys(es).sort();
  const enKeys = Object.keys(en).sort();
  assert.deepEqual(esKeys, enKeys, "es and en locale keys must match");

  const msgRefs = JSON.stringify(manifest).matchAll(/__MSG_([A-Za-z0-9_]+)__/g);
  for (const match of msgRefs) {
    const key = match[1];
    assert.ok(es[key], `Missing es locale key: ${key}`);
    assert.ok(en[key], `Missing en locale key: ${key}`);
  }

  const referencedFiles = [
    ...Object.values(manifest.icons || {}),
    ...Object.values(manifest.action?.default_icon || {}),
    manifest.action?.default_popup,
    manifest.options_ui?.page,
    manifest.background?.service_worker,
    ...manifest.content_scripts.flatMap((cs) => cs.js || [])
  ].filter(Boolean);

  for (const rel of referencedFiles) {
    assert.ok(fs.existsSync(path.join(SRC, rel)), `Referenced file missing: ${rel}`);
  }
});

await test("PNG icons exist with expected dimensions", () => {
  for (const size of [16, 32, 48, 128]) {
    assertPngDimensions(path.join(SRC, "icons", `icon${size}.png`), size, size);
  }
  assert.ok(fs.existsSync(path.join(SRC, "icons", "icon.svg")), "Missing icon.svg");
});

await test("store/ assets exist with the dimensions each store requires", () => {
  const assets = {
    "logo-300x300.png": [300, 300],
    "icon-64x64.png": [64, 64],
    "promo-440x280.png": [440, 280],
    "promo-opera-300x188.png": [300, 188],
    "destacada-1400x560.png": [1400, 560],
    "captura-1-corregir.png": [1280, 800],
    "captura-2-tono-formal.png": [1280, 800],
    "captura-3-configuracion.png": [1280, 800]
  };
  for (const [file, [width, height]] of Object.entries(assets)) {
    assertPngDimensions(path.join(ROOT, "store", file), width, height);
  }
});

await test("prompts.js: instructions, cleanOutput, guessLang", () => {
  const seen = new Set();
  for (const action of ACTIONS) {
    const instr = buildInstruction(action, "auto");
    assert.equal(typeof instr, "string");
    assert.ok(instr.length > 20, `Instruction too short for ${action}`);
    assert.ok(!seen.has(instr), `Duplicate instruction for ${action}`);
    seen.add(instr);
  }
  assert.throws(() => buildInstruction("unknown_action"));

  assert.equal(cleanOutput('  "Hola mundo"  '), "Hola mundo");
  assert.equal(cleanOutput("```markdown\nHola\n```"), "Hola");
  assert.equal(cleanOutput("«Texto limpio»"), "Texto limpio");

  assert.equal(guessLang("¿Cómo estás?"), "es");
  assert.equal(guessLang("How are you?"), "en");
});

await test("prompts copy inside content.js matches lib/prompts.js", () => {
  const libSrc = fs.readFileSync(path.join(SRC, "lib", "prompts.js"), "utf8");
  const contentSrc = fs.readFileSync(path.join(SRC, "content", "content.js"), "utf8");

  const extractBlock = (src) => {
    const m = src.match(/\/\* @chalatext:prompts-start \*\/([\s\S]*?)\/\* @chalatext:prompts-end \*\//);
    assert.ok(m, "Missing @chalatext:prompts marker block");
    return m[1]
      .replace(/\bexport\s+/g, "")
      .replace(/\s+/g, " ")
      .trim();
  };

  assert.equal(
    extractBlock(contentSrc),
    extractBlock(libSrc),
    "Prompt helpers in content.js drifted from lib/prompts.js"
  );
});

await test("cloud.js: Gemini & OpenAI request formatting, parsing, and errors", async () => {
  // 1. Missing key -> NO_KEY
  const noKey = await callCloud(
    async () => {
      throw new Error("should not fetch");
    },
    { provider: "gemini", apiKey: "" },
    "correct",
    "Hola"
  );
  assert.deepEqual(noKey, { ok: false, error: "NO_KEY" });

  // 2. Gemini happy path
  let capturedUrl = "";
  let capturedInit = null;
  const geminiRes = await callCloud(
    async (url, init) => {
      capturedUrl = url;
      capturedInit = init;
      return {
        ok: true,
        status: 200,
        json: async () => ({
          candidates: [{ content: { parts: [{ text: '"Hola, mundo."' }] } }]
        })
      };
    },
    { ...DEFAULTS, provider: "gemini", apiKey: "test-gem-key" },
    "correct",
    "hola mundo"
  );
  assert.equal(
    capturedUrl,
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent"
  );
  assert.equal(capturedInit.headers["x-goog-api-key"], "test-gem-key");
  const gemBody = JSON.parse(capturedInit.body);
  assert.ok(gemBody.system_instruction?.parts?.[0]?.text);
  assert.equal(gemBody.contents?.[0]?.parts?.[0]?.text, "hola mundo");
  // Los modelos vigentes rechazan o descartan temperature.
  assert.ok(!JSON.stringify(gemBody).includes("temperature"));
  assert.deepEqual(geminiRes, { ok: true, text: "Hola, mundo.", provider: "gemini" });

  // 3. OpenAI happy path
  const openaiRes = await callCloud(
    async (url, init) => {
      capturedUrl = url;
      capturedInit = init;
      return {
        ok: true,
        status: 200,
        json: async () => ({
          choices: [{ message: { content: "Estimado cliente, le saludo cordialmente." } }]
        })
      };
    },
    { ...DEFAULTS, provider: "openai", apiKey: "test-oai-key" },
    "formal",
    "Hola bro"
  );
  assert.equal(capturedUrl, "https://api.openai.com/v1/chat/completions");
  assert.equal(capturedInit.headers.Authorization, "Bearer test-oai-key");
  const oaiBody = JSON.parse(capturedInit.body);
  assert.equal(oaiBody.model, "gpt-6-luna");
  assert.equal(oaiBody.messages[0].role, "system");
  assert.equal(oaiBody.messages[1].content, "Hola bro");
  assert.ok(!("temperature" in oaiBody));
  assert.deepEqual(openaiRes, {
    ok: true,
    text: "Estimado cliente, le saludo cordialmente.",
    provider: "openai"
  });

  // 4. Error mappings (401, 429)
  const err401 = await callCloud(
    async () => ({ ok: false, status: 401 }),
    { provider: "gemini", apiKey: "bad" },
    "correct",
    "Hola"
  );
  assert.deepEqual(err401, { ok: false, error: "Clave de API inválida" });

  const err429 = await callCloud(
    async () => ({ ok: false, status: 429 }),
    { provider: "openai", apiKey: "limit" },
    "formal",
    "Hola"
  );
  assert.deepEqual(err429, { ok: false, error: "Límite de uso alcanzado" });
});

await test("content.js is valid classic script with no ES module imports", () => {
  const code = fs.readFileSync(path.join(SRC, "content", "content.js"), "utf8");
  assert.doesNotThrow(() => new vm.Script(code, { filename: "content.js" }));
  assert.ok(!/^\s*import\s+/m.test(code), "content.js must not contain ES module import statements");
});

await test("build ZIP packages exist and contain valid manifests", () => {
  const version = fs.readFileSync(path.join(ROOT, "dist", "version"), "utf8").trim();
  const packagesDir = path.join(ROOT, "store", "paquetes");

  for (const browser of ["chromium", "edge", "firefox"]) {
    const zipPath = path.join(packagesDir, `ChalaText_${version}.${browser}.zip`);
    assert.ok(fs.existsSync(zipPath), `Missing build ZIP: ${zipPath}`);
  }

  const chromiumZip = fs.readFileSync(
    path.join(packagesDir, `ChalaText_${version}.chromium.zip`)
  );
  const chromiumManifest = JSON.parse(
    extractZipEntry(chromiumZip, "manifest.json").toString("utf8")
  );
  assert.equal(chromiumManifest.version, version);

  const firefoxZip = fs.readFileSync(
    path.join(packagesDir, `ChalaText_${version}.firefox.zip`)
  );
  const firefoxManifest = JSON.parse(
    extractZipEntry(firefoxZip, "manifest.json").toString("utf8")
  );
  assert.equal(firefoxManifest.browser_specific_settings?.gecko?.id, "chalatext@chaladev.site");
  assert.equal(firefoxManifest.browser_specific_settings.gecko.strict_min_version, "140.0");
  assert.deepEqual(
    firefoxManifest.browser_specific_settings.gecko.data_collection_permissions.required,
    ["websiteContent", "personalCommunications", "authenticationInfo"]
  );
  assert.deepEqual(firefoxManifest.background?.scripts, ["background.js"]);
  assert.equal(firefoxManifest.background?.service_worker, undefined);
  assert.equal(firefoxManifest.minimum_chrome_version, undefined);
});

await test("no hardcoded secrets inside src/", () => {
  const files = collectSrcFiles(SRC);
  const secretPattern = /(AIza[0-9A-Za-z_-]{20,}|sk-[0-9A-Za-z]{16,})/;
  for (const file of files) {
    if (!/\.(js|json|html|css|svg)$/.test(file)) continue;
    const content = fs.readFileSync(file, "utf8");
    assert.ok(!secretPattern.test(content), `Potential secret found in ${path.relative(ROOT, file)}`);
  }
});

console.log(`\nTotal passed: ${passed}`);
