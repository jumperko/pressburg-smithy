// Pohyblivé obrázky, snímky pod sebou. Rozmery číta hra z grafika.json.
import { Art, clamp, fbm, noise, smooth } from './art.mjs';
import { barrel, beam, cells, grain, hash, randoms, rivet } from './parts.mjs';
import { CLIENTS, LOOKS, bust, client, clientWindow, small } from './people.mjs';
import { box, house } from './places.mjs';

function sheet(width, height, frames, draw) {
  const all = new Art(width, height * frames);
  for (let frame = 0; frame < frames; ++frame) {
    // Každá snímka má vlastné plátno, aby nič nepretieklo do susednej.
    const one = new Art(width, height);
    draw(one, frame);
    all.rgb.set(one.rgb, frame * width * height * 3);
    all.alpha.set(one.alpha, frame * width * height);
  }
  return Object.assign(all, { frames });
}

const steel = (x, y, seed) => (noise(x / 26, y / 1.7, seed) - 0.5) * 0.16 + (fbm(x / 9, y / 7, seed + 1) - 0.5) * 0.16;

function horseshoe(a) {
  const CX = 128, CY = 64, RX = 56, RY = 45;
  // Najbližší bod strednice podkovy a pozícia naprieč
  const at = (x, y) => {
    const ux = (x - CX) / RX, uy = (y - CY) / RY, angle = Math.atan2(uy, ux);
    const px = Math.cos(angle) * RX, py = Math.sin(angle) * RY;
    return { angle, across: Math.hypot(x - CX, y - CY) - Math.hypot(px, py), open: Math.PI / 2 - Math.abs(Math.atan2(Math.cos(angle), Math.sin(angle))) };
  };
  const inside = (x, y) => {
    const p = at(x, y);
    const fromBottom = Math.abs(Math.atan2(Math.cos(p.angle), Math.sin(p.angle)));
    return fromBottom > 0.6 && Math.abs(p.across) <= 12.5 + smooth(1.2, 3, fromBottom) * 2.5;
  };
  a.shape(48, 0, 208, 127, inside, 'steel', (x, y) => {
    const { angle, across } = at(x, y);
    const facing = -Math.cos(angle) * 0.35 - Math.sin(angle);
    let v = 0.58 + steel(x, y, 301) + facing * across * 0.017;
    if (Math.abs(across - 2) < 2) v -= 0.24; // drážka
    if (Math.abs(across) > 11.5) v += across * facing > 0 ? 0.26 : -0.16;
    return v;
  }, 0.02);
  for (const [x, y] of [[-23, 8], [-25, -8], [-20.5, -14.5], [20.5, -14.5], [25, -8], [23, 8]]) {
    a.shape(CX + x * 2 - 3, CY + y * 2 - 3, CX + x * 2 + 3, CY + y * 2 + 3, (px, py) => Math.abs(px - CX - x * 2) <= 2.2 && Math.abs(py - CY - y * 2) <= 2.6, 'steel', () => 0.02, 0.0);
  }
}

function sword(a) {
  const CY = 64;
  const half = (x) => 13 * smooth(2, 40, x) ** 0.7;
  a.shape(2, 48, 184, 80, (x, y) => x >= 3 && x <= 182 && Math.abs(y - CY) <= half(x), 'steel', (x, y) => {
    const u = (y - CY) / 13;
    let v = (u < 0 ? 0.76 : 0.48) + steel(x, y, 311);
    if (Math.abs(y - CY) <= 2 && x > 46) v = y < CY ? 0.28 : 0.62; // žliabok
    if (half(x) - Math.abs(y - CY) < 2.6) v += u < 0 ? 0.2 : 0.3;
    return v;
  }, 0.02);
  // Rukoväť s omotanou kožou
  a.shape(192, 55, 240, 73, (x, y) => x >= 190 && x <= 238 && Math.abs(y - CY) <= 7.5 - Math.abs(x - 214) * 0.04, 'leather', (x, y) => {
    const wrap = (x + (y - CY) * 0.5) % 7;
    return 0.62 - ((y - CY) / 8) * 0.3 - (wrap < 1.6 ? 0.34 : wrap < 3 ? -0.12 : 0);
  }, 0.02);
  a.shape(180, 30, 194, 98, (x, y) => Math.abs(y - CY) <= 32 && Math.abs(x - 187) <= 4.5 + Math.abs(y - CY) * 0.045 + (Math.abs(y - CY) > 27 ? 1 : 0), 'brass', (x, y) => 0.62 - (x - 187) * 0.07 - (y - CY) / 150 + (noise(x / 3, y / 4, 312) - 0.5) * 0.16, 0.02);
  a.shape(234, 52, 256, 76, (x, y) => Math.hypot(x - 244, y - CY) <= 10.5, 'brass', (x, y) => 0.7 - ((x - 244) + (y - CY)) * 0.034 - (Math.hypot(x - 244, y - CY) > 7 && Math.hypot(x - 244, y - CY) < 8.2 ? 0.2 : 0), 0.02);
}

/** Čepeľ: strednica a polovičná šírka podľa x, ostrie je dole. */
function blade(a, x0, x1, middle, half, seed, fuller = null) {
  a.shape(x0, 0, x1, 127, (x, y) => x > x0 && x <= x1 && Math.abs(y - middle(x)) <= half(x), 'steel', (x, y) => {
    const u = (y - middle(x)) / half(x);
    let v = 0.7 - u * 0.12 + steel(x, y, seed);
    if (fuller && fuller(x, u)) v = 0.32;
    if (u > 0.5) v += 0.2; // vybrúsené ostrie
    if (u < -0.8) v -= 0.16;
    return v;
  }, 0.02);
}
function grip(a, x0, x1, r, seed, ramp = 'leather') {
  const CY = 64;
  a.shape(x0, CY - r - 1, x1, CY + r + 1, (x, y) => x > x0 && x < x1 && Math.abs(y - CY) <= r, ramp, (x, y) => (ramp === 'wood' ? grain(x, y * 2, seed) : (x + (y - CY) * 0.5) % 7 < 1.6 ? 0.28 : 0.62) - ((y - CY) / r) * 0.2, 0.02);
}
const knob = (a, cx, cy, r) => a.shape(cx - r - 1, cy - r - 1, cx + r + 1, cy + r + 1, (x, y) => Math.hypot(x - cx, y - cy) <= r, 'brass', (x, y) => 0.72 - (x - cx + y - cy) * 0.035, 0.02);

function knife(a) {
  blade(a, 36, 148, (x) => 64 - 3 * (1 - smooth(36, 80, x)), (x) => 14 * smooth(30, 78, x) ** 0.8, 313);
  a.shape(144, 48, 154, 80, box(145, 49, 153, 79), 'brass', (x, y) => 0.66 - (y - 64) * 0.008, 0.02);
  grip(a, 153, 214, 9, 314, 'wood');
  for (const x of [168, 184, 200]) rivet(a, x, 64, 2);
}

function axe(a) {
  // Hlava sekery: vľavo ostrie, vpravo oko na násadu
  const half = (x) => 17 + 40 * (1 - smooth(60, 138, x)) ** 1.25;
  const edge = (y) => 60 + ((y - 64) / 56) ** 2 * 13;
  a.shape(56, 4, 186, 124, (x, y) => x >= edge(y) && x <= 184 && Math.abs(y - 64) <= half(x), 'steel', (x, y) => {
    const near = x - edge(y);
    return 0.62 - (y - 64) / 260 + steel(x, y, 315) + (near < 13 ? 0.24 : near < 16 ? -0.2 : 0) + (x > 176 ? -0.12 : 0);
  }, 0.02);
  a.shape(156, 52, 182, 76, (x, y) => Math.hypot((x - 169) / 9, (y - 64) / 9) <= 1, 'coal', () => 0.1, 0);
}

