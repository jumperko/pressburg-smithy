// Pomocníci: osem podôb podľa mena, malá postava do dielne a poprsie do hostinca. Hostinec na výšku (480 × 640).
import { Art } from './art.mjs';
import { barrel, beam, clamp, fbm, grain, hash, noise, rivet } from './parts.mjs';
import { WARM, box, person } from './places.mjs';

const HAIR = ['wood', 'coal', 'dirt']; // rovnako ako person(): podľa seed, nepárny má bradu
const looks = [
  { shirt: 'water', vest: 'leather' },
  { shirt: 'plaster', vest: 'roof' },
  { shirt: 'grass', vest: null, hat: 'brass' },
  { shirt: 'cloth', vest: 'leather' },
  { shirt: 'brass', vest: 'wood', hat: 'cloth' },
  { shirt: 'steel', vest: null },
  { shirt: 'roof', vest: 'leather', hat: 'wood' },
  { shirt: 'pine', vest: 'coal' },
  { shirt: 'plaster', vest: 'pine' }, // hostinský
  // Klienti pri okienku: veliteľ stráže, sedliak, tesár, kuchár
  { shirt: 'roof', vest: 'steel', hat: 'iron' },
  { shirt: 'grass', vest: 'dirt', hat: 'brass' },
  { shirt: 'cloth', vest: 'wood' },
  { shirt: 'plaster', vest: null, hat: 'plaster' },
];
const FIRST_CLIENT = 9;
export const CLIENTS = 4;
export const client = (a, frame) => bust(a, 44, 99, FIRST_CLIENT + frame);

/** Otvorené okienko dielne s klientom, 72 × 78, zakryje zatvorené okno na obrázku. */
export function clientWindow(a, frame) {
  a.shape(0, 0, 72, 78, box(0, 0, 72, 78), 'water', (x, y) => 0.98 - y / 260);
  bust(a, 36, 106, FIRST_CLIENT + frame);
  const inside = (x, y) => x >= 6 && x < 66 && y >= 5 && y < 68;
  a.shape(0, 0, 72, 78, (x, y) => x >= 0 && x < 72 && y >= 0 && y < 78 && !inside(x, y), 'wood', (x, y) =>
    (y >= 68 ? 0.74 - (y - 68) * 0.03 : 0.5) + (grain(x < 6 || x >= 66 ? y : x, x < 6 || x >= 66 ? x : y, 1200) - 0.46) * 0.5);
}
export const LOOKS = 8;

export function small(a, frame) {
  const { shirt, vest, hat } = looks[frame];
  person(a, 16, 52, frame, shirt, vest);
  if (hat) a.shape(5, 2, 27, 14, (x, y) => (y >= 10 && y <= 12 && Math.abs(x - 16) <= 10) || (y >= 4 && y < 10 && Math.abs(x - 16) <= 6), hat, (x, y) => 0.6 - (x - 16) * 0.02 + (y > 9 ? 0.1 : 0), 0.05);
}

