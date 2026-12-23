// Spoločné časti obrázkov.
import { cells, clamp, fbm, hash, mix, noise, randoms, smooth } from './art.mjs';

/** Múr z tesaných kameňov v radoch. */
export function wall(a, x0, y0, x1, y1, seed = 1, base = 0.42, rowHeight = 26) {
  for (let y = y0; y < y1; ++y) for (let x = x0; x < x1; ++x) {
    const wobble = Math.round((noise(x / 19, y / 13, seed) - 0.5) * 3);
    const row = Math.floor((y + wobble) / rowHeight);
    const ly = (y + wobble) - row * rowHeight;
    const width = 44;
    const shift = hash(row, 3, seed) * width;
    let col = Math.floor((x + shift) / width);
    let left = col * width + (hash(col, row, seed) - 0.5) * 16;
    let right = (col + 1) * width + (hash(col + 1, row, seed) - 0.5) * 16;
    if (x + shift < left) { right = left; --col; left = col * width + (hash(col, row, seed) - 0.5) * 16; }
    else if (x + shift >= right) { left = right; ++col; right = (col + 1) * width + (hash(col + 1, row, seed) - 0.5) * 16; }
    const lx = x + shift - left, rx = right - (x + shift), by = rowHeight - ly;
    const corner = Math.min(lx, rx) + Math.min(ly, by) < 4;
    if (lx < 2 || ly < 2 || corner) { a.px(x, y, 'stone', 0.07 + noise(x / 5, y / 5, seed) * 0.1); continue; }
    let v = base + (hash(col, row, seed + 5) - 0.5) * 0.2 + (fbm(x / 9, y / 7, seed + 3) - 0.5) * 0.24;
    if (ly < 4) v += 0.16; else if (lx < 4) v += 0.08;
    if (by < 3) v -= 0.17; else if (rx < 3) v -= 0.12;
    if (hash(x >> 1, y >> 1, seed + 8) > 0.975) v -= 0.15;
    a.px(x, y, 'stone', v);
  }
}

/** Dlažba z plochých kameňov, pri pohľade zhora. */
export function floor(a, x0, y0, x1, y1, seed = 2, base = 0.36) {
  for (let y = y0; y < y1; ++y) for (let x = x0; x < x1; ++x) {
    const c = cells(x + noise(x / 7, y / 7, seed) * 4, y + noise(x / 6, y / 6, seed + 1) * 3, 38, 25, seed, 0.75);
    if (c.edge < 0.09) { a.px(x, y, c.edge < 0.05 ? 'coal' : 'dirt', 0.2 + noise(x / 3, y / 3, seed) * 0.12); continue; }
    let v = base + (c.id - 0.5) * 0.2 + (fbm(x / 8, y / 6, seed + 4) - 0.5) * 0.22;
    if (c.edge < 0.2) v += (-c.dx - c.dy * 1.3) * 0.32;
    a.px(x, y, 'stone', v);
  }
  // Drobná slama a triesky
  const r = randoms(seed + 40);
  for (let i = 0; i < ((x1 - x0) * (y1 - y0)) / 900; ++i) {
    const x = r(x0, x1), y = r(y0, y1), dx = r() < 0.5 ? 1 : -1;
    for (let k = 0; k < r(2, 6); ++k) a.px(x + k * dx, y + k * 0.4, 'dirt', 0.75);
  }
}

/** Jas dreva; along je smer vlákien. */
export function grain(along, across, seed) {
  const bend = across + noise(along / 28, across / 9, seed) * 6;
  let v = 0.46 + (noise(along / 34, bend / 1.7, seed + 1) - 0.5) * 0.42 + (noise(along / 8, across / 1.2, seed + 2) - 0.5) * 0.14;
  const knot = cells(along, across, 70, 24, seed + 3, 0.9);
  const d = Math.hypot(knot.dx * 3.4, knot.dy * 2.2);
  if (knot.id > 0.72 && d < 0.6) v -= (0.6 - d) * 0.6;
  return v;
}

