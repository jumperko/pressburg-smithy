// Baňa a les pri minihre (480 × 480, úder v bode 220, 256), studňa a dvor na výšku (480 × 640).
import { Art } from './art.mjs';
import { barrel, beam, bush, cells, clamp, fbm, grain, hash, noise, randoms, rivet, tree } from './parts.mjs';
import { WARM, box, fence, meadow, person, rocks } from './places.mjs';

export function mine() {
  const a = new Art(480, 480);
  const all = () => true;
  rocks(a, -20, -20, 500, 500, all, 900, 64);
  // Tmavšia chodba po stranách
  for (let y = 0; y < 480; ++y) for (let x = 0; x < 480; ++x) {
    const d = Math.hypot((x - 225) / 215, (y - 250) / 235) + (noise(x / 26, y / 26, 901) - 0.5) * 0.2;
    if (d > 0.8) a.shade[y * 480 + x] *= Math.max(0.35, 1.5 - d * 0.75);
  }
  // Žila s rudou, medenou aj železnou
  const r = randoms(902);
  for (let i = 0; i < 46; ++i) {
    const t = r(-1, 1), cx = 222 + t * 96 + r(-14, 14), cy = 256 - t * 40 + r(-26, 26), size = r(4, 11) * (1.15 - Math.abs(t) * 0.5), copper = r() > 0.55;
    a.shape(cx - size, cy - size, cx + size, cy + size, (x, y) => Math.abs(x - cx) * 0.9 + Math.abs(y - cy) + (noise(x / 3, y / 3, 903 + i) - 0.5) * 5 < size, copper ? 'brass' : 'steel',
      (x, y) => 0.62 - (x - cx + (y - cy) * 1.4) / size * 0.24 + (hash(x >> 1, y >> 1, 904) > 0.9 ? 0.25 : 0), 0.06);
  }
  // Zem s kamením
  for (let y = 404; y < 480; ++y) for (let x = 0; x < 480; ++x) if (y > 414 + (noise(x / 22, 1, 905) - 0.5) * 20) {
    const c = cells(x, y, 26, 15, 906, 0.9);
    a.px(x, y, c.edge < 0.1 ? 'coal' : 'cliff', c.edge < 0.1 ? 0.25 : 0.4 + (c.id - 0.5) * 0.24 - c.dy * 0.3);
  }
  // Výdreva
  for (const x of [34, 414]) { a.shadow(x + 24, 260, 40, 230, 0.4); beam(a, x, 60, x + 30, 440, 907 + x, 0.04); }
  beam(a, 0, 32, 479, 66, 908, 0.06);
  for (const x of [49, 429]) for (const y of [42, 56]) rivet(a, x, y, 3);
  // Lampáš na tráme
  for (let y = 66; y < 92; ++y) a.px(352, y, 'iron', 0.6);
  a.shape(336, 90, 368, 134, (x, y) => box(338, 92, 366, 132)(x, y), 'iron', (x, y) => (x > 342 && x < 362 && y > 99 && y < 126 ? ['fire', 0.98 - Math.hypot(x - 352, y - 114) / 30] : 0.5));
  for (let y = 100; y < 126; ++y) for (let x = 343; x < 362; ++x) a.glow[y * 480 + x] = 1;
  // Koľajnice a vozík
  for (let x = 250; x < 480; x += 26) beam(a, x, 452, x + 14, 462, 909 + x, -0.1);
  for (const y of [450, 460]) for (let x = 246; x < 480; ++x) { a.px(x, y, 'steel', 0.75); a.px(x, y + 1, 'steel', 0.45); a.px(x, y + 2, 'steel', 0.1); }
  a.shape(320, 372, 420, 446, (x, y) => y >= 384 && y <= 438 && x >= 322 + (y - 384) * 0.25 && x <= 416 - (y - 384) * 0.25, 'wood', (x, y) => (Math.abs(y - 392) < 4 || Math.abs(y - 428) < 4 ? ['iron', 0.55] : grain(x, y, 910)));
  for (let i = 0; i < 34; ++i) { const x = 330 + hash(i, 1, 911) * 78, y = 384 - hash(i, 2, 911) * 16 * (1 - Math.abs(x - 369) / 50); a.shape(x - 5, y - 4, x + 5, y + 4, (u, v) => Math.hypot(u - x, (v - y) * 1.2) < 5, i % 3 ? 'cliff' : 'brass', (u, v) => 0.62 - (v - y) * 0.06, 0.1); }
  for (const x of [346, 394]) a.shape(x - 11, 432, x + 11, 454, (u, v) => Math.hypot(u - x, v - 443) <= 10, 'iron', (u, v) => (Math.hypot(u - x, v - 443) < 3 ? 0.9 : 0.5 - (v - 443) * 0.02));
  a.ambient = [0.6, 0.6, 0.72];
  a.light(352, 114, 330, WARM, 1.05); a.light(222, 256, 190, [1, 0.85, 0.65], 0.4);
  return a;
}

