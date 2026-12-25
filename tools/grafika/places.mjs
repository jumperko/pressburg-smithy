// Obrázky miest na výšku, 480 × 640 bodov: mapa, dielňa, mesto.
import { Art } from './art.mjs';
import { barrel, beam, bush, cells, clamp, fbm, floor, grain, hash, noise, randoms, rivet, smooth, toolRack, tree, wall } from './parts.mjs';

const W = 480, H = 640;
export const WARM = [1.0, 0.55, 0.22];
export const box = (x0, y0, x1, y1) => (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;

/** Lúka s cestami; path(x, y) vráti true na ceste. */
export function meadow(a, y0, y1, path, seed) {
  for (let y = y0; y < y1; ++y) for (let x = 0; x < W; ++x) {
    const patch = fbm(x / 46, y / 34, seed), fine = noise(x / 2.4, y / 3.4, seed + 1);
    if (path(x, y)) {
      let v = 0.56 + (fbm(x / 15, y / 8, seed + 2) - 0.5) * 0.5 + (fine - 0.5) * 0.16;
      if (!path(x, y - 2)) v -= 0.22;
      a.px(x, y, 'dirt', v);
    } else {
      const dry = patch > 0.7 && fine > 0.4;
      a.px(x, y, dry ? 'dirt' : 'grass', dry ? 0.6 + (fine - 0.5) * 0.2 : 0.5 + (patch - 0.5) * 0.55 + (fine - 0.5) * 0.2);
    }
  }
  const r = randoms(seed + 3);
  for (let i = 0; i < (W * (y1 - y0)) / 170; ++i) {
    const x = r(0, W) | 0, y = r(y0 + 8, y1) | 0;
    if (path(x, y)) continue;
    const v = 0.62 + r(-0.08, 0.2);
    for (let k = -2; k <= 2; ++k) { const h = r(1, 5) | 0; for (let j = 0; j < h; ++j) a.px(x + k + (j > 2 ? Math.sign(k) : 0), y - j, 'grass', v - 0.22 + j * 0.08); }
    if (r() > 0.94) { const f = ['roof', 'plaster', 'brass'][(r() * 3) | 0]; a.px(x, y - 5, f, 0.95); a.px(x - 1, y - 4, f, 0.8); a.px(x + 1, y - 4, f, 0.8); a.px(x, y - 3, f, 0.65); }
  }
}

export function water(a, inside, seed) {
  for (let y = 0; y < H; ++y) for (let x = 0; x < W; ++x) {
    if (!inside(x, y)) continue;
    const flow = noise(x / 24 + noise(x / 40, y / 14, seed) * 3, y / 3.2, seed + 1);
    let v = 0.36 + (fbm(x / 60, y / 26, seed + 2) - 0.5) * 0.35;
    if (flow > 0.8) v += 0.3; else if (flow > 0.7) v += 0.13; else if (flow < 0.2) v -= 0.12;
    a.px(x, y, 'water', v);
  }
}

export function rocks(a, x0, y0, x1, y1, inside, seed, size = 19) {
  a.shape(x0, y0, x1, y1, (x, y) => inside(x, y), 'cliff', (x, y) => {
    const c = cells(x, y, size, size * 0.9, seed, 0.9);
    if (c.edge < 0.08) return 0.1;
    const v = 0.54 + (c.id - 0.5) * 0.24 - c.dx * 0.26 - c.dy * 0.5 + (fbm(x / 5, y / 4, seed + 1) - 0.5) * 0.3;
    return noise(x / 9, y / 7, seed + 2) > 0.73 ? ['grass', v - 0.1] : v;
  }, 0.06);
}

export function smoke(a, x0, y0, count, size) {
  for (let i = 0; i < count; ++i) {
    const cx = x0 + i * size * 1.1 + Math.sin(i * 1.3) * size * 0.7, cy = y0 - i * size * 1.6, rad = size + i * size * 0.22;
    for (let y = cy - rad; y < cy + rad; ++y) for (let x = cx - rad; x < cx + rad; ++x) {
      const d = Math.hypot(x - cx, y - cy) / rad + (noise(x / 4, y / 4, 118) - 0.5) * 0.5;
      if (d < 1 - i * 0.05) a.px(x, y, 'plaster', 0.72 - ((y - cy) / rad) * 0.17 - i * 0.02);
    }
  }
}

/** Dom so sedlovou strechou pri pohľade spredu a zhora. */
export function house(a, { x0, x1, ridge, eave, base, seed, roof = 'roof', walls = 'stone', tile = 7, over = 7, chimney = null, windows = [], door = null }) {
  a.shadow((x0 + x1) / 2 + 6, base + 1, (x1 - x0) * 0.66, 13, 0.5);
  if (walls === 'stone') wall(a, x0, eave - 4, x1, base, seed, 0.55, 11);
  else for (let y = eave - 4; y < base; ++y) for (let x = x0; x < x1; ++x) a.px(x, y, 'plaster', 0.72 + (fbm(x / 9, y / 7, seed) - 0.5) * 0.3 - (base - y < 5 ? 0.25 : 0));
  if (walls === 'timber') {
    beam(a, x0, eave + 1, x1, eave + 5, seed + 1, -0.12);
    beam(a, x0, base - 5, x1, base - 1, seed + 2, -0.12);
    const step = Math.max(22, (x1 - x0) / Math.max(2, Math.round((x1 - x0) / 34)));
    for (let x = x0; x <= x1 - 3; x += step) beam(a, Math.round(x), eave + 1, Math.round(x) + 4, base - 1, seed + 3, -0.12);
    beam(a, x1 - 4, eave + 1, x1, base - 1, seed + 4, -0.12);
  }
  for (let x = x0; x <= x1; ++x) { a.px(x, base, 'coal', 0.1); }
  for (let y = eave; y < base; ++y) { a.px(x0, y, 'coal', 0.1); a.px(x1, y, 'coal', 0.1); }
  if (door) {
    const [x, w, h, open] = door;
    a.shape(x, base - h, x + w, base, box(x, base - h, x + w, base), 'wood', (px, py) => {
      const edge = px - x < 3 || x + w - px < 3 || py - base + h < 3;
      if (edge) return 0.62;
      if (open) { const d = Math.hypot((px - x - w * 0.42) / (w * 0.42), (py - base + h * 0.24) / (h * 0.42)) + (noise(px / 4, py / 4, seed) - 0.5) * 0.3; return d < 1 ? ['fire', 0.96 - d * 0.8] : ['coal', 0.2]; }
      return grain(py, px * 1.5, seed + 5) - 0.12 - ((px - x) % 6 < 1 ? 0.2 : 0);
    });
    if (!open) a.px(x + w - 6, base - h / 2, 'brass', 0.9);
  }
  for (const [x, y, w, h] of windows) a.shape(x, y, x + w, y + h, box(x, y, x + w, y + h), 'wood', (px, py) => {
    if (px - x < 3 || x + w - px < 3 || py - y < 3 || y + h - py < 3 || Math.abs(px - x - w / 2) < 1 || Math.abs(py - y - h / 2) < 1) return 0.5;
    return ['brass', 0.84 - (py - y) / h * 0.22];
  });
  const slope = 0.2;
  const inside = (x, y) => y >= ridge && y <= eave && x >= x0 - over + (eave - y) * slope && x <= x1 + over - (eave - y) * slope;
  a.shape(x0 - over, ridge, x1 + over, eave, inside, roof, (x, y) => {
    const row = Math.floor((y - ridge) / tile), ly = (y - ridge) % tile, off = row % 2 ? tile / 2 : 0, col = Math.floor((x + off) / (tile + 1)), lx = (x + off) % (tile + 1);
    if (ly >= tile - 1 || lx < 1) return 0.12;
    return 0.6 + (hash(col, row, seed + 6) - 0.5) * 0.32 + (ly < 2 ? -0.14 : ly > tile - 3 ? 0.12 : 0) + (fbm(x / 22, y / 18, seed + 7) - 0.5) * 0.25;
  }, 0.02);
  beam(a, Math.round(x0 - over + (eave - ridge) * slope) - 2, ridge - 3, Math.round(x1 + over - (eave - ridge) * slope) + 2, ridge + 2, seed + 8, 0.05);
  for (let y = eave + 1; y < eave + 7; ++y) for (let x = x0 + 1; x < x1; ++x) a.shade[y * a.w + x] *= y < eave + 4 ? 0.5 : 0.75;
  if (chimney) {
    const [x, w, top] = chimney;
    wall(a, x, top, x + w, ridge + (eave - ridge) * 0.4, seed + 9, 0.55, 7);
    for (let y = top; y < ridge + (eave - ridge) * 0.4; ++y) { a.px(x, y, 'stone', 0.05); a.px(x + w, y, 'stone', 0.05); }
    a.shape(x - 2, top - 5, x + w + 2, top, box(x - 2, top - 5, x + w + 2, top), 'stone', () => 0.72);
    for (let k = x + 2; k < x + w - 1; ++k) a.px(k, top - 4, 'coal', 0);
  }
}

export function person(a, x, y, seed, shirt = 'cloth', apron = 'leather') {
  a.shadow(x + 1, y, 12, 5, 0.5);
  const part = (x0, y0, x1, y1, ramp, v) => a.shape(x + x0, y + y0, x + x1, y + y1, box(x + x0, y + y0, x + x1, y + y1), ramp, (px) => v - ((px - x - x0) / (x1 - x0 + 1)) * 0.2, 0.03);
  part(-6, -13, -1, 0, 'leather', 0.45); part(1, -13, 6, 0, 'leather', 0.4);
  part(-8, -30, 8, -11, shirt, 0.72); if (apron) part(-5, -26, 5, -7, apron, 0.62);
  part(-11, -29, -7, -19, shirt, 0.66); part(7, -29, 11, -19, shirt, 0.55);
  part(-11, -19, -7, -14, 'dirt', 0.95); part(7, -19, 11, -14, 'dirt', 0.9);
  const hair = ['wood', 'coal', 'dirt'][seed % 3];
  a.shape(x - 8, y - 46, x + 8, y - 28, (px, py) => Math.hypot((px - x) / 7.6, (py - y + 37) / 8.4) <= 1, 'dirt', (px, py) => (py < y - 40 || Math.abs(px - x) > 6 ? [hair, 0.35] : py > y - 34 && seed % 2 ? [hair, 0.4] : 0.96 - (px - x) * 0.015), 0.1);
  a.px(x - 3, y - 37, 'coal', 0); a.px(x + 3, y - 37, 'coal', 0);
}

export function fence(a, x0, x1, y) {
  for (let x = x0; x <= x1; x += 13) { a.shadow(x + 3, y + 1, 7, 3, 0.35); beam(a, x, y - 14, x + 4, y + 1, 500 + x, 0.08); }
  beam(a, x0 - 3, y - 11, x1 + 7, y - 8, 501, 0.1); beam(a, x0 - 3, y - 5, x1 + 7, y - 2, 502, 0.02);
}

export function map() {
  const a = new Art(W, H);
  const line = (x0, y0, x1, y1, w) => (x, y) => {
    const t = clamp(((x - x0) * (x1 - x0) + (y - y0) * (y1 - y0)) / ((x1 - x0) ** 2 + (y1 - y0) ** 2));
    const wave = Math.sin(t * 7 + x0) * 7;
    return Math.hypot(x - x0 - t * (x1 - x0) + wave * 0.5, y - y0 - t * (y1 - y0) + wave) < w + (noise(x / 7, y / 7, 401) - 0.5) * 8;
  };
  const paths = [line(240, 372, 108, 212, 8), line(240, 372, 362, 232, 10), line(240, 372, 90, 405, 7), line(240, 372, 392, 402, 8), line(240, 372, 246, 470, 9), line(362, 232, 480, 262, 8)];
  const yard = (x, y) => Math.hypot((x - 240) / 74, (y - 378) / 24) < 1 + (noise(x / 9, y / 9, 402) - 0.5) * 0.4;
  meadow(a, 0, H, (x, y) => yard(x, y) || paths.some((p) => p(x, y)), 410);

  // Rieka dole a skalnatý breh
  const shore = (x) => 588 + Math.sin(x / 47) * 9 + Math.sin(x / 19 + 2) * 5;
  water(a, (x, y) => y > shore(x) + 6, 420);
  rocks(a, 0, 560, W - 1, H - 1, (x, y) => x < 0 || x >= W || (y >= shore(x) - 7 + (noise(x / 9, 1, 421) - 0.5) * 10 && y < shore(x) + 13 + (noise(x / 8, 3, 422) - 0.5) * 9), 423, 15);

  // Vrchy s baňou
  const hill = (x, y) => y < 206 - Math.abs(x - 86) * 0.3 + (noise(x / 14, 2, 431) - 0.5) * 16 && y > 34 + Math.abs(x - 78) * 0.66 + (noise(x / 11, 7, 432) - 0.5) * 26 && x < 196;
  a.shadow(100, 204, 110, 18, 0.5);
  rocks(a, -1, 0, 200, 214, (x, y) => (x < 0 && y < 200) || hill(x, y), 433, 25);
  for (let y = 0; y < 214; ++y) for (let x = 0; x < 200; ++x) if (hill(x, y)) a.shade[y * W + x] *= 1.12 - (y / 214) * 0.35 - (x > 100 ? 0.14 : 0);
  a.shape(62, 128, 126, 200, (x, y) => box(66, 134, 122, 200)(x, y) && y > 134 + Math.abs(x - 94) * 0.2, 'coal', (x, y) => 0.12 + (y > 180 ? 0.2 : 0), 0);
  beam(a, 60, 136, 69, 202, 434, 0.08); beam(a, 119, 136, 128, 202, 435); beam(a, 54, 126, 134, 137, 436, 0.1);
  for (let y = 178; y < 216; y += 7) beam(a, 80, y, 108, y + 2, 437 + y, 0);
  for (const x of [85, 102]) for (let y = 176; y < 218; ++y) { a.px(x, y, 'steel', 0.7); a.px(x + 1, y, 'steel', 0.4); }
  a.shape(134, 186, 170, 214, (x, y) => y >= 190 && y <= 206 && x >= 138 + (y - 190) * 0.25 && x <= 168 - (y - 190) * 0.25, 'wood', (x, y) => grain(x, y, 438) + (y < 193 ? 0.2 : 0));
  for (let i = 0; i < 26; ++i) { const x = 142 + hash(i, 1, 439) * 21, y = 184 + hash(i, 2, 439) * 6; a.px(x, y, 'steel', 0.5 + hash(i, 3, 439) * 0.4); a.px(x + 1, y, 'steel', 0.4); a.px(x, y + 1, 'steel', 0.25); }
  for (const x of [146, 160]) a.shape(x - 4, 203, x + 4, 211, (px, py) => Math.hypot(px - x, py - 207) <= 4, 'iron', () => 0.6);

  // Mesto: hrad, domy a hradby
  a.shadow(362, 226, 112, 20, 0.45);
  rocks(a, 280, 60, 440, 130, (x, y) => Math.hypot((x - 362) / 74, (y - 98) / 28) < 1 + (noise(x / 8, y / 8, 441) - 0.5) * 0.2, 442, 17);
  const tower = (x, y0, y1, w, seed) => {
    wall(a, x, y0, x + w, y1, seed, 0.66, 8);
    for (let y = y0; y < y1; ++y) { a.px(x, y, 'stone', 0.05); a.px(x + w, y, 'stone', 0.05); }
    a.shape(x - 3, y0 - 17, x + w + 3, y0, (px, py) => py <= y0 && py > y0 - 17 && Math.abs(px - x - w / 2) <= ((py - y0 + 17) / 17) * (w / 2 + 3), 'roof', (px, py) => 0.62 - (px - x - w / 2) * 0.03 + ((py | 0) % 4 === 0 ? -0.2 : 0), 0.02);
    a.shape(x + w / 2 - 1, y0 + 8, x + w / 2 + 2, y0 + 14, box(x + w / 2 - 1, y0 + 8, x + w / 2 + 2, y0 + 14), 'coal', () => 0, null);
  };
  tower(310, 44, 100, 14, 443); tower(402, 44, 100, 14, 444);
  house(a, { x0: 322, x1: 404, ridge: 42, eave: 62, base: 104, seed: 445, walls: 'plaster', tile: 5, over: 2, windows: [[330, 70, 9, 11], [345, 70, 9, 11], [372, 70, 9, 11], [387, 70, 9, 11], [330, 87, 9, 11], [387, 87, 9, 11]], door: [355, 14, 20] });
  tower(298, 58, 116, 15, 446); tower(413, 58, 116, 15, 447);
  const town = [[284, 122, 40, 'plaster'], [330, 114, 36, 'timber'], [371, 120, 42, 'plaster'], [417, 116, 38, 'timber'], [298, 150, 44, 'timber'], [388, 152, 42, 'plaster']];
  town.forEach(([x, y, w, walls], i) => house(a, { x0: x, x1: x + w, ridge: y, eave: y + 20, base: y + 44, seed: 450 + i * 12, walls, tile: 5, over: 4, windows: [[x + 6, y + 27, 9, 9], [x + w - 15, y + 27, 9, 9]] }));
  house(a, { x0: 348, x1: 378, ridge: 142, eave: 158, base: 192, seed: 540, walls: 'plaster', tile: 5, over: 3, door: [357, 12, 18] });
  tower(355, 122, 158, 15, 541);
  wall(a, 268, 194, 462, 226, 542, 0.6, 9);
  for (let x = 268; x < 462; x += 12) { wall(a, x, 187, x + 7, 195, 543, 0.66, 8); for (let k = 0; k < 7; ++k) a.px(x + k, 187, 'stone', 0.9); }
  for (let x = 268; x <= 462; ++x) a.px(x, 226, 'stone', 0);
  tower(262, 180, 230, 17, 544); tower(452, 180, 230, 17, 545);
  wall(a, 338, 178, 388, 228, 546, 0.68, 9);
  for (let y = 178; y < 228; ++y) { a.px(338, y, 'stone', 0); a.px(388, y, 'stone', 0); }
  a.shape(349, 194, 377, 229, (x, y) => Math.abs(x - 363) <= 13 && y <= 229 && y >= 208 - Math.sqrt(Math.max(0, 169 - (x - 363) ** 2)), 'coal', (x, y) => (y > 220 ? ['dirt', 0.4] : 0.08), 0);

  // Les
  const pines = [[34, 318, 25], [84, 306, 27], [130, 322, 23], [18, 356, 26], [62, 350, 28], [110, 356, 26], [152, 360, 20], [36, 392, 27], [84, 392, 28], [16, 432, 25], [62, 436, 28], [112, 428, 24]];
  pines.forEach(([x, y, size], i) => tree(a, x, y, size, 560 + i, i % 3 === 1 ? 'leaf' : 'pine'));
  a.shape(122, 404, 146, 418, (x, y) => Math.hypot((x - 134) / 10, (y - 411) / 6) <= 1, 'wood', (x, y) => 0.8 - (Math.hypot((x - 134) / 10, (y - 411) / 6) % 0.35 < 0.12 ? 0.25 : 0));

  // Dielňa
  house(a, { x0: 184, x1: 298, ridge: 272, eave: 324, base: 368, seed: 600, tile: 7, over: 9, chimney: [268, 18, 254], door: [198, 42, 36, true], windows: [[256, 334, 22, 20]] });
  smoke(a, 277, 242, 7, 6);
  barrel(a, 306, 372, 8, 16, 601, 'water');
  a.shape(170, 340, 186, 356, box(170, 340, 185, 355), 'wood', (x, y) => { const d = Math.hypot(x - 177.5, y - 347); return d > 3 && d < 5.6 && !(y > 350 && Math.abs(x - 177.5) < 3) ? ['steel', 0.9] : 0.4; });
  person(a, 236, 384, 1);

  // Studňa
  a.shadow(394, 412, 34, 12, 0.5);
  a.shape(366, 372, 422, 414, (x, y) => { const u = (x - 394) / 26; return Math.abs(u) <= 1 && y >= 384 && y <= 402 + 9 * Math.sqrt(1 - u * u); }, 'stone', (x, y) => { const c = cells(x, y, 11, 8, 610, 0.6); return c.edge < 0.1 ? 0.12 : 0.62 - c.dy * 0.3 - (x - 394) / 110 + (c.id - 0.5) * 0.2; });
  a.shape(366, 372, 422, 396, (x, y) => Math.hypot((x - 394) / 26, (y - 384) / 9) <= 1, 'stone', (x, y) => (Math.hypot((x - 394) / 19, (y - 384) / 6) < 1 ? ['water', y < 382 ? 0.1 : 0.4] : 0.8));
  beam(a, 369, 344, 373, 386, 611); beam(a, 415, 344, 419, 386, 612); beam(a, 371, 356, 417, 360, 613);
  for (let y = 360; y < 374; ++y) a.px(394, y, 'plaster', 0.7);
  a.shape(389, 372, 400, 382, (x, y) => box(390, 373, 399, 381)(x, y), 'wood', (x) => 0.75 - (x - 390) * 0.04);
  a.shape(356, 326, 432, 348, (x, y) => y >= 328 && y <= 348 && Math.abs(x - 394) <= 14 + (y - 328) * 1.1, 'roof', (x, y) => ((y - 328) % 6 < 1 || (x + (((y - 328) / 6) | 0) * 4) % 8 < 1 ? 0.15 : 0.58 + (hash(x >> 3, y / 6, 614) - 0.5) * 0.3), 0.02);

  // Dvor so záhonmi
  for (const [i, x] of [178, 224, 270].entries()) a.shape(x, 484, x + 38, 520, box(x, 484, x + 37, 519), 'dirt', (px, py) => ((py - 484) % 9 < 3 ? 0.12 : 0.34 + (noise(px / 3, py / 3, 620 + i) - 0.5) * 0.2), 0.0);
  const r = randoms(621);
  for (const x of [178, 224]) for (let j = 0; j < 4; ++j) for (let i = 0; i < 4; ++i) for (let k = 0; k < 14; ++k) a.px(x + 6 + i * 9 + r(-3, 4), 489 + j * 9 + r(-4, 2), 'leaf', r(0.4, 0.95));
  fence(a, 160, 226, 474); fence(a, 268, 322, 474); fence(a, 160, 322, 540);
  for (let y = 474; y < 540; y += 22) { beam(a, 158, y - 12, 162, y + 8, 622, 0.05); beam(a, 326, y - 12, 330, y + 8, 623, 0.05); }

  tree(a, 446, 330, 28, 630, 'leaf', 'roof'); tree(a, 222, 170, 27, 631); tree(a, 236, 226, 22, 632, 'pine');
  tree(a, 404, 500, 32, 633, 'leaf', 'roof'); tree(a, 452, 540, 30, 634); tree(a, 56, 536, 32, 635); tree(a, 112, 556, 26, 636, 'leaf', 'roof'); tree(a, 456, 456, 26, 637, 'pine'); tree(a, 236, 92, 24, 638); tree(a, 250, 40, 24, 639, 'pine');
  bush(a, 322, 300, 11, 640); bush(a, 342, 446, 12, 641); bush(a, 366, 556, 12, 642); bush(a, 180, 236, 11, 643); bush(a, 252, 566, 10, 644);
  a.ambient = [1.06, 1.02, 0.95];
  return a;
}

export function workshop() {
  const a = new Art(W, H);
  wall(a, 0, 0, W, 252, 700, 0.44);
  floor(a, 0, 252, W, H, 701, 0.4);
  for (let y = 244; y < 254; ++y) for (let x = 0; x < W; ++x) a.px(x, y, 'stone', y < 247 ? 0.6 : 0.3);
  for (let y = 254; y < 282; ++y) for (let x = 0; x < W; ++x) a.shade[y * W + x] *= y < 262 ? 0.55 : y < 271 ? 0.72 : 0.88;
  for (const y of [18]) beam(a, 0, y, W - 1, y + 16, 702, -0.06);
  for (const x of [0, 222, W - 13]) beam(a, x, 34, x + 12, 250, 703 + x, -0.06);

  // Dvere
  a.shape(18, 96, 100, 256, (x, y) => box(20, 98, 98, 256)(x, y), 'wood', (x, y) => {
    if (x < 28 || x > 90 || y < 106) return grain(y, x, 710) + 0.12;
    if (Math.abs(y - 132) < 5 || Math.abs(y - 222) < 5) return ['iron', 0.55];
    return grain(y, x * 1.4, 711) - 0.08 - ((x - 28) % 15 < 2 ? 0.25 : 0);
  });
  for (const y of [132, 222]) for (const x of [35, 60, 84]) rivet(a, x, y, 2);
  a.shape(78, 172, 88, 184, (x, y) => { const d = Math.hypot(x - 83, y - 178); return d <= 5.5 && d > 2.4; }, 'brass', (x) => 0.75 - (x - 83) * 0.06);

  // Tabuľa so zákazkami
  a.shadow(166, 152, 58, 52, 0.4);
  a.shape(114, 98, 214, 190, box(114, 98, 214, 190), 'wood', (x, y) => (x < 121 || x > 207 || y < 105 || y > 183 ? grain(x, y, 720) + 0.14 : 0.34 + (noise(x / 2, y / 2, 721) - 0.5) * 0.18));
  for (const [x, y, w, h] of [[127, 112, 32, 38], [168, 110, 30, 32], [140, 155, 34, 24], [180, 148, 22, 30]]) {
    a.shape(x, y, x + w, y + h, (px, py) => box(x, y, x + w, y + h)(px, py) && !(px > x + w - 5 && py > y + h - 5), 'plaster', (px, py) => ((py - y) % 6 === 4 && px > x + 4 && px < x + w - 5 - hash(py, x, 722) * 9 && py > y + 7 ? 0.35 : 0.88 - (py - y) / 200));
    rivet(a, x + w / 2, y + 4, 2);
  }

  // Vyhňa pri stene
  wall(a, 244, 0, 398, 178, 730, 0.46, 20);
  for (let y = 0; y < 178; ++y) for (const x of [243, 398]) a.px(x, y, 'stone', 0.04);
  const arch = (x, y, g = 0) => Math.abs(x - 321) <= 56 + g && y >= 150 - g - 30 * Math.sqrt(clamp(1 - ((x - 321) / (56 + g)) ** 2)) && y <= 214;
  a.shape(250, 104, 392, 214, (x, y) => arch(x, y, 12) && !arch(x, y), 'stone', (x, y) => { const k = Math.atan2(y - 214, x - 321) * 9, part = k - Math.floor(k); return part < 0.1 ? 0.06 : 0.64 + (hash(Math.floor(k), 1, 731) - 0.5) * 0.24 + (fbm(x / 7, y / 7, 732) - 0.5) * 0.24; }, 0.04);
  a.shape(262, 116, 380, 214, (x, y) => arch(x, y), 'coal', (x, y) => 0.14 + noise(x / 9, y / 9, 733) * 0.2, 0);
  for (let y = 120; y < 212; ++y) for (let x = 268; x < 375; ++x) {
    const t = (208 - y) / 84, side = Math.abs(x - 321) / 54, sway = Math.sin(y / 11 + x / 40) * 4 * t;
    const heat = (noise((x + sway) / 11, y / 40, 734) * 0.62 + noise((x - sway) / 5, y / 18, 735) * 0.38) * 1.5 - 0.02 - t * 1.05 - side ** 3 * 0.6;
    if (arch(x, y) && heat > 0.1) a.px(x, y, 'fire', 0.22 + heat * 1.05, 1);
  }
  a.shadow(321, 296, 96, 16, 0.5);
  wall(a, 240, 212, 402, 290, 736, 0.52, 22);
  for (let y = 212; y < 290; ++y) { a.px(239, y, 'stone', 0); a.px(402, y, 'stone', 0); }
  a.shape(236, 204, 406, 218, box(236, 204, 406, 217), 'stone', (x, y) => ((x - 236) % 34 < 2 ? 0.1 : 0.82 - (y - 204) * 0.03 + (noise(x / 5, y / 4, 737) - 0.5) * 0.2));

  // Okno
  a.shape(414, 92, 462, 160, box(414, 92, 462, 160), 'wood', (x, y) => (x < 420 || x > 456 || y < 98 || y > 154 || Math.abs(x - 438) < 2 || Math.abs(y - 126) < 2 ? 0.5 : ['water', 0.95 - (y - 98) / 200]));
  toolRack(a, 410, 468, 186, 740);

  // Nákova
  a.shadow(246, 430, 74, 20, 0.6);
  a.shape(200, 384, 286, 434, (x, y) => { const u = (x - 243) / 40; return Math.abs(u) <= 1 && y >= 384 && y <= 416 + 13 * Math.sqrt(1 - u * u); }, 'wood', (x, y) => { const u = (x - 243) / 40; return Math.abs(y - 13 * Math.sqrt(1 - u * u) - 394) < 4 ? ['iron', 0.6 - u * 0.3] : grain(y, x * 2, 750) - u * 0.25; });
  a.shape(196, 366, 292, 396, (x, y) => y >= 366 && y <= 395 && Math.abs(x - 246) <= (y < 372 ? 42 : y < 384 ? 42 - (y - 372) * 1.7 : 22 + (y - 384) * 1.2), 'steel', (x, y) => 0.36 - (x - 246) / 160 + (y > 390 ? 0.15 : 0) + (noise(x / 5, y / 4, 751) - 0.5) * 0.12);
  a.shape(152, 342, 204, 372, (x, y) => { const t = clamp((x - 156) / 44); return x >= 156 && x <= 200 && Math.abs(y - 355 + (1 - t) * 3) <= 14 * Math.sqrt(t); }, 'steel', (x, y) => 0.68 - (y - 355) * 0.03);
  a.shape(196, 340, 296, 370, box(197, 340, 295, 370), 'steel', (x, y) => (y < 343 || y > 366 ? 0.95 : 0.7 + (noise(x / 22, y / 1.5, 752) - 0.5) * 0.24 - (x - 246) / 420));
  a.shape(278, 345, 286, 353, box(279, 346, 285, 352), 'iron', () => 0.02, 0);
  for (let i = 0; i < 26; ++i) for (let w = 0; w < 3; ++w) a.px(228 + i, 352 - i * 0.35 + w, 'wood', 0.75 - w * 0.2);
  a.shape(214, 346, 232, 362, box(216, 347, 230, 360), 'steel', (x, y) => 0.62 - (x - 216) * 0.02 + (y < 350 ? 0.2 : 0));

  // Pracovný stôl
  a.shadow(98, 470, 84, 16, 0.55);
  beam(a, 34, 432, 43, 476, 760, -0.1); beam(a, 150, 432, 159, 476, 761, -0.1);
  beam(a, 22, 396, 172, 432, 762, 0.08);
  for (const y of [408, 420]) for (let x = 24; x < 171; ++x) a.px(x, y, 'wood', 0.15);
  beam(a, 22, 432, 172, 440, 763, -0.1);
  a.shape(38, 388, 66, 414, box(40, 390, 64, 412), 'plaster', (x, y) => (Math.hypot(x - 52, y - 401) < 7 && Math.hypot(x - 52, y - 401) > 5 ? 0.35 : 0.85));
  for (let i = 0; i < 30; ++i) for (let w = 0; w < 3; ++w) a.px(82 + i, 418 - i * 0.5 + w, 'wood', 0.8 - w * 0.25);
  a.shape(106, 394, 122, 412, box(108, 396, 120, 409), 'steel', () => 0.65);
  a.shape(132, 384, 150, 414, (x, y) => box(134, 390, 148, 412)(x, y), 'cloth', (x) => 0.6 - (x - 134) * 0.02);

  // Posteľ
  a.shadow(392, 548, 80, 20, 0.55);
  beam(a, 330, 372, 456, 396, 770, 0.05);
  a.shape(334, 396, 452, 540, box(334, 396, 452, 540), 'cloth', (x, y) => {
    if (y < 432) return ['plaster', x > 346 && x < 440 && y > 402 ? 0.86 + (noise(x / 9, y / 6, 771) - 0.5) * 0.22 : 0.6];
    if (y < 442) return ['plaster', 0.72];
    const band = (y - 442) % 34 < 7;
    return [band ? 'brass' : 'cloth', (band ? 0.55 : 0.6) + (fbm(x / 14, y / 12, 772) - 0.5) * 0.4 - (x - 393) / 420];
  });
  beam(a, 328, 536, 458, 552, 773, 0.05); beam(a, 326, 366, 336, 556, 774, 0.02); beam(a, 450, 366, 460, 556, 775, -0.04);

  // Koberec pri dverách, sudy a uhlie
  barrel(a, 430, 324, 20, 42, 780, 'coal'); barrel(a, 198, 306, 17, 36, 781, 'water');
  for (let i = 0; i < 90; ++i) { const x = 372 + hash(i, 1, 782) * 34, y = 300 + hash(i, 2, 782) * 13; a.px(x, y, 'coal', 0.3 + hash(i, 3, 782) * 0.6); a.px(x + 1, y, 'coal', 0.15); }
  // Lavica pomocníkov
  a.shadow(96, 588, 92, 14, 0.5);
  beam(a, 18, 552, 168, 566, 784, 0.04);
  for (const x of [28, 146]) beam(a, x, 566, x + 11, 590, 785 + x, -0.08);
  person(a, 210, 500, 1);
  a.ambient = [0.62, 0.59, 0.68];
  a.light(321, 214, 330, WARM, 1.0); a.light(438, 126, 260, [0.8, 0.88, 1], 0.45); a.light(60, 560, 360, [1, 0.85, 0.6], 0.35);
  return a;
}

/** Stánok s pruhovanou plachtou, x a y je ľavý horný roh, každá debna je široká 44 bodov. */
function stall(a, { x: left, y: top, crates, stripe: color, apron, seed, front = 48 }) {
  const width = crates.length * 44 + 24, right = left + width, middle = left + width / 2, board = top + 128, base = board + front + 4;
  a.shadow(middle, base + 4, width / 2, 20, 0.55);
  for (const x of [left + 16, right - 24]) beam(a, x, top + 34, x + 7, base, seed + x, 0);
  a.shape(left + 14, board, right - 14, base + 2, box(left + 16, board, right - 16, base), 'wood', (x, y) => grain(x, y, seed + 1) + 0.02 - ((y - board) % 18 < 2 ? 0.25 : 0));
  a.shape(left + 10, board - 28, right - 10, board + 2, (x, y) => y >= board - 26 && y <= board + 1 && x >= left + 12 + (board + 1 - y) * 0.2 && x <= right - 12 - (board + 1 - y) * 0.2, 'wood', (x, y) => grain(x, y * 2, seed + 2) + 0.12);
  const r = randoms(seed + 3);
  crates.forEach((ramp, index) => {
    const x = left + 18 + index * 44;
    for (let i = 0; i < 26; ++i) {
      const px = x + r(4, 27), py = board - 28 + r(-6, 9) + Math.abs(px - x - 16) * 0.25, rad = ramp === 'steel' ? 3 : 4;
      a.shape(px - rad, py - rad, px + rad, py + rad, (u, v) => Math.hypot(u - px, v - py) <= rad, ramp, (u, v) => 0.68 - (u - px + v - py) * 0.07, 0.1);
    }
    beam(a, x, board - 20, x + 32, board - 4, seed + 4 + index, 0.06);
  });
  // Pruhovaná plachta
  a.shape(left - 4, top - 4, right + 4, top + 78, (x, y) => {
    const bottom = top + 60 + 9 * Math.abs(Math.sin(((x - left) / 24) * Math.PI)), slope = Math.max(0, top + 52 - y) * 0.3;
    return y >= top && y <= bottom && x >= left + slope && x <= right - slope;
  }, color, (x, y) => {
    const stripe = Math.floor((middle - (middle - x) / (1 - Math.max(0, top + 52 - y) * 0.0025) - left) / 24) % 2;
    const v = 0.68 - (y - top) / 330 + (fbm(x / 16, y / 12, seed + 5) - 0.5) * 0.2 - (y > top + 52 ? 0.14 : 0);
    return stripe ? ['plaster', v + 0.18] : [color, v];
  }, 0.02);
  for (let y = top + 78; y < top + 98; ++y) for (let x = left + 24; x < right - 24; ++x) a.shade[y * W + x] *= 0.62;
  person(a, Math.round(middle), top + 96, 2, apron === 'leather' ? 'grass' : 'water', apron);
  beam(a, middle - 20, board - 22, middle + 20, board - 4, seed + 9, 0.06);
}

export function town() {
  const a = new Art(W, H);
  // Obloha a hrad v diaľke
  for (let y = 0; y < 120; ++y) for (let x = 0; x < W; ++x) a.px(x, y, 'water', 0.9 - y / 900 + (fbm(x / 60, y / 14, 800) > 0.58 ? 0.12 : 0));
  // Dlažba
  for (let y = 100; y < H; ++y) for (let x = 0; x < W; ++x) {
    const c = cells(x, y, 15, 10, 801, 0.7);
    if (c.edge < 0.13) { a.px(x, y, 'dirt', 0.2 + noise(x / 4, y / 4, 802) * 0.15); continue; }
    a.px(x, y, 'cliff', 0.52 + (c.id - 0.5) * 0.22 - c.dy * 0.28 + (fbm(x / 40, y / 30, 803) - 0.5) * 0.3);
  }
  // Domy na námestí
  house(a, { x0: 8, x1: 96, ridge: 40, eave: 92, base: 186, seed: 810, walls: 'plaster', tile: 7, windows: [[20, 104, 20, 24], [62, 104, 20, 24], [62, 146, 20, 22]], door: [22, 24, 38] });
  house(a, { x0: 108, x1: 188, ridge: 62, eave: 108, base: 190, seed: 822, walls: 'timber', tile: 7, windows: [[122, 120, 18, 20], [156, 120, 18, 20], [122, 156, 18, 20]], door: [154, 22, 34], chimney: [164, 14, 48] });
  // Úrad: mestský znak a červená zástava
  a.shape(20, 134, 48, 170, (x, y) => x >= 22 && x <= 46 && y >= 135 && Math.abs(x - 34) <= 12 - Math.max(0, y - 154) * 0.9, 'cloth', (x, y) => {
    const tower = y > 144 && y < 158 && (Math.abs(x - 34) <= 3 || (y > 149 && Math.abs(x - 34) <= 8));
    const rim = Math.abs(x - 34) > 9.5 - Math.max(0, y - 154) * 0.9 || y < 138;
    return rim ? ['brass', 0.75] : tower ? ['plaster', 0.95] : 0.62;
  }, 0.02);
  beam(a, 92, 98, 118, 101, 836, 0.05);
  a.shape(100, 101, 118, 142, (x, y) => x >= 101 && x <= 116 && y >= 101 && y <= 141 - Math.abs(x - 108.5) * 0.9, 'roof', (x, y) => (Math.abs(x - 108.5) < 2 ? ['brass', 0.8] : 0.62 - (y - 101) * 0.004), 0.02);
  // Kostol
  wall(a, 206, 60, 262, 200, 830, 0.72, 13);
  for (let y = 60; y < 200; ++y) { a.px(206, y, 'stone', 0.04); a.px(262, y, 'stone', 0.04); }
  a.shape(200, 0, 268, 62, (x, y) => y <= 61 && Math.abs(x - 234) <= 5 + (y + 4) * 0.45, 'roof', (x, y) => ((y % 7) < 1 || (x + ((y / 7) | 0) * 4) % 8 < 1 ? 0.12 : 0.58 - (x - 234) * 0.008 + (hash(x >> 3, y / 7, 831) - 0.5) * 0.25), 0.02);
  a.shape(222, 76, 246, 100, (x, y) => Math.hypot(x - 234, y - 88) <= 11, 'plaster', (x, y) => { const d = Math.hypot(x - 234, y - 88); return d > 8.5 ? ['brass', 0.7] : (Math.abs(x - 234) < 1 && y < 88) || (Math.abs(y - 88) < 1 && x > 234) ? ['coal', 0] : 0.92; });
  a.shape(218, 152, 250, 201, (x, y) => Math.abs(x - 234) <= 14 && y <= 201 && y >= 168 - Math.sqrt(Math.max(0, 196 - (x - 234) ** 2)), 'wood', (x, y) => grain(y, x * 1.4, 832) - 0.1 - ((x - 220) % 7 < 1 ? 0.2 : 0));
  a.shape(226, 112, 242, 142, (x, y) => Math.abs(x - 234) <= 7 && y <= 141 && y >= 120 - Math.sqrt(Math.max(0, 49 - (x - 234) ** 2)), 'water', (x, y) => ((x + y) % 7 < 1 ? 0.2 : 0.75));

  // Hostinec
  house(a, { x0: 284, x1: 468, ridge: 70, eave: 156, base: 330, seed: 840, walls: 'timber', tile: 9, over: 10, chimney: [426, 24, 50], windows: [[300, 178, 30, 32], [350, 178, 30, 32], [414, 178, 30, 32], [300, 256, 30, 36], [420, 256, 30, 36]], door: [354, 44, 66] });
  beam(a, 284, 228, 468, 238, 841, -0.08);
  beam(a, 262, 212, 292, 217, 842, 0.05);
  a.shape(254, 218, 284, 252, box(256, 220, 282, 250), 'wood', (x, y) => {
    // Vývesný štít s krčahom
    const mug = (x > 262 && x < 274 && y > 227 && y < 244) || (x >= 274 && x < 279 && y > 231 && y < 240 && !(x < 277 && y > 233 && y < 238));
    return mug ? ['brass', y < 231 ? 1 : 0.65 - (x - 268) * 0.03] : grain(x, y, 843) - 0.12;
  });
  barrel(a, 300, 346, 17, 34, 844); barrel(a, 456, 350, 18, 36, 845);

  // Kováčsky stánok so železom, drevom, meďou a podkovami, vedľa stánok s potravinami
  stall(a, { x: 12, y: 246, crates: ['steel', 'wood', 'roof', 'iron', 'steel'], stripe: 'roof', apron: 'leather', seed: 850 });
  stall(a, { x: 270, y: 344, crates: ['leaf', 'brass', 'plaster', 'cloth'], stripe: 'leaf', apron: 'plaster', seed: 880, front: 30 });

  // Hradby s bránou dole
  a.shadow(240, 596, 250, 20, 0.3);
  wall(a, 0, 556, W, H, 860, 0.56, 17);
  for (let x = 0; x < W; ++x) { a.px(x, 555, 'stone', 0); }
  for (let x = -6; x < W; x += 30) { wall(a, Math.max(0, x), 540, x + 18, 558, 861, 0.68, 17); for (let k = 0; k < 18; ++k) { a.px(x + k, 540, 'stone', 0.95); a.px(x + k, 539, 'stone', 0); } }
  for (const x of [142, 292]) {
    wall(a, x, 496, x + 46, H, 862 + x, 0.62, 15);
    for (let y = 496; y < H; ++y) { a.px(x, y, 'stone', 0); a.px(x + 46, y, 'stone', 0); }
    a.shape(x - 6, 456, x + 52, 500, (px, py) => py >= 458 && py <= 499 && Math.abs(px - x - 23) <= (py - 456) * 0.68, 'roof', (px, py) => ((py - 458) % 7 < 1 || (px + (((py - 458) / 7) | 0) * 4) % 8 < 1 ? 0.12 : 0.6 - (px - x - 23) * 0.009 + (hash(px >> 3, py / 7, 863) - 0.5) * 0.25), 0.02);
    a.shape(x + 19, 524, x + 27, 544, box(x + 20, 525, x + 26, 543), 'coal', () => 0.02, 0);
  }
  wall(a, 188, 528, 292, H, 864, 0.66, 15);
  for (let x = 188; x < 292; ++x) a.px(x, 527, 'stone', 0);
  a.shape(204, 548, 276, H, (x, y) => Math.abs(x - 240) <= 34 && y >= 584 - Math.sqrt(Math.max(0, 1156 - (x - 240) ** 2)), 'coal', (x, y) => {
    if (y > 606) return ['dirt', 0.35 + (noise(x / 7, y / 5, 865) - 0.5) * 0.3];
    return y < 580 && ((x - 206) % 11 < 3 || (y - 550) % 11 < 3) ? ['iron', 0.5] : 0.12;
  }, 0);
  person(a, 246, 500, 4, 'cloth', null);
  // Tabuľa so zákazkami pod strieškou
  a.shadow(72, 556, 66, 12, 0.5);
  for (const x of [20, 114]) beam(a, x, 456, x + 9, 556, 890 + x, 0.02);
  a.shape(24, 464, 120, 528, box(24, 464, 120, 528), 'wood', (x, y) => (x < 29 || x > 115 || y < 469 || y > 523 ? grain(x, y, 892) + 0.14 : 0.34 + (noise(x / 2, y / 2, 893) - 0.5) * 0.18));
  for (const [x, y, w, h] of [[34, 473, 22, 28], [62, 471, 20, 22], [88, 474, 22, 30], [58, 498, 25, 22]]) {
    a.shape(x, y, x + w, y + h, box(x, y, x + w, y + h), 'plaster', (px, py) => ((py - y) % 5 === 3 && px > x + 3 && px < x + w - 4 - hash(py, x, 894) * 7 && py > y + 5 ? 0.35 : 0.9 - (py - y) / 200));
    rivet(a, x + w / 2, y + 3, 2);
  }
  a.shape(6, 440, 138, 464, (x, y) => y >= 443 && y <= 462 && Math.abs(x - 72) <= 48 + (y - 443) * 0.85, 'roof', (x, y) => ((y - 443) % 7 < 1 || (x + (((y - 443) / 7) | 0) * 4) % 8 < 1 ? 0.12 : 0.6 - (x - 72) * 0.003 + (hash(x >> 3, y / 7, 895) - 0.5) * 0.25), 0.02);
  a.ambient = [1.04, 0.99, 0.92];
  a.light(376, 300, 120, WARM, 0.25);
  return a;
}