function falchion(a) {
  const middle = (x) => 65 - 20 * (1 - smooth(10, 110, x)) ** 1.6;
  blade(a, 6, 178, middle, (x) => (12 + 8 * smooth(150, 60, x) * smooth(14, 60, x)) * smooth(2, 46, x) ** 0.7, 316, (x, u) => x > 70 && x < 168 && u > -0.5 && u < -0.28);
  a.shape(176, 36, 188, 92, (x, y) => Math.abs(x - 182 + (y > 64 ? (y - 64) * 0.1 : 0)) <= 4.5 && y >= 38 && y <= 90, 'brass', (x, y) => 0.68 - (y - 64) / 120, 0.02);
  grip(a, 187, 234, 8, 317);
  knob(a, 238, 66, 9);
}

function longsword(a) {
  blade(a, 1, 174, () => 64, (x) => 10.5 * smooth(1, 34, x) ** 0.7, 318, (x, u) => x > 50 && Math.abs(u) < 0.2);
  a.shape(170, 22, 183, 106, (x, y) => Math.abs(y - 64) <= 40 && Math.abs(x - 177) <= 4, 'iron', (x, y) => 0.72 - (y - 64) / 170, 0.02);
  for (const y of [24, 104]) knob(a, 177, y, 5);
  grip(a, 182, 242, 6.5, 319);
  knob(a, 246, 64, 8.5);
}

function halberd(a) {
  // Žrď vpravo, bodec vľavo, hore sekera, dole hák
  grip(a, 206, 255, 8, 320, 'wood');
  const inside = (x, y) => {
    const spike = x >= 4 && x <= 100 && Math.abs(y - 64) <= 9 * smooth(2, 60, x);
    const socket = x > 90 && x <= 216 && Math.abs(y - 64) <= 11;
    const axeHead = y <= 64 && y >= 4 + ((x - 126) / 44) ** 2 * 10 && Math.abs(x - 126) <= 22 + (64 - y) * 0.42;
    const hook = y >= 64 && y <= 118 && Math.abs(x - 126 + (y - 64) * 0.32) <= 17 * (1 - (y - 64) / 56) + 2;
    return spike || socket || axeHead || hook;
  };
  a.shape(2, 2, 218, 122, inside, 'steel', (x, y) => {
    const edge = y - (4 + ((x - 126) / 44) ** 2 * 10);
    return 0.62 - (y - 64) / 240 + steel(x, y, 325) + (y < 50 && edge < 10 ? 0.24 : y < 50 && edge < 13 ? -0.18 : 0) + (x > 96 && Math.abs(Math.abs(y - 64) - 10) < 1.2 ? -0.28 : 0) + (x < 92 && Math.abs(y - 64) < 1.5 ? 0.22 : 0);
  }, 0.02);
  for (const x of [168, 194]) rivet(a, x, 64, 3);
}

function hammer(a) {
  // Násada od hlavy vľavo hore doprava dole
  a.shape(16, 16, 63, 63, (x, y) => { const along = (x + y) / 2, across = (x - y) / 2; return along > 20 && along < 58 && Math.abs(across) <= 2.4 + (along > 52 ? 0.8 : 0); }, 'wood', (x, y) => 0.66 + (grain(x + y, x - y, 321) - 0.46) * 0.5 + (x - y) * 0.06, 0.03);
  a.shape(0, 0, 50, 50, (x, y) => { const along = (x + y) / 2 - 17, across = (y - x) / 2; return Math.abs(along) <= 7 + (Math.abs(across) > 11 ? 1.2 : 0) && Math.abs(across) <= 15; }, 'steel', (x, y) => {
    const along = (x + y) / 2 - 17, across = (y - x) / 2;
    return 0.6 - along * 0.045 + steel(x, y, 322) + (Math.abs(across) > 12 ? 0.18 : 0);
  }, 0.02);
}

function mark(a, frame) {
  const d = (x, y) => Math.hypot(x - 15.5, y - 15.5);
  if (frame === 4) {
    // Prekuté: červené s krížikom, nech sa nerozozná iba farbou
    a.shape(2, 2, 29, 29, (x, y) => d(x, y) <= 12, 'iron', (x, y) => ['roof', d(x, y) > 9 ? 0.72 : 0.38], 0.0);
    for (let i = -5; i <= 5; ++i) for (let w = -1; w <= 1; ++w) for (const s of [-1, 1]) a.px(15.5 + i + w, 15.5 + i * s, 'plaster', 1);
    return;
  }
  a.shape(2, 2, 29, 29, (x, y) => d(x, y) <= 12, 'iron', (x, y) => {
    if (d(x, y) > 9) return [frame ? 'brass' : 'leaf', 0.72 - ((x - 15.5) + (y - 15.5)) * 0.022];
    return frame ? ['iron', 0.16] : ['leaf', 0.5 - (y - 15) * 0.02];
  }, 0.0);
  if (!frame) {
    for (let i = 0; i < 4; ++i) for (let w = 0; w < 3; ++w) a.px(10 + i, 15 + i + w - 1, 'plaster', 1);
    for (let i = 0; i < 8; ++i) for (let w = 0; w < 3; ++w) a.px(14 + i, 18 - i + w - 1, 'plaster', 1);
  } else {
    for (let i = 0; i < frame; ++i) {
      const x = 16 - frame * 2.5 + i * 5;
      for (let y = 11; y <= 20; ++y) for (let k = 0; k < 3; ++k) a.px(x + k, y, 'fire', k === 2 ? 0.72 : 0.92);
    }
  }
}

function circle(a, radius, width, ramp, v) {
  for (let y = 0; y < a.h; ++y) for (let x = 0; x < a.w; ++x) {
    const d = Math.abs(Math.hypot(x - a.w / 2 + 0.5, y - a.h / 2 + 0.5) - radius);
    if (d <= width / 2) a.px(x, y, ramp, v);
    else if (d <= width / 2 + 1.2) a.px(x, y, 'coal', 0);
  }
}

function gauge(a) {
  a.shape(0, 0, a.w - 1, a.h - 1, (x, y) => { const ex = Math.min(x, a.w - 1 - x), ey = Math.min(y, a.h - 1 - y); return ex + ey >= 4; }, 'wood', (x, y) => {
    const ey = Math.min(y, a.h - 1 - y), ex = Math.min(x, a.w - 1 - x);
    if (ex >= 8 && ey >= 8) return ['coal', y < 11 ? 0 : 0.16 + ((x - 8) % 16 === 0 && x > 8 ? 0.25 : 0)];
    if (ex >= 6 && ey >= 6) return ['brass', y < 10 ? 0.4 : 0.62];
    return grain(x, y, 331) + (y < 3 ? 0.2 : 0.06) - (y > a.h - 4 ? 0.12 : 0);
  }, 0.02);
  for (const x of [4, a.w - 5]) for (let j = -2; j <= 2; ++j) for (let i = -2; i <= 2; ++i) if (Math.hypot(i, j) < 2.4) a.px(x + i, a.h / 2 + j, 'brass', 0.7 - (i + j) * 0.12);
}

function pointer(a) {
  a.shape(0, 0, a.w - 1, a.h - 1, (x, y) => { const c = Math.abs(x - 7.5); return c <= (y < 9 ? 7 - y * 0.62 : y > a.h - 10 ? 7 - (a.h - 1 - y) * 0.62 : 2.6) && c <= 7; }, 'plaster', (x) => 1 - Math.max(0, x - 7) * 0.06, null);
  // Tmavý obrys, aby ho bolo vidno na zelenej aj na čiernej
  const copy = a.alpha.slice();
  for (let y = 0; y < a.h; ++y) for (let x = 0; x < a.w; ++x) {
    if (copy[y * a.w + x]) continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => x + i >= 0 && x + i < a.w && y + j >= 0 && y + j < a.h && copy[(y + j) * a.w + x + i])) a.px(x, y, 'coal', 0);
  }
}