/** Od pása hore, široké 88 a vysoké 100 bodov; bottom je spodná hrana. */
export function bust(a, cx, bottom, look) {
  const { shirt, vest, hat } = looks[look];
  const hair = HAIR[look % 3], beard = look % 2 === 1, top = bottom - 100, hy = top + 36;
  const seed = 1000 + look * 10;
  // Trup a ramená
  const half = (y) => { const t = y - (top + 60); return t < 14 ? 16 + Math.sqrt(Math.max(0, 196 - (14 - t) ** 2)) * 1.5 : 37 + (t - 14) * 0.1; };
  const torso = (x, y) => y >= top + 60 && y <= bottom && Math.abs(x - cx) <= half(y);
  a.shape(cx - 43, top + 58, cx + 43, bottom, torso, shirt, (x, y) => {
    const u = (x - cx) / 40, d = Math.abs(x - cx), t = y - top;
    if (d < 9 - (t - 60) * 0.5) return ['dirt', 0.8]; // výstrih
    if (Math.abs(d - 25 - (t - 74) * 0.06) < 1 && t > 76) return 0.12; // rukávy
    const fold = (noise(x / 5, y / 13, seed) - 0.5) * 0.22;
    if (vest && d < 25 && d > 5 + (t - 60) * 0.05) return [vest, 0.56 - u * 0.24 + fold + (d < 7.5 + (t - 60) * 0.05 ? 0.2 : 0)];
    if (d < 1.2 && t % 9 < 3) return ['wood', 0.3];
    return 0.7 - u * 0.24 + fold;
  }, 0.06);
  // Krk a hlava
  a.shape(cx - 9, top + 48, cx + 9, top + 66, (x, y) => Math.abs(x - cx) <= 8 && y <= top + 64, 'dirt', (x, y) => 0.62 - (x - cx) * 0.02 - (y < top + 56 ? 0.15 : 0), null);
  for (const s of [-1, 1]) a.shape(cx + s * 17 - 4, hy - 4, cx + s * 17 + 4, hy + 7, (x, y) => Math.hypot((x - cx - s * 17) / 3.6, (y - hy - 1) / 5.5) <= 1, 'dirt', () => (s < 0 ? 0.92 : 0.7));
  const head = (x, y) => Math.hypot((x - cx) / 17, (y - hy) / (y > hy ? 21 : 20)) <= 1;
  a.shape(cx - 18, hy - 21, cx + 18, hy + 22, head, 'dirt', (x, y) => {
    const dx = x - cx, dy = y - hy, side = Math.abs(dx);
    const fringe = -9 + Math.sin(x / 2.6 + look) * 1.6 - (side > 11 ? -8 : 0);
    if (dy < fringe) return [hair, 0.42 + (noise(x / 2, y / 7, seed + 1) - 0.5) * 0.4 - dx * 0.01];
    if (beard && (dy > 11 || (dy > 7 && side < 10) || (side > 12 && dy > 0)) && !(dy > 11 && dy < 14 && side < 5)) return [hair, 0.4 + (noise(x / 2, y / 4, seed + 2) - 0.5) * 0.4 - dx * 0.01];
    if (dy >= 11 && dy < 13 && side < 5) return ['roof', 0.3];
    if (dy > 2 && dy < 7 && dx > 0 && dx < 4) return 0.68; // tieň nosa
    if (dy >= 6 && dy < 8 && side < 4) return 0.6;
    if (side > 7 && side < 13 && dy > 4 && dy < 9) return 0.86;
    return 0.98 - dx * 0.012 - Math.max(0, dy) * 0.004;
  }, 0.08);
  for (const s of [-1, 1]) {
    for (let k = -3; k <= 3; ++k) for (let w = 0; w < 2; ++w) a.px(cx + s * 7 + k, hy - 6 + w + (k * s > 1 ? 1 : 0), hair, 0.15);
    for (let k = -2; k <= 2; ++k) for (let w = 0; w < 3; ++w) a.px(cx + s * 7 + k, hy - 2 + w, 'plaster', 1);
    for (let k = 0; k < 2; ++k) for (let w = 0; w < 3; ++w) a.px(cx + s * 7 + k - 1, hy - 2 + w, 'coal', 0);
  }
  if (hat) {
    a.shape(cx - 17, top, cx + 17, hy - 9, (x, y) => y >= top + 3 && y <= hy - 10 && Math.abs(x - cx) <= 14 + (y - top) * 0.13 - Math.max(0, top + 8 - y), hat, (x, y) => (y > hy - 15 ? 0.25 : 0.62 - (x - cx) * 0.013 + (noise(x / 5, y / 4, seed + 3) - 0.5) * 0.2), 0.06);
    a.shape(cx - 27, hy - 12, cx + 27, hy - 5, (x, y) => Math.hypot((x - cx) / 26, (y - hy + 8.5) / 3.6) <= 1, hat, (x) => 0.72 - (x - cx) * 0.01, 0.06);
  }
}

