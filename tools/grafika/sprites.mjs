// Obrázky, ktoré sa kladú na pozadia. Bod (0, 0) je miesto, kam ich hra postaví; view je výrez okolo neho.
import {
  C, E, G, L, P, R, brass, clip, copper, cream, darkStone, ink, iron, iso, leaf, lit, n1, ochre, paper, put, roofRed, roofStraw, roofTeal, rust, soil, steel,
  stone, straw, teal, times, water, wetSoil, white, wood,
} from './svg.mjs';
import {
  anvil, bust, chick, clientLooks, copperOre, cow, deadCow, deadHen, deadPig, figure, hen, house, ironOre, looks, pig, redHen, rock, smithLook,
} from './props.mjs';
import { guestTable, windowHole } from './places.mjs';
import { icons } from './icons.mjs';
import { picture, pieces } from './pieces.mjs';

const room = iso(24);
const small = iso(15);
const levels = (count, draw) => Array.from({ length: count }, (_, level) => draw(level));

// ---------- Dielňa, súradnice sú od rohu miestnosti ----------

function bed(level) {
  const { box } = room;
  const [blanket, fold] = [[['#a08a6a', '#85704f', '#6b593d'], null], [leaf, cream], [teal, ochre], [rust, brass]][level];
  const high = [1.5, 2, 2.4, 3][level];
  const mattress = level ? cream : straw;
  let s = box(10.6, 3.9, 0, 3, 0.3, high, wood);
  if (level === 3) s += [10.6, 13.3].map((x) => box(x, 3.88, high, 0.3, 0.34, 0.35, brass)).join('') + room.front(11.2, 4.22, 2.2, 1.8, 0.5, wood[0]);
  s += box(10.6, 4.2, 0.3, 3, 4.6, 0.7, wood) + box(10.7, 4.3, 1, 2.8, 4.4, level ? 0.34 : 0.22, mattress);
  s += level === 3 ? box(10.85, 4.45, 1.34, 1.2, 1, 0.4, white) + box(12.2, 4.45, 1.34, 1.2, 1, 0.4, white) : box(11, 4.5, level ? 1.34 : 1.22, 2.2, 1, level ? 0.35 : 0.22, level ? white : ['#d9c79c', '#c3ae7e', '#a89360']);
  s += box(10.65, 5.8, 1.02, 2.9, 2.95, level ? 0.48 : 0.34, blanket);
  if (fold) s += box(10.65, level === 1 ? 5.8 : 8, 1.04, 2.9, 0.5, 0.49, fold);
  if (level === 3) s += box(10.65, 6.3, 1.04, 2.9, 0.25, 0.49, fold);
  s += box(10.6, 8.8, 0, 3, 0.3, [1.1, 1.4, 1.6, 1.8][level], wood);
  if (level === 3) s += [10.6, 13.3].map((x) => box(x, 8.78, 1.8, 0.3, 0.34, 0.3, brass)).join('');
  return s;
}
/** Znak kováča nad nástenkou podľa prestíže. */
function banner(level) {
  const { front } = room;
  const shoe = (color, w) => L('M-7 8C-11-2-7-10 0-10C7-10 11-2 7 8', color, w);
  const at = (body) => room.plane('front', 4.65, 0, 5.95, body);
  if (!level) return at(P('M-20-20H20V14L10 24L0 14L-10 24L-20 14Z', rust[1]) + R(-22, -24, 44, 5, wood[2], 2) + shoe(lit, 3.4));
  if (level === 1) return at(P('M-28-22H28V20L14 30L0 20L-14 30L-28 20Z', teal[1]) + P('M-28-22H-23V17L-28 20ZM28-22H23V17L28 20Z', lit) + R(-31, -26, 62, 5, wood[2], 2) + G(0, -1, 1.3, shoe(lit, 3.2)));
  return front(3.05, 0, 7.02, 3.2, 0.2, brass[1]) + at(P('M-34-22H34V18L17 30L0 18L-17 30L-34 18Z', rust[1]) + P('M-34-22H-28V14L-34 18ZM34-22H28V14L34 18Z', lit) + L('M-28-18H28', lit, 2.4)
    + P('M-15-14H15V2Q15 13 0 20Q-15 13-15 2Z', paper) + G(0, 1, 1.05, shoe(teal[1], 3.6)) + C(-31, -25, 3.4, lit) + C(31, -25, 3.4, lit));
}
/** Polica s ukážkami nad okienkom podľa dizajnu. */
function shelf(level) {
  const { front, box } = room;
  const plank = front(6.9, 0.02, 5.32, 2.5, 0.22, wood[2]) + box(6.9, 0, 5.54, 2.5, 0.55, 0.14, wood);
  const at = (x, z, body) => room.plane('front', x, 0.3, z, body);
  const shoe = at(7.4, 6.05, L('M-6 8C-10-2-6-9 0-9C6-9 10-2 6 8', iron[1], 4));
  const goblet = room.cyl(8.1, 0.3, 5.68, 0.18, 0.5, level ? brass : copper);
  const dagger = at(8.9, 6.15, P('M-2.4-13L0-18L2.4-13V6H-2.4Z', steel[1]) + R(-6, 5, 12, 3, level ? lit : wood[2], 1) + R(-1.8, 7, 3.6, 7, wood[2], 1));
  if (!level) return plank + shoe + goblet;
  if (level === 1) return plank + shoe + goblet + dagger;
  return plank + shoe + goblet + dagger + at(8.15, 7.15, `<g transform="rotate(-32)">${P('M-24-2.4L-28 0L-24 2.4H8V-2.4Z', steel[1]) + R(8, -6, 3, 12, lit, 1) + R(11, -1.8, 9, 3.6, wood[2], 1)}</g><g transform="rotate(212)">${P('M-24-2.4L-28 0L-24 2.4H8V-2.4Z', steel[0]) + R(8, -6, 3, 12, lit, 1) + R(11, -1.8, 9, 3.6, wood[2], 1)}</g>` + C(0, 0, 5, lit) + C(0, 0, 2.6, rust[1]));
}
/** Klient v okienku, orezaný rámom okna. */
const clientWindow = (look) => {
  const [x, y] = room.at(8.4, 0, 1.95);
  return clip(`<path d="${windowHole(room)}"/>`, figure(x, y + 7, 1.72, look, { shadow: 0, eyes: true }));
};

