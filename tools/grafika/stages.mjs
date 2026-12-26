// Pozadia minihier. Stred výrobku alebo miesto úderu je v bode (0, 0), obrázok siaha 350 bodov na každú stranu.
// Oheň, iskry, para, kladivo aj výrobok sa kreslia až v hre, aby sa hýbali.
import {
  C, E, G, L, P, R, brass, clip, cream, darkStone, darkWood, grass, grassDark, grassLight, hash, ink, iron, iso, leaf, lit, n1, put, roofRed, sky,
  soil, steel, stone, times, water, waterDark, wood,
} from './svg.mjs';
import { barrel, bush, cart, copperOre, flower, horn, ironOre, logs, rock, spruce, tree, tuft } from './props.mjs';

export const STAGE = [-350, -350, 700, 700];
const base = (color) => R(...STAGE, color);
const U = 26;

/** Roh dielne: vzadu dve steny, okno a trámy. Roh pri podlahe je v (0, y). */
function room(y, { window = true, floor = true } = {}) {
  const k = iso(U);
  const { front, side } = k;
  const tiles = [];
  for (let a = 0; a < 26; ++a) for (let b = 0; b < 26; ++b) {
    const [x, down] = k.at(a, b);
    if ((a + b) % 2 && x > -390 && x < 390 && down + y < 380) tiles.push([[a, b, 0], [a + 1, b, 0], [a + 1, b + 1, 0], [a, b + 1, 0]]);
  }
  return put(0, y, (floor ? k.polys(tiles, '#a39b8b') : '') + side(0, 0, 0, 18, 20, '#d9c398') + front(0, 0, 0, 18, 20, '#f0dcb4') + side(0, 0, 0, 18, 1, stone[2]) + front(0, 0, 0, 18, 1, stone[1])
    + side(0, 0, 6.6, 18, 0.45, wood[2]) + front(0, 0, 6.6, 18, 0.45, wood[1]) + [1.6, 7, 12].map((at) => side(0, at, 1, 0.42, 19, wood[2])).join('') + [2, 6.6, 12].map((at) => front(at, 0, 1, 0.42, 19, wood[1])).join('')
    + (window ? front(2.9, 0, 2.2, 3.2, 3.2, wood[2]) + clip(`<path d="${k.shape([[3.15, 0, 2.45], [5.85, 0, 2.45], [5.85, 0, 5.15], [3.15, 0, 5.15]])}"/>`,
      front(3.15, 0, 2.45, 2.7, 2.7, sky) + front(3.15, 0, 2.45, 2.7, 0.9, grass) + front(3.7, 0, 3.2, 1.3, 1, cream[0]) + front(3.6, 0, 4.1, 1.5, 0.35, roofRed[0]) + front(5.2, 0, 3.1, 0.8, 0.4, leaf[1])) + front(4.42, 0, 2.45, 0.16, 2.7, wood[2]) : ''));
}
const shade = (x, y, rx, ry = rx * 0.5, color = '#6f695d') => E(x, y, rx, ry, color, 'opacity=".75"');

/** Vyhňa pri ľavej stene, vidno ju za nákovou. */
const backForge = (k) => k.box(0, 2.6, 0, 2, 3.8, 2.1, stone) + k.flat(0.3, 3, 2.12, 1.4, 3, soil[2])
  + [[0.6, 3.4], [1.2, 3.9], [0.7, 4.6], [1.3, 5.2], [0.8, 5.6]].map(([x, y], i) => E(...k.at(x, y, 2.14), 6, 3.6, i % 2 ? '#e2602c' : '#3f2a1c')).join('') + k.box(0, 2.9, 5, 1.4, 3.2, 15, stone);

