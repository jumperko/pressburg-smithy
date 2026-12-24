// Pozadia 480 × 480 bodov. Jedna jednotka pravidiel sú 2 body, stred obrázka je bod (240, 240).
import { Art } from './art.mjs';
import { barrel, beam, bush, cells, clamp, fbm, floor, grain, hash, noise, randoms, rivet, smooth, toolRack, tree, wall } from './parts.mjs';

const S = 480;
const WARM = [1.0, 0.55, 0.22];

function room(seed) {
  const a = new Art(S, S);
  wall(a, 0, 0, S, 176, seed);
  floor(a, 0, 176, S, S, seed + 1);
  // Podnož steny a tieň pri nej
  for (let y = 168; y < 178; ++y) for (let x = 0; x < S; ++x) a.px(x, y, 'stone', y < 171 ? 0.6 : 0.3 + noise(x / 6, y / 3, seed) * 0.12);
  for (let y = 178; y < 206; ++y) for (let x = 0; x < S; ++x) a.shade[y * S + x] *= y < 186 ? 0.55 : y < 195 ? 0.72 : 0.88;
  a.ambient = [0.5, 0.49, 0.62];
  return a;
}

export function anvil() {
  const a = room(11);
  toolRack(a, 14, 108, 40, 5);
  toolRack(a, 366, 470, 40, 8);
  barrel(a, 438, 300, 30, 62, 21, 'water');
  barrel(a, 36, 440, 32, 60, 22, 'coal');

  // Klát
  a.shadow(246, 452, 158, 36, 0.6);
  a.shape(130, 372, 350, 470, (x, y) => { const u = (x - 240) / 108; return Math.abs(u) <= 1 && y >= 372 && y <= 438 + 26 * Math.sqrt(1 - u * u); }, 'wood', (x, y) => {
    const u = (x - 240) / 108;
    const sag = 26 * Math.sqrt(1 - u * u);
    if (Math.abs(y - sag - 398) < 7) return ['iron', 0.56 - u * 0.3 + (noise(x / 5, y / 3, 3) - 0.5) * 0.2];
    const ridge = noise(x / 5 + noise(1, y / 30, 4) * 2, y / 60, 6);
    return 0.2 + ridge * 0.55 - u * 0.24 + (grain(y, x, 7) - 0.46) * 0.5;
  });
  for (const x of [168, 240, 312]) rivet(a, x, 398 + 26 * Math.sqrt(1 - ((x - 240) / 108) ** 2), 3);

  // Päta, pás a telo nákovy
  const body = (y) => (y < 326 ? 150 - (y - 296) * 0.5 : y < 366 ? 135 - 68 * smooth(326, 350, y) : 67 + 34 * smooth(362, 384, y));
  a.shape(80, 296, 400, 404, (x, y) => Math.abs(x - 246) <= body(y) && y >= 296 && y <= 396 + 6 * Math.sqrt(clamp(1 - ((x - 246) / 104) ** 2)), 'steel', (x, y) => {
    const u = (x - 246) / body(y);
    let v = 0.36 - u * 0.17 + (fbm(x / 13, y / 9, 31) - 0.5) * 0.26;
    if (y > 326 && y < 356) v -= 0.12;
    if (y > 384 && y < 388) v += 0.22;
    if (y < 302) v -= 0.12;
    return v;
  });
  // Roh vľavo
  a.shape(10, 170, 112, 330, (x, y) => { const t = clamp((x - 14) / 96); return x >= 14 && x <= 110 && Math.abs(y - 238 + (1 - t) * 10) <= 62 * Math.sqrt(t) * (0.55 + 0.45 * t); }, 'steel', (x, y) => {
    const t = clamp((x - 14) / 96), u = (y - 238 + (1 - t) * 10) / (62 * Math.sqrt(t) * (0.55 + 0.45 * t) + 0.01);
    return 0.62 - u * 0.36 - u * u * 0.14 + (noise(x / 24, y / 1.8, 33) - 0.5) * 0.16;
  });
  // Lícna plocha
  a.shape(96, 168, 398, 302, (x, y) => x >= 98 && x <= 396 && y >= 170 && y <= 300 && (x > 102 || (y > 173 && y < 297)) && (x < 392 || (y > 173 && y < 297)), 'steel', (x, y) => {
    let v = 0.6 + (noise(x / 40, y / 1.6, 34) - 0.5) * 0.13 + (fbm(x / 34, y / 22, 35) - 0.5) * 0.3;
    v -= (x - 240) / 1100 + (y - 235) / 1200;
    const scratch = noise(x / 60 + y / 14, y / 1.3, 36);
    if (scratch > 0.93) v += 0.16; else if (scratch < 0.06) v -= 0.13;
    if (y < 174 || x < 102) v = 0.92;
    if (y > 294) v = y > 297 ? 0.5 : 0.97;
    if (x > 391) v -= 0.22;
    // Stopy po úderoch
    const dent = cells(x, y, 30, 24, 37, 0.9);
    if (dent.id > 0.62) { const d = Math.hypot(dent.dx * 30, dent.dy * 24); if (d < 5) v += d < 3.6 ? -0.09 : dent.dy > 0 ? 0.13 : -0.05; }
    return v;
  });
  // Otvory na nástroje
  a.shape(364, 182, 382, 200, (x, y) => x >= 364 && x <= 382 && y >= 182 && y <= 200, 'iron', (x, y) => (y < 187 ? 0.02 : 0.14), 0.0);
  a.shape(366, 212, 380, 226, (x, y) => Math.hypot(x - 373, y - 219) <= 6.5, 'iron', (x, y) => (y < 217 ? 0.02 : 0.16), 0.0);
  a.light(20, 210, 400, WARM, 0.85);
  a.light(240, 236, 300, [1, 0.86, 0.62], 0.55);
  return a;
}