function nailPieces(a) {
  for (const cx of [72, 128, 184]) {
    a.shape(cx - 16, 26, cx + 16, 116, (x, y) => (y >= 28 && y <= 41 && Math.abs(x - cx) <= 13 - Math.abs(y - 34) * 0.35) || (y > 41 && y <= 114 && Math.abs(x - cx) <= 6.5 * Math.min(1, (115 - y) / 26)), 'steel',
      (x, y) => (y <= 41 ? 0.76 - (y - 28) * 0.022 : 0.62) - (x - cx) * 0.03 + steel(x, y, 341), 0.02);
  }
}

/** Čakan a sekera, hlava vľavo hore ako pri kladive. */
/** Krompáč a sekera, každé obyčajné, lepšie a oceľové. */
function tool(a, index) {
  const frame = index > 2, level = index % 3;
  a.shape(12, 12, 63, 63, (x, y) => { const along = (x + y) / 2, across = (x - y) / 2; return along > 15 && along < 58 && Math.abs(across) <= 2.4 + (along > 52 ? 0.8 : 0); }, 'wood', (x, y) => 0.66 + (grain(x + y, x - y, 351) - 0.46) * 0.5 + (x - y) * 0.06, 0.03);
  const inside = frame
    ? (x, y) => { const along = (x + y) / 2 - 18, across = (y - x) / 2; return across >= -5 && across <= 14 && Math.abs(along) <= 5 + Math.max(0, across) * 0.55; }
    : (x, y) => { const along = (x + y) / 2 - 17 - ((y - x) / 2) ** 2 * 0.022, across = Math.abs(y - x) / 2; return across <= 21 && Math.abs(along) <= 4.6 - across * 0.17; };
  a.shape(0, 0, 60, 60, inside, 'steel', (x, y) => { const along = (x + y) / 2 - 17, across = (y - x) / 2; return 0.6 - along * 0.05 + steel(x, y, 352) + (frame ? (across > 11 ? 0.32 : 0) : Math.abs(across) > 14 ? 0.2 : 0) + level * 0.06; }, 0.02);
  // Lepšie má mosadzné obruče, oceľové modrý kov a jasné ostrie
  if (level) for (const at of level === 2 ? [27, 31, 50] : [27, 50]) a.shape(8, 8, 63, 63, (x, y) => { const along = (x + y) / 2, across = (x - y) / 2; return Math.abs(along - at) <= 1.2 && Math.abs(across) <= 3.6; }, 'brass', () => 0.85, 0.02);
  if (level === 2) a.shape(0, 0, 60, 60, (x, y) => inside(x, y) && !(frame ? (y - x) / 2 > 10.5 : Math.abs(y - x) / 2 > 13), 'water', (x, y) => 0.72 - ((x + y) / 2 - 17) * 0.05, 0.02);
}

/** Záhon: prázdny, zasiaty, rastie, zrelý. */
/** Prázdny, zasiaty, rastie, zrelý, poliaty (4, 5) a vädnúci (6, 7) zasiaty a rastúci. */
function plot(a, picture) {
  const wet = picture === 4 || picture === 5, wilted = picture > 5;
  const frame = picture > 3 ? 1 + (picture % 2) : picture;
  const green = wilted ? 'brass' : 'leaf';
  a.shape(0, 14, 127, 99, (x, y) => { const e = Math.min(x, 127 - x) + Math.min(y - 14, 99 - y); return e >= 5; }, 'dirt', (x, y) => {
    const furrow = (y - 16) % 20;
    return (furrow < 5 ? 0.12 : furrow < 9 ? 0.5 : 0.36) * (wet ? 0.5 : 1) + (wilted ? 0.14 : 0) + (fbm(x / 6, y / 4, 361) - 0.5) * 0.24;
  }, 0.05);
  const r = randoms(362);
  for (let row = 0; row < 4; ++row) for (let i = 0; i < 6; ++i) {
    const cx = 13 + i * 20 + (row % 2) * 4, cy = 30 + row * 20;
    if (frame === 1) { a.shape(cx - 3, cy - 3, cx + 3, cy + 2, (x, y) => Math.hypot((x - cx) / 3, (y - cy) / 2) <= 1, 'dirt', () => 0.75, 0.2); a.px(cx, cy - 3, green, 0.85); a.px(cx + 1, cy - 4, green, 0.95); }
    if (frame === 2) for (let k = 0; k < 62; ++k) { const u = r(-7, 7); a.px(cx + u, cy - r(0, wilted ? 4 : 9) + Math.abs(u) * 0.5, green, r(0.4, 0.9)); }
    if (frame === 3) {
      const cabbage = (row + i) % 3;
      for (let k = 0; k < 70; ++k) { const u = r(-9, 9); a.px(cx + u, cy + 2 - r(0, 13) + Math.abs(u) * 0.5, 'leaf', r(0.35, 0.8)); }
      if (cabbage) a.shape(cx - 7, cy - 9, cx + 7, cy + 4, (x, y) => Math.hypot(x - cx, (y - cy + 3) * 1.15) <= 6.5, cabbage === 1 ? 'leaf' : 'roof', (x, y) => 0.82 - (x - cx + y - cy) * 0.035 - ((x + y) % 5 < 1 ? 0.15 : 0), 0.12);
    }
  }
}