export function anvil() {
  const k = iso(U);
  let s = base('#958d7e') + room(-126);
  s += put(0, -126, backForge(k));
  s += put(150, 24, barrel(k, 0, 0, 0, 0.9, 1.9, water)) + put(-196, 66, k.box(0, 0, 0, 4, 1.7, 1.7, wood) + k.box(0.3, 0.3, 1.7, 3.2, 0.32, 0.3, iron) + k.box(0.3, 0.9, 1.7, 3.2, 0.32, 0.3, iron));
  // Nákova na pníku
  s += shade(0, 158, 152, 64) + put(0, -88.4, k.cyl(3.5, 3.5, -5.9, 2.9, 2.2, wood) + k.band(3.5, 3.5, -5.2, 2.95, 0.4, iron) + k.box(1.3, 1.3, -3.7, 4.4, 4.4, 0.7, iron) + k.box(2, 2, -3, 3, 3, 2, iron)
    + horn(k, 0, 3.3, -0.12, 4.1, 1.55, 1.5, ['#d3dad8', '#8fa1a6'])
    + k.box(0, 0.3, -1, 7, 6.4, 1, steel) + k.flat(6.1, 0.7, 0.01, 0.6, 0.6, ink));
  return s;
}

export function fire() {
  const k = iso(U);
  let s = base('#958d7e') + room(-150, { window: false });
  // Digestor nad ohniskom
  s += put(0, -150, k.box(0, 0.6, 7.4, 4.6, 4.6, 12, stone) + k.poly([[4.6, 0.6, 7.4], [4.6, 5.2, 7.4], [6.4, 7, 5.4], [6.4, 0, 5.4]], stone[2]) + k.poly([[0, 5.2, 7.4], [4.6, 5.2, 7.4], [6.4, 7, 5.4], [0, 7, 5.4]], stone[1])
    + k.poly([[0, 7, 5.4], [6.4, 7, 5.4], [6.4, 7, 4.9], [0, 7, 4.9]], wood[1]) + k.poly([[6.4, 0, 5.4], [6.4, 7, 5.4], [6.4, 7, 4.9], [6.4, 0, 4.9]], wood[2]));
  // Murované ohnisko
  s += shade(6, 190, 260, 110);
  const row = (z, from) => k.front(-5.8, 5.82, z, 11.6, 0.08, darkStone[1]) + k.side(5.82, -5.8, z, 11.6, 0.08, darkStone[2])
    + times(6, (i) => k.front(-5.8 + from + i * 2.1, 5.82, z, 0.08, 1.3, darkStone[1]) + k.side(5.82, -5.8 + from + i * 2.1, z, 0.08, 1.3, darkStone[2]));
  s += k.box(-5.8, -5.8, -7, 11.6, 11.6, 7.2, stone) + row(-1.2, 0.6) + row(-2.5, 1.6) + row(-3.8, 0.6) + row(-5.1, 1.6);
  const bed = [[-4.7, -4.7, 0.21], [4.7, -4.7, 0.21], [4.7, 4.7, 0.21], [-4.7, 4.7, 0.21]];
  s += clip(`<path d="${k.shape(bed)}"/>`, k.poly(bed, '#3f2a1c') + k.side(-4.7, -4.7, -0.9, 9.4, 1.1, darkStone[2]) + k.front(-4.7, -4.7, -0.9, 9.4, 1.1, darkStone[1]) + k.flat(-4.7, -4.7, -0.7, 9.4, 9.4, '#4a2a1c')
    // Uhlie: v strede rozžeravené, na okraji tmavé
    + Array.from({ length: 150 }, (_, i) => [hash(i, 5) * 9.6 - 4.8, hash(i, 6) * 9.6 - 4.8, i]).sort((a, b) => a[0] + a[1] - b[0] - b[1]).map(([x, y, i]) => {
      const heat = 1 - Math.hypot(x, y) / 5.4 + (hash(i, 7) - 0.5) * 0.5;
      const [top, left] = heat > 0.62 ? ['#ffb04a', '#f07a2c'] : heat > 0.4 ? ['#f07a2c', '#c04a24'] : heat > 0.2 ? ['#b5503c', '#7d2f22'] : ['#5b4238', '#33221a'];
      const [cx, cy] = k.at(x, y, -0.45);
      const r = 8 + hash(i, 8) * 7;
      return P(`M${n1(cx - r)} ${n1(cy)}L${n1(cx - r * 0.5)} ${n1(cy - r * 0.65)}L${n1(cx + r * 0.6)} ${n1(cy - r * 0.6)}L${n1(cx + r)} ${n1(cy + r * 0.1)}L${n1(cx + r * 0.3)} ${n1(cy + r * 0.6)}L${n1(cx - r * 0.6)} ${n1(cy + r * 0.55)}Z`, left)
        + P(`M${n1(cx - r * 0.5)} ${n1(cy - r * 0.65)}L${n1(cx + r * 0.6)} ${n1(cy - r * 0.6)}L${n1(cx + r * 0.2)} ${n1(cy + r * 0.05)}L${n1(cx - r * 0.7)} ${n1(cy)}Z`, top);
    }).join(''));
  return s;
}