export function fire() {
  const a = room(12);
  // Komín s oblúkom
  wall(a, 56, 0, 424, 172, 41, 0.4, 24);
  for (let y = 0; y < 172; ++y) for (const x of [54, 55, 424, 425]) a.px(x, y, 'stone', 0.05);
  const arch = (x, y, grow = 0) => Math.abs(x - 240) <= 150 + grow && y >= 96 - grow - 34 * Math.sqrt(clamp(1 - ((x - 240) / (150 + grow)) ** 2)) + 34;
  a.shape(60, 60, 420, 176, (x, y) => arch(x, y, 18) && !arch(x, y), 'stone', (x, y) => {
    const angle = Math.atan2(y - 260, x - 240), k = angle * 17, part = k - Math.floor(k);
    if (part < 0.1) return 0.06;
    return 0.58 + (hash(Math.floor(k), 1, 43) - 0.5) * 0.24 + (fbm(x / 7, y / 7, 44) - 0.5) * 0.3 - (part > 0.88 ? 0.16 : 0);
  }, 0.04);
  a.shape(88, 60, 392, 190, (x, y) => arch(x, y), 'coal', (x, y) => 0.12 + noise(x / 9, y / 9, 45) * 0.35 * smooth(80, 180, y), 0.0);

  // Kamenné ohnisko
  a.shadow(240, 458, 230, 30, 0.6);
  wall(a, 40, 322, 440, 456, 46, 0.46, 34);
  for (let y = 322; y < 456; ++y) { a.px(39, y, 'stone', 0); a.px(440, y, 'stone', 0); }
  for (let x = 39; x <= 440; ++x) a.px(x, 456, 'stone', 0);
  // Obruba z veľkých kameňov
  const outer = (x, y) => x >= 34 && x <= 446 && y >= 164 && y <= 330;
  const inner = (x, y) => Math.abs((x - 240) / 172) ** 6 + Math.abs((y - 243) / 62) ** 6 < 1;
  a.shape(34, 164, 446, 330, (x, y) => outer(x, y) && !inner(x, y), 'stone', (x, y) => {
    const c = cells(x, y, 46, 30, 47, 0.5);
    if (c.edge < 0.07) return 0.07;
    return 0.6 + (c.id - 0.5) * 0.18 + (fbm(x / 9, y / 8, 48) - 0.5) * 0.3 + (c.edge < 0.2 ? (-c.dx - c.dy * 1.4) * 0.34 : 0);
  }, 0.03);
  // Žeravé uhlie
  for (let y = 180; y < 306; ++y) for (let x = 66; x < 414; ++x) {
    if (!inner(x, y)) continue;
    const c = cells(x, y, 15, 11, 49, 0.85);
    const hot = clamp(1.15 - Math.hypot((x - 240) / 178, (y - 240) / 68) + (fbm(x / 26, y / 20, 50) - 0.5) * 0.7);
    const wallShade = y < 190 ? 0.4 : 1;
    if (c.edge < 0.17) a.px(x, y, 'fire', hot * wallShade * (c.edge < 0.08 ? 0.95 : 0.72), 1);
    else {
      const lit = -c.dx * 0.5 - c.dy * 1.1;
      if (c.id < hot * 0.62) a.px(x, y, 'fire', 0.16 + hot * 0.42 + lit * 0.2, 1);
      else a.px(x, y, hot > 0.55 && c.edge < 0.3 ? 'fire' : 'coal', hot > 0.55 && c.edge < 0.3 ? 0.18 : 0.3 + lit * 0.45);
    }
  }
  // Plamene pri zadnej stene: jazyky z troch vrstiev šumu
  for (let y = 84; y < 212; ++y) for (let x = 84; x < 396; ++x) {
    const t = (204 - y) / 112, side = Math.abs(x - 240) / 156;
    const sway = Math.sin(y / 13 + x / 47) * 5 * t;
    const tongue = noise((x + sway) / 15, y / 52, 51) * 0.62 + noise((x - sway) / 6.5, y / 24, 52) * 0.38;
    const heat = tongue * 1.5 - 0.12 - t * 1.05 - side ** 3 * 0.55 - (t < 0 ? -t * 9 : 0);
    if (heat > 0.1) a.px(x, y, 'fire', 0.2 + heat * 1.05, 1);
  }
  toolRack(a, 4, 50, 60, 9);
  barrel(a, 460, 430, 28, 60, 24, 'coal');
  a.light(240, 215, 360, WARM, 1.35);
  a.light(240, 170, 170, [1, 0.62, 0.25], 0.7);
  return a;
}