/** Trám alebo doska so skosenými hranami. */
export function beam(a, x0, y0, x1, y1, seed, base = 0) {
  const horizontal = x1 - x0 > y1 - y0;
  a.shape(x0, y0, x1, y1, (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1, 'wood', (x, y) => {
    let v = base + (horizontal ? grain(x, y, seed) : grain(y, x, seed));
    if (y - y0 < 3) v += 0.2; else if (x - x0 < 3) v += 0.1;
    if (y1 - y < 3) v -= 0.2; else if (x1 - x < 3) v -= 0.15;
    return v;
  });
}

export function rivet(a, x, y, r = 2) {
  a.shape(x - r, y - r, x + r, y + r, (px, py) => Math.hypot(px - x, py - y) <= r + 0.3, 'iron', (px, py) => 0.55 - (px - x + py - y) * 0.16, 0.05);
}

/** Zavesené náradie na stene. */
export function toolRack(a, x0, x1, y, seed) {
  beam(a, x0, y, x1, y + 8, seed);
  const r = randoms(seed);
  let kind = 0;
  for (let x = x0 + 12; x < x1 - 8; x += 24, ++kind) {
    const length = r(34, 48) | 0;
    a.shadow(x + 5, y + 10 + length / 2, 8, length / 2 + 6, 0.35);
    if (kind % 3 === 1) {
      for (const s of [-1, 1]) for (let k = 0; k < length; ++k) {
        const bend = Math.sin((k / length) * Math.PI * 1.5) * 4 * s;
        a.px(x + bend, y + 8 + k, 'iron', 0.65); a.px(x + bend + 1, y + 8 + k, 'iron', 0.2);
      }
    } else {
      for (let k = 0; k < length; ++k) for (let w = -1; w <= 1; ++w) a.px(x + w, y + 8 + k, 'wood', 0.55 - w * 0.18);
      const hw = kind % 3 ? 5 : 9, hy = y + 8 + length;
      a.shape(x - hw, hy, x + hw, hy + 11, (px, py) => Math.abs(px - x) <= hw && py >= hy && py <= hy + 11, 'steel',
        (px, py) => 0.55 - (px - x) * 0.03 - (py - hy) * 0.03);
    }
    rivet(a, x, y + 4, 1);
  }
}

/** Koruna stromu z menších chumáčov lístia. */
export function tree(a, cx, cy, size, seed, ramp = 'leaf', fruit = null) {
  a.shadow(cx + size * 0.25, cy + size * 0.12, size * 1.15, size * 0.45, 0.5);
  const trunk = size * 0.16;
  a.shape(cx - trunk * 2.4, cy - size * 0.9, cx + trunk * 2.4, cy + 4, (x, y) => {
    const flare = trunk * (1 + smooth(cy - size * 0.22, cy + 3, y) * 0.9);
    return Math.abs(x - cx - Math.sin(y / 9 + seed) * 1.2) <= flare && y <= cy + 3 - Math.abs(x - cx) * 0.15;
  }, 'wood', (x, y) => grain(y, x * 2, seed) - 0.08 - ((x - cx) / trunk) * 0.17);

  const r = randoms(seed);
  const top = cy - size * 1.35;
  const blobs = [];
  for (let i = 0; i < 17; ++i) {
    const angle = r(0, Math.PI * 2), d = Math.sqrt(r()) * size * 0.72;
    blobs.push({ x: cx + Math.cos(angle) * d, y: top + Math.sin(angle) * d * 0.86, r: size * r(0.3, 0.44) });
  }
  blobs.sort((p, q) => p.y - q.y).reverse();
  const inside = (x, y) => blobs.some((b) => Math.hypot(x - b.x, y - b.y) < b.r + (noise(x / 2.2, y / 2.2, seed) - 0.5) * 5);
  a.shape(cx - size * 1.3, top - size * 1.3, cx + size * 1.3, top + size * 1.3, inside, ramp, () => 0.12, 0.02);
  for (const b of blobs) {
    const count = b.r * b.r * 0.34;
    for (let i = 0; i < count; ++i) {
      const angle = r(0, Math.PI * 2), d = Math.sqrt(r());
      const x = b.x + Math.cos(angle) * d * b.r, y = b.y + Math.sin(angle) * d * b.r;
      const local = (-Math.cos(angle) * 0.55 - Math.sin(angle)) * d;
      const whole = clamp(1 - (y - (top - size)) / (size * 2.1)) - (x - cx) / size * 0.12;
      const v = 0.17 + whole * 0.5 + local * 0.2 + r(-0.07, 0.09);
      // Lístok: svetlý vrch, tmavší spodok
      a.px(x, y, ramp, v + 0.1); a.px(x + 1, y, ramp, v + 0.05); a.px(x - 1, y + 1, ramp, v); a.px(x, y + 1, ramp, v - 0.03); a.px(x + 1, y + 2, ramp, v - 0.17);
    }
  }
  if (fruit) for (let i = 0; i < 9; ++i) {
    const angle = r(0, 6.3), d = Math.sqrt(r()) * size * 0.8, x = cx + Math.cos(angle) * d, y = top + Math.sin(angle) * d;
    a.px(x, y, fruit, 0.75); a.px(x + 1, y, fruit, 0.55); a.px(x, y + 1, fruit, 0.5); a.px(x + 1, y + 1, fruit, 0.35);
  }
}

export function bush(a, cx, cy, size, seed, ramp = 'leaf') {
  a.shadow(cx + 3, cy, size * 1.3, size * 0.5, 0.45);
  const r = randoms(seed);
  a.shape(cx - size * 1.3, cy - size * 1.3, cx + size * 1.3, cy + 3, (x, y) => Math.hypot((x - cx) / 1.15, (y - cy + size * 0.5) * 1.25) < size * 0.85 + (noise(x / 2, y / 2, seed) - 0.5) * 6, ramp, () => 0.12, 0.02);
  for (let i = 0; i < size * size * 0.8; ++i) {
    const angle = r(0, 6.3), d = Math.sqrt(r()) * size * 0.86, x = cx + Math.cos(angle) * d * 1.1, y = cy - size * 0.5 + Math.sin(angle) * d * 0.8;
    const v = 0.35 - (Math.sin(angle) * d) / size * 0.38 - (Math.cos(angle) * d) / size * 0.14 + r(-0.08, 0.1);
    a.px(x, y, ramp, v + 0.1); a.px(x + 1, y, ramp, v); a.px(x, y + 1, ramp, v - 0.06);
  }
}

export function barrel(a, cx, cy, rx, h, seed, content = null) {
  const ry = rx * 0.42;
  a.shadow(cx + rx * 0.3, cy, rx * 1.5, ry * 1.6, 0.5);
  const half = (y) => rx * (1 + 0.12 * Math.sin(clamp((y - (cy - h)) / h) * Math.PI));
  a.shape(cx - rx * 1.2, cy - h, cx + rx * 1.2, cy + ry, (x, y) => {
    const u = (x - cx) / half(y);
    return Math.abs(u) <= 1 && y >= cy - h && y <= cy + ry * Math.sqrt(1 - u * u);
  }, 'wood', (x, y) => {
    const u = (x - cx) / half(y), stave = Math.floor((Math.asin(clamp(u, -1, 1)) / Math.PI + 0.5) * 9);
    const sag = ry * Math.sqrt(1 - u * u), t = (y - sag - (cy - h)) / h;
    if (Math.abs(t - 0.2) < 0.055 || Math.abs(t - 0.78) < 0.055) return ['iron', 0.55 - u * 0.35];
    return grain(y, stave * 31 + x * 0.6, seed) - u * 0.28 - 0.02 + (hash(stave, 1, seed) - 0.5) * 0.12;
  });
  a.shape(cx - rx, cy - h - ry, cx + rx, cy - h + ry, (x, y) => Math.hypot((x - cx) / rx, (y - cy + h) / ry) <= 1, 'wood', (x, y) => {
    const d = Math.hypot((x - cx) / rx, (y - cy + h) / ry);
    if (d > 0.8) return 0.72;
    return content ? [content, 0.4 + noise(x / 3, y / 2, seed) * 0.35] : grain(x, y * 3, seed) - 0.05;
  });
}
export { cells, clamp, fbm, hash, mix, noise, randoms, smooth };