/** Kaďa s vodou. Hladina je v strede obrázka o kúsok nižšie než výrobok. */
export const TUB = { water: 30, rx: 150, ry: 86 };
export function bucket() {
  const k = iso(U);
  let s = base('#958d7e') + room(-160);
  s += put(-150, -40, k.box(0, 0, 0, 1.7, 3.2, 2.2, stone) + k.flat(0.3, 0.4, 2.22, 1.1, 2.4, soil[2])) + put(158, -10, barrel(k, 0, 0, 0, 1.1, 2.2));
  s += shade(8, 172, 214, 104);
  const r = 5.35;
  s += put(0, 20, k.cyl(0, 0, -5.6, r, 5.6, wood) + times(13, (i) => { const a = ((i + 0.5) / 13) * Math.PI; const x = -Math.cos(a) * r * 1.2247 * U; const y = Math.sin(a) * r * 0.7071 * U; return L(`M${n1(x)} ${n1(y + 5)}V${n1(y + 5.6 * U)}`, wood[2], 2.2); })
    + k.band(0, 0, -4.7, r * 1.012, 0.62, iron) + k.band(0, 0, -1.4, r * 1.012, 0.62, iron) + k.disc(0, 0, 0, r, wood[0]) + k.disc(0, 0, 0, r * 0.9, wood[2]))
    + E(0, TUB.water, TUB.rx - 1, TUB.ry - 1, water) + P(`M${-TUB.rx + 1} ${TUB.water}A${TUB.rx - 1} ${TUB.ry - 1} 0 0 1 ${TUB.rx - 1} ${TUB.water}A${TUB.rx + 6} ${TUB.ry - 9} 0 0 0 ${-TUB.rx + 1} ${TUB.water}Z`, waterDark);
  return s;
}

/** Kruh v rovine y–z s hrúbkou pozdĺž osi x, vráti obrys obvodu. */
const hull = (points) => {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list) => {
    const out = [];
    for (const point of list) {
      while (out.length > 1 && (out.at(-1)[0] - out.at(-2)[0]) * (point[1] - out.at(-2)[1]) - (out.at(-1)[1] - out.at(-2)[1]) * (point[0] - out.at(-2)[0]) <= 0) out.pop();
      out.push(point);
    }
    return out.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.reverse())];
};
/** Brúsny kameň: polomer a polovica hrúbky v jednotkách izometrie, vrch je v bode (0, 0). Hra naň kreslí otáčajúce sa značky. */
export const WHEEL = { u: U, radius: 4.1, half: 1.25 };
export function wheel() {
  const k = iso(U);
  const { radius, half } = WHEEL;
  let s = base('#958d7e') + room(-150);
  s += put(-178, 40, k.box(0, 0, 0, 3.4, 1.6, 1.6, wood) + k.box(0.4, 0.3, 1.6, 0.9, 0.9, 0.7, brass)) + put(176, 18, barrel(k, 0, 0, 0, 1, 2));
  s += shade(6, 226, 200, 92);
  const zc = -radius;
  // Zadná strana stojana
  s += k.box(-2.7, -4.8, zc - 3.6, 0.6, 0.6, 3.4, wood) + k.box(-2.7, 4.2, zc - 3.6, 0.6, 0.6, 3.4, wood) + k.box(-2.7, -4.8, zc - 0.5, 0.6, 9.6, 0.6, wood);
  // Koryto s vodou pod kameňom
  s += k.box(-2, -3.6, zc - 4.6, 4, 7.2, 1.8, darkWood) + k.flat(-1.7, -3.3, zc - 2.78, 3.4, 6.6, water);
  // Kameň
  const ring = (x) => Array.from({ length: 64 }, (_, i) => { const a = (i / 64) * Math.PI * 2; return k.at(x, Math.cos(a) * radius, zc + Math.sin(a) * radius); });
  const path = (points) => `M${points.map((point) => point.join(' ')).join('L')}Z`;
  s += P(path(hull([...ring(-half), ...ring(half)])), '#d0c9b6') + k.plane('side', half, 0, zc, C(0, 0, radius * U, '#aaa291') + C(0, 0, radius * U * 0.9, '#b9b19f') + C(0, 0, 26, darkStone[2]));
  // Os a predná strana stojana s kľukou
  s += k.box(half, -0.3, zc - 0.3, 1.5, 0.6, 0.6, iron) + k.box(2.2, -4.8, zc - 3.6, 0.6, 0.6, 3.4, wood) + k.box(2.2, 4.2, zc - 3.6, 0.6, 0.6, 3.4, wood) + k.box(2.2, -4.8, zc - 0.5, 0.6, 9.6, 0.6, wood)
    + k.box(2.8, -0.3, zc - 0.3, 0.5, 0.6, 0.6, iron);
  return s;
}

