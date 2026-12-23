// Plátno pre pixel art: materiály sú rady farieb od tmavej po svetlú, svetlo sa počíta nakoniec.
const hex = (list) => list.split(' ').map((c) => [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16)));

export const ramps = {
  stone: hex('1a1722 2b2733 433d49 5f565d 7f7473 a0948a c2b69f e0d6b9'),
  cliff: hex('23262b 383c3d 52564f 6f7265 8f907c b0ae93 cfcaa9 e8e2c0'),
  wood: hex('1c100e 341d16 50301f 6e452a 8e6039 ae804e cca46d e4c795'),
  steel: hex('12131c 232734 394152 556072 78869a a1afb9 cdd7d8 f4f8ee'),
  iron: hex('0f0f16 1c1e28 2e323d 454b57 636a74 878d92 b0b3ae'),
  brass: hex('2c160e 5a3215 8c5a1f ba842e dfb04a f6d983 fff3bf'),
  grass: hex('1a2a1c 293d20 3b5228 516a30 6d8439 8b9c45 aab458 c9c977'),
  leaf: hex('0c1c1a 122e24 1a452a 28602f 3f7d34 65a03c 93bf4c c4da70'),
  pine: hex('0b1a1f 102a2a 173d33 22543a 336d40 508748 78a558'),
  water: hex('0a1a2a 0e2638 143748 1b4a5a 27616e 3b7f86 6ba9a5 b5dccb'),
  dirt: hex('33231c 4d3626 6a4c31 88663f a58151 c09c67 d8ba86'),
  roof: hex('32121a 551b1e 7e2a20 a64026 c75c32 e08149 f2ac72'),
  plaster: hex('3b2f33 5b4b47 80705f a5957a c7b897 e3d8b6 f7f0d5'),
  coal: hex('0c0a10 16131b 231e28 342c37 4a3f4a 665862'),
  fire: hex('3a0d10 7a1a12 bb3512 ea6318 ff9a2c ffcf58 fff4b8'),
  leather: hex('21120f 3d2017 5e3320 80492b a2653a c08655'),
  cloth: hex('241a2b 40263a 63344a 8c4a58 b56a66 d8957e'),
};

export const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

export function hash(x, y, seed = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function noise(x, y, seed = 0) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = smooth(0, 1, x - ix), fy = smooth(0, 1, y - iy);
  return mix(mix(hash(ix, iy, seed), hash(ix + 1, iy, seed), fx), mix(hash(ix, iy + 1, seed), hash(ix + 1, iy + 1, seed), fx), fy);
}
export const fbm = (x, y, seed = 0) => noise(x, y, seed) * 0.55 + noise(x * 2.1, y * 2.1, seed + 1) * 0.3 + noise(x * 4.3, y * 4.3, seed + 2) * 0.15;
export function randoms(seed) {
  let i = 0;
  return (a = 0, b = 1) => a + (b - a) * hash(++i, seed, 99);
}

/** Nepravidelné kamene: najbližší stred, vzdialenosť k okraju a smer od stredu. */
export function cells(x, y, sx, sy, seed, jitter = 0.8) {
  const cx = Math.floor(x / sx), cy = Math.floor(y / sy);
  let d1 = 1e9, d2 = 1e9, id = 0, dx = 0, dy = 0;
  for (let j = -1; j <= 1; ++j) for (let i = -1; i <= 1; ++i) {
    const gx = cx + i, gy = cy + j;
    const px = (gx + 0.5 + (hash(gx, gy, seed) - 0.5) * jitter) * sx;
    const py = (gy + 0.5 + (hash(gx, gy, seed + 7) - 0.5) * jitter) * sy;
    const ux = (x - px) / sx, uy = (y - py) / sy;
    const d = Math.hypot(ux, uy);
    if (d < d1) { d2 = d1; d1 = d; id = hash(gx, gy, seed + 13); dx = ux; dy = uy; } else if (d < d2) d2 = d;
  }
  return { edge: d2 - d1, id, dx, dy };
}

export class Art {
  constructor(width, height) {
    this.w = width;
    this.h = height;
    this.rgb = new Float32Array(width * height * 3);
    this.alpha = new Uint8Array(width * height);
    this.glow = new Uint8Array(width * height); // svieti samo, svetlo naň neplatí
    this.shade = new Float32Array(width * height).fill(1);
    this.lights = [];
    this.ambient = [1, 1, 1];
  }

  /** v je jas 0 až 1, zaokrúhli sa na farbu z radu. */
  px(x, y, ramp, v, glow = 0) {
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const colors = ramps[ramp];
    const c = colors[Math.round(clamp(v) * (colors.length - 1))];
    const i = y * this.w + x;
    this.rgb[i * 3] = c[0]; this.rgb[i * 3 + 1] = c[1]; this.rgb[i * 3 + 2] = c[2];
    this.alpha[i] = 255;
    this.glow[i] = glow;
    this.shade[i] = 1;
  }

  /** Vyplní tvar; paint vráti jas alebo [rad, jas]. Okraj dostane tmavú linku. */
  shape(x0, y0, x1, y1, inside, ramp, paint, outline = 0.08) {
    x0 = Math.floor(x0); y0 = Math.floor(y0); x1 = Math.ceil(x1); y1 = Math.ceil(y1);
    for (let y = y0; y <= y1; ++y) for (let x = x0; x <= x1; ++x) {
      if (!inside(x, y)) continue;
      const border = outline !== null && (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1));
      const value = paint(x, y);
      const [r, v] = Array.isArray(value) ? value : [ramp, value];
      this.px(x, y, r, border ? outline : v);
    }
  }

  /** Mäkký tieň v troch stupňoch. */
  shadow(cx, cy, rx, ry, strength = 0.5) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; ++y) for (let x = Math.floor(cx - rx); x <= cx + rx; ++x) {
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) continue;
      const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
      if (d < 1) this.shade[y * this.w + x] *= 1 - strength * (d < 0.6 ? 1 : d < 0.82 ? 0.65 : 0.3);
    }
  }

  light(x, y, r, color, amount) { this.lights.push({ x, y, r, color, amount }); }

  render() {
    const out = new Uint8Array(this.w * this.h * 4);
    for (let y = 0; y < this.h; ++y) for (let x = 0; x < this.w; ++x) {
      const i = y * this.w + x;
      if (!this.alpha[i]) continue;
      const level = this.ambient.map((v) => v * this.shade[i]);
      if (!this.glow[i]) for (const { x: lx, y: ly, r, color, amount } of this.lights) {
        const d = Math.hypot(x - lx, (y - ly) * 1.15) / r;
        if (d >= 1) continue;
        // Svetlo ubúda v zreteľných stupňoch s jemne rozbitým okrajom.
        const steps = 9;
        const t = Math.round((1 - d) ** 1.4 * steps + (hash(x >> 1, y >> 1, 5) - 0.5) * 0.35) / steps;
        for (let c = 0; c < 3; ++c) level[c] += color[c] * amount * t * mix(0.55, 1, this.shade[i]);
      }
      for (let c = 0; c < 3; ++c) out[i * 4 + c] = clamp(this.rgb[i * 3 + c] * (this.glow[i] ? 1 : level[c]), 0, 255);
      out[i * 4 + 3] = 255;
    }
    return out;
  }
}