export function forest() {
  const a = new Art(480, 480);
  // Hustý les v pozadí
  for (let y = 0; y < 300; ++y) for (let x = 0; x < 480; ++x) a.px(x, y, 'pine', 0.24 + (fbm(x / 26, y / 20, 920) - 0.5) * 0.5 + (y > 230 ? 0.06 : 0));
  const r = randoms(921);
  for (let i = 0; i < 13; ++i) { const x = i * 40 - 6 + r(-9, 9), w = r(8, 15); for (let y = 0; y < 296; ++y) for (let k = 0; k < w; ++k) a.px(x + k, y, 'wood', 0.27 - k / w * 0.16 + (noise(k / 2, y / 11, 922 + i) - 0.5) * 0.2); }
  meadow(a, 282, 480, () => false, 923);
  for (let y = 282; y < 300; ++y) for (let x = 0; x < 480; ++x) a.shade[y * 480 + x] *= 0.6;
  tree(a, 398, 330, 62, 924); tree(a, 470, 372, 52, 925, 'pine'); tree(a, 322, 306, 44, 926, 'pine'); tree(a, 14, 330, 50, 927);
  bush(a, 300, 338, 22, 928); bush(a, 440, 420, 26, 929);
  // Strom, ktorý sa stína: zásek je na pravej strane kmeňa
  a.shadow(180, 398, 150, 34, 0.55);
  const left = (y) => 88 - Math.max(0, y - 340) ** 1.35 * 0.35 + Math.sin(y / 46) * 4;
  const right = (y) => 232 + Math.max(0, y - 340) ** 1.35 * 0.4 + Math.sin(y / 38 + 1) * 4;
  const notch = (x, y) => x > 184 + Math.abs(y - 256) * 1.7;
  a.shape(20, -4, 330, 404, (x, y) => x >= left(y) && x <= right(y) && y <= 396 - Math.abs(Math.sin(x / 17)) * 12 && !(notch(x, y) && x > right(y) - 6), 'wood', (x, y) => {
    const u = (x - left(y)) / (right(y) - left(y));
    if (notch(x, y)) return y < 256 ? 0.72 + (grain(x, y, 930) - 0.46) * 0.5 : 0.98 - (y - 256) * 0.008 + (grain(x, y, 931) - 0.46) * 0.4;
    const bark = noise(x / 5 + noise(x / 12, y / 30, 932) * 3, y / 24, 933);
    return 0.44 + Math.sin(u * Math.PI) * 0.12 - u * 0.2 + (bark < 0.34 ? -0.25 : bark > 0.68 ? 0.12 : 0) + (noise(x / 3, y / 5, 934) - 0.5) * 0.14;
  }, 0.03);
  for (let i = 0; i < 120; ++i) { const x = 110 + r(0, 60) - r(0, 30), y = 300 + r(0, 90), n = r(2, 6); if (noise(x / 14, y / 14, 935) > 0.55) for (let k = 0; k < n; ++k) a.px(x + k, y, 'leaf', 0.6 + r(-0.15, 0.2)); }
  // Triesky a naštiepané polená
  for (let i = 0; i < 70; ++i) { const x = 216 + r(0, 96), y = 386 + r(-6, 34); for (let k = 0; k < r(3, 8); ++k) { a.px(x + k, y - k * 0.4, 'wood', 0.95); a.px(x + k, y - k * 0.4 + 1, 'wood', 0.6); } }
  a.shadow(376, 452, 90, 16, 0.5);
  for (const [cx, cy] of [[330, 436], [370, 436], [410, 436], [350, 404], [390, 404]]) a.shape(cx - 20, cy - 18, cx + 20, cy + 18, (x, y) => Math.hypot(x - cx, (y - cy) * 1.1) <= 18, 'wood', (x, y) => { const d = Math.hypot(x - cx, (y - cy) * 1.1); return d > 14.5 ? 0.34 : 0.88 - (d % 4 < 1.2 ? 0.2 : 0) - (y - cy) * 0.004; });
  a.ambient = [0.94, 0.98, 0.88];
  a.light(250, 210, 260, [1, 0.95, 0.6], 0.28);
  return a;
}