// ---------- Náradie: ruka drží v bode (0, 0), hlava je vľavo a úder smeruje nadol ----------

const metals = [['#9aabb0', '#6d8189', '#4d626b'], ['#bccbcf', '#8da0a7', '#66797f'], ['#f0f4f2', '#bdcace', '#8fa1a8']];
const handle = (from, to, half = 4.4) => P(`M${from} ${-half}L${to} ${-half - 0.6}V${half + 0.6}L${from} ${half}Z`, wood[1]) + P(`M${from} ${-half}L${to} ${-half - 0.6}V-1.2L${from}-1.2Z`, wood[0]) + R(from < to ? to - 5 : to, -half - 1, 5, half * 2 + 2, wood[2], 2);
function pickaxe(level) {
  const [light, middle, dark] = metals[level];
  return handle(-106, 14) + P('M-100-50Q-84-26-86 0Q-88 28-106 52Q-114 24-114 0Q-114-26-100-50Z', middle) + P('M-100-50Q-112-24-111 0Q-110 26-106 52Q-114 24-114 0Q-114-26-100-50Z', light) + P('M-92-22Q-84-10-86 0Q-87 20-96 36Q-94 16-94 0Q-94-12-92-22Z', dark)
    + R(-117, -9, 34, 18, dark, 3) + R(-114, -7, 28, 6, light, 2) + (level ? R(-80, -5.6, 6, 11.2, level === 2 ? lit : iron[0], 1.5) : '');
}
function axe(level) {
  const [light, middle, dark] = metals[level];
  return handle(-108, 14) + P('M-110-14H-86V8Q-80 28-66 40Q-96 58-128 42Q-112 26-110 8Z', middle) + P('M-66 40Q-96 58-128 42Q-124 38-121 34Q-96 47-72 35Q-69 38-66 40Z', light) + R(-112, -16, 28, 12, dark, 3) + R(-110, -14.5, 24, 4.5, light, 2)
    + (level ? R(-80, -5.6, 6, 11.2, level === 2 ? lit : iron[0], 1.5) : '');
}
const hammer = handle(-104, 14, 5) + P('M-121-24L-116-30H-86L-91-24Z', '#b9c6ca') + R(-121, -24, 30, 50, '#8fa3aa') + P('M-91-24L-86-30V20L-91 26Z', '#5f7780') + R(-121, 15, 30, 11, '#b9c6ca') + P('M-91 15L-86 9V20L-91 26Z', '#82949a') + R(-121, -24, 5, 50, '#a9b9bd') + R(-112, -5.5, 14, 11, '#5f7780', 2);