function mug(a, x, y, s = 1) {
  a.shape(x + 7 * s, y - 13 * s, x + 14 * s, y - 2, (px, py) => { const d = Math.hypot(px - x - 7 * s, py - y + 7 * s); return d <= 5.5 * s && d > 2.6 * s; }, 'wood', () => 0.5);
  a.shape(x - 8 * s, y - 16 * s, x + 8 * s, y, box(x - 7 * s, y - 15 * s, x + 7 * s, y), 'wood', (px, py) => (py < y - 12 * s ? ['plaster', 0.95] : Math.abs(py - y + 4 * s) < 1.2 ? ['iron', 0.6] : 0.66 - (px - x) * 0.03 - ((px - x + 20) % 4 < 1 ? 0.15 : 0)));
}

export function inn() {
  const a = new Art(480, 640);
  // Omietka s hrazdením a podlaha z dosák
  for (let y = 0; y < 300; ++y) for (let x = 0; x < 480; ++x) a.px(x, y, 'plaster', 0.62 + (fbm(x / 34, y / 26, 1100) - 0.5) * 0.36);
  for (let y = 292; y < 640; ++y) for (let x = 0; x < 480; ++x) {
    const row = Math.floor((y - 292) / 29), ly = (y - 292) % 29, lx = (x + hash(row, 1, 1101) * 200) % 170;
    a.px(x, y, 'wood', ly < 2 || lx < 2 ? 0.08 : 0.34 + (grain(x, y, 1102 + row) - 0.46) * 0.7 + (hash(row, Math.floor((x + hash(row, 1, 1101) * 200) / 170), 1103) - 0.5) * 0.14);
  }
  for (let y = 292; y < 318; ++y) for (let x = 0; x < 480; ++x) a.shade[y * 480 + x] *= y < 302 ? 0.5 : 0.75;
  beam(a, 0, 0, 479, 20, 1110, -0.08); beam(a, 0, 280, 479, 294, 1111, -0.12);
  for (const x of [0, 138, 464]) beam(a, x, 20, x + 15, 280, 1112 + x, -0.06);
  // Dvere von
  a.shape(22, 62, 128, 294, box(24, 64, 126, 293), 'wood', (x, y) => (x < 34 || x > 116 || y < 74 ? grain(y, x, 1120) + 0.14 : Math.abs(y - 112) < 6 || Math.abs(y - 244) < 6 ? ['iron', 0.55] : grain(y, x * 1.4, 1121) - ((x - 34) % 17 < 2 ? 0.25 : 0)));
  for (const y of [112, 244]) for (const x of [42, 74, 106]) rivet(a, x, y, 3);
  a.shape(100, 172, 114, 188, (x, y) => { const d = Math.hypot(x - 107, y - 180); return d <= 7 && d > 3.4; }, 'brass', (x) => 0.75 - (x - 107) * 0.05);
  // Police s krčahmi a syrom
  for (const y of [88, 146]) {
    for (const x of [176, 444]) beam(a, x, y + 9, x + 7, y + 22, 1130 + x + y, -0.1);
    beam(a, 162, y, 458, y + 10, 1131 + y, 0.1);
    for (let i = 0; i < 9; ++i) {
      const x = 182 + i * 32, kind = Math.floor(hash(i, y, 1132) * 4);
      if (Math.abs(x - 310) < 30 && y > 100) continue;
      if (kind === 0) mug(a, x, y);
      else if (kind === 1) a.shape(x - 10, y - 32, x + 10, y, (px, py) => Math.abs(px - x) <= (py < y - 24 ? 4 : 4 + 6 * Math.sqrt(clamp(1 - ((py - y + 10) / 15) ** 2))) && py > y - 32, 'roof', (px, py) => 0.55 - (px - x) * 0.035 + (Math.abs(py - y + 12) < 2 ? 0.25 : 0));
      else if (kind === 2) a.shape(x - 11, y - 14, x + 11, y, (px, py) => Math.abs(px - x) <= 11 && py >= y - 13, 'brass', (px, py) => (py < y - 9 ? 0.85 : 0.65) - (hash(px >> 1, py >> 1, 1133) > 0.9 ? 0.3 : 0));
      else a.shape(x - 6, y - 26, x + 6, y, (px, py) => Math.abs(px - x) <= (py < y - 17 ? 2.5 : 6) && py > y - 26, 'leaf', (px, py) => 0.5 - (px - x) * 0.04 + (px - x === -3 && py > y - 14 ? 0.4 : 0));
    }
  }
  // Hostinský za pultom
  bust(a, 310, 224, 8);
  a.shadow(320, 306, 180, 16, 0.55);
  a.shape(152, 222, 479, 306, box(152, 222, 480, 306), 'wood', (x, y) => grain(y, x * 1.3, 1140) - 0.06 - ((x - 152) % 42 < 3 ? 0.25 : 0) - (y > 296 ? 0.2 : 0));
  beam(a, 146, 214, 479, 230, 1141, 0.16);
  mug(a, 196, 216, 1.1); mug(a, 428, 216, 1.1);
  a.shape(238, 196, 262, 216, (x, y) => Math.hypot((x - 250) / 11, (y - 214) / 14) <= 1 && y <= 215, 'brass', (x, y) => 0.7 - (x - 250) * 0.02);
  barrel(a, 60, 344, 32, 64, 1150);
  // Lampáš
  for (let y = 20; y < 44; ++y) a.px(228, y, 'iron', 0.6);
  a.shape(212, 42, 244, 84, box(214, 44, 242, 82), 'iron', (x, y) => (x > 218 && x < 238 && y > 50 && y < 76 ? ['fire', 0.98 - Math.hypot(x - 228, y - 64) / 30] : 0.5));
  for (let y = 51; y < 76; ++y) for (let x = 219; x < 238; ++x) a.glow[y * 480 + x] = 1;
  // Lavica za stolom a dlhý stôl, hostia sedia medzi nimi
  beam(a, 26, 396, 454, 410, 1160, -0.1);
  for (const x of [34, 432]) beam(a, x, 410, x + 12, 446, 1161 + x, -0.15);
  a.shadow(240, 572, 236, 26, 0.55);
  for (const x of [44, 414]) beam(a, x, 496, x + 22, 574, 1170 + x, -0.08);
  beam(a, 66, 536, 414, 548, 1173, -0.12);
  a.shape(10, 436, 470, 486, (x, y) => y >= 436 && y <= 486 && x >= 12 + (486 - y) * 0.16 && x <= 468 - (486 - y) * 0.16, 'wood', (x, y) => grain(x, (y - 436) * 1.4, 1171) + 0.16 - ((y - 436) % 17 < 1 ? 0.22 : 0));
  beam(a, 12, 486, 468, 500, 1172, -0.02);
  for (const x of [54, 206, 440]) mug(a, x, 470, 1.25);
  a.shape(282, 446, 330, 470, (x, y) => Math.hypot((x - 306) / 23, (y - 458) / 11) <= 1, 'plaster', (x, y) => (Math.hypot((x - 306) / 16, (y - 457) / 7) < 1 ? 0.62 : 0.85), 0.2);
  a.shape(290, 440, 322, 462, (x, y) => Math.hypot((x - 306) / 14, (y - 454) / 10) <= 1 && y <= 460, 'brass', (x, y) => ((x + y) % 9 < 2 && y < 452 ? 0.85 : 0.5 - (x - 306) * 0.012));
  // Svieca
  a.shape(160, 440, 168, 466, box(160, 446, 167, 466), 'plaster', (x) => 0.95 - (x - 160) * 0.04);
  a.shape(152, 462, 176, 470, (x, y) => Math.hypot((x - 164) / 11, (y - 466) / 3.6) <= 1, 'brass', () => 0.6);
  for (let k = 0; k < 11; ++k) for (let w = -2; w <= 2; ++w) if (Math.abs(w) <= Math.min(k, 10 - k) * 0.5) a.px(164 + w, 445 - k, 'fire', 0.7 + k * 0.02, 1);
  beam(a, 70, 596, 410, 612, 1180, 0.06);
  for (const x of [88, 380]) beam(a, x, 612, x + 13, 634, 1181 + x, -0.1);
  a.ambient = [0.74, 0.68, 0.7];
  a.light(228, 64, 330, WARM, 0.75); a.light(164, 440, 250, WARM, 0.6); a.light(400, 560, 300, [1, 0.85, 0.6], 0.25);
  return a;
}