export function well() {
  const a = new Art(480, 640);
  const yard = (x, y) => Math.hypot((x - 240) / 196, (y - 440) / 92) < 1 + (noise(x / 13, y / 13, 940) - 0.5) * 0.35 || (y > 470 && Math.abs(x - 240 - Math.sin(y / 40) * 16) < 44 + (noise(x / 8, y / 8, 941) - 0.5) * 14);
  meadow(a, 0, 640, yard, 942);
  for (const [x, y, s, k, f] of [[40, 110, 50, 'leaf', null], [130, 70, 46, 'pine', null], [226, 84, 52, 'leaf', 'roof'], [330, 74, 48, 'pine', null], [436, 116, 54, 'leaf', null], [30, 250, 46, 'pine', null], [452, 260, 46, 'leaf', 'roof']]) tree(a, x, y, s, 943 + x, k, f);
  a.shadow(252, 474, 150, 42, 0.55);
  // Obruba
  const CX = 240, TOP = 356, RX = 116, RY = 40;
  a.shape(CX - RX, TOP, CX + RX, 500, (x, y) => { const u = (x - CX) / RX; return Math.abs(u) <= 1 && y >= TOP && y <= 440 + RY * Math.sqrt(1 - u * u); }, 'stone', (x, y) => {
    const u = clamp((x - CX) / RX, -1, 1), v = y - RY * Math.sqrt(1 - u * u), row = Math.floor(v / 22), angle = Math.asin(u) * 5.4 + (row % 2) * 0.5, fx = angle - Math.floor(angle), fy = v / 22 - row;
    if (fx < 0.05 || fy < 0.1) return 0.08;
    return 0.6 + (hash(Math.floor(angle), row, 950) - 0.5) * 0.22 - u * 0.22 + (fy < 0.22 ? 0.16 : fy > 0.85 ? -0.14 : 0) + (fbm(x / 8, y / 6, 951) - 0.5) * 0.24;
  });
  a.shape(CX - RX - 6, TOP - RY - 6, CX + RX + 6, TOP + RY + 6, (x, y) => Math.hypot((x - CX) / (RX + 5), (y - TOP) / (RY + 4)) <= 1, 'stone', (x, y) => {
    if (Math.hypot((x - CX) / (RX - 20), (y - TOP) / (RY - 11)) < 1) return y < TOP - 6 ? ['stone', 0.2 + (noise(x / 9, y / 5, 952) - 0.5) * 0.15] : ['water', 0.42 + (noise(x / 14, y / 2.6, 953) > 0.66 ? 0.3 : 0)];
    const angle = Math.atan2((y - TOP) / RY, (x - CX) / RX) * 3.2, part = angle - Math.floor(angle);
    return part < 0.06 ? 0.1 : 0.82 + (hash(Math.floor(angle), 2, 954) - 0.5) * 0.18 + (noise(x / 5, y / 4, 955) - 0.5) * 0.16;
  });
  // Stĺpy, rumpál a strieška
  for (const x of [122, 342]) beam(a, x, 190, x + 17, 372, 956 + x, 0.02);
  a.shape(112, 236, 372, 262, (x, y) => x >= 114 && x <= 364 && Math.abs(y - 249) <= (x > 190 && x < 290 ? 12 : 6), 'wood', (x, y) => (x > 192 && x < 288 ? ['plaster', 0.62 - (y - 249) * 0.03 - (Math.floor(x + (y - 249) * 0.3) % 6 < 2 ? 0.3 : 0)] : grain(x, y, 957) - (y - 249) * 0.03));
  for (let k = 0; k < 34; ++k) for (let w = 0; w < 6; ++w) a.px(366 + w, 249 + k, 'iron', 0.8 - w * 0.12);
  for (let k = 0; k < 22; ++k) for (let w = 0; w < 6; ++w) a.px(366 + k, 280 + w, 'wood', 0.8 - w * 0.12);
  for (let y = 261; y < 322; ++y) for (let w = 0; w < 4; ++w) a.px(238 + w + (y % 6 < 3 ? 0 : 1), y, 'plaster', 0.8 - w * 0.15);
  a.shape(208, 316, 274, 372, (x, y) => y >= 324 && y <= 368 && Math.abs(x - 241) <= 27 - (y - 324) * 0.16, 'wood', (x, y) => (Math.abs(y - 334) < 4 || Math.abs(y - 358) < 4 ? ['iron', 0.72 - (x - 241) * 0.012] : grain(y, x * 1.7, 958) - (x - 241) * 0.007 - ((x - 214) % 9 < 1 ? 0.2 : 0)));
  a.shape(212, 318, 270, 332, (x, y) => Math.hypot((x - 241) / 27, (y - 325) / 6) <= 1, 'water', (x, y) => 0.6 + (noise(x / 6, y / 2, 959) - 0.5) * 0.4);
  a.shape(70, 92, 410, 204, (x, y) => y >= 98 && y <= 200 && Math.abs(x - 240) <= 58 + (y - 98) * 1.02, 'roof', (x, y) => {
    const row = Math.floor((y - 98) / 13), ly = (y - 98) % 13, col = Math.floor((x + (row % 2) * 8) / 16), lx = (x + (row % 2) * 8) % 16;
    if (ly > 11 || lx < 1) return 0.1;
    return 0.6 + (hash(col, row, 960) - 0.5) * 0.3 + (ly < 3 ? -0.14 : ly > 8 ? 0.12 : 0) + (fbm(x / 26, y / 20, 961) - 0.5) * 0.25;
  }, 0.02);
  beam(a, 176, 90, 304, 101, 962, 0.08);
  for (let y = 201; y < 214; ++y) for (let x = 122; x < 360; ++x) a.shade[y * 480 + x] *= 0.6;
  barrel(a, 404, 470, 26, 50, 963, 'water');
  for (let i = 0; i < 26; ++i) { const x = 150 + hash(i, 1, 964) * 200, y = 484 + hash(i, 2, 964) * 26; a.shape(x - 5, y - 3, x + 5, y + 3, (u, v) => Math.hypot((u - x) / 5, (v - y) / 3) <= 1, 'cliff', (u, v) => 0.66 - (v - y) * 0.08, 0.15); }
  person(a, 92, 500, 1);
  bush(a, 60, 580, 22, 965); bush(a, 420, 590, 24, 966); bush(a, 372, 300, 16, 967);
  a.ambient = [1.04, 1.01, 0.94];
  return a;
}