/** Náradie opreté o polená: krompáč na zemi, sekera zaťatá navrchu. */
const leaning = (tool, level) => (tool === 'pickaxe' ? `<g transform="rotate(68) scale(.62)">${pickaxe(level)}</g>` : clip(R(-70, -90, 100, 72, '#000'), `<g transform="rotate(38) scale(.5)">${axe(level)}</g>`) + clip(R(-30, -30, 60, 60, '#000'), `<g transform="rotate(38) scale(.5)">${axe(level)}</g>`));

// ---------- Dvor ----------

function plot(frame) {
  const { at, box, poly } = small;
  const wet = frame === 4 || frame === 5;
  const dry = frame > 5;
  const ground = wet ? wetSoil : dry ? ['#b08a5c', '#93704a', '#775a3a'] : soil;
  const ridge = wet ? ['#7d4e2d', wetSoil[1], wetSoil[2]] : dry ? ['#c4a071', '#a3805a', '#80623f'] : ['#a56f47', soil[1], soil[2]];
  const nine = (draw) => [0.85, 2.15, 3.45].map((y) => [0.8, 1.75, 2.7, 3.65].map((x, i) => draw(...at(x, y, 0.5), i + y)).join('')).join('');
  const stem = '#457a3a';
  const plants = {
    1: (a, b) => L(`M${a} ${b}V${b - 4}`, stem, 1.8) + E(a - 2.4, b - 4.6, 2.8, 1.5, leaf[0]) + E(a + 2.4, b - 5, 2.8, 1.5, leaf[1]),
    2: (a, b) => put(a, b, L('M0 0V-5', stem, 2) + P('M0-5C-9-6-8-13-6-13C-2-12 0-9 0-5C0-9 2-12 6-13C8-13 9-6 0-5Z', leaf[1]) + P('M0-6C-2-11 0-16 1-16C4-13 2-8 0-6Z', leaf[0])),
    3: (a, b) => C(a, b - 5, 7.4, leaf[1]) + C(a, b - 6, 5, leaf[0]) + C(a + 0.5, b - 6, 2.2, '#c5e0a4'),
    6: (a, b) => L(`M${a} ${b}Q${a} ${b - 4} ${a + 3} ${b - 3}`, '#9a8a3c', 1.8) + E(a + 4, b - 1.6, 2.6, 1.4, '#b5a04a'),
    7: (a, b) => put(a, b, L('M0 0Q-1-6 3-7', '#8f8440', 2) + P('M2-7C-6-8-9-2-8 0C-4 0 1-3 2-7ZM2-7C8-8 11-2 10 0C6 0 3-3 2-7Z', '#b5a04a')),
  };
  plants[4] = plants[1];
  plants[5] = plants[2];
  return poly([[-0.35, -0.35, 0], [4.85, -0.35, 0], [4.85, 4.85, 0], [-0.35, 4.85, 0]], '#93ad54') + box(0, 0, 0, 4.5, 4.5, 0.25, ground)
    + [0.85, 2.15, 3.45].map((y) => box(0.3, y - 0.35, 0.25, 3.9, 0.7, 0.22, ridge)).join('') + (frame ? nine(plants[frame]) : '');
}
/** Miesto na stavbu: kolíky so šnúrou a doska. */
const site = (w, d) => {
  const { box, flat } = small;
  const [x, y] = [w / 2, d / 2];
  const rope = (from, to) => { const a = small.at(...from, 0.8); const b = small.at(...to, 0.8); return L(`M${a.join(' ')}Q${n1((a[0] + b[0]) / 2)} ${n1((a[1] + b[1]) / 2 + 5)} ${b.join(' ')}`, '#fff3d9', 1.6); };
  const stake = (a, b) => box(a - 0.12, b - 0.12, 0, 0.24, 0.24, 1.1, wood);
  return flat(-x, -y, 0, w, d, '#d6c98f') + flat(-x + 0.3, -y + 0.3, 0.01, w - 0.6, d - 0.6, '#e0d59f') + stake(-x, -y) + rope([-x, -y], [x, -y]) + rope([-x, -y], [-x, y]) + stake(x, -y) + stake(-x, y)
    + box(-1.5, -0.9, 0, 3, 0.4, 0.25, wood) + box(-1.5, -0.4, 0, 3, 0.4, 0.25, wood) + box(-1.2, -0.7, 0.25, 3, 0.4, 0.25, wood) + rope([x, -y], [x, y]) + rope([-x, y], [x, y]) + stake(x, y);
};
function coop(level) {
  const { box, front, side, poly } = small;
  if (!level) return site(4, 3.4);
  const [w, d, h] = [[3.4, 3, 2.1], [4.2, 3.5, 2.4], [5, 4, 2.7]][level - 1];
  const [x, y] = [-w / 2, -d / 2];
  const shade = E(3, 10, w * 15, w * 7.4, '#8fae55', 'opacity=".8"');
  const legs = [[x + 0.1, y + 0.1], [x + 0.1, -y - 0.45], [-x - 0.45, -y - 0.45]].map(([a, b]) => box(a, b, 0, 0.35, 0.35, 0.9, wood)).join('');
  const ramp = [0.36, 0.86, 1.36].map((far) => poly([[x + 0.4, -y + far, 0.95 - far * 0.51], [x + 1.5, -y + far, 0.95 - far * 0.51], [x + 1.5, -y + far + 0.14, 0.88 - far * 0.51], [x + 0.4, -y + far + 0.14, 0.88 - far * 0.51]], wood[2])).join('');
  return shade + legs + box(x, y, 0.9, w, d, h, ochre) + times(Math.floor(w) - 1, (i) => front(x + 1.1 + i * 1.05, -y + 0.02, 0.9, 0.07, h, wood[1])) + small.roof(x, y, 0.9 + h, w, d, 1.5 + level * 0.18, roofRed, ochre[2])
    + front(x + 0.4, -y + 0.04, 1, 1.1, 1.4, ink) + times(level, (i) => (x + 2.1 + i * 1.15 < -x - 0.5 ? front(x + 2.1 + i * 1.15, -y + 0.04, 1.8, 0.75, 0.75, ink) : '')) + side(-x + 0.04, -0.5, 1.8, 1, 0.85, ink)
    + poly([[x + 0.4, -y + 0.04, 0.95], [x + 1.5, -y + 0.04, 0.95], [x + 1.5, -y + 1.9, 0], [x + 0.4, -y + 1.9, 0]], wood[0]) + ramp;
}
function shed(level) {
  const { box, front, side } = small;
  if (!level) return site(5, 4);
  const [w, d, h] = [[4.3, 3.6, 2.2], [5.1, 4.1, 2.5], [5.9, 4.6, 2.7]][level - 1];
  const [x, y] = [-w / 2, -d / 2];
  const doorX = x + w * 0.27;
  const door = level === 1 ? 1.9 : 2.5;
  return E(3, 12, w * 14.2, w * 6.8, '#8fae55', 'opacity=".8"') + box(x, y, 0, w, d, 0.8, stone) + box(x, y, 0.8, w, d, h, wood) + [0.16, 0.84].map((part) => front(x + w * part, -y + 0.02, 0.8, 0.08, h, wood[2])).join('')
    + small.roof(x, y, 0.8 + h, w, d, 2.1 + level * 0.22, roofStraw, wood[2]) + front(doorX, -y + 0.02, 0, door, 2.4, ink) + front(doorX - 0.2, -y + 0.03, 0, 0.22, 2.6, wood[0]) + front(doorX + door, -y + 0.03, 0, 0.22, 2.6, wood[0]) + front(doorX - 0.2, -y + 0.03, 2.4, door + 0.42, 0.22, wood[0])
    + side(-x + 0.02, -0.7, 1.6, 1.1, 0.85, ink) + (level === 3 ? side(-x + 0.02, 1, 1.6, 0.8, 0.85, ink) : '') + (level > 1 ? put(...small.at(-x - 0.9, -y + 0.7), small.cyl(0, 0, 0, 0.62, 0.55, straw)) : '');
}
/** Pec: pri práci je otvor rozžeravený, oheň a dym kreslí hra. */
export const furnaceSize = [[3.2, 1.9], [3.8, 2.4], [4.4, 2.7]];
function furnace(level, working) {
  const { box, front, side, at } = small;
  const [w, h] = furnaceSize[level];
  const m = -w / 2;
  const step = w * 0.13;
  let s = E(5, 9, w * 16.5, w * 7.6, '#8fae55', 'opacity=".8"') + box(m, m, 0, w, w, h, stone) + [0.34, 0.68].map((part) => front(m, -m + 0.02, h * part, w, 0.05, stone[2]) + side(-m + 0.02, m, h * part, w, 0.05, darkStone[2])).join('')
    + box(m + step, m + step, h, w - step * 2, w - step * 2, h * 0.5, stone) + box(m + step * 2.2, m + step * 2.2, h * 1.5, w - step * 4.4, w - step * 4.4, h * 0.5, [soil[2], stone[1], stone[2]]);
  if (level === 2) s += front(m, -m + 0.03, h * 0.82, w, 0.2, iron[1]) + side(-m + 0.03, m, h * 0.82, w, 0.2, iron[2]);
  const door = w * 0.42;
  s += front(-door / 2 - 0.2, -m + 0.03, 0, door + 0.4, h * 0.72, darkStone[2]) + front(-door / 2, -m + 0.04, 0, door, h * 0.62, working ? '#7a2c17' : ink);
  const [a, b] = at(-m + 0.9, 0.5);
  return s + put(a, b, box(0, 0, 0, 1.3, 1.3, 0.7, wood)) + [[0.3, 0.4, 0], [0.9, 0.5, 1], [0.6, 0.95, 0]].map(([x, y, kind]) => { const [c, e] = at(-m + 0.9 + x, 0.5 + y, 0.75); return rock(c, e, 0.42, kind ? copperOre : ironOre); }).join('');
}

