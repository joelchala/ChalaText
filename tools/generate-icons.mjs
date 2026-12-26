/**
 * Generador nativo (cero dependencias externas) de iconos PNG en src/icons/ (16, 32, 48, 128 px)
 * src/icons/icon.svg y los logos de tienda en store/ para ChalaText (Suite Chala).
 *
 * Logotipo: tarjeta redondeada oscura con borde sutil, letra "T" estilizada en blanco/acero
 * y acento de pluma/chispa naranja (#FB923C -> #F97316) representando corrección y reescritura.
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const ICONS_DIR = path.join(ROOT, "src", "icons");
const STORE_DIR = path.join(ROOT, "store");

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, "ascii");
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * stride;
    raw[rowStart] = 0;
    rgba.copy(raw, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makeChunk("IHDR", ihdr),
    makeChunk("IDAT", compressed),
    makeChunk("IEND", Buffer.alloc(0))
  ]);
}

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function mixColor(c1, c2, t) {
  const k = clamp(t, 0, 1);
  return [
    c1[0] + (c2[0] - c1[0]) * k,
    c1[1] + (c2[1] - c1[1]) * k,
    c1[2] + (c2[2] - c1[2]) * k,
    c1[3] + (c2[3] - c1[3]) * k
  ];
}

function blendOver(dst, src, alpha = 1) {
  const a = clamp(alpha * (src[3] / 255), 0, 1);
  if (a <= 0) return dst;
  const dstA = dst[3] / 255;
  const outA = a + dstA * (1 - a);
  if (outA <= 0) return [0, 0, 0, 0];
  const r = (src[0] * a + dst[0] * dstA * (1 - a)) / outA;
  const g = (src[1] * a + dst[1] * dstA * (1 - a)) / outA;
  const b = (src[2] * a + dst[2] * dstA * (1 - a)) / outA;
  return [r, g, b, outA * 255];
}

function sdCircle(px, py, cx, cy, r) {
  return Math.hypot(px - cx, py - cy) - r;
}

function sdRoundedBox(px, py, cx, cy, halfW, halfH, r) {
  const cr = Math.min(r, halfW, halfH);
  const dx = Math.abs(px - cx) - (halfW - cr);
  const dy = Math.abs(py - cy) - (halfH - cr);
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - cr;
}

function sdSegment(px, py, ax, ay, bx, by) {
  const pax = px - ax;
  const pay = py - ay;
  const bax = bx - ax;
  const bay = by - ay;
  const denom = bax * bax + bay * bay || 1;
  const h = clamp((pax * bax + pay * bay) / denom, 0, 1);
  return Math.hypot(pax - bax * h, pay - bay * h);
}

function coverage(dist, pxScale) {
  return clamp(0.5 - dist / (pxScale * 1.15), 0, 1);
}

const COL_BG_TOP = [26, 26, 34, 255];
const COL_BG_BOT = [11, 11, 14, 255];
const COL_BORDER = [63, 63, 78, 255];
const COL_WHITE_TOP = [255, 255, 255, 255];
const COL_WHITE_BOT = [212, 212, 220, 255];
const COL_ORANGE_TOP = [251, 146, 60, 255];
const COL_ORANGE_BOT = [249, 115, 22, 255];
const COL_DARK_CUT = [18, 18, 24, 255];

function sampleLogoPixel(ux, uy, pxScale) {
  let color = [0, 0, 0, 0];

  // Tarjeta redondeada (espacio 0..512)
  const dCardBorder = sdRoundedBox(ux, uy, 256, 256, 218, 218, 92);
  const aCardBorder = coverage(dCardBorder, pxScale);
  if (aCardBorder > 0) {
    color = blendOver(color, COL_BORDER, aCardBorder);
  }

  const dCard = sdRoundedBox(ux, uy, 256, 256, 210, 210, 86);
  const aCard = coverage(dCard, pxScale);
  if (aCard > 0) {
    const bgGrad = mixColor(COL_BG_TOP, COL_BG_BOT, clamp((uy - 46) / 420, 0, 1));
    color = blendOver(color, bgGrad, aCard);

    // Resplandor sutil naranja arriba a la derecha
    const dGlow = sdCircle(ux, uy, 370, 140, 175);
    if (dGlow < 0) {
      const glowFactor = clamp(-dGlow / 175, 0, 1);
      color = blendOver(color, [249, 115, 22, 255], glowFactor * glowFactor * 0.14 * aCard);
    }
  }

  // Letra "T" principal (barra superior + asta vertical)
  const dTopBar = sdRoundedBox(ux, uy, 232, 162, 108, 24, 14);
  const dStem = sdRoundedBox(ux, uy, 232, 272, 25, 110, 14);
  const dT = Math.min(dTopBar, dStem);
  const aT = coverage(dT, pxScale);
  if (aT > 0) {
    const tCol = mixColor(COL_WHITE_TOP, COL_WHITE_BOT, clamp((uy - 138) / 245, 0, 1));
    color = blendOver(color, tCol, aT);
  }

  // Trazo de pluma / chispa de corrección en la esquina inferior derecha
  const dPenOutline = sdSegment(ux, uy, 294, 356, 392, 258) - 24;
  const aPenOutline = coverage(dPenOutline, pxScale);
  if (aPenOutline > 0) {
    color = blendOver(color, COL_DARK_CUT, aPenOutline);
  }

  const dPen = sdSegment(ux, uy, 294, 356, 392, 258) - 16;
  const dTip = sdCircle(ux, uy, 282, 368, 12);
  const dSpark = Math.min(dPen, dTip);
  const aSpark = coverage(dSpark, pxScale);
  if (aSpark > 0) {
    const orangeCol = mixColor(COL_ORANGE_TOP, COL_ORANGE_BOT, clamp((uy - 240) / 140, 0, 1));
    color = blendOver(color, orangeCol, aSpark);
  }

  // Punto superior naranja (acento editorial)
  const dDot = sdCircle(ux, uy, 376, 152, 20);
  const aDot = coverage(dDot, pxScale);
  if (aDot > 0) {
    color = blendOver(color, COL_ORANGE_TOP, aDot);
  }

  return color;
}

function renderLogoPng(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const viewMin = 24;
  const viewSpan = 512 - viewMin * 2;
  const pxScale = viewSpan / size;
  const offsets = size <= 48 ? [0.25, 0.75] : [0.3, 0.7];
  const samplesPerPixel = offsets.length * offsets.length;

  for (let py = 0; py < size; py += 1) {
    for (let px = 0; px < size; px += 1) {
      let accR = 0;
      let accG = 0;
      let accB = 0;
      let accA = 0;

      for (const ox of offsets) {
        for (const oy of offsets) {
          const ux = viewMin + ((px + ox) / size) * viewSpan;
          const uy = viewMin + ((py + oy) / size) * viewSpan;
          const c = sampleLogoPixel(ux, uy, pxScale);
          const a = c[3] / 255;
          accR += c[0] * a;
          accG += c[1] * a;
          accB += c[2] * a;
          accA += a;
        }
      }

      const avgA = accA / samplesPerPixel;
      const idx = (py * size + px) * 4;
      if (avgA > 0.0001) {
        rgba[idx] = Math.round(clamp(accR / accA, 0, 255));
        rgba[idx + 1] = Math.round(clamp(accG / accA, 0, 255));
        rgba[idx + 2] = Math.round(clamp(accB / accA, 0, 255));
        rgba[idx + 3] = Math.round(clamp(avgA * 255, 0, 255));
      }
    }
  }

  return encodePng(size, size, rgba);
}

function buildSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#1A1A22"/>
      <stop offset="100%" stop-color="#0B0B0E"/>
    </linearGradient>
    <linearGradient id="accent" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FB923C"/>
      <stop offset="100%" stop-color="#F97316"/>
    </linearGradient>
  </defs>
  <rect x="38" y="38" width="436" height="436" rx="92" fill="url(#bg)" stroke="#3F3F4E" stroke-width="10"/>
  <rect x="124" y="138" width="216" height="48" rx="14" fill="#F4F4F5"/>
  <rect x="207" y="162" width="50" height="220" rx="14" fill="#F4F4F5"/>
  <circle cx="376" cy="152" r="20" fill="#FB923C"/>
  <line x1="294" y1="356" x2="392" y2="258" stroke="#121218" stroke-width="48" stroke-linecap="round"/>
  <line x1="294" y1="356" x2="392" y2="258" stroke="url(#accent)" stroke-width="32" stroke-linecap="round"/>
  <circle cx="282" cy="368" r="12" fill="#F97316"/>
</svg>
`;
}

function main() {
  fs.mkdirSync(ICONS_DIR, { recursive: true });
  fs.mkdirSync(STORE_DIR, { recursive: true });
  const outputs = [16, 32, 48, 128].map((size) => [size, path.join(ICONS_DIR, `icon${size}.png`)]);
  outputs.push([300, path.join(STORE_DIR, "logo-300x300.png")], [64, path.join(STORE_DIR, "icon-64x64.png")]);
  for (const [size, outPath] of outputs) {
    fs.writeFileSync(outPath, renderLogoPng(size));
    console.log(`Generated ${path.relative(ROOT, outPath)}`);
  }
  const svgPath = path.join(ICONS_DIR, "icon.svg");
  fs.writeFileSync(svgPath, buildSvg(), "utf8");
  console.log(`Generated ${path.relative(ROOT, svgPath)}`);
}

const isDirectRun =
  Boolean(process.argv[1]) &&
  path.resolve(fileURLToPath(import.meta.url)).toLowerCase() ===
    path.resolve(process.argv[1]).toLowerCase();

if (isDirectRun) {
  main();
}
