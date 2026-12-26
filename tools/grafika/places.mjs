// Miesta: mapa, dielňa, mesto, hostinec, studňa a dvor.
// Súradnice sú body návrhu, telefón má na šírku 390. Obrázok pokračuje na všetky strany, aby vyplnil každý displej.
import {
  C, E, G, L, P, R, clip, cream, darkStone, earth, foam, grass, grassDark, grassLight, grassShade, hash, ink, iron, iso, leaf, lit, ochre, paper, put,
  road, roofRed, roofTeal, rust, sky, soil, stone, straw, teal, times, water, waterDark, wood, copper,
} from './svg.mjs';
import { barrel, bush, figure, flower, hay, house, looks, rock, smithLook, spruce, tower, tree, tuft, waterBarrel } from './props.mjs';

/** Celý obrázok miesta: vľavo, hore, šírka, výška. */
export const VIEW = [-155, -40, 700, 940];
const base = (color) => R(...VIEW, color);

// ---------- Mapa ----------

/** Vinica a pšeničné pole na mape. */
const vines = (k, cx, cy, w, d) => put(cx, cy, k.box(0, 0, 0, w, d, 0.25, ['#cdb26a', '#a98c49', '#8d7238'])
  + times(Math.floor(d / 1.1), (i) => k.box(0.3, 0.3 + i * 1.1, 0.25, w - 0.6, 0.42, 0.6, ['#7fa84a', '#628a37', '#4d7029'])));
const wheat = (k, cx, cy, w, d) => put(cx, cy, k.box(0, 0, 0, w, d, 0.4, straw)
  + times(Math.floor(w), (i) => k.flat(0.4 + i, 0.2, 0.41, 0.25, d - 0.4, '#dcae41')));

export function map() {
  const k = iso(15);
  const { box, front, side } = k;
  let s = base(grass);
  s += P('M150 243L545 471L195 672L-155 471Z', grassLight) + P('M110 704L-155 550V857Z', grassDark) + P('M545 236L390 326L545 415Z', grassDark);
  // Cesty idú po osiach
  s += L('M195 470L330 392L268 356L300 338M195 470L62 393L112 364L88 350M195 470L96 527M195 470L300 531M195 470L150 496L236 546L195 570', road, 15, 'style="stroke-linejoin:miter"');
  // Dunaj
  s += P('M545 578.5L-20 905H545Z', '#e6d193') + P('M545 594.5L8 904.5H545Z', water) + P('M545 594.5L8 904.5H24L545 603.5Z', waterDark)
    + L('M330 742L300 759M280 796L236 821M366 760L338 776M470 690L440 707M500 760L452 788M410 830L372 852M170 872L140 889', foam, 4);
  s += put(262, 776, `<g transform="scale(.62)">${box(0, 0, 0, 5, 1.8, 0.6, wood) + box(1, 0.4, 0.6, 1.4, 1, 0.8, ochre) + box(3, 0.8, 0.6, 0.2, 0.2, 3, wood) + front(3.2, 0.9, 1.4, 1.5, 1.8, cream[0])}</g>`);
  // Okraje za širším displejom
  s += spruce(-24, 210, 1.2) + spruce(-58, 236, 1.05) + spruce(-92, 214, 1.3) + spruce(-128, 250, 1.2) + rock(-20, 262, 1.3) + tree(-70, 300, 1, 1) + tree(-124, 330, 1.1, 0) + bush(-34, 336, 1, 1);
  s += vines(k, 470, 150, 5, 6) + tree(424, 150, 1, 0) + tree(446, 330, 1.05, 2) + tree(500, 356, 1, 1) + tree(470, 520, 1.1, 0) + tree(516, 500, 0.95, 1) + bush(430, 560, 1.1, 1) + tree(-60, 690, 1.1, 0) + tree(-110, 640, 1, 1) + tree(-96, 760, 1.05, 2);
  s += vines(k, 180, 128, 6, 4) + tree(150, 178, 0.8, 1) + wheat(k, 352, 398, 4, 5) + tree(20, 330, 1, 0) + tree(30, 420, 1.1, 2) + tree(372, 366, 0.9, 1);
  // Baňa
  s += put(80, 186, box(0.6, 0.6, 0, 5.8, 3, 3.4, stone) + box(1.4, 0.8, 3.4, 3.8, 2, 1.9, stone) + box(2.2, 1, 5.3, 1.8, 1.2, 1.1, stone) + box(0.6, 3.6, 0, 1.4, 1.4, 1.5, stone)
    + front(2.7, 3.62, 0, 2.2, 2.3, ink) + box(2.4, 3.6, 0, 0.4, 0.4, 2.4, wood) + box(4.7, 3.6, 0, 0.4, 0.4, 2.4, wood) + box(2.2, 3.6, 2.4, 3.1, 0.45, 0.4, wood)
    + box(4.2, 5.2, 0.3, 1.7, 1.1, 0.8, wood) + box(4.4, 5.35, 1.1, 1.2, 0.8, 0.4, copper));
  // Hradný kopec a mesto
  s += put(290, 208, box(-0.8, -0.6, -1.6, 8.6, 8.4, 1.6, ['#c4d985', '#93ad54', '#7a9343'])
    + tower(k, 0.3, 0.3, 6, 1.2, roofRed) + box(1.5, 0.5, 0, 4.2, 1.9, 4.6, cream) + k.roof(1.5, 0.5, 4.6, 4.2, 1.9, 1.5, roofRed, cream[2]) + [2, 3, 4, 5].map((x) => front(x, 2.42, 3, 0.4, 0.8, ink)).join('') + tower(k, 5.6, 0.3, 6, 1.2, roofRed)
    + box(0.7, 3, 0, 2, 1.7, 1.9, ochre) + k.roof(0.7, 3, 1.9, 2, 1.7, 1.3, roofRed, ochre[2]) + box(3.7, 3, 0, 2.3, 1.7, 2.1, cream) + k.roof(3.7, 3, 2.1, 2.3, 1.7, 1.3, roofRed, cream[2]) + front(1.3, 4.72, 0.7, 0.5, 0.7, ink) + front(4.4, 4.72, 0.8, 0.5, 0.7, ink)
    + box(0.4, 6, 0, 6.3, 0.5, 1.5, stone) + [0.4, 1.5, 2.6, 4, 5.1, 6.1].map((x) => box(x, 6, 1.5, 0.6, 0.5, 0.4, stone)).join('') + front(3, 6.52, 0, 1.1, 1.1, ink) + box(6.2, 1.6, 0, 0.5, 4.4, 1.5, stone));
  // Dielňa
  s += put(195, 338, box(0.8, 1.2, 0, 8.4, 7.4, 0.15, ['#e0cb92', '#c4ad70', '#a89258'])
    + box(1.6, 2, 0, 5.4, 3.8, 2.7, cream) + box(2.4, 2.5, 2.7, 1, 1, 4, stone) + k.roof(1.6, 2, 2.7, 5.4, 3.8, 2.7, roofRed, cream[2])
    + front(2.1, 5.83, 0, 2.7, 2.1, ink) + front(5.4, 5.83, 0.9, 1, 0.9, lit) + side(7.03, 3.2, 0.8, 1.2, 1, lit)
    + box(1, 6.5, 0, 1.8, 1.1, 0.6, wood) + box(1.2, 6.6, 0.6, 1.4, 0.9, 0.5, wood) + box(7.9, 3.4, 0, 0.9, 0.9, 1.1, wood));
  // Les
  s += [[-140, 500, 1], [-104, 490, 2], [-66, 502, 0], [-28, 492, 1], [-122, 530, 0], [-84, 528, 1], [-46, 532, 1], [-140, 562, 1], [-100, 560, 2], [-62, 562, 1], [-24, 560, 0],
    [24, 508, 1], [62, 500, 0], [98, 512, 1], [10, 536, 2], [44, 534, 1], [80, 536, 0], [116, 540, 1], [28, 562, 0], [64, 562, 1], [100, 564, 2]].map(([x, y, kind]) => tree(x, y, 1.12, kind)).join('');
  // Studňa
  s += put(316, 466, box(1.7, 1.7, 0, 2.8, 2.8, 1.5, stone) + k.flat(2.1, 2.1, 1.52, 2, 2, water) + box(1.8, 2.9, 1.5, 0.3, 0.3, 2.4, wood) + box(4.1, 2.9, 1.5, 0.3, 0.3, 2.4, wood) + k.roof(1.4, 1.9, 3.8, 3.4, 2.4, 1.4, roofRed, wood[2]) + box(4.9, 4.4, 0, 0.7, 0.7, 0.7, wood)) + tree(372, 566, 1, 0);
  // Dvor
  const plants = [[leaf[0], 5], ['#e58850', 7], null];
  s += put(195, 588, box(0, 0, 0, 7, 7, 0.05, ['#d6e29a', '#93ad54', '#7a9343']) + box(0.2, 0.2, 0, 6.6, 0.2, 0.7, wood) + box(0.2, 0.4, 0, 0.2, 6.2, 0.7, wood)
    + [0.8, 2.8, 4.8].map((x, i) => box(x, 1.2, 0, 1.7, 4.4, 0.35, soil) + (plants[i] ? [1.9, 3.1, 4.3].map((y) => { const [a, b] = k.at(x + 0.85, y + 0.2, 0.35); return C(a, b - 4, plants[i][1], plants[i][0]); }).join('') : '')).join('')
    + box(6.6, 0.4, 0, 0.2, 6.2, 0.7, wood) + box(0.2, 6.6, 0, 2.3, 0.2, 0.7, wood) + box(4.5, 6.6, 0, 2.3, 0.2, 0.7, wood));
  s += tree(40, 668, 1.15, 1) + tree(82, 694, 0.95, 0) + tree(20, 716, 1, 2) + vines(k, 66, 742, 5, 3.4) + tree(344, 640, 1, 1) + tree(312, 664, 0.9, 2);
  return s;
}