// ---------- Studňa, tavenie ----------

function bucket(level) {
  const k = iso(24);
  const [r, h] = [[0.55, 0.85], [0.68, 1.05], [0.82, 1.25]][level];
  const metal = level === 2 ? brass : iron;
  const [x, y] = k.at(0, 0, h);
  const wide = r * 1.2247 * 24;
  return E(4, 3, wide * 1.3, wide * 0.68, '#8a7f58', 'opacity=".55"') + k.cyl(0, 0, 0, r, h, wood) + k.band(0, 0, h * 0.14, r * 1.02, h * 0.12, metal) + k.band(0, 0, h * 0.72, r * 1.02, h * 0.12, metal) + k.disc(0, 0, h, r * 0.82, water)
    + `<path d="M${n1(x - wide)} ${n1(y)}C${n1(x - wide)} ${n1(y - wide * 1.5)} ${n1(x + wide)} ${n1(y - wide * 1.5)} ${n1(x + wide)} ${n1(y)}" fill="none" stroke="${metal[1]}" stroke-width="3"/>`;
}
/** Mechy zboku: dýza vľavo hore, open je otvorenie od 0 do 1. */
function bellows(open) {
  const angle = 5 + open * 21;
  const rad = (angle * Math.PI) / 180;
  const end = [n1(-52 + 118 * Math.cos(rad)), n1(6 - 118 * Math.sin(rad))];
  const fold = (part) => { const a = rad * part; const x = -52 + 112 * Math.cos(a); const y = 6 - 112 * Math.sin(a); return L(`M-44 6L${n1(x)} ${n1(y)}`, '#5e2a2a', 2.2); };
  return E(6, 30, 78, 13, '#000000', 'opacity=".16"') + P('M-52-4L-92-16V-7L-52 14Z', iron[1]) + P('M-52-4L-92-16V-12L-52 3Z', iron[0]) + [-30, 44].map((x) => R(x, 14, 9, 18, wood[2], 2)).join('')
    + P(`M-54 8L${end[0] - 6} ${end[1] + 3}Q${n1(72 + open * 5)} ${n1((end[1] + 10) / 2)} 60 12Z`, '#8a3f3a') + [0.28, 0.56, 0.84].map(fold).join('')
    + `<g transform="translate(-52 6)">${R(-6, 0, 128, 9, wood[1], 4) + R(-6, 0, 128, 4, wood[0], 2)}<g transform="rotate(${n1(-angle)})">${R(-6, -9, 126, 9, wood[1], 4) + R(-6, -9, 126, 4, wood[0], 2) + R(116, -11, 26, 8, wood[2], 4)}</g></g>` + C(-52, 6, 6, iron[2]) + C(-52, 6, 2.4, iron[0]);
}