/** Šachtová pec zblízka, mechy sa kreslia zvlášť vpravo dole. */
export function furnace() {
  const a = new Art(S, S);
  // Večerný dvor za pecou
  for (let y = 0; y < S; ++y) for (let x = 0; x < S; ++x) a.px(x, y, 'pine', 0.3 + (fbm(x / 26, y / 20, 480) - 0.5) * 0.5 - (y < 120 ? 0.08 : 0));
  for (const [x, y, s, k] of [[30, 210, 60, 'pine'], [440, 200, 62, 'leaf'], [100, 190, 48, 'leaf'], [380, 186, 46, 'pine']]) tree(a, x, y, s, 481 + x, k);
  for (let y = 214; y < S; ++y) for (let x = 0; x < S; ++x) if (y > 226 + (noise(x / 16, 1, 482) - 0.5) * 18) {
    const c = cells(x, y, 34, 19, 483, 0.9);
    a.px(x, y, c.edge < 0.07 ? 'coal' : 'dirt', c.edge < 0.07 ? 0.4 : 0.42 + (fbm(x / 13, y / 9, 484) - 0.5) * 0.4 + (c.id - 0.5) * 0.08);
  }
  a.shadow(240, 440, 220, 40, 0.6);
  const side = (y) => 118 + 50 * smooth(0, 440, y);
  a.shape(60, -4, 420, 446, (x, y) => Math.abs(x - 240) <= side(y) + (noise(x / 9, y / 9, 485) - 0.5) * 5 && y <= 440, 'cliff', (x, y) => {
    const u = (x - 240) / side(y), c = cells(x, y, 46, 29, 486, 0.75);
    if (c.edge < 0.08) return ['coal', 0.22 + noise(x / 4, y / 4, 487) * 0.15];
    return ['stone', 0.5 + (c.id - 0.5) * 0.18 + (c.edge < 0.2 ? (-c.dx - c.dy * 1.3) * 0.35 : 0) + (fbm(x / 9, y / 8, 488) - 0.5) * 0.2 - Math.abs(u) ** 3 * 0.2];
  }, 0.03);
  for (const y0 of [96, 408]) for (let x = Math.ceil(240 - side(y0)); x < 240 + side(y0); ++x) for (let k = 0; k < 15; ++k) a.px(x, y0 + k, 'iron', k < 2 ? 0.85 : k > 12 ? 0.15 : 0.5 + (noise(x / 7, k / 3, 489) - 0.5) * 0.2);
  for (const y0 of [96, 408]) for (let x = 130; x < 360; x += 44) rivet(a, x, y0 + 7, 3);
  // Hlinený oblúk a žeravé ústie
  const mouth = (r, h) => (x, y) => Math.abs(x - 240) <= r && y <= 372 && (y >= h || Math.hypot(x - 240, y - h) <= r);
  a.shape(130, 130, 350, 380, mouth(102, 262), 'dirt', (x, y) => {
    const angle = y < 262 ? Math.atan2(y - 262, x - 240) * 9 : y / 17;
    return angle - Math.floor(angle) < 0.09 ? 0.12 : 0.62 + (hash(Math.floor(angle), x < 240 ? 1 : 2, 490) - 0.5) * 0.25 + (noise(x / 5, y / 5, 491) - 0.5) * 0.14;
  });
  const hole = mouth(76, 262);
  a.shape(160, 180, 320, 376, hole, 'coal', (x, y) => {
    if (y < 288 + (noise(x / 13, 2, 492) - 0.5) * 24) {
      const flame = 0.86 - (288 - y) / 125 + (noise(x / 11, y / 26, 493) - 0.5) * 1.1 - Math.abs(x - 240) / 260;
      return flame > 0.2 ? ['fire', flame] : ['coal', 0.12];
    }
    const c = cells(x, y, 19, 14, 494, 0.9);
    return c.edge < 0.2 ? ['fire', 0.92 - c.edge * 2 - Math.abs(x - 240) / 300] : ['coal', 0.24 + (c.id - 0.5) * 0.3 - c.dy * 0.3];
  });
  for (let y = 180; y < 372; ++y) for (let x = 160; x < 320; ++x) if (hole(x, y)) a.glow[y * S + x] = 1;
  // Hromada rudy a drevené uhlie
  for (const [cx, ramp, metal, seed] of [[52, 'cliff', 'roof', 495]]) for (let i = 0; i < 46; ++i) {
    const x = cx + (hash(i, 1, seed) - 0.5) * 110, y = 448 - hash(i, 2, seed) * 52 * Math.max(0, 1 - Math.abs(x - cx) / 58), s = 7 + hash(i, 3, seed) * 6;
    a.shape(x - s, y - s, x + s, y + s, (u, v) => Math.abs(u - x) * 0.8 + Math.abs(v - y) + (noise(u / 3, v / 3, seed + i) - 0.5) * 5 < s, i % 3 ? ramp : i % 2 ? metal : 'steel', (u, v) => 0.6 - (u - x + v - y) / s * 0.18);
  }
  a.ambient = [0.56, 0.55, 0.68];
  a.light(240, 300, 330, WARM, 1.15);
  return a;
}