/** Stred spodku otvoru pece. */
export const MOUTH = [-34, 92];
/** Pec na dvore, vidno najmä otvor s ohňom. */
export function furnace() {
  const k = iso(U);
  let s = base(grass) + P('M0-190L350 12V214L0 416L-350 214V12Z', grassLight);
  s += [[-300, -150, 1], [-240, -186, 0], [-176, -160, 2], [-120, -196, 1], [128, -190, 0], [184, -168, 1], [246, -190, 2], [306, -150, 1], [-330, -90, 2], [-262, -110, 1], [-204, -104, 0], [214, -100, 1], [280, -84, 0], [334, -96, 1]].map(([x, y, kind]) => tree(x, y, 1.7, kind)).join('');
  s += E(66, 150, 262, 122, '#8fae55', 'opacity=".8"');
  // Telo pece: otvor je na ľavej stene
  const course = (z, from) => k.front(-4.6, 4.62, z, 9.2, 0.08, stone[2]) + k.side(4.62, -4.6, z, 9.2, 0.08, darkStone[2])
    + times(5, (i) => k.front(-4.6 + from + i * 2, 4.62, z, 0.08, 1.2, stone[2]) + k.side(4.62, -4.6 + from + i * 2, z, 0.08, 1.2, darkStone[2]));
  s += put(MOUTH[0] + 90, MOUTH[1] - 99, k.box(-4.6, -4.6, -4.4, 9.2, 9.2, 6.4, stone) + course(-3.2, 0.7) + course(-2, 1.6) + course(-0.8, 0.7) + course(0.4, 1.6) + k.box(-3.4, -3.4, 2, 6.8, 6.8, 2.6, stone) + k.box(-2.4, -2.4, 4.6, 4.8, 4.8, 2.2, stone) + k.flat(-1.7, -1.7, 6.82, 3.4, 3.4, soil[2])
    + k.front(-2.6, 4.66, -4.4, 5.2, 4.6, darkStone[2]) + k.front(-2, 4.7, -4.4, 4, 4, '#3a1a12') + k.box(-2.8, 4.6, 0.1, 5.6, 0.5, 0.7, stone));
  s += put(-206, 74, k.box(0, 0, 0, 3, 2.2, 1.2, wood) + k.flat(0.2, 0.2, 1.21, 2.6, 1.8, soil[2])) + [[-206, 62, 0], [-182, 66, 1], [-208, 76, 1], [-184, 82, 0]].map(([x, y, i]) => rock(x + 6, y + 6, 1.25, [ironOre, copperOre][i])).join('');
  s += bush(-262, 40, 1.8, 1) + bush(276, 70, 1.8, 0) + [[-120, 230], [-60, 262], [60, 276], [140, 244], [226, 210], [-240, 236]].map(([x, y], i) => G(x, y, 1.8, i % 2 ? tuft(0, 0) : flower(0, 0, ['#fff8e6', '#d9533b', '#ffd56b'][i % 3]))).join('');
  return s;
}