// ---------- Kováč pri nákove: telo, ruka s kliešťami, ruka a kladivo. Hra nimi hýbe. ----------

const S = 2.7;
const sleeve = smithLook.shirt;
const skin = '#f6cba6';
const smithBody = figure(0, 0, S, smithLook, { eyes: true, shadow: 0.2 });
const smithTongs = L('M-14-34L-15.5-19', sleeve, 10) + L('M-15.5-20L-13.5-13', skin, 7.5) + L('M-13-13L4-4M-11-15.5L4.5-7', iron[2], 2.6) + C(-13.5, -13, 4.6, skin);
/** Rameno je v bode (0, 0), päsť v bode (27, 0). */
const smithArm = L('M0 0H13', sleeve, 10.5) + L('M13 0H25', skin, 7.5) + C(27, 0, 5, skin);
/** Päsť je v bode (0, 0), hlava kladiva v bode (25, 0). */
const smithHammer = R(-7, -2, 33, 4, wood[1], 2) + R(18, -9.5, 13, 19, iron[1], 2) + R(18, -9.5, 13, 5, iron[0], 2) + R(18, 5, 13, 4.5, iron[2], 2) + C(0, 0, 4.6, skin);

// ---------- Dom na námestí: najprv cechu, potom vlastná dielňa ----------