/** Základy stavby s kolíkmi, alebo hotová stavba. */
function site(a, x0, y0, x1, y1) {
  a.shape(x0, y0, x1, y1, box(x0, y0, x1, y1), 'dirt', (x, y) => 0.36 + (fbm(x / 7, y / 5, 371) - 0.5) * 0.3, 0.12);
  for (const x of [x0, x1 - 7]) for (const y of [y0 - 14, y1 - 20]) beam(a, x, y, x + 7, y + 22, 372 + x + y, 0.1);
  for (const y of [y0 - 6, y1 - 12]) for (let x = x0 + 8; x < x1 - 7; ++x) a.px(x, y + Math.sin(((x - x0) / (x1 - x0)) * Math.PI) * 3, 'plaster', 0.8);
  const cx = (x0 + x1) / 2;
  for (let i = 0; i < 4; ++i) beam(a, cx - 34 + (i % 2) * 6, (y0 + y1) / 2 - 12 + i * 7, cx + 30 + (i % 2) * 6, (y0 + y1) / 2 - 6 + i * 7, 380 + i, 0.05);
}
function coop(a, frame) {
  if (!frame) return site(a, 22, 104, 166, 162);
  // Každé zväčšenie je širšie, najväčší kurín má poschodie a kohútika na streche.
  const [x0, x1, ridge, eave] = [[26, 162, 42, 88], [14, 174, 30, 86], [8, 180, 18, 62]][frame - 1];
  for (const x of [x0 + 8, x1 - 18]) beam(a, x, 142, x + 9, 166, 390 + x, -0.05);
  house(a, { x0, x1, ridge, eave, base: 148, seed: 391, walls: 'plaster', tile: 7, over: frame > 1 ? 7 : 10 });
  for (let y = eave + 4; y < 148; ++y) for (let x = x0 + 1; x < x1; ++x) a.px(x, y, 'wood', grain(x, y, 392) + 0.06 - ((y - eave - 4) % 11 < 1 ? 0.3 : 0) - (y < eave + 10 ? 0.2 : 0));
  a.shape(42, 106, 72, 148, (x, y) => Math.abs(x - 57) <= 13 && y >= 120 - Math.sqrt(Math.max(0, 169 - (x - 57) ** 2)) && y <= 148, 'coal', () => 0.1);
  beam(a, 38, 146, 76, 151, 393, 0.1);
  for (let i = 0; i < 20; ++i) for (let k = 0; k < 24; ++k) a.px(44 + k - i * 0.5, 150 + i, 'wood', i % 5 === 0 ? 0.85 : 0.45);
  if (frame > 2) {
    beam(a, x0, 100, x1, 104, 394, 0.12);
    for (let y = 2; y < 18; ++y) a.px(94, y, 'steel', 0.6);
    a.shape(84, 0, 106, 12, (x, y) => Math.hypot((x - 94) / 7, (y - 6) / 4) <= 1 || Math.hypot(x - 102, y - 3) <= 3 || (x < 90 && Math.abs(y - x + 83) < 2), 'brass', () => 0.75);
  }
  const holes = [[[92, 108], [126, 108]], [[84, 108], [114, 108], [144, 108]], [[84, 112], [114, 112], [146, 112], [22, 74], [58, 74], [100, 74], [140, 74]]][frame - 1];
  for (const [x, y] of holes) a.shape(x, y, x + 24, y + 20, box(x, y, x + 24, y + 20), 'wood', (px, py) => (px - x < 3 || x + 24 - px < 3 || py < y + 3 || py > y + 17 ? 0.75 : (px + py) % 6 < 1 || (px - py + 90) % 6 < 1 ? ['steel', 0.6] : ['coal', 0.12]));
}
function shed(a, frame) {
  if (!frame) return site(a, 16, 122, 212, 196);
  // Každé zväčšenie je širšie a vyššie, najväčšia búda má nad vrátami senník.
  const [x0, x1, ridge, eave, over] = [[18, 210, 42, 102, 12], [11, 217, 28, 98, 9], [7, 221, 8, 76, 6]][frame - 1];
  house(a, { x0, x1, ridge, eave, base: 194, seed: 401, walls: 'stone', tile: 8, over });
  a.shape(60, 120, 168, 195, (x, y) => box(62, 122, 166, 194)(x, y), 'coal', (x, y) => (x < 68 || x > 160 || y < 128 ? ['wood', 0.6] : y > 176 ? ['brass', 0.5 + (noise(x / 7, y / 1.6, 402) - 0.5) * 0.5] : 0.14));
  for (const y of [158, 174]) beam(a, 68, y, 160, y + 6, 403 + y, 0.05);
  if (frame > 1) for (const x of [14, 206]) beam(a, x, eave + 2, x + 6, 193, 407 + x, 0.05);
  if (frame > 2) {
    beam(a, x0, 112, x1, 117, 409, 0.1);
    a.shape(88, 84, 140, 112, box(88, 84, 140, 112), 'wood', (x, y) => (x < 92 || x > 136 || y < 88 ? 0.6 : y > 98 + noise(x / 5, 1, 410) * 6 ? ['brass', 0.5 + (noise(x / 5, y / 1.6, 411) - 0.5) * 0.5] : ['coal', 0.12]));
  }
  const cy = (ridge + eave) / 2 + 3;
  a.shape(98, cy - 15, 130, cy + 15, (x, y) => Math.hypot(x - 114, y - cy) <= 12, 'wood', (x, y) => (Math.hypot(x - 114, y - cy) > 9 ? 0.7 : ['coal', 0.1]));
  for (const [x, y] of [[28, 132], [176, 132], ...(frame > 2 ? [[34, 86], [170, 86]] : [])]) a.shape(x, y, x + 24, y + 22, box(x, y, x + 24, y + 22), 'wood', (px, py) => (px - x < 3 || x + 24 - px < 3 || py < y + 3 || py > y + 19 || Math.abs(px - x - 12) < 1 ? 0.65 : ['coal', 0.15]));
}

/** Kuriatko, sliepka, prasiatko, prasa, teľa, krava. */
/** Uhynuté zviera leží na chrbte, tmavšie. */
function lying(a, bottom) {
  const dim = (value) => (Array.isArray(value) ? [value[0], value[1] * 0.72] : value * 0.72);
  return {
    shape: (x0, y0, x1, y1, inside, ramp, paint, edge) => a.shape(x0, bottom - y1, x1, bottom - y0, (x, y) => inside(x, bottom - y), ramp, (x, y) => dim(paint(x, bottom - y)), edge),
    px: (x, y, ramp, v) => a.px(x, bottom - y, ramp, v * 0.72),
  };
}
/** Vedro pri studni podľa úrovne. */
function bucket(a, level) {
  const rx = [13, 17, 22][level], h = [24, 32, 42][level], cx = 32, base = 70;
  barrel(a, cx, base, rx, h, 1301 + level, 'water');
  for (let t = 0; t <= 60; ++t) { const angle = Math.PI * (t / 60); for (const w of [0, 1]) a.px(cx + Math.cos(angle) * (rx - w), base - h - Math.sin(angle) * (rx * 0.8 - w), 'steel', 0.55); }
}
function animal(a, frame) {
  if (frame > 5) return animal(lying(a, [91, 92, 88][frame - 6]), (frame - 6) * 2 + 1);
  const oval = (cx, cy, rx, ry, ramp, paint) => a.shape(cx - rx, cy - ry, cx + rx, cy + ry, (x, y) => Math.hypot((x - cx) / rx, (y - cy) / ry) <= 1, ramp, paint ?? ((x, y) => 0.82 - ((x - cx) / rx) * 0.1 - ((y - cy) / ry) * 0.22), 0.1);
  const leg = (x, y0, y1, w, ramp, v) => a.shape(x, y0, x + w, y1, box(x, y0, x + w, y1), ramp, () => v, 0.1);
  const BASE = 68;
  if (frame < 2) {
    const s = frame ? 1 : 0.55, ramp = frame ? 'plaster' : 'brass', X = 48;
    for (const dx of [-3, 4]) leg(X + dx * s, BASE - 9 * s, BASE, 1, 'fire', 0.65);
    if (frame) a.shape(18, 28, 40, 58, (x, y) => { const t = (40 - x) / 20; return t >= 0 && t <= 1 && Math.abs(y - 48 + t * 13) <= 9 - t * 3; }, ramp, (x, y) => 0.66 - (y % 4 < 1 ? 0.2 : 0));
    oval(X, BASE - 18 * s, 17 * s, 12 * s, ramp, (x, y) => 0.9 - ((y - BASE + 18 * s) / (12 * s)) * 0.24 - (frame && x < X + 6 && Math.abs(y - BASE + 17) < 5 && (x + y) % 5 < 2 ? 0.2 : 0));
    oval(X + 15 * s, BASE - 33 * s, 7.5 * s, 8 * s, ramp);
    if (frame) { oval(X + 13, BASE - 42, 5, 3.5, 'roof', () => 0.55); oval(X + 20, BASE - 26, 2.5, 4, 'roof', () => 0.5); }
    for (let k = 0; k < 6 * s; ++k) for (let w = 0; w <= 2 * s; ++w) a.px(X + 22 * s + k, BASE - 33 * s + w + k * 0.3, 'fire', 0.7);
    a.px(X + 17 * s, BASE - 35 * s, 'coal', 0); a.px(X + 17 * s, BASE - 34 * s, 'coal', 0);
    return;
  }
  const young = frame % 2 === 0, cow = frame > 3, s = young ? 0.62 : 1, X = 44;
  const patch = (x, y) => cow && noise(x / 9, y / 8, 420) > 0.56;
  const ramp = cow ? 'plaster' : 'cloth', base = cow ? 0.9 : 0.93;
  const body = cow ? { rx: 28, ry: 15, y: 30 } : { rx: 25, ry: 15, y: 23 };
  const skin = (cy, ry) => (x, y) => (patch(x, y) ? ['wood', 0.42 - ((y - cy) / ry) * 0.14] : base - ((y - cy) / ry) * 0.2);
  for (const dx of [-21, -12, 9, 18]) leg(X + dx * s, BASE - (body.y - 6) * s, BASE, 5 * s, dx % 2 ? ramp : ramp, dx === -12 || dx === 9 ? 0.55 : 0.75);
  const cy = BASE - body.y * s;
  oval(X, cy, body.rx * s, body.ry * s, ramp, skin(cy, body.ry * s));
  if (cow) {
    if (!young) oval(X - 10, cy + 14, 7, 5, 'cloth', () => 0.85);
    for (let k = 0; k < 22 * s; ++k) for (let w = 0; w < 2; ++w) a.px(X - (body.rx + 1) * s + w - Math.sin(k / 6), cy - 8 * s + k, 'wood', 0.4);
  } else for (let k = 0; k < 12; ++k) a.px(X - (26 + Math.sin(k / 1.7) * 2.6) * s - 1, cy - 8 * s + k * s, 'cloth', 0.75);
  const hx = X + (cow ? 34 : 27) * s, hy = cy - (cow ? 10 : 3) * s;
  oval(hx - 5 * s, hy - 7 * s, 4 * s, 4 * s, cow ? 'wood' : 'cloth', () => (cow ? 0.4 : 0.65));
  oval(hx, hy, 10.5 * s, (cow ? 9 : 10) * s, ramp, skin(hy, 9 * s));
  oval(hx + 8 * s, hy + 3 * s, (cow ? 6 : 4.5) * s, 5 * s, 'cloth', () => 0.8);
  a.px(hx + 9 * s, hy + 2 * s, 'coal', 0); a.px(hx + 9 * s, hy + 5 * s, 'coal', 0);
  for (const y of [0, 1]) a.px(hx + 2 * s, hy - 2 * s + y, 'coal', 0);
  if (cow && !young) for (const dx of [-2, 5]) for (let k = 0; k < 7; ++k) { a.px(hx + dx, hy - 9 - k, 'plaster', 0.95 - k * 0.04); a.px(hx + dx + 1, hy - 9 - k, 'plaster', 0.6); }
}