/** Štôlňa, do rudy sa udiera v bode (0, 0). */
export function mine() {
  const k = iso(U);
  const rockWall = ['#8c887b', '#6f6b60', '#57534a'];
  let s = base('#4a463f');
  // Zadná stena štôlne a podlaha
  const floor = [];
  for (let a = 0; a < 24; ++a) for (let b = 0; b < 24; ++b) if ((a + b) % 2) floor.push([[a, b, 0], [a + 1, b, 0], [a + 1, b + 1, 0], [a, b + 1, 0]]);
  s += put(0, -96, k.flat(0, 0, 0, 24, 24, '#6b655a') + k.polys(floor, '#736d61') + k.side(0, 0, 0, 18, 20, '#5b574d') + k.front(0, 0, 0, 18, 20, '#6f6b5f'));
  // Hrbole na stenách
  s += put(0, -96, Array.from({ length: 34 }, (_, i) => {
    const left = i % 2; const at = 0.4 + hash(i, 1) * 12; const z = 0.6 + hash(i, 2) * 10; const size = 0.7 + hash(i, 3) * 1.5;
    const [x, y] = left ? k.at(0, at, z) : k.at(at, 0, z);
    return P(`M${n1(x - size * 18)} ${n1(y)}L${n1(x - size * 7)} ${n1(y - size * 13)}L${n1(x + size * 12)} ${n1(y - size * 9)}L${n1(x + size * 17)} ${n1(y + size * 6)}L${n1(x + size * 2)} ${n1(y + size * 14)}Z`, left ? (i % 4 ? '#66624f' : '#524e45') : (i % 4 ? '#7a7567' : '#645f54'));
  }).join(''));
  // Výdreva
  s += put(0, -96, k.box(0, 6.6, 0, 0.9, 0.9, 11, wood) + k.box(6.6, 0, 0, 0.9, 0.9, 11, wood));
  // Koľajnice s vozíkom
  s += put(0, -96, times(9, (i) => k.box(4 + i * 1.7, 11.6, 0, 0.5, 3.4, 0.12, wood)) + k.box(3, 12.1, 0.12, 18, 0.22, 0.2, iron) + k.box(3, 14.2, 0.12, 18, 0.22, 0.2, iron));
  // Skala s rudou: spodné bloky, žila navrchu
  s += E(4, 92, 176, 74, '#3a372f', 'opacity=".8"');
  const block = (x, y, z, w, d, h) => k.box(x, y, z, w, d, h, rockWall);
  s += put(0, 18, block(-4.4, -4, -2.6, 8.2, 7.6, 2) + block(-3.4, -3.2, -0.6, 6.4, 5.8, 0.6) + block(1.6, -4.4, -2.6, 3.4, 3, 1.2) + block(-5, 1.8, -2.6, 3, 3, 1.3));
  const nuggets = [[-96, 22, 1.7, 0], [-58, 44, 1.5, 1], [-14, 66, 1.8, 0], [52, 52, 1.6, 1], [94, 26, 1.7, 0], [-52, -4, 1.6, 0], [-12, 10, 2.2, 0], [20, -12, 1.8, 1], [58, 4, 1.7, 0], [6, 34, 1.6, 1], [-30, -26, 1.3, 1], [30, 28, 1.3, 0]];
  s += nuggets.sort((a, b) => a[1] - b[1]).map(([x, y, size, kind]) => rock(x, y + 8, size, [ironOre, copperOre][kind]) + (kind ? '' : C(x - 3, y + 1, 1.7 * size, '#d6d9e0') + C(x + 5 * size, y + 6, 1.1 * size, '#d6d9e0'))).join('');
  // Vozík a lampáš
  s += put(176, 40, cart(k, 0, 0, [ironOre, copperOre]));
  s += L('M-152-140V-104', iron[2], 3) + C(-152, -82, 58, '#ffc65a', 'opacity=".14"') + C(-152, -82, 34, '#ffc65a', 'opacity=".22"') + R(-164, -104, 24, 5, iron[1], 2) + R(-161, -99, 18, 26, lit, 3) + R(-153.5, -99, 3, 26, iron[1]) + R(-164, -74, 24, 6, iron[1], 2);
  return s;
}