/** Stred spodku je v bode (0, 0). Oheň v otvorenej vyhni kreslí hra. */
function lot(own) {
  const { box, front, side } = small;
  const shoe = L('M-7 8C-11-2-7-10 0-10C7-10 11-2 7 8', lit, 4);
  let s = E(4, 10, 62, 31, '#a88f55', 'opacity=".45"') + put(...small.at(-1.9, -1.7), house(small, 3.8, 3.4, 2.7, 1.9, own ? cream : ochre, own ? roofTeal : roofRed)
    + [0.6, 1.8].map((y) => side(3.84, y, 1, 0.8, 0.9, own ? lit : ink)).join('')
    + (own ? front(0.4, 3.44, 0, 2, 1.8, wood[2]) + front(0.55, 3.45, 0, 1.7, 1.65, '#3a1a12') + front(2.8, 3.44, 0.9, 0.7, 0.8, lit) + box(2.2, 0.7, 3.4, 0.8, 0.8, 1.9, stone)
      : front(0.5, 3.44, 1, 0.7, 0.8, ink) + front(1.5, 3.44, 0, 1, 1.6, wood[2]) + front(2.8, 3.44, 1, 0.7, 0.8, ink)));
  const [x, y] = small.at(1.1, 1.9, own ? 2.75 : 2.6);
  return s + put(x, y, P('M-10-9H10V7L0 14L-10 7Z', own ? rust[1] : teal[1]) + G(0, 0, 0.62, shoe));
}