/** Prestíž: zástava s erbom, ktorá rastie a bohatne. */
function banner(a, frame) {
  const h = [62, 82, 100][frame], w = [24, 29, 34][frame], CX = 40;
  beam(a, CX - w - 4, 4, CX + w + 4, 9, 431, 0.1);
  if (frame) for (const x of [CX - w - 5, CX + w + 5]) a.shape(x - 4, 2, x + 4, 11, (px, py) => Math.hypot(px - x, py - 6.5) <= 4, 'brass', () => 0.7);
  a.shape(CX - w, 9, CX + w, 9 + h, (x, y) => Math.abs(x - CX) <= w && y >= 9 && y <= 9 + h - Math.abs(Math.abs(x - CX) - w * 0.5) * 0.7, 'roof', (x, y) => {
    const edge = w - Math.abs(x - CX);
    if (frame && edge > 2 && edge < 5 + frame) return ['brass', 0.68];
    return (x < CX ? 0.42 : 0.3) + Math.sin(x / 5) * 0.06 + (fbm(x / 7, y / 9, 432) - 0.5) * 0.14;
  });
  // Zlatá podkova, od 2. úrovne koruna
  const cy = 9 + h * 0.46;
  for (let y = -13; y <= 13; ++y) for (let x = -12; x <= 12; ++x) { const d = Math.hypot(x, y); if (d <= 12 && d >= 6.5 && !(y > 5 && Math.abs(x) < 6)) a.px(CX + x, cy + y, 'brass', 0.8 - (x + y) * 0.015); }
  if (frame) for (let x = -10; x <= 10; ++x) for (let y = 0; y < 8; ++y) if (y > 4 || (x + 10) % 5 < 5 - y * 0 - (4 - y)) a.px(CX + x, cy - 25 + y, 'brass', 0.92 - y * 0.04);
}

/** Lepšia nákova cez pôvodnú v dielni: mosadzou okutá, potom veľká s dvoma rohmi. */
function anvilUpgrade(a, frame) {
  const X = 104, top = frame ? 8 : 14, half = frame ? 54 : 52;
  a.shape(48, 60, 160, 117, (x, y) => { const u = (x - 101) / 46; return Math.abs(u) <= 1 && y >= 62 && y <= 98 + 14 * Math.sqrt(1 - u * u); }, frame ? 'stone' : 'wood', (x, y) => {
    const u = (x - 101) / 46, band = y - 14 * Math.sqrt(1 - u * u);
    if (Math.abs(band - 74) < 4 || Math.abs(band - 92) < 3) return ['brass', 0.68 - u * 0.25];
    return frame ? 0.55 - u * 0.2 + (fbm(x / 8, y / 7, 790) - 0.5) * 0.3 : grain(y, x * 2, 791) - u * 0.25;
  });
  a.shape(44, 40, 166, 76, (x, y) => y >= 42 && y <= 74 && Math.abs(x - X) <= (y < 50 ? 46 : y < 62 ? 46 - (y - 50) * 1.6 : 27 + (y - 62) * 1.5), 'steel', (x, y) => 0.4 - (x - X) / 170 + (y > 69 ? 0.18 : 0) + (noise(x / 5, y / 4, 792) - 0.5) * 0.12);
  const horn = (from, to, dir) => a.shape(Math.min(from, to) - 1, top, Math.max(from, to) + 1, 56, (x, y) => { const t = clamp(((x - from) * dir) / Math.abs(to - from)); return (x - from) * dir >= 0 && (to - x) * dir >= 0 && Math.abs(y - 31 + (1 - t) * 4) <= 17 * Math.sqrt(t); }, 'steel', (x, y) => 0.74 - (y - 31) * 0.026);
  horn(6, X - half + 6, 1);
  if (frame) horn(168, X + half - 6, -1);
  a.shape(X - half, top, X + half, 50, box(X - half, top, X + half, 49), 'steel', (x, y) => {
    if (y > 40 && y < 47) return ['brass', 0.72 - (x - X) / 300];
    return y < top + 4 ? 1 : 0.76 + (noise(x / 22, y / 1.5, 793) - 0.5) * 0.24 - (x - X) / 420;
  });
  a.shape(X + 32, top + 6, X + 41, top + 15, box(X + 33, top + 7, X + 40, top + 14), 'iron', () => 0.02, 0);
  if (frame) for (let y = -8; y <= 8; ++y) for (let x = -8; x <= 8; ++x) { const d = Math.hypot(x, y); if (d <= 8 && d >= 4.4 && !(y > 3 && Math.abs(x) < 4)) a.px(X - 4 + x, 25 + y, 'brass', 0.85 - (x + y) * 0.02); }
  for (const x of [X - half + 7, X + half - 7]) rivet(a, x, 44, 2);
}