// ---------- Titulná obrazovka ----------

/** Kde je na titulnej obrazovke dielňa a v akej mierke stojí kováč. */
export const TITLE = [195, 262];
const bigWorkshop = (big, roof) => put(...TITLE, big.poly([[1.6, 5.8, 0], [7, 5.8, 0], [7, 2, 0], [8.6, 3, 0], [8.6, 7.2, 0], [2.6, 7.2, 0]], '#c9b378') + big.box(1.6, 2, 0, 5.4, 3.8, 2.7, cream) + big.front(1.6, 5.82, 1.3, 5.4, 0.2, wood[2]) + big.side(7.02, 2, 1.3, 3.8, 0.2, wood[2]) + big.front(1.6, 5.82, 0, 0.22, 2.7, wood[2]) + big.front(6.78, 5.82, 0, 0.22, 2.7, wood[2]) + big.side(7.02, 5.58, 0, 0.22, 2.7, wood[2])
    + big.box(2.4, 2.5, 2.7, 1, 1, 4.2, stone) + big.box(2.3, 2.4, 6.9, 1.2, 1.2, 0.35, stone) + big.roof(1.6, 2, 2.7, 5.4, 3.8, 2.7, roof, cream[2])
    + big.front(2.1, 5.84, 0, 2.7, 2.2, '#3a1a12') + big.front(1.9, 5.85, 0, 0.22, 2.4, wood[2]) + big.front(4.8, 5.85, 0, 0.22, 2.4, wood[2]) + big.front(1.9, 5.85, 2.2, 3.12, 0.22, wood[2])
    + big.front(5.4, 5.84, 0.8, 1, 0.9, lit) + big.front(5.86, 5.85, 0.8, 0.1, 0.9, wood[2]) + big.side(7.04, 3, 0.8, 1.4, 1, lit) + big.side(7.05, 3.65, 0.8, 0.1, 1, wood[2])
    + big.box(8.2, 2.6, 0, 1.4, 2.6, 0.6, wood) + big.box(8.3, 2.8, 0.6, 1.2, 2.2, 0.5, wood) + put(...big.at(8.6, 6.4), barrel(big, 0, 0, 0, 0.55, 1.2, water)));