export const sprites = {
  lot: { view: [-70, -112, 140, 156], frames: [lot(false), lot(true)] },
  icons: { view: [0, 0, 24, 24], frames: Object.values(icons) },
  workpieces: { view: [-64, -32, 128, 64], frames: pieces.map(picture) },
  tools: { view: [-132, -58, 150, 118], frames: [...levels(3, pickaxe), ...levels(3, axe)] },
  hammer: { view: [-126, -36, 144, 68], frames: [hammer] },
  bellows: { view: [-96, -74, 192, 120], frames: levels(5, (i) => bellows(1 - i / 4)) },
  leaning: { view: [-66, -84, 90, 96], frames: [...levels(3, (level) => leaning('pickaxe', level)), ...levels(3, (level) => leaning('axe', level))] },
  anvil: { view: [-52, -84, 104, 112], frames: levels(3, (level) => E(4, 3, 42, 23, '#6f695d', 'opacity=".55"') + anvil(iso(17.5), 0, 0, level)) },
  smith: { view: [-28, -86, 60, 94], frames: [smithBody, smithTongs] },
  smith_arm: { view: [-8, -9, 44, 18], frames: [smithArm] },
  smith_hammer: { view: [-10, -12, 44, 24], frames: [smithHammer] },
  bed: { view: [26, 84, 184, 196], frames: levels(4, bed) },
  banner: { view: [54, -128, 86, 104], frames: levels(3, banner) },
  shelf: { view: [138, -100, 62, 92], frames: levels(3, shelf) },
  client_window: { view: [140, -44, 60, 116], frames: clientLooks.map(clientWindow) },
  seat: { view: [-16, -10, 32, 20], frames: [`<ellipse rx="12.5" ry="6.8" fill="none" stroke="${wood[2]}" stroke-width="2.4" stroke-dasharray="4.2 3.6" stroke-linecap="round"/>`] },
  workers: { view: [-22, -66, 44, 74], frames: looks.map((look) => figure(0, 0, 1.9, look, { eyes: true })) },
  guests: { view: [-52, -116, 104, 154], frames: looks.map((look) => E(4, 6, 48, 25, '#7a4e2b', 'opacity=".4"') + put(0, -34, room.cyl(0, 0, 0, 0.6, 1, wood)) + figure(0, -38, 2.3, look, { shadow: 0, eyes: true }) + guestTable(room, room.cyl(0.45, 0.15, 1.37, 0.24, 0.5, ochre) + room.disc(0.45, 0.15, 1.87, 0.18, paper))) },
  people: { view: [0, 0, 88, 100], frames: looks.map(bust) },
  clients: { view: [0, 0, 88, 100], frames: clientLooks.map(bust) },
  plot: { view: [-66, -24, 132, 100], frames: levels(8, plot) },
  coop: { view: [-78, -110, 156, 160], frames: levels(4, coop) },
  shed: { view: [-88, -124, 176, 180], frames: levels(4, shed) },
  furnace: { view: [-74, -110, 156, 164], frames: levels(6, (frame) => furnace(frame >> 1, frame % 2 === 1)) },
  animals: { view: [-36, -48, 72, 58], frames: [chick(0, 0), hen(0, 0), pig(0, 0, 1, 0.6), pig(0, 0), cow(0, 0, 1, 0.66), cow(0, 0), deadHen(0, 0), deadPig(0, 0), deadCow(0, 0), redHen(0, 0)] },
  bucket: { view: [-36, -74, 76, 96], frames: levels(3, bucket) },
};