/** Dizajn: polička so vzorkami nad oknom. */
function shelf(a, frame) {
  const steelPx = (x, y, v) => a.px(x, y, 'steel', v);
  beam(a, 0, 40, 61, 46, 441, 0.12);
  for (const x of [6, 50]) beam(a, x, 46, x + 4, 53, 442 + x, 0);
  for (let y = -10; y <= 10; ++y) for (let x = -10; x <= 10; ++x) { const d = Math.hypot(x, y); if (d <= 10 && d >= 5.5 && !(y > 4 && Math.abs(x) < 5)) steelPx(12 + x, 30 + y, 0.75 - (x + y) * 0.02); }
  if (frame > 0) { a.shape(24, 18, 40, 40, (x, y) => y >= 20 && y <= 39 && Math.abs(x - 32) <= 5 + (y > 28 ? 1.5 : 0) - (y < 24 ? 1 : 0), 'brass', (x, y) => 0.75 - (x - 32) * 0.05 - (y === 28 ? 0.25 : 0)); }
  if (frame > 1) {
    a.shape(42, 14, 61, 40, (x, y) => { const u = (x - 51.5) / 9; return Math.abs(u) <= 1 && y >= 16 && y <= 28 + 11 * Math.sqrt(1 - u * u); }, 'cloth', (x, y) => (Math.abs(x - 51.5) < 1.5 || Math.abs(y - 25) < 1.5 ? ['brass', 0.8] : 0.5 - (x - 51) * 0.02));
    for (let x = 6; x < 56; ++x) for (let w = 0; w < 3; ++w) steelPx(x, 6 + w, x > 42 ? 0.5 : 0.85 - w * 0.2);
    for (let y = 1; y < 14; ++y) for (let w = 0; w < 3; ++w) a.px(42 + w, y, 'brass', 0.7);
  }
}

/** Komfort: posteľ s hrubšou prikrývkou, kožušinou a baldachýnom. Kreslí sa cez posteľ v dielni. */
function bed(a, frame) {
  const W = 133, inBed = box(8, 30, 126, 172);
  if (frame > 1) { beam(a, 0, 0, W, 12, 451, 0.12); for (const x of [2, 63, 124]) a.shape(x, 0, x + 8, 10, (px, py) => Math.hypot(px - x - 4, py - 5) <= 4.5, 'brass', () => 0.75); }
  a.shape(8, 30, 126, 172, inBed, 'cloth', (x, y) => {
    if (y < 68) { const u = Math.abs(x - 67) < 2 ? 0.55 : 0.93; return x < 16 || x > 118 || y < 36 ? ['plaster', 0.66] : ['plaster', u + (noise(x / 11, y / 7, 452) - 0.5) * 0.18]; }
    if (frame && y < 92) return ['plaster', 0.86 + (noise(x / 2.4, y / 3, 453) - 0.5) * 0.4]; // kožušina
    if (y < 78) return ['plaster', 0.8];
    const ramp = frame > 1 ? 'roof' : frame ? 'water' : 'cloth', lx = (x - 8) % 30, ly = (y - 78) % 30, d = Math.abs(lx - 15) + Math.abs(ly - 15);
    if (d < 4 || (frame > 1 && Math.abs(d - 13) < 1.6)) return ['brass', 0.75];
    return [ramp, 0.5 + (d < 13 ? 0.12 : 0) + (fbm(x / 13, y / 11, 454) - 0.5) * 0.3 - (x - 67) / 460];
  });
  if (frame > 1) for (const x0 of [0, 116]) a.shape(x0, 10, x0 + 17, 150, (x, y) => box(x0, 11, x0 + 16, 140 + Math.sin(x / 2) * 5)(x, y), 'roof', (x) => 0.42 + Math.sin((x - x0) / 1.8) * 0.16);
}