export function title() {
  const k = iso(15);
  const big = iso(21);
  const { box, front, side } = k;
  let s = base(sky);
  const cloud = (x, y, size) => G(x, y, size, P('M-40 0A12 12 0 0 1-34-22A18 18 0 0 1-2-32A22 22 0 0 1 34-20A11 11 0 0 1 40 0Z', '#ffffff', 'opacity=".9"') + P('M-40 0A12 12 0 0 1-46-8Q-20-2 10-6Q34-8 46-14A11 11 0 0 1 40 0Z', '#d9eef0'));
  s += cloud(40, 118, 0.9) + cloud(352, 84, 0.7) + cloud(-86, 74, 1.1) + cloud(486, 132, 1.05);
  // Kopce, vinice a Dunaj v diaľke
  s += P('M-155 236Q-60 176 40 214Q120 176 210 206Q330 160 430 206Q500 182 545 210V420H-155Z', '#9cc3a0') + P('M-155 262Q-30 212 90 250Q230 218 380 244Q480 222 545 246V460H-155Z', grassDark);
  s += P('M-155 286Q-40 270 60 284Q30 300-20 304Q-90 312-155 330Z', water) + L('M-128 300H-96M-70 290H-44M-20 292H4', foam, 3);
  // Hradný kopec
  s += P('M118 310Q190 212 268 196H352Q440 212 520 300L545 330V460H100Z', '#a7c062') + P('M118 310Q190 212 268 196H300Q216 238 190 330Z', grassLight);
  const castle = iso(12.4);
  s += put(298, 156, tower(castle, 0.3, 0.3, 6, 1.2, roofRed) + castle.box(1.5, 0.5, 0, 4.2, 1.9, 4.6, cream) + castle.roof(1.5, 0.5, 4.6, 4.2, 1.9, 1.5, roofRed, cream[2]) + [2, 3, 4, 5].map((x) => castle.front(x, 2.42, 3, 0.4, 0.8, ink)).join('') + tower(castle, 5.6, 0.3, 6, 1.2, roofRed)
    + castle.box(0.7, 3, 0, 2, 1.7, 1.9, ochre) + castle.roof(0.7, 3, 1.9, 2, 1.7, 1.3, roofRed, ochre[2]) + castle.box(3.7, 3, 0, 2.3, 1.7, 2.1, cream) + castle.roof(3.7, 3, 2.1, 2.3, 1.7, 1.3, roofRed, cream[2]) + castle.front(1.3, 4.72, 0.7, 0.5, 0.7, ink) + castle.front(4.4, 4.72, 0.8, 0.5, 0.7, ink)
    + castle.box(0.4, 6, 0, 6.3, 0.5, 1.5, stone) + [0.4, 1.5, 2.6, 4, 5.1, 6.1].map((x) => castle.box(x, 6, 1.5, 0.6, 0.5, 0.4, stone)).join('') + castle.front(3, 6.52, 0, 1.1, 1.1, ink) + castle.box(6.2, 1.6, 0, 0.5, 4.4, 1.5, stone));
  s += vines(k, 428, 252, 6, 4) + tree(210, 262, 0.9, 1) + tree(232, 248, 0.8, 0) + tree(404, 246, 0.9, 2) + tree(470, 250, 1, 1) + tree(508, 276, 1.05, 0);
  // Lúka s cestou
  s += P('M-155 340Q20 296 195 318Q380 296 545 340V900H-155Z', grass) + P('M195 330L545 532V730L195 900L-155 730V532Z', grassLight);
  s += put(...TITLE, big.flat(0.4, 1.4, 0, 9.6, 8.6, '#e0cb92') + big.flat(3.6, 10, 0, 2.6, 24, road) + big.flat(10, 4, 0, 24, 2.6, road));
  s += [[-120, 352, 1], [-76, 334, 0], [-36, 352, 2], [2, 336, 1], [40, 352, 0], [-140, 398, 0], [-98, 392, 1], [-54, 404, 1], [-10, 398, 0], [368, 372, 1], [404, 356, 0], [444, 372, 2], [486, 360, 1], [524, 380, 0], [420, 412, 1], [470, 420, 0], [516, 430, 1]].map(([x, y, kind]) => tree(x, y, 1.3, kind)).join('');
  // Dielňa
  s += bigWorkshop(big, roofRed);
  s += hayPair(iso(18)) + bush(20, 446, 1.4, 1) + bush(368, 470, 1.5, 0) + [[60, 520, 1], [330, 540, 0], [-20, 560, 2], [420, 560, 1], [-80, 500, 1], [470, 510, 2]].map(([x, y, kind]) => tree(x, y, 1.7, kind)).join('');
  s += [[96, 470], [84, 486], [300, 500], [318, 512], [150, 540], [250, 560], [30, 600], [360, 610]].map(([x, y], i) => G(x, y, 1.5, i % 2 ? tuft(0, 0) : flower(0, 0, ['#fff8e6', '#d9533b', '#ffd56b'][i % 3]))).join('');
  return s;
}
const hayPair = (k) => put(52, 404, hay(k, 0, 0, 1));

// ---------- Vlastná dielňa v meste: záver cesty ----------

export function end() {
  const k = iso(15);
  const big = iso(21);
  const { front, side } = k;
  let s = base(sky);
  s += P('M-155 190Q-40 130 90 176Q230 110 350 160Q460 120 545 170V400H-155Z', '#9cc3a0');
  // Hrad nad mestom
  const castle = iso(8.5);
  s += P('M214 250Q256 150 312 138H356Q414 150 470 250Z', '#a7c062')
    + put(326, 106, tower(castle, 0.3, 0.3, 6, 1.2, roofRed) + castle.box(1.5, 0.5, 0, 4.2, 1.9, 4.6, cream) + castle.roof(1.5, 0.5, 4.6, 4.2, 1.9, 1.5, roofRed, cream[2]) + [2, 3, 4, 5].map((x) => castle.front(x, 2.42, 3, 0.4, 0.8, ink)).join('') + tower(castle, 5.6, 0.3, 6, 1.2, roofRed)
      + castle.box(0.4, 3.6, 0, 6.3, 0.5, 1.5, stone) + castle.front(3, 4.12, 0, 1.1, 1.1, ink));
  // Námestie
  s += P('M-155 330L195 128L545 330V900H-155Z', '#e6d19a');
  const stones = [];
  for (let a = 0; a < 40; ++a) for (let b = 0; b < 40; ++b) if (((a * 7 + b * 13) % 5) < 2) stones.push([[a * 1.6, b * 1.6, 0], [a * 1.6 + 1.25, b * 1.6, 0], [a * 1.6 + 1.25, b * 1.6 + 0.8, 0], [a * 1.6, b * 1.6 + 0.8, 0]]);
  s += clip('<path d="M-155 330L195 128L545 330V900H-155Z"/>', put(195, 132, k.polys(stones, '#eeddb0')));
  // Domy okolo námestia
  const home = (x, y, h, wall, roof, light) => put(x, y, house(k, 4.4, 4, h, 2.4, wall, roof) + [0.6, 2.8].map((a) => front(a, 4.04, h - 1.6, 0.8, 1, light)).join('') + front(1.7, 4.04, 0, 1.1, 1.7, wood[2]) + [0.7, 2.4].map((a) => side(4.44, a, h - 1.6, 0.8, 1, light)).join(''));
  s += home(196, 148, 3.6, ochre, roofTeal, lit) + home(118, 194, 4.2, cream, roofRed, ink) + home(276, 196, 4, cream, roofRed, lit) + home(38, 242, 4, ochre, roofRed, lit) + home(358, 244, 4.4, ochre, roofTeal, ink) + home(-44, 290, 4.4, cream, roofTeal, ink) + home(440, 292, 4, cream, roofRed, lit) + home(-124, 338, 4, ochre, roofRed, ink) + home(520, 340, 4.4, ochre, roofRed, ink);
  // Dielňa a nad vchodom znak cechu
  s += bigWorkshop(big, roofTeal);
  s += put(...TITLE, L(`M${big.at(7, 5.3, 2.6).join(' ')}L${big.at(8.7, 5.3, 2.6).join(' ')}`, wood[2], 4) + put(...big.at(8.2, 5.3, 2.5), P('M-13 0H13V20L0 30L-13 20Z', rust[1]) + G(0, 12, 0.72, L('M-7 8C-11-2-7-10 0-10C7-10 11-2 7 8', lit, 4))));
  // Susedia prišli zablahoželať
  const crowd = [[70, 500, 0], [104, 522, 1], [140, 546, 2], [36, 526, 3], [84, 560, 4], [256, 546, 5], [292, 524, 6], [326, 504, 7], [318, 560, 1], [360, 528, 3], [-30, 520, 5], [420, 520, 2], [-70, 560, 0], [466, 560, 6]];
  s += crowd.map(([x, y, look]) => figure(x, y, 1.75, looks[look % looks.length], { eyes: true })).join('');
  return s;
}

// ---------- Miestnosť: ľavá stena je rovina x = 0, pravá y = 0 ----------

