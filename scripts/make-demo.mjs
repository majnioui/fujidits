// Generates a colorful test photo (public/demo.jpg as PNG) for the ?demo mode.
// Run: node scripts/make-demo.mjs
import { deflateSync } from "node:zlib";
import { writeFileSync } from "node:fs";

const W = 1600;
const H = 1067;

function crc32(buf) {
  let c, table = crc32.table;
  if (!table) {
    table = crc32.table = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c;
    }
  }
  c = -1;
  for (let i = 0; i < buf.length; i++) c = table[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

function chunk(type, data) {
  const out = Buffer.alloc(8 + data.length + 4);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4);
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type), data])), 8 + data.length);
  return out;
}

const raw = Buffer.alloc(H * (1 + W * 3));
for (let y = 0; y < H; y++) {
  const row = y * (1 + W * 3);
  raw[row] = 0; // filter: none
  for (let x = 0; x < W; x++) {
    const i = row + 1 + x * 3;
    const u = x / W;
    const v = y / H;
    // sky gradient
    let r = 40 + 120 * (1 - v);
    let g = 80 + 100 * (1 - v);
    let b = 140 + 90 * (1 - v);
    // sun
    const dSun = Math.hypot(u - 0.72, v - 0.28);
    if (dSun < 0.09) { r = 255; g = 220; b = 150; }
    // mountains band
    if (v > 0.45 + 0.12 * Math.sin(u * 9)) { r = 60; g = 70; b = 85; }
    // green field
    if (v > 0.66) { r = 50 + 40 * u; g = 110 + 30 * (1 - v); b = 45; }
    // red barn block
    if (u > 0.12 && u < 0.3 && v > 0.55 && v < 0.75) { r = 165; g = 45; b = 35; }
    // skin-tone patch
    if (u > 0.4 && u < 0.52 && v > 0.55 && v < 0.72) { r = 214; g = 168; b = 138; }
    // blue water strip
    if (v > 0.88) { r = 35; g = 70 + 60 * u; b = 150 + 40 * (1 - v); }
    raw[i] = Math.max(0, Math.min(255, Math.round(r)));
    raw[i + 1] = Math.max(0, Math.min(255, Math.round(g)));
    raw[i + 2] = Math.max(0, Math.min(255, Math.round(b)));
  }
}

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 2; // color type RGB

const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 6 })),
  chunk("IEND", Buffer.alloc(0)),
]);

writeFileSync(new URL("../public/demo.png", import.meta.url), png);
console.log("wrote public/demo.png", png.length, "bytes");