export function yard() {
  const a = new Art(480, 640);
  const dirt = (x, y) => {
    const n = (noise(x / 11, y / 11, 970) - 0.5) * 0.3;
    return Math.hypot((x - 116) / 118, (y - 236) / 72) < 1 + n || Math.hypot((x - 350) / 132, (y - 262) / 84) < 1 + n || (Math.abs(x - 240 - Math.sin(y / 34) * 9) < 25 + n * 30 && y > 310) || (Math.abs(y - 344) < 20 + n * 26 && x > 60 && x < 430);
  };
  meadow(a, 0, 640, dirt, 971);
  for (const [x, y, s, k, f] of [[30, 58, 34, 'leaf', null], [98, 44, 32, 'pine', null], [168, 56, 36, 'leaf', 'roof'], [238, 44, 34, 'pine', null], [310, 52, 34, 'leaf', null], [380, 44, 32, 'pine', null], [448, 58, 36, 'leaf', 'roof']]) tree(a, x, y, s, 972 + x, k, f);
  fence(a, 6, 462, 82);
  fence(a, 6, 178, 560); fence(a, 292, 462, 560);
  for (const x of [186, 278]) { a.shadow(x + 8, 566, 18, 7, 0.45); beam(a, x, 500, x + 14, 566, 990 + x, 0.06); a.shape(x - 3, 492, x + 17, 502, box(x - 3, 493, x + 17, 501), 'wood', () => 0.8); }
  beam(a, 180, 508, 298, 518, 992, 0.05);
  // Otvorená bránka
  for (const y of [530, 548]) beam(a, 292, y, 336, y + 6, 993 + y, 0.12);
  barrel(a, 236, 214, 15, 28, 994, 'water');
  // Kopa sena a koryto
  a.shadow(444, 330, 34, 10, 0.4);
  a.shape(410, 286, 474, 330, (x, y) => Math.hypot((x - 442) / 30, (y - 328) / 38) <= 1 && y <= 328, 'brass', (x, y) => 0.68 - (x - 442) * 0.006 + (noise(x / 9, y / 1.6, 995) - 0.5) * 0.5);
  person(a, 212, 344, 1);
  bush(a, 22, 612, 15, 996); bush(a, 132, 610, 14, 997); bush(a, 352, 612, 15, 998); bush(a, 450, 606, 17, 999);
  a.ambient = [1.05, 1.01, 0.94];
  return a;
}