/** Ikony stavu: deň, energia, peniaze, železo, drevo, zručnosť, meno, zámok, jedlo, voda, meď, mäso, klince, semená, mlieko, vajcia, železná a medená ruda, nastavenia, oceľ. */
function icon(a, frame) {
  const disc = (cx, cy, r, ramp, paint) => a.shape(cx - r, cy - r, cx + r, cy + r, (x, y) => Math.hypot(x - cx, y - cy) <= r + 0.2, ramp, paint, 0.05);
  const poly = (points, ramp, paint) => a.shape(0, 0, 23, 23, (x, y) => {
    let inside = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const [xi, yi] = points[i], [xj, yj] = points[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }, ramp, paint, 0.03);
  const lit = (x, y) => 0.75 - (x + y - 23) * 0.022;
  if (frame === 19) {
    // Oceľ: modrastý prút s leskom
    poly([[1, 20], [5, 10], [19, 10], [23, 20]], 'water', (x, y) => 0.72 - (x - 12) * 0.02 - (y - 14) * 0.01);
    poly([[4.5, 11], [7, 5], [17, 5], [19.5, 11]], 'water', () => 0.98);
    for (let k = -3; k <= 3; ++k) { a.px(18 + k, 5, 'plaster', 1); a.px(18, 5 + k, 'plaster', 1); }
  } else if (frame === 18) {
    a.shape(0, 0, 23, 23, (x, y) => { const d = Math.hypot(x - 11.5, y - 11.5), t = Math.atan2(y - 11.5, x - 11.5) * 8 / (2 * Math.PI); return d >= 3.6 && d <= (Math.abs(t - Math.round(t)) < 0.24 ? 11.6 : 8.4); }, 'brass', (x, y) => lit(x, y) + 0.12, 0.05);
  } else if (frame === 0) {
    for (let i = 0; i < 8; ++i) for (let k = 8; k < 11; ++k) for (const w of [0, 1]) a.px(11.5 + Math.cos((i * Math.PI) / 4) * k + w * 0.8, 11.5 + Math.sin((i * Math.PI) / 4) * k, 'fire', 0.75);
    disc(11.5, 11.5, 6, 'fire', (x, y) => 0.88 - (x + y - 23) * 0.02);
  } else if (frame === 1) {
    // Hodiny
    disc(11.5, 11.5, 10.5, 'brass', (x, y) => lit(x, y));
    disc(11.5, 11.5, 7.6, 'plaster', () => 0.95);
    for (let k = 0; k <= 5; ++k) for (const w of [0, 1]) a.px(11 + w, 11 - k, 'coal', 0.05);
    for (let k = 0; k <= 4; ++k) for (const w of [0, 1]) a.px(11 + k, 11 + w, 'coal', 0.05);
  }
  else if (frame === 2) disc(11.5, 11.5, 9, 'brass', (x, y) => { const d = Math.hypot(x - 11.5, y - 11.5); return d > 6 && d < 7.2 ? 0.35 : Math.abs(x - 11.5) < 1.6 || Math.abs(y - 11.5) < 1.6 ? (d < 5 ? 0.4 : lit(x, y)) : lit(x, y); });
  else if (frame === 3) {
    poly([[1, 20], [5, 10], [19, 10], [23, 20]], 'steel', (x, y) => 0.5 - (x - 12) * 0.02 - (y - 14) * 0.01);
    poly([[4.5, 11], [7, 5], [17, 5], [19.5, 11]], 'steel', () => 0.85);
  } else if (frame === 4) {
    for (const [y, x] of [[15, 1], [6, 3]]) {
      a.shape(x, y - 1, x + 17, y + 7, (px, py) => px >= x + 1 && px <= x + 17 && py >= y && py <= y + 7, 'wood', (px, py) => 0.55 - (py - y) * 0.05 + ((px + py * 3) % 7 < 1 ? -0.2 : 0));
      disc(x + 16, y + 3.5, 4, 'wood', (px, py) => (Math.hypot(px - x - 16, py - y - 3.5) % 2.2 < 1 ? 0.65 : 0.9));
    }
  } else if (frame === 5) {
    poly([[9, 9], [12, 7], [22, 20], [19, 23]], 'wood', (x) => 0.7 - (x - 12) * 0.02);
    poly([[1, 10], [10, 1], [16, 6], [7, 15]], 'steel', (x, y) => 0.8 - (x + y - 14) * 0.04);
  } else if (frame === 6) poly([[3, 2], [20.5, 2], [20.5, 12], [12, 23], [3, 12]], 'cloth', (x, y) => (Math.abs(x - 11.5) < 2 || Math.abs(y - 9) < 2 ? ['brass', 0.8 - y * 0.015] : 0.7 - (x - 11) * 0.02));
  else if (frame === 8) {
    disc(11.5, 13, 9, 'dirt', (x, y) => 0.95 - (x + y - 24) * 0.02 - ((x - y + 40) % 7 < 1.3 && y < 18 ? 0.35 : 0));
  } else if (frame === 9) poly([[11.5, 0], [19, 12], [19, 17], [15, 22], [8, 22], [4, 17], [4, 12]], 'water', (x, y) => (x < 9 && y > 11 && y < 18 ? 0.98 : 0.82 - y * 0.014));
  else if (frame === 10) {
    poly([[1, 20], [5, 10], [19, 10], [23, 20]], 'roof', (x, y) => 0.6 - (x - 12) * 0.02 - (y - 14) * 0.01);
    poly([[4.5, 11], [7, 5], [17, 5], [19.5, 11]], 'roof', () => 0.92);
  } else if (frame === 11) {
    poly([[13, 12], [16, 15], [21, 19], [22, 22], [19, 22], [10, 16]], 'plaster', () => 0.92);
    disc(9, 9, 8, 'roof', (x, y) => 0.62 - (x + y - 18) * 0.025 + (Math.hypot(x - 7, y - 7) < 2.5 ? 0.25 : 0));
  } else if (frame === 12) for (const x of [6, 16]) {
    a.shape(x - 5, 2, x + 5, 22, (px, py) => (py >= 2 && py <= 5 && Math.abs(px - x) <= 4) || (py > 5 && Math.abs(px - x) <= 2 * Math.min(1, (23 - py) / 7)), 'steel', (px) => 0.8 - (px - x) * 0.07, 0.1);
  } else if (frame === 13) for (const [x, y] of [[7, 7], [16, 9], [9, 17], [18, 18]]) a.shape(x - 4, y - 5, x + 4, y + 5, (px, py) => Math.hypot((px - x) / 3.4, (py - y) / 4.6) <= 1, 'brass', (px, py) => 0.72 - (px - x + py - y) * 0.05, 0.12);
  else if (frame === 14) {
    // Džbán mlieka
    a.shape(15, 6, 23, 18, (x, y) => { const d = Math.hypot(x - 17, y - 12); return d <= 5.5 && d > 3 && x >= 16; }, 'leather', () => 0.75, 0.05);
    a.shape(3, 3, 18, 23, (x, y) => y >= 3 && y <= 22 && Math.abs(x - 10.5) <= (y < 8 ? 4.5 : Math.min(4.5 + (y - 8) * 0.8, 7)), 'leather', (x, y) => (y < 6 ? ['plaster', 1] : 0.85 - (x - 10) * 0.035));
  } else if (frame === 15) for (const [x, y] of [[7, 9], [16, 8], [11, 16]]) a.shape(x - 6, y - 7, x + 6, y + 7, (px, py) => Math.hypot((px - x) / (py < y ? 4.4 : 5.2), (py - y) / 6.4) <= 1, 'plaster', (px, py) => 0.92 - (px - x + py - y) * 0.03, 0.15);
  else if (frame === 20) {
    // Pečená hus na tanieri
    a.shape(0, 15, 24, 23, (x, y) => Math.hypot((x - 11.5) / 11, (y - 18.5) / 3.8) <= 1, 'plaster', (x, y) => 0.95 - (y - 15) * 0.05);
    a.shape(3, 4, 19, 20, (x, y) => Math.hypot((x - 10.5) / 7.6, (y - 12.5) / 6.4) <= 1, 'brass', (x, y) => 0.62 - (x + y - 23) * 0.03 + (Math.hypot(x - 8, y - 9) < 2 ? 0.25 : 0));
    poly([[14, 11], [21, 4], [23, 6], [17, 15]], 'leather', (x, y) => 0.85 - (y - 8) * 0.03);
    a.shape(20, 1, 24, 7, (x, y) => Math.hypot(x - 21.5, y - 4) <= 2.2, 'plaster', () => 0.95, 0.1);
  } else if (frame === 21) {
    // Krígeľ piva
    a.shape(14, 7, 23, 20, (x, y) => { const d = Math.hypot(x - 16, y - 13.5); return d <= 6 && d > 3.4 && x >= 16; }, 'wood', () => 0.8, 0.05);
    a.shape(3, 6, 18, 23, (x, y) => y >= 7 && y <= 22 && Math.abs(x - 10) <= 6.5, 'brass', (x, y) => (y === 11 || y === 19 ? ['iron', 0.6] : 0.78 - (x - 10) * 0.04));
    for (const [x, y, q] of [[6, 5, 3.4], [11, 4, 3.8], [15, 6, 2.8]]) a.shape(x - 4, y - 4, x + 4, y + 4, (px, py) => Math.hypot(px - x, py - y) <= q, 'plaster', () => 0.98, null);
  } else if (frame === 22) {
    // Džbánok a pohár vína
    a.shape(1, 1, 12, 23, (x, y) => y >= 1 && y <= 22 && Math.abs(x - 6) <= (y < 8 ? 1.8 : Math.min(1.8 + (y - 8) * 0.9, 5)), 'grass', (x, y) => (y < 3 ? ['wood', 0.9] : y > 13 && y < 19 ? ['plaster', 0.9] : 0.6 - (x - 6) * 0.06));
    a.shape(12, 8, 24, 23, (x, y) => (y >= 9 && y <= 16 && Math.abs(x - 18) <= 4.6 - Math.max(y - 13, 0) * 0.9) || (y > 16 && y < 21 && Math.abs(x - 18) < 1) || (y >= 21 && y <= 22 && Math.abs(x - 18) <= 3.6), 'plaster', (x, y) => (y >= 11 && y <= 16 && Math.abs(x - 18) <= 3.8 ? ['roof', 0.4 - (x - 18) * 0.03] : 0.95));
  } else if (frame === 16 || frame === 17) {
    // Kus skaly so žilou kovu
    const metal = frame === 16 ? 'steel' : 'roof';
    poly([[2, 14], [5, 6], [12, 2], [19, 5], [22, 13], [19, 21], [9, 22]], 'cliff', (x, y) => 0.55 - (x + y - 24) * 0.02 + (x + y < 15 ? 0.15 : 0));
    for (const [x, y, r] of [[8, 9, 3], [15, 8, 2.4], [16, 16, 3.2], [9, 17, 2.2]]) a.shape(x - r, y - r, x + r, y + r, (px, py) => Math.hypot(px - x, py - y) <= r, metal, (px, py) => (px + py < x + y ? 0.95 : 0.7), null);
  } else {
    a.shape(5, 1, 19, 12, (x, y) => { const d = Math.hypot(x - 11.5, (y - 8) * 0.95); return d <= 6.5 && d > 3.2 && y < 11; }, 'steel', () => 0.7, 0.05);
    a.shape(3, 10, 20, 22, (x, y) => x >= 3 && x <= 20 && y >= 10 && y <= 22, 'brass', (x, y) => (Math.hypot(x - 11.5, y - 15) < 2 || (Math.abs(x - 11.5) < 1 && y > 15 && y < 19) ? ['coal', 0] : lit(x, y) - 0.1), 0.05);
  }
}

/** Pec na dvore: tri veľkosti, každá studená a zapálená. */
function furnace(a, frame) {
  const size = frame >> 1, lit = frame % 2 === 1;
  const W = 156, BASE = 134, CX = 66 + size * 4, half = [36, 44, 52][size], top = [58, 40, 24][size];
  a.shadow(CX + 10, BASE - 2, half * 1.6, 12, 0.5);
  const side = (y) => half * (0.62 + 0.38 * smooth(top, BASE, y));
  // Kamenná pec zúžená ku komínu
  a.shape(CX - half, top, CX + half, BASE, (x, y) => y >= top && y <= BASE - Math.abs(x - CX) * 0.06 && Math.abs(x - CX) <= side(y), 'stone', (x, y) => {
    const u = (x - CX) / side(y), c = cells(x, y, 17, 11, 460 + size, 0.7);
    if (c.edge < 0.12) return ['coal', 0.25];
    return ['cliff', 0.52 + (c.id - 0.5) * 0.22 - u * 0.2 - c.dy * 0.25];
  });
  a.shape(CX - half, top - 9, CX + half, top + 7, (x, y) => Math.abs(x - CX) <= side(top) + 5 && y >= top - 6 && y <= top + 6, 'dirt', (x, y) => 0.62 - (x - CX) / half * 0.2 - (y - top) * 0.03);
  a.shape(CX - half, top - 12, CX + half, top, (x, y) => Math.hypot((x - CX) / (side(top) - 2), (y - top + 6) / 4.5) <= 1, lit ? 'fire' : 'coal', (x) => (lit ? 0.85 - Math.abs(x - CX) / half * 0.5 : 0.2));
  if (size) for (const y of [top + 24, ...(size > 1 ? [top + 54] : [])]) for (let x = Math.ceil(CX - side(y)); x <= CX + side(y); ++x) for (let k = 0; k < 4; ++k) a.px(x, y + k, 'iron', 0.72 - k * 0.14 - (x - CX) / half * 0.15);
  // Ústie pece
  const mouth = (r, h) => (x, y) => Math.abs(x - CX) <= r && y <= BASE - 6 && (y >= BASE - h || Math.hypot(x - CX, y - BASE + h) <= r);
  a.shape(CX - 24, BASE - 50, CX + 24, BASE, mouth(19, 22), 'dirt', (x, y) => 0.6 - (x - CX) * 0.008 + (hash(x >> 3, y >> 2, 463) - 0.5) * 0.2);
  a.shape(CX - 16, BASE - 42, CX + 16, BASE, mouth(13, 20), lit ? 'fire' : 'coal', (x, y) => (lit ? 0.98 - Math.hypot(x - CX, y - BASE + 14) / 34 + (noise(x / 4, y / 4, 464) - 0.5) * 0.3 : 0.12 + noise(x / 4, y / 3, 464) * 0.25));
  if (lit) {
    for (let y = 0; y < a.h; ++y) for (let x = 0; x < W; ++x) if (mouth(12, 20)(x, y) || Math.hypot((x - CX) / (side(top) - 3), (y - top + 6) / 3.5) <= 1) a.glow[y * W + x] = 1;
    for (let i = 0; i < 9; ++i) { const h = 5 + hash(i, 1, 465) * 9, x0 = CX - 12 + i * 3; for (let k = 0; k < h; ++k) a.px(x0 + Math.sin(k / 3 + i) * 1.5, top - 7 - k, 'fire', 0.9 - k / h * 0.5, 1); }
  }
  // Mechy vpravo
  const bx = CX + half + 4, by = BASE - 16;
  for (let x = CX + 18; x < bx + 6; ++x) for (let k = 0; k < 4; ++k) a.px(x, by + k, 'iron', 0.65 - k * 0.12);
  a.shape(bx, by - 18, bx + 34, by + 18, (x, y) => x >= bx + 2 && x <= bx + 32 && Math.abs(y - by - 1) <= 3 + (x - bx) * 0.38, 'leather', (x, y) => ((x - bx) % 7 < 2 ? 0.3 : 0.62) - (y - by) * 0.012);
  for (const s of [-1, 1]) for (let x = bx; x < bx + 40; ++x) for (let k = 0; k < 3; ++k) a.px(x, by + s * (3 + (x - bx) * 0.38) + k, 'wood', 0.75 - k * 0.2);
}

/** Mechy v minihre: roztiahnuté, napoly a stlačené. */
function bellows(a, frame) {
  const CY = 60, open = [0.3, 0.2, 0.1][frame];
  a.shape(0, 40, 40, 80, (x, y) => x <= 34 && Math.abs(y - CY) <= 4 + x * 0.12, 'iron', (x, y) => 0.7 - (y - CY) * 0.05);
  const gap = (x) => 7 + (x - 30) * open;
  a.shape(28, 0, 170, 120, (x, y) => x >= 32 && x <= 142 && Math.abs(y - CY) <= gap(x), 'leather', (x, y) => ((x + Math.abs(y - CY) * 0.2) % 15 < 3 ? 0.28 : 0.66) - (y - CY) / 160 + (noise(x / 6, y / 5, 470) - 0.5) * 0.14);
  for (const s of [-1, 1]) a.shape(26, 0, 179, 119, (x, y) => { const d = y - CY - s * (gap(Math.min(x, 150)) + 3); return x >= 30 && x <= (x > 146 ? 176 : 146) && Math.abs(d) <= (x > 146 ? 3.4 : 5); }, 'wood', (x, y) => grain(x, y * 2, 471 + s) + 0.1 - s * 0.06);
  for (const s of [-1, 1]) for (const x of [44, 84, 124]) rivet(a, x, CY + s * (gap(x) + 3), 2);
}

/** Prítmie dielne, aby ozdoby zapadli do obrázka. */
const dim = (art) => Object.assign(art, { ambient: [0.86, 0.76, 0.74] });

export const sprites = {
  icons: () => sheet(24, 24, 23, icon),
  workpieces: () => sheet(256, 128, 8, (a, frame) => [horseshoe, sword, nailPieces, knife, axe, falchion, longsword, halberd][frame](a)),
  tools: () => sheet(64, 64, 6, tool),
  plot: () => sheet(128, 100, 8, plot),
  coop: () => sheet(188, 172, 4, coop),
  shed: () => sheet(228, 200, 4, shed),
  furnace: () => sheet(156, 138, 6, furnace),
  bellows: () => Object.assign(sheet(180, 120, 3, bellows), { ambient: [0.95, 0.85, 0.78] }),
  animals: () => sheet(96, 72, 9, animal),
  bucket: () => sheet(64, 80, 3, bucket),
  banner: () => dim(sheet(80, 112, 3, banner)),
  anvil: () => dim(sheet(172, 118, 2, anvilUpgrade)),
  shelf: () => dim(sheet(62, 56, 3, shelf)),
  bed: () => dim(sheet(134, 176, 3, bed)),
  workers: () => dim(sheet(32, 56, LOOKS, small)),
  people: () => Object.assign(sheet(88, 100, LOOKS, (a, frame) => bust(a, 44, 99, frame)), { ambient: [0.98, 0.9, 0.84] }),
  clients: () => Object.assign(sheet(88, 100, CLIENTS, client), { ambient: [0.98, 0.9, 0.84] }),
  client_window: () => dim(sheet(72, 78, CLIENTS, clientWindow)),
  hammer: () => sheet(64, 64, 1, hammer),
  mark: () => sheet(32, 32, 5, mark),
  ring: () => sheet(64, 64, 25, (a, frame) => circle(a, 29 - frame, 3, 'plaster', 1)),
  ring_target: () => sheet(64, 64, 1, (a) => circle(a, 13, 3, 'fire', 0.84)),
  gauge: () => sheet(272, 36, 1, gauge),
  gauge_pointer: () => sheet(16, 44, 1, pointer),
};
export { clamp, hash };