/** Roh miestnosti v dielni aj v hostinci. */
export const ROOM = [195, 250];
const floorTiles = (k, [a, b], light, seen) => {
  const list = [];
  for (let x = 0; x < 34; ++x) for (let y = 0; y < 34; ++y) if ((x + y) % 2 && seen(...k.at(x, y))) list.push([[x, y, 0], [x + 1, y, 0], [x + 1, y + 1, 0], [x, y + 1, 0]]);
  return `<g transform="translate(${a} ${b})">${k.polys(list, light)}</g>`;
};
const wallHeight = 14;
/** Steny s kamenným spodkom a hrazdením. */
export const walls = (k, { left = '#d9c398', right = '#f0dcb4', beam = 7.3, postsLeft = [], postsRight = [], length = 20 }) => {
  const { front, side } = k;
  return side(0, 0, 0, length, wallHeight, left) + front(0, 0, 0, length, wallHeight, right) + side(0, 0, 0, length, 0.9, stone[2]) + front(0, 0, 0, length, 0.9, stone[1])
    + side(0, 0, beam, length, 0.4, wood[2]) + front(0, 0, beam, length, 0.4, wood[1])
    + postsLeft.map((y) => side(0, y, 0.9, 0.35, wallHeight, wood[2])).join('') + postsRight.map((x) => front(x, 0, 0.9, 0.35, wallHeight, wood[1])).join('');
};
/** Drevené dvere v ľavej stene. */
const door = (k, y) => k.side(0, y, 0, 3, 5, wood[2]) + k.side(0, y + 0.25, 0, 2.5, 4.7, wood[1])
  + [0.85, 1.5, 2.15].map((d) => k.side(0, y + d, 0, 0.07, 4.7, wood[2])).join('') + [1, 3.6].map((z) => k.side(0, y + 0.25, z, 2.1, 0.25, iron[2])).join('')
  + k.plane('side', 0, y + 2.4, 2.3, C(0, 0, 3.4, lit));
const shadow = (k, x, y, rx, color = '#6f695d', opacity = 0.55) => {
  const [a, b] = k.at(x, y);
  return E(a + 5, b + 4, rx, rx * 0.56, color, `opacity="${opacity}"`);
};
/** Výhľad z okienka dielne, klient stojí pred ním. */
export const windowHole = (k) => k.shape([[7.1, 0, 1.95], [9.2, 0, 1.95], [9.2, 0, 4.85], [7.1, 0, 4.85]]);
export const windowSill = (k) => k.box(6.8, 0, 1.55, 2.7, 0.55, 0.25, wood);

// ---------- Dielňa ----------

export function workshop() {
  const k = iso(24);
  const { at, box, cyl, poly, front, side } = k;
  let r = floorTiles(k, [0, 0], '#a39b8b', (x, y) => x > -370 && x < 370 && y < 660);
  r += walls(k, { postsLeft: [4.5, 8.6, 13], postsRight: [2.6, 6.35, 9.6, 14] });
  r += door(k, 5.2);
  // Vešiak s kliešťami a kladivami vľavo od dverí
  r += side(0, 9.4, 4.5, 3, 0.2, wood[2]) + [9.7, 10.6, 11.5].map((y, i) => side(0, y, 2.9 + i * 0.25, 0.14, 1.7, wood[0]) + side(0, y - 0.25, 2.7 + i * 0.25, 0.64, 0.5, iron[1])).join('');
  // Nástenka
  r += front(3.2, 0, 1.6, 2.9, 2.9, wood[2]) + front(3.4, 0, 1.8, 2.5, 2.5, wood[0]) + front(3.6, 0, 3, 0.9, 1.1, paper) + front(4.75, 0, 3.15, 0.9, 0.95, paper) + front(4.1, 0, 1.95, 1, 0.9, paper)
    + front(3.75, 0, 3.75, 0.6, 0.09, '#a9b6b8') + front(3.75, 0, 3.5, 0.45, 0.09, '#a9b6b8') + front(4.9, 0, 3.7, 0.55, 0.09, '#a9b6b8') + front(4.25, 0, 2.5, 0.6, 0.09, '#a9b6b8');
  // Okienko s krajinou a hradom, klient je samostatný obrázok
  r += front(6.9, 0, 1.7, 2.5, 3.4, wood[2]) + clip(`<path d="${windowHole(k)}"/>`,
    front(7.1, 0, 1.95, 2.1, 2.9, sky) + front(7.1, 0, 1.95, 2.1, 1.1, grass) + front(7.2, 0, 2.9, 0.75, 0.8, cream[0]) + front(7.12, 0, 3.7, 0.9, 0.3, roofRed[0]) + front(8.3, 0, 2.9, 0.9, 0.35, grassShade)) + windowSill(k);
  // Vpravo za posteľou ešte jedno okno a polica, vidno ich iba na širšom displeji
  r += front(10.8, 0, 2, 2.3, 3, wood[2]) + front(11, 0, 2.2, 1.9, 2.6, sky) + front(11, 0, 2.2, 1.9, 0.9, grass) + front(11.9, 0, 2.2, 0.14, 2.6, wood[2]);
  // Vyhňa v rohu, komín až po strop
  r += box(0, 0.3, 0, 3, 4, 2, stone) + k.polys([[[3.02, 0.3, 0.98], [3.02, 4.3, 0.98], [3.02, 4.3, 1.04], [3.02, 0.3, 1.04]], [[0, 4.32, 0.98], [3, 4.32, 0.98], [3, 4.32, 1.04], [0, 4.32, 1.04]]], darkStone[1])
    + k.flat(0.4, 0.8, 2.02, 2.2, 3, soil[2]) + box(0, 0.5, 5.5, 1.5, 3, 10, stone)
    + poly([[1.5, 0.5, 6.5], [1.5, 3.5, 6.5], [2.6, 4.1, 5.2], [2.6, 0, 5.2]], stone[2]) + poly([[0, 3.5, 6.5], [1.5, 3.5, 6.5], [2.6, 4.1, 5.2], [0, 4.1, 5.2]], stone[1])
    + poly([[0, 4.1, 5.2], [2.6, 4.1, 5.2], [2.6, 4.1, 4.9], [0, 4.1, 4.9]], wood[1]) + poly([[2.6, 0, 5.2], [2.6, 4.1, 5.2], [2.6, 4.1, 4.9], [2.6, 0, 4.9]], wood[2]);
  // Uhlíky, plameň nad nimi je animovaný
  r += [[1.9, 1.3], [2.3, 1.9], [1.5, 2.4], [2.1, 2.7], [1.5, 3.4], [2.2, 3.4]].map(([x, y], i) => { const [a, b] = at(x, y, 2.08); return E(a, b, 6.5, 3.8, i % 2 ? '#e2602c' : '#3f2a1c'); }).join('');
  r += shadow(k, 6.5, 2.1, 24) + waterBarrel(k, 6.5, 2.1, 0.62, 1.3);
  // Stôl s výkresom
  r += put(16, 10, shadow(k, 5.2, 12.2, 60) + [[3.4, 11.1], [3.4, 13.1], [6.7, 13.1]].map(([x, y]) => box(x, y, 0, 0.32, 0.32, 1.6, wood)).join('') + box(3.2, 10.9, 1.6, 3.9, 2.6, 0.35, wood)
    + k.flat(3.6, 11.2, 1.97, 1.7, 1.8, paper) + k.plane('ground', 4.45, 12.1, 1.98, L('M-9 8C-14-3-9-12 0-12C9-12 14-3 9 8', teal[1], 4)) + box(5.9, 11.3, 1.95, 0.7, 0.9, 0.5, rust) + cyl(6.4, 12.9, 1.95, 0.22, 0.5, iron));
  // Tieň postele, posteľ je samostatný obrázok
  r += shadow(k, 12.7, 6.7, 74);
  // Lavica pomocníkov
  r += put(54, 8, shadow(k, 11.4, 16.6, 78) + box(9.1, 15.8, 0, 0.4, 1.3, 0.9, wood) + box(13.2, 15.8, 0, 0.4, 1.3, 0.9, wood) + box(8.8, 15.7, 0.9, 5.2, 1.5, 0.3, wood));
  // Polená a stojan na náradie
  r += put(-4, -8, shadow(k, 16.6, 11.7, 54) + [0, 1, 2].map((i) => box(15, 10.4 + i * 0.85, 0, 3, 0.7, 0.7, [wood[0], '#e7c08c', wood[2]])).join('') + [0, 1].map((i) => box(15, 10.8 + i * 0.85, 0.7, 3, 0.7, 0.7, [wood[0], '#e7c08c', wood[2]])).join(''));
  // Dolný okraj pri vysokom displeji
  r += put(0, 0, shadow(k, 22, 15.5, 46) + box(20.6, 14.4, 0, 2.6, 2, 1.4, wood) + box(20.8, 14.6, 1.4, 2.2, 0.35, 0.3, iron) + box(20.8, 15.2, 1.4, 2.2, 0.35, 0.3, iron) + box(20.8, 15.8, 1.4, 2.2, 0.35, 0.3, iron));
  return base('#958d7e') + put(...ROOM, r);
}

