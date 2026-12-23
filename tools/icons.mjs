// Vytvorí ikony aplikácie z hotovej podkovy: node tools/icons.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { crc32, deflateSync, inflateSync } from 'node:zlib';

// PNG z tools/grafika: RGBA, 8 bitov, riadky bez filtra.
function readPng(path) {
  const file = readFileSync(path);
  const width = file.readUInt32BE(16);
  const parts = [];
  for (let at = 8; at < file.length; at += 12 + file.readUInt32BE(at)) {
    if (file.toString('latin1', at + 4, at + 8) === 'IDAT') parts.push(file.subarray(at + 8, at + 8 + file.readUInt32BE(at)));
  }
  const raw = inflateSync(Buffer.concat(parts));
  return (x, y) => {
    const row = y * (width * 4 + 1);
    if (raw[row] !== 0) throw new Error('Nečakaný filter PNG');
    return raw.subarray(row + 1 + x * 4, row + 5 + x * 4);
  };
}

function writePng(path, size, pixel) {
  const raw = Buffer.alloc(size * (size * 3 + 1));
  for (let y = 0; y < size; ++y) for (let x = 0; x < size; ++x) raw.set(pixel(x, y), y * (size * 3 + 1) + 1 + x * 3);
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    out.set(body, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 2, 0, 0, 0], 8);
  writeFileSync(path, Buffer.concat([
    Buffer.from('\x89PNG\r\n\x1a\n', 'latin1'), chunk('IHDR', header), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
  ]));
}

const source = readPng(new URL('../src/assets/grafika/workpieces.png', import.meta.url));
let [left, top, right, bottom] = [256, 128, 0, 0];
for (let y = 0; y < 128; ++y) for (let x = 0; x < 256; ++x) if (source(x, y)[3]) {
  left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y);
}
console.log(`Podkova: ${right - left + 1} × ${bottom - top + 1} bodov`);

function icon(name, size, scale) {
  const middle = size / 2;
  writePng(new URL(`../public/${name}.png`, import.meta.url), size, (px, py) => {
    const gx = Math.floor((px - middle) / scale);
    const gy = Math.floor((py - middle) / scale);
    const sx = gx + Math.round((left + right + 1) / 2);
    const sy = gy + Math.round((top + bottom + 1) / 2);
    if (sx >= left && sx <= right && sy >= top && sy <= bottom && source(sx, sy)[3]) return source(sx, sy).subarray(0, 3);
    // Tmavé pozadie so slabou žiarou vyhne, v rovnakých bodoch ako podkova.
    const glow = Math.max(0, 1 - Math.hypot(gx, gy) / (middle / scale));
    const level = Math.round(glow * 6 + ((gx + gy) & 1) * 0.4) / 6;
    return [26 + 130 * level, 19 + 52 * level, 16 + 4 * level].map(Math.round);
  });
}
icon('icon-512', 512, 3);
icon('icon-192', 192, 1);
icon('icon-180', 180, 1);
icon('icon-maskable-512', 512, 2);