export function bucket() {
  const a = room(13);
  toolRack(a, 20, 120, 36, 14);
  // Uterák na klinci
  a.shadow(420, 96, 30, 60, 0.4);
  a.shape(386, 40, 446, 150, (x, y) => Math.abs(x - 416) <= 24 + Math.sin(y / 11) * 2 && y >= 44 && y <= 138 + Math.sin(x / 4) * 3, 'plaster', (x, y) => (y > 116 && y < 124 ? ['cloth', 0.6] : 0.62 + Math.sin(x / 4.2 + y / 40) * 0.2 - (y - 44) / 500));
  rivet(a, 416, 44, 3);
  const RX = 170, RY = 66, CY = 250;
  a.shadow(250, 424, 200, 52, 0.62);
  const half = (y) => RX - (y - CY) * 0.13;
  a.shape(60, CY, 420, 470, (x, y) => { const u = (x - 240) / half(y); return Math.abs(u) <= 1 && y >= CY && y <= 386 + RY * 0.86 * Math.sqrt(1 - u * u); }, 'wood', (x, y) => {
    const u = (x - 240) / half(y), at = Math.asin(clamp(u, -1, 1)) / Math.PI + 0.5;
    const stave = Math.floor(at * 15), part = at * 15 - stave;
    const sag = RY * Math.sqrt(1 - u * u), t = y - sag;
    for (const hoop of [282, 362]) if (Math.abs(t - hoop) < 8) return ['iron', t - hoop < -5 ? 0.85 : t - hoop > 5 ? 0.2 : 0.55 - u * 0.25 + (noise(x / 6, t / 3, 61) - 0.5) * 0.22];
    for (const hoop of [282, 362]) if (t - hoop >= 8 && t - hoop < 12) return 0.1;
    if (part < 0.07) return 0.12;
    return grain(t, stave * 37 + part * 13, 62) - 0.02 - u * 0.24 + (hash(stave, 2, 63) - 0.5) * 0.16 + (part < 0.18 ? 0.12 : part > 0.9 ? -0.12 : 0) - smooth(340, 400, t) * 0.14;
  });
  for (const hoop of [282, 362]) for (const u of [-0.62, 0.1, 0.72]) rivet(a, 240 + u * half(hoop), hoop + RY * Math.sqrt(1 - u * u), 2);
  const e = (x, y, k) => Math.hypot((x - 240) / (RX * k), (y - CY) / (RY * k));
  a.shape(68, 180, 412, 320, (x, y) => e(x, y, 1) <= 1, 'wood', (x, y) => {
    const at = Math.atan2((y - CY) / RY, (x - 240) / RX) * 9, part = at - Math.floor(at);
    return part < 0.05 ? 0.15 : 0.72 + (hash(Math.floor(at), 3, 64) - 0.5) * 0.18 + (noise(x / 5, y / 3, 65) - 0.5) * 0.2;
  });
  // Vnútro a hladina
  a.shape(68, 180, 412, 320, (x, y) => e(x, y, 0.92) <= 1, 'wood', (x, y) => 0.26 + noise(x / 4, y / 20, 66) * 0.2);
  const water = (x, y) => Math.hypot((x - 240) / 152, (y - 260) / 54) <= 1 && e(x, y, 0.915) <= 1;
  a.shape(80, 200, 400, 320, water, 'water', (x, y) => {
    const d = Math.hypot((x - 240) / 152, (y - 260) / 54);
    const ripple = Math.sin(Math.hypot((x - 240) / 2.6, y - 262) / 3.1 + noise(x / 18, y / 9, 67) * 5);
    let v = 0.36 + ripple * 0.07 + (fbm(x / 34, y / 9, 68) - 0.5) * 0.5 + (y - 250) / 420;
    if (y < 222 + Math.abs(x - 240) * 0.08) v -= 0.18;
    if (d > 0.955) v += 0.2;
    if (noise(x / 13, y / 1.6, 69) > 0.88) v += 0.32;
    return v;
  }, 0.12);
  barrel(a, 36, 330, 28, 56, 25);
  a.light(30, 200, 420, WARM, 0.62);
  a.light(240, 230, 300, [0.75, 0.85, 1], 0.6);
  return a;
}