// ---------- Hostinec ----------

/** Kde stoja stoly hostí. */
export const TABLES = [[74, 470], [196, 528], [318, 480]];
/** Stôl so stoličkou, cez neho sa kreslí hosť. */
export const guestTable = (k, front = '') => k.cyl(0, 0, 0, 0.5, 1.15, wood) + k.cyl(0, 0, 1.15, 1.35, 0.22, wood) + front;
export function inn() {
  const k = iso(24);
  const { at, box, cyl, front, side } = k;
  // Drevená podlaha z dosiek po osi x
  let r = k.polys(Array.from({ length: 17 }, (_, i) => [[0, i * 2 + 1, 0], [34, i * 2 + 1, 0], [34, i * 2 + 2, 0], [0, i * 2 + 2, 0]]), '#b5814e')
    + k.polys(Array.from({ length: 60 }, (_, i) => { const y = Math.floor(hash(i, 1) * 30); const x = hash(i, 2) * 26; return [[x, y, 0], [x + 0.07, y, 0], [x + 0.07, y + 1, 0], [x, y + 1, 0]]; }), '#93643a');
  r += walls(k, { left: '#d2a868', right: '#efc98a', postsLeft: [4.7, 9.6, 13], postsRight: [1.6, 9.8, 14] });
  r += door(k, 1.2);
  // Krb, oheň v ňom je animovaný
  r += shadow(k, 2.4, 7.6, 50, '#7a4e2b', 0.4) + box(0, 5.5, 0, 1.7, 3.6, 0.35, stone) + box(0, 5.7, 0.35, 1.3, 3.2, 3.6, stone) + side(1.32, 6.3, 0.35, 2, 2.3, '#3f2a1c')
    + k.polys([[[1.33, 6.3, 0.35], [1.33, 8.3, 0.35], [1.33, 8.3, 0.75], [1.33, 6.3, 0.75]]], '#5e391d') + box(-0.1, 5.4, 3.95, 1.8, 3.8, 0.4, wood) + box(0, 6, 4.35, 1, 2.6, 10, stone)
    + k.plane('side', 1.33, 7.9, 0.5, R(-1, -5, 34, 7, wood[1], 3) + R(5, -10, 24, 6, wood[2], 3)) + cyl(0.8, 8.4, 4.35, 0.24, 0.7, copper) + cyl(0.8, 6.1, 4.35, 0.2, 0.5, teal);
  // Okno do mesta, vidno ho na širšom displeji
  r += side(0, 10.4, 2.2, 2.4, 2.8, wood[2]) + side(0, 10.6, 2.4, 2, 2.4, lit) + side(0, 11.5, 2.4, 0.16, 2.4, wood[2]);
  // Sudy a police s krčahmi
  r += barrel(k, 9.2, 1.1, 0, 0.85, 1.9) + barrel(k, 2.6, 1, 0, 0.8, 1.8) + cyl(2.6, 1, 1.8, 0.3, 0.6, teal);
  const shelf = (z, from) => front(2.6, 0.02, z - 0.2, 6.4, 0.24, wood[2]) + box(2.6, 0, z, 6.4, 0.7, 0.2, wood)
    + times(7, (i) => { const x = 3 + i * 0.9; const kind = (i + from) % 4; return kind === 1 ? cyl(x + 0.2, 0.35, z + 0.2, 0.26, 0.85, copper) : kind === 2 ? cyl(x + 0.2, 0.35, z + 0.2, 0.22, 0.8, teal) : kind === 3 ? '' : cyl(x + 0.2, 0.35, z + 0.2, 0.24, 0.6, ochre); });
  r += shelf(5.3, 0) + shelf(3.6, 2);
  // Krčmár za pultom
  const [kx, ky] = at(6.3, 2.1, 1);
  r += figure(kx, ky, 2.3, { hair: '#96502c', beard: true, shirt: '#fff3d9', apron: '#b84431' }, { shadow: 0 });
  // Pult
  r += shadow(k, 6.8, 4.1, 86, '#7a4e2b', 0.4) + box(3.6, 2.8, 0, 6, 1.3, 2.1, wood) + times(7, (i) => front(3.6 + 0.86 * i, 4.12, 0, 0.09, 2.1, wood[2])) + box(3.4, 2.6, 2.1, 6.4, 1.7, 0.25, [wood[0], '#b57b47', wood[2]])
    + cyl(4.3, 3.4, 2.35, 0.26, 0.6, ochre) + cyl(5.1, 3.8, 2.35, 0.26, 0.6, ochre) + k.disc(4.3, 3.4, 2.95, 0.2, paper) + k.disc(5.1, 3.8, 2.95, 0.2, paper)
    + k.disc(7.9, 3.4, 2.36, 0.66, '#dcd2ba') + E(...at(7.9, 3.4, 2.62), 12, 8, '#c77a3a') + E(at(7.9, 3.4, 2.62)[0] - 3, at(7.9, 3.4, 2.62)[1] - 3, 4, 2.4, '#e2a062') + cyl(9.1, 3.3, 2.35, 0.24, 0.8, ['#a8445f', '#8b3550', '#6d2840']);
  let s = base('#aa7849') + put(...ROOM, r);
  // Stoly hostí
  s += TABLES.map(([x, y]) => put(x, y, E(4, 6, 48, 25, '#7a4e2b', 'opacity=".4"') + k.cyl(-0.95, -0.95, 0, 0.55, 0.75, wood) + guestTable(k, cyl(0.35, 0.1, 1.37, 0.24, 0.5, ochre)))).join('');
  s += put(256, 560, k.cyl(0, 0, 0, 0.55, 0.75, wood)) + put(130, 484, k.cyl(0, 0, 0, 0.55, 0.75, wood));
  // Dolný okraj pri vysokom displeji
  s += put(30, 640, box(0, 0, 0, 5, 1.2, 0.9, wood)) + put(330, 650, barrel(k, 0, 0, 0, 1.1, 2)) + put(372, 690, barrel(k, 0, 0, 0, 1.1, 2));
  return s;
}

