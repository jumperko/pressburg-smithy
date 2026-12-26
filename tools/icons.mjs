// Vytvorí ikony aplikácie: žeravá podkova na tmavom pozadí. Spustenie: node tools/icons.mjs
import { writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';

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

const hex = (color) => [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));
const mix = (a, b, part) => a.map((value, index) => value + (b[index] - value) * part);
const [night, light, warm, edge, metal, core, hole] = ['#14292f', '#2f5b63', '#c8622a', '#b23f22', '#ff8c35', '#ffcb68', '#a83a1f'].map(hex);

// Stred podkovy je krivka otvorená dole, výška celej je asi 72 jednotiek.
const at = (angle) => [28 * Math.sin(angle) * (angle * angle > 2.4 ? 1 - (Math.abs(angle) - 1.55) * 0.12 : 1), -3 - 30 * Math.cos(angle)];
const END = 2.42;
const line = Array.from({ length: 49 }, (_, index) => at(-END + (index * 2 * END) / 48));
const holes = [-1.75, -1.2, -0.65, 0.65, 1.2, 1.75].map(at);

/** Vzdialenosť od krivky, za koncami je nekonečná, preto sú konce rovné. */
function distance(x, y) {
  let best = Infinity;
  for (let i = 1; i < line.length; ++i) {
    const [ax, ay] = line[i - 1];
    const [dx, dy] = [line[i][0] - ax, line[i][1] - ay];
    const part = ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy);
    if ((part < 0 && i === 1) || (part > 1 && i === line.length - 1)) continue;
    const t = Math.min(Math.max(part, 0), 1);
    best = Math.min(best, Math.hypot(x - ax - dx * t, y - ay - dy * t));
  }
  return best;
}

/** Farba podkovy v bode, null mimo nej. */
function shoe(x, y) {
  const far = distance(x, y);
  if (far < 8.2) return holes.some(([a, b]) => Math.hypot(x - a, y - b) < 1.9) ? hole : far < 3.2 ? core : metal;
  // Hrana podkovy, je posunutá nadol.
  return far < 13 && (distance(x, y - 4.4) < 8.2 || distance(x, y - 2.2) < 8.2) ? edge : null;
}
function background(x, y, half) {
  const glow = Math.max(0, 1 - Math.hypot(x, y + 2) / 47);
  return mix(mix(light, night, Math.min(Math.hypot(x, y) / (half * 1.25), 1)), warm, glow * 0.55);
}

/** share je podiel šírky ikony, ktorý zaberie výška podkovy. */
function icon(name, size, share) {
  const unit = 74 / (size * share);
  const half = (size * unit) / 2;
  const steps = 4;
  // Farby v rohoch bodov. Vyhladzuje sa iba bod, ktorého rohy sa líšia.
  const corners = Array.from({ length: size + 1 }, (_, y) => Array.from({ length: size + 1 }, (_, x) => shoe(x * unit - half, y * unit - half)));
  writePng(new URL(`../public/${name}.png`, import.meta.url), size, (px, py) => {
    const behind = background((px + 0.5) * unit - half, (py + 0.5) * unit - half, half);
    const first = corners[py][px];
    if (first === corners[py][px + 1] && first === corners[py + 1][px] && first === corners[py + 1][px + 1]) return (first ?? behind).map(Math.round);
    const sum = [0, 0, 0];
    for (let i = 0; i < steps * steps; ++i) {
      const x = (px + ((i % steps) + 0.5) / steps) * unit - half;
      const y = (py + (Math.floor(i / steps) + 0.5) / steps) * unit - half;
      (shoe(x, y) ?? behind).forEach((value, index) => { sum[index] += value; });
    }
    return sum.map((value) => Math.round(value / (steps * steps)));
  });
}
icon('icon-512', 512, 0.68);
icon('icon-192', 192, 0.68);
icon('icon-180', 180, 0.68);
// Pri maskovateľnej ikone smie systém odrezať všetko mimo stredného kruhu.
icon('icon-maskable-512', 512, 0.54);