/** Les, sekera zatína do kmeňa v bode (0, 0). */
export function forest() {
  const k = iso(U);
  let s = base('#8fb45c') + P('M-350-60Q-160-96 0-84Q180-98 350-56V350H-350Z', grass) + P('M-350 60Q-120 10 40 40Q220 66 350 20V350H-350Z', grassLight) + P('M-350 230Q-140 180 20 220Q200 262 350 200V350H-350Z', grassDark);
  s += P('M-350-350H350V-70Q180-108 0-94Q-180-106-350-70Z', '#6f9c58');
  // Rady stromov, vzadu menšie a tmavšie
  s += [[-330, -78, 1], [-286, -92, 0], [-236, -84, 1], [-190, -98, 2], [-140, -88, 1], [-92, -100, 0], [96, -100, 1], [146, -90, 2], [196, -98, 1], [244, -86, 0], [292, -94, 1], [336, -80, 2]].map(([x, y, kind]) => (kind === 2 ? spruce(x, y, 2.3) : tree(x, y, 2.1, kind ? 1 : 0))).join('');
  s += [[-300, -18, 0], [-216, -30, 1], [-140, -14, 2], [150, -20, 1], [226, -32, 0], [306, -12, 1]].map(([x, y, kind]) => tree(x, y, 2.9, kind)).join('');
  s += spruce(-330, 60, 3.2) + spruce(328, 58, 3.2);
  // Peň s polenami a klát
  s += put(-206, 128, E(6, 8, 96, 38, '#8fae55') + logs(k, -2, -1.6, 3, 3.4));
  s += E(214, 150, 66, 28, '#8fae55') + put(210, 140, k.cyl(0, 0, 0, 1.35, 1.3, wood) + k.disc(0, 0, 1.3, 1.35, '#ecc794') + k.disc(0, 0, 1.3, 0.9, '#d9ac74') + k.disc(0, 0, 1.3, 0.45, '#ecc794'));
  // Kmeň, do ktorého sa zatína
  s += E(-16, 176, 132, 44, '#8fae55') + P('M-86-350H4V96Q10 142 58 170Q28 176 2 162Q-6 190-34 190Q-52 188-58 168Q-92 188-138 172Q-92 146-86 96Z', wood[1])
    + P('M-26-350H4V96Q10 142 58 170Q28 176 2 162Q-6 190-34 190Q-20 130-26 60Z', wood[2]) + P('M-86-350H-64V90Q-66 138-138 172Q-92 146-86 96Z', wood[0])
    + L('M-60-300V-220M-44-180V-110M-68-90V-30M-52 40V110M-36-20V20M-46-260V-240', wood[2], 4) + L('M-10-250V-190M-14-120V-70M-10 60V120', '#6b4121', 4);
  // Zásek
  s += P('M6-36L-40 0L6 30Z', '#ecc794') + P('M6-36L-40 0L-20 0L6-20Z', '#d9ac74') + P('M6 30L-40 0L-28 0L6 18Z', '#fbe3bb');
  s += P('M-110-350Q-90-240-160-190Q-230-250-350-240V-350Z', leaf[2]) + P('M-20-350Q30-262 110-268Q170-300 200-350Z', leaf[2]) + P('M-150-350Q-130-280-190-240Q-260-290-350-290V-350Z', leaf[1]) + P('M20-350Q60-300 110-300Q150-320 164-350Z', leaf[1]);
  s += bush(120, 96, 2, 1) + [[-96, 236], [-20, 250], [70, 238], [150, 216], [-170, 230], [252, 210]].map(([x, y], i) => G(x, y, 2, i % 2 ? flower(0, 0, ['#fff8e6', '#d9533b', '#ffd56b'][i % 3]) : tuft(0, 0))).join('');
  return s;
}