// ---------- Mesto ----------

export function town() {
  const k = iso(15);
  const { at, box, cyl, poly, front, side } = k;
  const shade = (x, y, rx) => E(x, y, rx, rx * 0.5, '#a88f55', 'opacity=".45"');
  let s = base('#e6d19a');
  // Dlažba: riedke kamene po osiach
  const light = [], dark = [];
  for (let a = -14; a < 46; ++a) for (let b = -14; b < 46; ++b) if ((((a * 7 + b * 13) % 5) + 5) % 5 < 2) {
    const [x, y] = at(a * 1.6 - 10, b * 1.6 - 8);
    if (x < -360 || x > 360 || y < 0 || y > 840) continue;
    ((a + b) % 2 ? dark : light).push([[a * 1.6 - 10, b * 1.6 - 8, 0], [a * 1.6 - 8.75, b * 1.6 - 8, 0], [a * 1.6 - 8.75, b * 1.6 - 7.2, 0], [a * 1.6 - 10, b * 1.6 - 7.2, 0]]);
  }
  s += put(195, 40, k.polys(dark, '#dac28a') + k.polys(light, '#eeddb0'));
  // Hradný kopec a zadné domy
  s += P('M-155-40H545V6L330 130L195 52L60 130L-155 6Z', grass) + P('M-155 6L60 130L195 52L330 130L545 6V15L322 143.5L195 70L68 143.5L-155 15Z', '#93ad54');
  s += [[-120, 14, 0], [-80, 40, 1], [-40, 58, 2], [-6, 84, 1], [400, 82, 0], [436, 60, 1], [478, 38, 2], [514, 18, 1], [96, 30, 1], [300, 34, 0], [140, 8, 2], [250, 6, 1]].map(([x, y, kind]) => tree(x, y, 1.05, kind)).join('');
  s += tree(20, 108, 1, 0) + tree(376, 112, 1, 2) + put(150, 74, house(k, 3, 2.6, 2.6, 1.6, ochre, roofRed)) + put(246, 78, house(k, 3, 2.6, 2.4, 1.6, cream, roofRed)) + tree(196, 84, 0.9, 1);
  // Domy na krajoch, vidno ich na širšom displeji
  s += shade(-66, 296, 62) + put(-70, 240, house(k, 4.4, 4, 4.4, 2.4, ochre, roofRed) + [0.6, 2.8].map((x) => front(x, 4.04, 2.6, 0.8, 1, ink)).join('') + front(1.6, 4.04, 0, 1.1, 1.7, wood[2]) + side(4.44, 1.4, 2.6, 0.8, 1, ink));
  s += shade(-74, 442, 62) + put(-80, 384, house(k, 4.4, 4, 3.6, 2.4, cream, roofTeal) + [0.6, 2.8].map((x) => front(x, 4.04, 2, 0.8, 1, ink)).join('') + side(4.44, 1.4, 2, 0.8, 1, lit));
  s += shade(462, 372, 66) + put(460, 310, house(k, 4.6, 4.2, 4.6, 2.5, cream, roofRed) + [0.6, 2, 3.4].map((x) => front(x, 4.24, 2.8, 0.8, 1, ink)).join('') + front(1.8, 4.24, 0, 1.1, 1.8, wood[2]));
  s += shade(478, 556, 66) + put(476, 492, house(k, 4.6, 4.2, 4, 2.5, ochre, roofTeal) + [0.6, 3.4].map((x) => front(x, 4.24, 2.4, 0.8, 1, lit)).join(''));
  // Úrad
  s += shade(82, 210, 64) + put(78, 162, house(k, 4.6, 4, 4, 2.4, cream, roofTeal) + front(0.6, 4.04, 2.4, 0.8, 1, ink) + front(3.2, 4.04, 2.4, 0.8, 1, ink) + front(3.2, 4.04, 0.5, 0.8, 1, ink) + front(1.7, 4.04, 0, 1.1, 1.7, wood[2]) + side(4.64, 0.8, 2.4, 0.8, 1, ink) + side(4.64, 2.4, 2.4, 0.8, 1, ink)
    + front(1.8, 4.06, 2.1, 0.9, 1.7, rust[0]) + k.plane('front', 2.25, 4.06, 3, P('M-4.5-5H4.5V2Q4.5 6 0 8Q-4.5 6-4.5 2Z', paper)));
  // Mestská veža
  const clock = (color) => C(0, 0, 11, color) + L('M0 0V-7M0 0L4 4', ink, 2);
  s += shade(198, 254, 36) + put(196, 222, box(0, 0, 0, 2.6, 2.6, 6.6, stone) + box(-0.2, -0.2, 6.6, 3, 3, 0.6, stone) + k.spire(-0.3, -0.3, 7.2, 3.2, 3.4, roofRed) + front(0.8, 2.62, 0, 1, 1.6, ink) + front(1.05, 2.62, 3, 0.5, 1, ink) + side(2.62, 1, 3, 0.5, 1, ink)
    + k.plane('front', 1.3, 2.62, 5.4, clock(paper)) + k.plane('side', 2.62, 1.3, 5.4, `<g transform="scale(-1 1)">${clock(cream[2])}</g>`));
  // Hostinec
  s += shade(316, 236, 82) + put(308, 172, house(k, 5.6, 4.8, 5.4, 2.8, ochre, roofRed) + box(3.6, 2.7, 6.7, 0.8, 0.8, 1.6, stone) + [0.6, 2.4, 4.2].map((x) => front(x, 4.84, 3.4, 0.8, 1, lit)).join('') + front(0.6, 4.84, 0.9, 0.8, 1, lit) + front(4.2, 4.84, 0.9, 0.8, 1, lit) + front(2.2, 4.84, 0, 1.3, 2.1, wood[2])
    + [0.8, 2.9].map((y) => side(5.64, y, 3.4, 0.8, 1, lit) + side(5.64, y, 0.9, 0.8, 1, lit)).join('') + barrel(k, 0.4, 5.9, 0, 0.55, 1.1) + barrel(k, 1.7, 6.2, 0, 0.55, 1.1));
  s += L('M240 290V246H256', wood[2], 4) + R(243, 250, 26, 26, paper, 4) + G(245, 251, 1, R(5, 8, 11, 12, '#e2a53a', 2) + L('M16 11H19V16H16', '#e2a53a', 2) + R(4, 5, 13, 5, '#f3e3bd', 2.5));
  // Stánky
  const wares = ([lighter, darker], i) => box(0.35 + i * 1.63, 2.95, 1.6, 1.4, 1.4, 0.25, [soil[2], wood[1], wood[2]])
    + [[0.4, 0.4], [1, 0.45], [0.45, 1], [1, 1.02]].map(([a, b]) => { const [x, y] = at(0.35 + i * 1.63 + a, 2.95 + b, 1.95); return C(x, y, 4.6, darker) + C(x - 1, y - 1.3, 2.6, lighter); }).join('');
  const stall = (cloth, goods, who) => box(0.3, 0.2, 0, 0.3, 0.3, 5, wood) + box(6.4, 0.2, 0, 0.3, 0.3, 5, wood) + who + box(0.3, 2.3, 0, 0.3, 0.3, 4.6, wood) + box(6.4, 2.3, 0, 0.3, 0.3, 4.6, wood) + box(0.1, 2.7, 0, 6.8, 1.9, 1.6, wood) + [1.4, 2.8, 4.2, 5.6].map((x) => front(x, 4.62, 0, 0.08, 1.6, wood[2])).join('') + goods.map(wares).join('')
    + times(7, (i) => poly([[i, -0.2, 5.7], [i + 1, -0.2, 5.7], [i + 1, 2.9, 4.7], [i, 2.9, 4.7]], i % 2 ? cream[0] : cloth[0]) + front(i, 2.9, 4.2, 1, 0.5, i % 2 ? cream[1] : cloth[1])) + poly([[7, -0.2, 5.7], [7, 2.9, 4.7], [7, 2.9, 4.2], [7, -0.2, 5.2]], cloth[2]);
  const seller = at(3.2, 1.6);
  s += shade(98, 392, 76) + put(82, 344, stall(rust, [['#dfe6e4', '#8fa3aa'], ['#c9a27f', '#87552d'], ['#f2a57c', '#c9622f'], ['#b9c6cb', '#647b84']], figure(...seller, 1.3, { hair: '#3b2a22', shirt: '#5f9a4e' })));
  s += shade(312, 442, 76) + put(296, 392, stall(leaf, [['#a9d18c', '#5f9a4e'], ['#f7d78a', '#e39a35'], ['#ffffff', '#dcd2ba'], ['#e58870', '#b84431']], figure(...seller, 1.3, { hair: '#7a4630', shirt: teal[1] })));
  // Ľudia na námestí
  s += figure(206, 352, 1.3, { hair: '#7a4630', shirt: '#e39a35' }) + figure(230, 362, 1.2, { hair: '#3b2a22', shirt: '#a34a20' }) + figure(200, 312, 1.15, { hair: '#b5793e', shirt: teal[1] });
  // Tabuľa so zákazkami
  s += shade(306, 602, 36) + put(304, 588, box(-1.7, 0, 0, 0.3, 0.3, 4, wood) + box(1.7, 0, 0, 0.3, 0.3, 4, wood) + box(-1.7, 0.3, 1.3, 3.7, 0.2, 2.5, [wood[0], soil[0], wood[2]]) + front(-1.3, 0.52, 2.4, 0.9, 1.1, paper) + front(0.1, 0.52, 2.6, 0.9, 0.9, paper) + front(-0.5, 0.52, 1.5, 1, 0.7, paper) + k.roof(-2, -0.5, 4, 4.3, 1.5, 0.8, roofRed, wood[2]));
  // Hradby, za nimi cesta a Dunaj
  const shift = -14;
  s += put(0, shift, P('M-155 476.5L545 880.5V914H-155Z', grass) + P('M-155 548L198 752L460 914H-155Z', '#e6d193') + P('M-155 560L190 759L438 914H-155Z', water) + P('M-155 560L190 759L438 914H424L186 766L-155 569Z', waterDark) + L('M-70 660L-40 677M10 740L48 762M-110 720L-76 740M100 820L132 838M-30 830L0 847', foam, 4));
  const wall = (x, w) => box(x, 0, 0, w, 1, 2.6, stone) + times(Math.floor(w / 1.5), (i) => box(x + i * 1.5 + 0.2, 0, 2.6, 0.8, 1, 0.6, stone));
  s += put(-14, 552 + shift, wall(-12, 23));
  s += put(0, shift, P('M150 668L196 642L240 667L160 713L114 687Z', road))
    + put(137, 700 + shift, box(-0.6, 0, -0.1, 3, 8, 0.3, wood) + times(8, (i) => k.flat(-0.6, i + 0.9, 0.21, 3, 0.09, wood[2])) + box(-0.7, 7.4, -0.5, 0.35, 0.35, 1.5, wood) + box(2.2, 7.4, -0.5, 0.35, 0.35, 1.5, wood));
  s += put(-14, 552 + shift, box(11, -0.4, 0, 2.2, 1.8, 4.6, stone) + k.spire(10.8, -0.6, 4.6, 2.6, 2.4, roofRed) + box(13.2, 0, 0, 2.8, 1, 3.8, stone) + front(13.4, 1.02, 0, 2.4, 2.6, ink) + front(13.4, 1.03, 2.1, 2.4, 0.5, wood[2]) + [13.4, 14.2, 15].map((x) => box(x, 0, 3.8, 0.6, 1, 0.5, stone)).join('') + box(16, -0.4, 0, 2.2, 1.8, 4.6, stone) + k.spire(15.8, -0.6, 4.6, 2.6, 2.4, roofRed) + wall(18.2, 27));
  s += put(0, shift, tree(24, 622, 0.95, 1) + tree(52, 646, 0.85, 0) + tree(262, 690, 0.9, 2) + tree(-50, 582, 1, 2) + tree(-100, 550, 1, 1) + tree(300, 722, 0.95, 1) + tree(346, 744, 0.95, 0) + tree(400, 780, 1, 1));
  return s;
}