export function wheel() {
  const a = room(14);
  toolRack(a, 340, 466, 34, 16);
  a.shape(56, 26, 138, 134, (x, y) => x >= 56 && x <= 138 && y >= 26 && y <= 134, 'wood', (x, y) => {
    const ix = x - 56, iy = y - 26;
    if (ix < 7 || iy < 7 || ix > 75 || iy > 101 || Math.abs(ix - 41) < 3 || Math.abs(iy - 54) < 3) return grain(x, y, 71) + 0.05;
    return ['water', 0.72 + (iy < 54 ? 0.12 : 0) - iy / 420 + (ix + iy) % 37 / 260];
  });
  const CX = 240, CY = 340, R = 112;
  a.shadow(250, 452, 190, 34, 0.6);
  // Zadné nohy, koryto s vodou
  beam(a, 92, 318, 108, 452, 72, -0.14);
  beam(a, 372, 318, 388, 452, 73, -0.14);
  // Hrúbka kameňa
  a.shape(CX - R - 4, CY - R - 14, CX + R + 4, CY + R, (x, y) => Math.hypot(x - CX, y - CY + 12) <= R, 'stone', (x, y) => 0.46 + (noise(x / 3, y / 3, 74) - 0.5) * 0.24 + (y < 228 ? 0.22 : 0));
  a.shape(CX - R, CY - R, CX + R, CY + R, (x, y) => Math.hypot(x - CX, y - CY) <= R, 'stone', (x, y) => {
    const d = Math.hypot(x - CX, y - CY), light = (-(x - CX) * 0.5 - (y - CY)) / R;
    let v = 0.6 + light * 0.13 + (fbm(x / 5, y / 5, 75) - 0.5) * 0.34 + Math.sin(d / 2.6 + noise(x / 20, y / 20, 76) * 3) * 0.035;
    if (d > R - 5) v += light > 0 ? 0.22 : -0.1;
    if (d > R - 14 && d < R - 11) v -= 0.12;
    if (hash(x >> 1, y >> 1, 77) > 0.965) v -= 0.16;
    return v;
  });
  a.shape(80, 408, 400, 462, (x, y) => x >= 112 + (y - 408) * 0.25 && x <= 368 - (y - 408) * 0.25 && y >= 408 && y <= 458, 'wood', (x, y) => (y < 415 ? 0.78 : grain(x, y, 78) - (y > 450 ? 0.15 : 0)));
  // Predný rám a os
  beam(a, 66, 326, 414, 348, 79, 0.04);
  beam(a, 76, 344, 98, 470, 80);
  beam(a, 382, 344, 404, 470, 81);
  for (const x of [87, 393]) { rivet(a, x, 337, 3); rivet(a, x, 356, 2); }
  a.shape(210, 308, 270, 368, (x, y) => Math.hypot(x - CX, y - 337) <= 24, 'iron', (x, y) => { const d = Math.hypot(x - CX, y - 337); return d < 9 ? 0.82 - (x - CX + y - 337) * 0.03 : d < 12 ? 0.1 : 0.5 - (x - CX + y - 337) * 0.012 + (d > 21 ? 0.12 : 0); }, 0.03);
  // Kľuka
  a.shape(412, 330, 452, 344, (x, y) => x >= 412 && x <= 446 && y >= 332 && y <= 342, 'iron', (x, y) => 0.72 - (y - 332) * 0.05);
  a.shape(436, 340, 448, 392, (x, y) => x >= 437 && x <= 447 && y >= 338 && y <= 388, 'iron', (x) => 0.7 - (x - 437) * 0.05);
  a.shape(430, 384, 474, 398, (x, y) => x >= 432 && x <= 472 && y >= 384 && y <= 397, 'wood', (x, y) => 0.78 - (y - 384) * 0.035);
  a.light(20, 220, 420, WARM, 0.7);
  a.light(110, 90, 330, [0.7, 0.8, 1], 0.55);
  a.light(240, 230, 260, [1, 0.86, 0.6], 0.45);
  return a;
}

