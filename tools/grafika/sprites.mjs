// Pohyblivé obrázky, snímky pod sebou. Rozmery číta hra z grafika.json.
import { Art, clamp, fbm, noise, smooth } from './art.mjs';
import { grain, hash } from './parts.mjs';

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

/** Ikony stavu: deň, energia, peniaze, železo, drevo, zručnosť, meno, zámok. */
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
  if (frame === 0) {
    for (let i = 0; i < 8; ++i) for (let k = 8; k < 11; ++k) for (const w of [0, 1]) a.px(11.5 + Math.cos((i * Math.PI) / 4) * k + w * 0.8, 11.5 + Math.sin((i * Math.PI) / 4) * k, 'fire', 0.75);
    disc(11.5, 11.5, 6, 'fire', (x, y) => 0.88 - (x + y - 23) * 0.02);
  } else if (frame === 1) poly([[13, 1], [4, 13], [10, 13.5], [8, 23], [20, 9.5], [13.5, 9], [17, 1]], 'fire', (x, y) => 0.95 - y * 0.016);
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
  else {
    a.shape(5, 1, 19, 12, (x, y) => { const d = Math.hypot(x - 11.5, (y - 8) * 0.95); return d <= 6.5 && d > 3.2 && y < 11; }, 'steel', () => 0.7, 0.05);
    a.shape(3, 10, 20, 22, (x, y) => x >= 3 && x <= 20 && y >= 10 && y <= 22, 'brass', (x, y) => (Math.hypot(x - 11.5, y - 15) < 2 || (Math.abs(x - 11.5) < 1 && y > 15 && y < 19) ? ['coal', 0] : lit(x, y) - 0.1), 0.05);
  }
}

export const sprites = {
  icons: () => sheet(24, 24, 8, icon),
  workpieces: () => sheet(256, 128, 2, (a, frame) => (frame ? sword(a) : horseshoe(a))),
  hammer: () => sheet(64, 64, 1, hammer),
  mark: () => sheet(32, 32, 4, mark),
  ring: () => sheet(64, 64, 25, (a, frame) => circle(a, 29 - frame, 3, 'plaster', 1)),
  ring_target: () => sheet(64, 64, 1, (a) => circle(a, 13, 3, 'fire', 0.84)),
  gauge: () => sheet(272, 36, 1, gauge),
  gauge_pointer: () => sheet(16, 44, 1, pointer),
};
export { clamp, hash };