// ---------- Studňa ----------

/** Studňa zblízka, stred spodku je v bode (0, 0). */
const bigWell = (k) => {
  const { box, front, side } = k;
  const blocks = [0.38, 0.76, 1.14].map((z) => front(-1.6, 1.62, z, 3.2, 0.035, stone[2]) + side(1.62, -1.6, z, 3.2, 0.035, darkStone[2])).join('')
    + [[-0.8, 0], [0.5, 0], [-0.2, 0.38], [1, 0.38], [-1, 0.76], [0.3, 0.76], [-0.4, 1.14], [0.9, 1.14]].map(([a, z]) => front(a, 1.62, z, 0.035, 0.38, stone[2]) + side(1.62, a, z, 0.035, 0.38, darkStone[2])).join('');
  return box(-1.6, -1.6, 0, 3.2, 3.2, 1.52, stone) + blocks + k.flat(-1.2, -1.2, 1.53, 2.4, 2.4, '#6f6b60') + clip(`<path d="${k.shape([[-1.2, -1.2, 1.53], [1.2, -1.2, 1.53], [1.2, 1.2, 1.53], [-1.2, 1.2, 1.53]])}"/>`, k.side(-1.2, -1.2, 0.2, 2.4, 1.4, '#8c887b') + k.front(-1.2, -1.2, 0.2, 2.4, 1.4, '#a9a598') + k.flat(-1.2, -1.2, 1, 2.4, 2.4, water) + k.flat(-0.5, -0.2, 1.01, 0.9, 0.08, foam) + k.flat(0.1, 0.4, 1.01, 0.7, 0.08, foam))
    + box(-1.5, -0.17, 1.52, 0.34, 0.34, 2.6, wood)
    // Rumpál s lanom a vedrom
    + k.polys([[[-1.2, -0.12, 3.5], [1.2, -0.12, 3.5], [1.2, 0.12, 3.5], [-1.2, 0.12, 3.5]]], wood[0]) + front(-1.2, 0.12, 3.24, 2.4, 0.28, wood[1]) + front(-0.32, 0.14, 3.22, 0.64, 0.32, '#e7c08c')
    + (() => { const [a, b] = k.at(0.05, 0.14, 3.24); const [, d] = k.at(0.05, 0.14, 2.3); return L(`M${a} ${b}V${d}`, '#e7c08c', 2.6); })()
    + k.cyl(0.05, 0.14, 1.72, 0.3, 0.5, wood) + k.band(0.05, 0.14, 1.84, 0.31, 0.08, iron) + k.disc(0.05, 0.14, 2.22, 0.22, water)
    + box(1.18, -0.17, 1.52, 0.34, 0.34, 2.6, wood)
    + (() => { const [a, b] = k.at(1.56, 0, 3.38); return L(`M${a} ${b}l13 7.5v20l9 5`, iron[2], 5); })()
    + k.roof(-1.85, -1.25, 4.05, 3.7, 2.5, 1.5, roofRed, wood[2], 0.22);
};
export function well() {
  const k = iso(40);
  const near = iso(15);
  let s = base(grass);
  s += P('M195 90L545 292V560L195 762L-155 560V292Z', grassLight) + P('M-155 700L60 824L-155 900Z', grassDark) + P('M545 640L330 764L545 888Z', grassDark);
  // Vydláždené okolie a chodník
  s += put(195, 404, k.flat(3, -1.3, 0, 14, 2.6, road) + k.flat(-1.3, 3, 0, 2.6, 14, road) + k.flat(-3, -3, 0, 6, 6, '#d9cfa8') + k.polys(times(36, () => ' ').split(' ').slice(1).map((_, i) => [Math.floor(i / 6) - 3, (i % 6) - 3]).filter(([a, b]) => (a + b) % 2).map(([a, b]) => [[a + 0.06, b + 0.06, 0], [a + 0.94, b + 0.06, 0], [a + 0.94, b + 0.94, 0], [a + 0.06, b + 0.94, 0]]), '#c9bd92'));
  // Vzadu plot, sad a dielňa
  s += [[-130, 190, 1], [-88, 168, 0], [-44, 182, 1], [2, 158, 2], [44, 176, 1], [86, 150, 0], [306, 148, 1], [350, 168, 2], [394, 152, 1], [440, 176, 0], [486, 162, 1], [530, 190, 2], [-150, 250, 2], [-100, 236, 1], [-52, 246, 0], [20, 232, 1], [366, 232, 0], [420, 246, 1], [474, 240, 2], [524, 262, 1]].map(([x, y, kind]) => tree(x, y, 1.5, kind)).join('');
  s += E(200, 432, 150, 78, '#9f9566', 'opacity=".55"') + put(195, 404, bigWell(k));
  // Žľab pre zvieratá vľavo
  s += put(48, 470, E(4, 26, 58, 26, grassShade) + near.box(-1, -1, 0, 6, 2.2, 1.4, wood) + near.flat(-0.6, -0.6, 1.42, 5.2, 1.4, water) + near.flat(0.4, -0.1, 1.43, 1.6, 0.12, foam));
  s += rock(352, 420, 1.7) + rock(376, 440, 1.1) + bush(-6, 420, 1.7, 1) + bush(396, 570, 1.6, 0) + bush(20, 640, 1.5, 1) + tree(-60, 560, 1.7, 0) + tree(456, 520, 1.7, 1) + tree(-110, 690, 1.7, 1) + tree(500, 800, 1.7, 2);
  s += [[72, 590], [92, 604], [58, 612], [330, 520], [348, 536], [150, 690], [174, 700], [250, 760], [-20, 700], [-2, 716], [40, 760]].map(([x, y], i) => G(x, y, 1.7, flower(0, 0, ['#fff8e6', '#d9533b', '#ffd56b'][i % 3]))).join('');
  s += [[110, 640], [26, 540], [366, 610], [300, 780], [60, 700], [210, 720], [420, 660], [120, 800], [-60, 620], [200, 830], [330, 830]].map(([x, y]) => G(x, y, 1.6, tuft(0, 0))).join('');
  return s;
}