/** Titul: dielňa nad Dunajom, pohľad zhora. */
export function title() {
  const a = new Art(S, S);
  const shore = (x) => 128 + Math.sin(x / 47) * 13 + Math.sin(x / 19 + 2) * 6 + smooth(330, 470, x) * 46;
  // Rieka
  for (let y = 0; y < S; ++y) for (let x = 0; x < S; ++x) {
    const flow = noise(x / 24 + noise(x / 40, y / 14, 91) * 3, y / 3.2, 92);
    let v = 0.3 + (fbm(x / 60, y / 26, 93) - 0.5) * 0.35 + (y / 200) * 0.1;
    if (flow > 0.8) v += 0.3; else if (flow > 0.7) v += 0.13; else if (flow < 0.2) v -= 0.12;
    a.px(x, y, 'water', v);
  }
  const path = (x, y) => {
    const main = Math.abs(y - (392 + Math.sin(x / 52) * 13)) < 17 + (noise(x / 9, y / 9, 94) - 0.5) * 14;
    const yard = Math.hypot((x - 238) / 96, (y - 346) / 40) < 1 + (noise(x / 10, y / 10, 95) - 0.5) * 0.35;
    const down = Math.abs(x - (330 + (y - 392) * 0.35)) < 15 + (noise(x / 8, y / 8, 96) - 0.5) * 13 && y > 392;
    return main || yard || down;
  };
  // Lúka
  for (let y = 0; y < S; ++y) for (let x = 0; x < S; ++x) {
    if (y < shore(x) + 30) continue;
    const patch = fbm(x / 46, y / 34, 97), fine = noise(x / 2.4, y / 3.4, 98);
    if (path(x, y)) {
      let v = 0.56 + (fbm(x / 15, y / 8, 99) - 0.5) * 0.5 + (fine - 0.5) * 0.16;
      if (!path(x, y - 3)) v -= 0.22;
      a.px(x, y, 'dirt', v);
    } else {
      const dry = patch > 0.7 && fine > 0.4;
      a.px(x, y, dry ? 'dirt' : 'grass', dry ? 0.6 + (fine - 0.5) * 0.2 : 0.5 + (patch - 0.5) * 0.55 + (fine - 0.5) * 0.2);
    }
  }
  // Skalnatý breh
  const rock = (x, y) => y >= shore(x) + (noise(x / 9, 1, 100) - 0.5) * 12 && y < shore(x) + 36 + (noise(x / 11, 5, 101) - 0.5) * 12;
  a.shape(0, 90, S - 1, 260, (x, y) => rock(x, y) || x < 0 || x >= S, 'cliff', (x, y) => {
    const c = cells(x, y, 19, 17, 102, 0.9), t = (y - shore(x)) / 36;
    if (c.edge < 0.08) return t < 0.4 ? ['grass', 0.2] : 0.1;
    const v = 0.56 + (c.id - 0.5) * 0.22 - c.dx * 0.26 - c.dy * 0.5 + (fbm(x / 5, y / 4, 103) - 0.5) * 0.3;
    return noise(x / 7, y / 6, 104) > 0.72 && t > 0.45 ? ['grass', v - 0.12] : v;
  }, 0.06);
  for (let x = 0; x < S; ++x) for (let k = 1; k < 5; ++k) {
    let y = 90; while (y < 300 && !rock(x, y)) ++y;
    if (noise(x / 5, k, 105) > 0.4) a.px(x, y - k, 'water', k < 3 ? 0.88 : 0.6);
  }
  // Trsy trávy a kvety
  const r = randoms(106);
  for (let i = 0; i < 1500; ++i) {
    const x = r(0, S) | 0, y = r(150, S) | 0;
    if (y < shore(x) + 42 || path(x, y)) continue;
    const v = 0.62 + r(-0.08, 0.2);
    for (let k = -2; k <= 2; ++k) { const h = r(2, 6) | 0; for (let j = 0; j < h; ++j) a.px(x + k + (j > 2 ? Math.sign(k) : 0), y - j, 'grass', v - 0.22 + j * 0.08); }
    if (r() > 0.93) { const f = ['roof', 'plaster', 'brass'][(r() * 3) | 0]; a.px(x, y - 6, f, 0.95); a.px(x - 1, y - 5, f, 0.8); a.px(x + 1, y - 5, f, 0.8); a.px(x, y - 4, f, 0.65); }
  }

  tree(a, 34, 238, 40, 201); tree(a, 440, 262, 42, 202); tree(a, 92, 222, 32, 203, 'pine');

  // Dielňa: kamenný múr, drevený štít, škridlová strecha
  const X0 = 150, X1 = 330, WY = 262, BY = 338;
  a.shadow(258, 342, 128, 26, 0.55);
  wall(a, X0, WY, X1, BY, 107, 0.55, 15);
  for (const x of [X0, X1 - 9]) beam(a, x, WY, x + 9, BY, 108);
  // Otvorená kováčska dielňa so žiarou
  a.shape(172, 280, 246, BY, (x, y) => x >= 172 && x <= 246 && y >= 284 && y <= BY, 'coal', (x, y) => 0.25, 0);
  for (let y = 286; y < BY; ++y) for (let x = 174; x < 245; ++x) {
    const d = Math.hypot((x - 200) / 34, (y - 328) / 30) + (noise(x / 5, y / 5, 109) - 0.5) * 0.3;
    a.px(x, y, d < 1 ? 'fire' : 'coal', d < 1 ? 0.95 - d * 0.85 : 0.3 - (d - 1) * 0.2, d < 1 ? 1 : 0);
  }
  beam(a, 166, 277, 252, 286, 110, 0.05); beam(a, 166, 286, 173, BY, 111); beam(a, 245, 286, 252, BY, 112);
  // Nákova v dverách
  a.shape(212, 306, 242, 336, (x, y) => (y >= 310 && y <= 317 && x >= 213 && x <= 241) || (y > 317 && y <= 325 && Math.abs(x - 229) <= 5) || (y > 325 && y <= 335 && Math.abs(x - 229) <= 9), 'steel', (x, y) => (y < 312 ? 0.9 : 0.4 - (x - 228) * 0.02), 0.02);
  // Okno
  a.shape(272, 286, 306, 318, (x, y) => x >= 272 && x <= 306 && y >= 286 && y <= 318, 'wood', (x, y) => (x < 276 || x > 302 || y < 290 || y > 314 || Math.abs(x - 289) < 2 || Math.abs(y - 302) < 2 ? 0.55 : ['brass', 0.86 - Math.hypot(x - 289, y - 302) / 60]));
  // Strecha
  const roof = (x, y) => y >= 178 && y <= 276 && x >= X0 - 16 + (276 - y) * 0.16 && x <= X1 + 16 - (276 - y) * 0.16;
  a.shape(X0 - 20, 176, X1 + 20, 278, roof, 'roof', (x, y) => {
    const row = Math.floor((y - 178) / 9), ly = (y - 178) % 9, off = row % 2 ? 5 : 0, col = Math.floor((x + off) / 10), lx = (x + off) % 10;
    const sag = Math.abs(lx - 4.5) > 3 ? 1 : 0;
    if (ly >= 8 - sag || lx === 0) return 0.08;
    return 0.6 + (hash(col, row, 113) - 0.5) * 0.34 + (ly < 2 ? -0.16 : ly > 5 ? 0.13 : 0) - (y - 178) / 700 + (fbm(x / 22, y / 18, 114) - 0.5) * 0.3 - (lx > 7 ? 0.12 : 0);
  }, 0.02);
  beam(a, X0 - 4, 173, X1 + 4, 182, 115, 0.05);
  for (let x = X0 - 14; x < X1 + 14; ++x) for (let y = 278; y < 288; ++y) if (x >= X0 && x < X1) a.shade[y * S + x] *= y < 283 ? 0.5 : 0.75;
  // Mach na streche
  for (let i = 0; i < 90; ++i) { const x = r(148, 200), y = r(236, 272); if (roof(x, y) && noise(x / 8, y / 8, 116) > 0.5) { a.px(x, y, 'grass', 0.55); a.px(x + 1, y, 'grass', 0.4); } }
  // Komín a dym
  wall(a, 288, 148, 316, 218, 117, 0.55, 10);
  a.shape(284, 142, 320, 152, (x, y) => x >= 284 && x <= 320 && y >= 142 && y <= 152, 'stone', (x, y) => 0.75 - (y - 142) * 0.03);
  a.shape(292, 143, 312, 148, (x, y) => x >= 292 && x <= 312 && y >= 144 && y <= 147, 'coal', () => 0.05, null);
  for (let i = 0; i < 9; ++i) {
    const cx = 302 + i * 9 + Math.sin(i * 1.3) * 6, cy = 134 - i * 13, rad = 7 + i * 1.9;
    for (let y = cy - rad; y < cy + rad; ++y) for (let x = cx - rad; x < cx + rad; ++x) {
      const d = Math.hypot(x - cx, y - cy) / rad + (noise(x / 5, y / 5, 118) - 0.5) * 0.5;
      if (d < 1 - i * 0.045) a.px(x, y, 'plaster', 0.68 - (y - cy) / rad * 0.17 - i * 0.02 + (d < 0.5 ? 0.08 : 0));
    }
  }
  // Vývesný štít s podkovou
  beam(a, 346, 288, 351, 346, 119); beam(a, 346, 288, 376, 293, 120);
  a.shape(354, 296, 376, 320, (x, y) => x >= 354 && x <= 376 && y >= 297 && y <= 318, 'wood', (x, y) => { const d = Math.hypot(x - 365, y - 307); return d > 4.5 && d < 7.5 && !(y > 310 && Math.abs(x - 365) < 4) ? ['steel', 0.85] : grain(x, y, 121) - 0.1; });

  barrel(a, 268, 346, 11, 22, 26, 'water'); barrel(a, 290, 350, 11, 22, 27);
  // Drevo na kúrenie
  for (let row = 0; row < 4; ++row) for (let i = 0; i < 7 - row; ++i) {
    const x = 86 + i * 11 + row * 5.5, y = 352 - row * 9;
    if (!row && !i) a.shadow(120, 358, 52, 12, 0.5);
    a.shape(x - 5, y - 5, x + 5, y + 5, (px, py) => Math.hypot(px - x, py - y) <= 5, 'wood', (px, py) => 0.82 - (Math.hypot(px - x, py - y) % 2.4 < 1 ? 0.2 : 0) - (py - y) * 0.03, 0.12);
  }
  // Kováč
  a.shadow(212, 362, 14, 6, 0.55);
  const man = (x0, y0, x1, y1, ramp, v) => a.shape(x0, y0, x1, y1, (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1, ramp, (x) => v - ((x - x0) / (x1 - x0)) * 0.22, 0.03);
  man(205, 348, 210, 361, 'leather', 0.4); man(212, 348, 217, 361, 'leather', 0.4);
  man(202, 331, 220, 350, 'cloth', 0.75); man(205, 335, 217, 354, 'leather', 0.62);
  man(199, 332, 203, 342, 'cloth', 0.7); man(219, 332, 223, 342, 'cloth', 0.6); man(199, 342, 203, 347, 'dirt', 0.95); man(219, 342, 223, 347, 'dirt', 0.9);
  a.shape(203, 315, 219, 333, (x, y) => Math.hypot((x - 211) / 7.6, (y - 324) / 8.4) <= 1, 'dirt', (x, y) => (y < 320 ? ['wood', 0.3] : y > 327 ? ['wood', 0.38] : 0.97 - (x - 205) * 0.015), 0.1);
  a.px(208, 324, 'coal', 0); a.px(214, 324, 'coal', 0);

  tree(a, 56, 372, 44, 204, 'leaf', 'roof'); tree(a, 430, 384, 46, 205, 'leaf', 'roof'); tree(a, 396, 236, 30, 206, 'pine');
  bush(a, 128, 420, 17, 207); bush(a, 282, 440, 15, 208); bush(a, 386, 344, 14, 209);
  tree(a, 24, 478, 42, 210); tree(a, 210, 500, 34, 211); tree(a, 462, 492, 40, 212, 'pine');
  a.ambient = [1.06, 1.02, 0.95];
  a.light(200, 335, 80, WARM, 0.3);
  a.light(120, 60, 420, [1, 0.8, 0.5], 0.14);
  return a;
}