// ---------- Dvor ----------

export function yard() {
  const k = iso(15);
  const { box, front, side } = k;
  let s = base(grass);
  s += P('M195 92L545 294V470L195 672L-155 470V294Z', grassLight) + P('M-155 610L20 711L-155 812Z', grassDark);
  // Vychodená zem a cesta
  s += P('M195 236L390 349L460 389L392 428L195 340L-2 428L-70 389Z', earth) + P('M262 584L300 562L545 703V781Z', road) + P('M126 506L160 487L300 566L266 586Z', road);
  // Sad za plotom
  s += [[-130, 188, 0], [-92, 166, 1], [-52, 150, 2], [-20, 132, 1], [-140, 230, 1], [-100, 212, 2], [-60, 194, 1], [14, 116, 1], [52, 104, 0], [92, 92, 2], [130, 84, 1], [170, 70, 0], [214, 66, 1], [262, 84, 1], [300, 94, 0], [340, 104, 2], [378, 120, 1], [414, 134, 0], [452, 150, 1], [492, 168, 2], [530, 190, 1], [28, 154, 2], [70, 134, 1], [326, 138, 1], [366, 156, 0], [408, 184, 2], [450, 204, 1], [500, 224, 0]].map(([x, y, kind]) => tree(x, y, 1.08, kind)).join('');
  s += put(195, 96, side(0, 0, 0.5, 28, 0.25, wood[2]) + side(0, 0, 1.1, 28, 0.25, wood[2]) + front(0, 0, 0.5, 28, 0.25, wood[1]) + front(0, 0, 1.1, 28, 0.25, wood[1])
    + times(14, (i) => box(-0.12, i * 2, 0, 0.28, 0.28, 1.7, wood)) + times(14, (i) => box(i * 2, -0.12, 0, 0.28, 0.28, 1.7, wood)));
  s += put(192, 292, waterBarrel(k, 0, 0, 0.65, 1.3));
  s += put(-60, 372, hay(k, 0, 0, 1.2)) + put(452, 380, hay(k, 0, 0, 1.2)) + tree(-120, 470, 1.1, 1) + tree(-80, 560, 1.1, 0) + tree(500, 480, 1.1, 1) + tree(470, 560, 1.05, 2) + bush(-30, 640, 1.1, 1);
  s += figure(196, 548, 1.4, smithLook) + put(222, 544, k.cyl(0, 0, 0, 0.4, 0.7, iron));
  // Predný plot, brána a za ňou Dunaj
  s += P('M545 572L-10 893V914H545Z', '#e6d193') + P('M545 590L-14 914H545Z', water) + P('M545 590L-14 914H2L545 599Z', waterDark) + L('M470 680L430 703M520 740L486 760M390 770L356 790M300 850L262 872M440 840L410 857', foam, 4);
  const rail = (from, length) => side(0, from, 0.5, length, 0.25, wood[2]) + side(0, from, 1.1, length, 0.25, wood[2]) + times(Math.floor(length / 1.8) + 1, (i) => box(-0.12, from + i * 1.8, 0, 0.28, 0.28, 1.7, wood));
  s += put(404, 534, rail(-12, 17) + rail(9.4, 34) + box(-0.2, 5.2, 0, 0.55, 0.55, 4, wood) + box(-0.2, 9.2, 0, 0.55, 0.55, 4, wood) + box(-0.25, 4.9, 4, 0.65, 5.2, 0.5, wood));
  s += tree(214, 690, 0.9, 0) + tree(166, 680, 0.9, 1) + tree(20, 740, 1, 1) + tree(64, 762, 0.95, 2) + tree(-60, 720, 1.1, 1);
  return s;
}
