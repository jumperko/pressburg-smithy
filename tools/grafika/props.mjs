// Predmety, ktoré sa opakujú na viacerých obrázkoch.
import { C, E, G, L, P, R, clip, ink, iron, leaf, lit, paper, stone, straw, times, water, wood } from './svg.mjs';

// ---------- Príroda ----------

const crowns = [['#e39a35', '#c47a20', '#f4bd61'], [leaf[1], leaf[2], leaf[0]], ['#c9622f', '#a34a20', '#e58850']];
/** Strom: 0 oranžový, 1 zelený, 2 hrdzavý. */
export const tree = (x, y, scale, kind, shade = '#8fae55') => {
  const [middle, dark, light] = crowns[kind];
  return G(x, y, scale, E(3, 1, 13, 6, shade) + R(-2.5, -10, 5, 11, wood[2], 2) + C(0, -21, 14, middle)
    + P('M4-34.4A14 14 0 0 1 4-7.6A18 18 0 0 0 4-34.4Z', dark) + C(-5, -26, 3.6, light));
};
/** Smrek z troch kužeľov. */
export const spruce = (x, y, scale, shade = '#8fae55') =>
  G(x, y, scale, E(3, 1, 14, 6, shade) + R(-2.5, -8, 5, 9, wood[2], 2)
    + [[0, 15, 20], [-11, 12.5, 18], [-21, 9.5, 17]].map(([top, wide, high]) =>
      P(`M0 ${top - 5 - high}L${-wide} ${top - 5}Q0 ${top + 1} ${wide} ${top - 5}Z`, '#4f8a55')
      + P(`M0 ${top - 5 - high}L${wide} ${top - 5}Q${wide * 0.6} ${top - 2.6} ${wide * 0.2} ${top - 2.2}Z`, '#3a6e47')).join(''));
export const bush = (x, y, scale, kind = 1) => {
  const [middle, dark, light] = crowns[kind];
  return G(x, y, scale, E(2, 1, 14, 5, '#8fae55') + C(-6, -5, 6.5, middle) + C(6, -5, 6.5, dark) + C(0, -9, 7.5, middle) + C(-3, -11, 2.4, light));
};
export const flower = (x, y, color = '#fff8e6') => L(`M${x} ${y}v-5`, leaf[1], 1.4) + C(x, y - 6, 2.3, color) + C(x, y - 6, 0.9, '#e39a35');
export const tuft = (x, y, color = '#93ad54') => L(`M${x - 4} ${y - 5}L${x - 1} ${y}M${x} ${y - 7}V${y}M${x + 4} ${y - 5}L${x + 1} ${y}`, color, 1.8);
export const rock = (x, y, scale, [top, left, right] = stone) =>
  G(x, y, scale, E(2, 1, 13, 5, '#000000', 'opacity=".14"') + P('M-12 0L-9-8L1-3L2 3L-6 3Z', left) + P('M2 3L1-3L10-7L13 0L8 3Z', right) + P('M-9-8L-1-12L10-7L1-3Z', top));

// ---------- Ľudia ----------

const skin = '#f6cba6';
const skinDark = '#e3b088';
/** Podoby pomocníkov v poradí mien WORKER_1 až WORKER_8. */
export const looks = [
  { hair: '#7a4630', shirt: '#357a82', vest: '#8a5a34' },
  { hair: '#3b2a22', beard: true, shirt: '#f3e3c3', vest: '#b84431' },
  { hair: '#7a4630', hat: '#efc052', shirt: '#7da648' },
  { hair: '#96502c', beard: true, shirt: '#a8525a', vest: '#6f4326' },
  { hair: '#3b2a22', hat: '#9a4152', shirt: '#f0b767', vest: '#8a5a34' },
  { hair: '#c08a4c', beard: true, shirt: '#b7bfbd' },
  { hair: '#6b3f2a', hat: '#9c6438', shirt: '#dd6b3c', vest: '#7b4d2b' },
  { hair: '#2b2220', beard: true, shirt: '#4f8a45', vest: '#443f4b' },
];
/** Klienti: veliteľ stráže, sedliak, tesár a kuchár. */
export const clientLooks = [
  { hair: '#5f3a26', beard: true, helmet: true, shirt: '#c9512f', vest: '#8fa3aa' },
  { hair: '#3b2a22', hat: '#efc052', shirt: '#7da648', vest: '#8a5a34' },
  { hair: '#7a4630', beard: true, shirt: '#a8525a', vest: '#8a5a34', band: '#f3e3c3' },
  { hair: '#c08a4c', cap: true, shirt: '#e9dcc0', apron: '#ffffff' },
];
export const smithLook = { hair: '#7a4630', shirt: '#357a82', apron: '#a86f3e' };

/** Postavička, nohy stoja v bode (x, y). Pri mierke 1 je vysoká 29 bodov. */
export function figure(x, y, scale, look, { shadow = 0.18, eyes = scale >= 1.5, behind = '' } = {}) {
  const { hair, beard, hat, helmet, cap, band, shirt, vest, apron } = look;
  return G(x, y, scale,
    (shadow ? E(2, 0, 9, 4, '#000000', `opacity="${shadow}"`) : '') + behind
    + R(-6, -16, 12, 17, shirt, 5)
    + (vest ? P('M-6-11Q-6-16-2-16L-1.5 1Q-6 1-6-4Z', vest) + P('M6-11Q6-16 2-16L1.5 1Q6 1 6-4Z', vest) : '')
    + (apron ? P('M-4-11H4V0Q0 2-4 0Z', apron) : '')
    + P('M6-11A5 5 0 0 0 3-15.58V.58A5 5 0 0 0 6-4Z', '#000000', 'opacity=".14"')
    + C(0, -22, 6.5, skin) + P('M2.5-28A6.5 6.5 0 0 1 2.5-16A9 9 0 0 0 2.5-28Z', skinDark)
    + (hair ? P('M-6.6-22.4A6.6 6.6 0 0 1 6.6-22.4Q4-24.5 0-24.5Q-4-24.5-6.6-22.4Z', hair) : '')
    + (beard ? P('M-6.5-21.6A6.5 6.5 0 0 0 6.5-21.6Q4-20.6 2.6-19.4Q0-20.2-2.6-19.4Q-4-20.6-6.5-21.6Z', hair) : '')
    + (band ? L('M-6-24.6Q0-26.6 6-24.6', band, 1.6) : '')
    + (hat ? E(0, -25, 9.6, 2.7, hat) + P('M-5.6-25.6Q-5.6-32.4 0-32.4Q5.6-32.4 5.6-25.6Q0-23.6-5.6-25.6Z', hat) + P('M-5.6-26.4Q0-24.4 5.6-26.4V-25.2Q0-23-5.6-25.2Z', '#000000', 'opacity=".22"') : '')
    + (helmet ? E(0, -25, 9, 2.6, iron[1]) + P('M-6-25.4Q-6-32 0-32Q6-32 6-25.4Q0-23.4-6-25.4Z', iron[0]) : '')
    + (cap ? P('M-6.4-25Q-9.5-32-3.5-31.5Q0-35.5 4-31.5Q9.5-31.5 6.4-25Q0-23-6.4-25Z', '#ffffff') + P('M-6.4-26Q0-24 6.4-26V-24.6Q0-22.6-6.4-24.6Z', '#e4dcc8') : '')
    + (eyes ? C(-2.4, -21.6, 0.95, ink) + C(2.2, -21.6, 0.95, ink) : ''));
}

/** Podobizeň do zoznamov, 88 × 100 bodov. */
export function bust({ hair, beard, hat, helmet, cap, band, shirt, vest, apron }) {
  const body = 'M3 100V90Q3 76 20 71L35 66H53L68 71Q85 76 85 90V100Z';
  const head = 'M23 38Q23 17 44 17Q65 17 65 38V44Q65 65 44 65Q23 65 23 44Z';
  return P(body, shirt)
    + (vest ? P('M12 100V74.5L31 67.5L39 100Z', vest) + P('M76 100V74.5L57 67.5L49 100Z', vest) : '')
    + (apron ? P('M24 100V80H64V100Z', apron) + L('M27 80L33 68M61 80L55 68', apron, 4) : '')
    + clip(`<path d="${body}"/>`, R(60, 60, 30, 42, '#000000', 0, 'opacity=".13"'))
    + P('M35 56H53V68Q44 77 35 68Z', skinDark)
    + C(23, 42, 5.5, skin) + C(65, 42, 5.5, skinDark)
    + P(head, skin) + clip(`<path d="${head}"/>`, P('M54 10H70V70H46Q58 58 58 40Q58 24 54 10Z', skinDark))
    + (beard
      ? P('M22.5 40Q25 47 33 47Q38 45 44 47Q50 45 55 47Q63 47 65.5 40V46Q65 70 44 70Q23 70 22.5 46Z', hair) + L('M38.5 55.5Q44 58.5 49.5 55.5', '#f0b094', 2.6)
      : L('M38 55Q44 59.5 50 55', '#b9775a', 2.4))
    + L('M44.5 41L42.5 48H46', '#c98f68', 2.2)
    + E(35.5, 41, 2.6, 3, ink) + E(52.5, 41, 2.6, 3, ink) + C(36.4, 40, 0.9, '#ffffff') + C(53.4, 40, 0.9, '#ffffff')
    + L('M31 34.5Q35 32.5 39 34.2M49 34.2Q53 32.5 57 34.5', hair, 2.4)
    + (hat || helmet || cap ? P('M22 42Q20 26 26 24H62Q68 26 66 42Q63 34 60 30H28Q25 34 22 42Z', hair) : P('M21.5 42Q16 12 44 11Q72 12 66.5 42Q65 32 60 27Q48 30 34 24Q26 30 21.5 42Z', hair))
    + (band ? P('M22 31Q44 22 66 31V26Q44 17 22 26Z', band) : '')
    + (hat ? E(44, 26, 36, 7.5, hat) + P('M25 25Q24 3 44 3Q64 3 63 25Q44 32 25 25Z', hat) + P('M25 21Q44 28.5 63 21V25.5Q44 33 25 25.5Z', '#000000', 'opacity=".24"') + P('M52 4Q63 7 63 25Q59 26.8 54 27.6Q57 14 52 4Z', '#000000', 'opacity=".1"') : '')
    + (helmet ? E(44, 27, 33, 7, iron[1]) + P('M24 26Q23 4 44 4Q65 4 64 26Q44 33 24 26Z', iron[0]) + P('M50 4.5Q65 7 64 26Q59 28 54 28.7Q57 14 50 4.5Z', iron[1]) + L('M44 5V29', '#b9c6ca', 2.4) : '')
    + (cap ? P('M24 28Q10 10 28 9Q34-1 46 3Q58-1 63 9Q80 12 64 28Q44 34 24 28Z', '#ffffff') + P('M24 24Q44 31 64 24V29.5Q44 36 24 29.5Z', '#e4dcc8') : '');
}

// ---------- Zvieratá: nohy stoja v bode (x, y), pri f = -1 pozerá doľava ----------

const animal = (rx, ry, body) => (x, y, f = 1, scale = 1) =>
  `<g transform="translate(${x} ${y}) scale(${f * scale} ${scale})">${E(1, 1, rx, ry, '#a89258', 'opacity=".6"')}${body}</g>`;

const cross = (x, y) => L(`M${x - 1.8} ${y - 1.8}L${x + 1.8} ${y + 1.8}M${x + 1.8} ${y - 1.8}L${x - 1.8} ${y + 1.8}`, ink, 1.2);
const henBody = (color, dead = false) => L('M-2-2V2M3-2V2', '#e39a35', 2)
  + P('M-13-17C-9-11-4-12 2-13L5-21A5 5 0 0 1 14-19C13-8 10-2 0-2C-9-2-13-8-13-17Z', color)
  + P('M-8-8Q-3-4 4-7Q1-11-3-10.5Z', '#000000', 'opacity=".1"')
  + P('M14-20L19-17.5L14-16Z', '#e39a35') + P('M6-24Q7-29 9.5-25.5Q12-28 12.5-23Z', dead ? '#b98a7c' : '#d9533b') + (dead ? cross(10.5, -19.5) : C(10.5, -19.5, 1.4, ink));
const beastBody = (color, dark, patches, head, dead = false) =>
  [-15, -8, 6, 13].map((left) => R(left, -12, 5, 13, dark, 2)).join('') + R(-20, -30, 38, 21, color, 9)
  + P('M-20-20Q-20-9-11-9H9Q18-9 18-20Q14-14 0-14Q-14-14-20-20Z', dark) + patches + R(12, -37, 17, 17, color, 6) + head + (dead ? cross(22, -31) : C(22, -31, 1.7, ink));
const pigBody = (color, dark, dead) => beastBody(color, dark, L('M-20-24Q-25-26-23-21', dark, 2.4), R(26, -30, 6, 8, dark, 3) + P('M13-36L15-42L20-37Z', dark), dead);
const cowBody = (color, dark, patch, nose, dead) => beastBody(color, dark,
  P('M-12-30Q-4-30-4-23Q-10-17-16-23Z', patch) + P('M4-14Q6-22 12-20Q15-15 12-12Z', patch) + L('M-20-25Q-24-20-22-13', dark, 2.4),
  R(24, -29, 8, 9, nose, 3) + L('M14-37L11-42M24-37L27-42', '#cdb48a', 3), dead);

export const hen = animal(11, 4, henBody('#fff8e6'));
export const redHen = animal(11, 4, henBody('#e58850'));
export const chick = animal(7, 2.6, L('M-1.5-1V2M2-1V2', '#e39a35', 1.6) + E(0, -6, 7, 5.6, '#f7d35e') + C(4.5, -11.5, 4.4, '#f7d35e')
  + P('M-4-7Q0-3 3-6Q0-8-4-7Z', '#e0b03a') + P('M8.5-12.5L12-11L8.5-9.5Z', '#e39a35') + C(5.6, -12.3, 1.1, ink));
export const pig = animal(25, 7, pigBody('#eba59b', '#cf8379'));
export const cow = animal(25, 7, cowBody('#fff8e6', '#dcc193', '#87552d', '#eba59b'));
/** Uhynuté zvieratá ležia nohami hore. */
const dead = (rx, high, body) => (x, y) =>
  E(x + 1, y + 1, rx, rx * 0.26, '#a89258', 'opacity=".6"') + `<g transform="translate(${x} ${y + 2 - high}) scale(1 -1)">${body}</g>`;
export const deadHen = dead(12, 28, henBody('#d5d2c2', true));
export const deadPig = dead(24, 40, pigBody('#c3aba6', '#a18a86', true));
export const deadCow = dead(24, 40, cowBody('#dad6c8', '#b5ab94', '#8d7a68', '#c3aba6', true));

// ---------- Stavby a dielňa, k je izometria ----------

/** Dom s hrazdením. */
export const house = (k, w, d, h, rise, walls, roof, timber = true) =>
  k.box(0, 0, 0, w, d, h, walls)
  + (timber ? k.front(0, d + 0.02, h * 0.48, w, 0.22, wood[2]) + k.side(w + 0.02, 0, h * 0.48, d, 0.22, wood[2]) + k.front(0, d + 0.02, 0, 0.22, h, wood[2])
    + k.front(w - 0.22, d + 0.02, 0, 0.22, h, wood[2]) + k.side(w + 0.02, d - 0.22, 0, 0.22, h, wood[2]) : '')
  + k.roof(0, 0, h, w, d, rise, roof, walls[2]);
export const tower = (k, x, y, h, w, roof) => k.box(x, y, 0, w, w, h, stone) + k.spire(x - 0.15, y - 0.15, h, w + 0.3, 1.7, roof);
export const barrel = (k, x, y, z, r, h, top = null) =>
  k.cyl(x, y, z, r, h, wood) + k.band(x, y, z + h * 0.16, r * 1.02, h * 0.1, iron) + k.band(x, y, z + h * 0.74, r * 1.02, h * 0.1, iron)
  + k.disc(x, y, z + h, r * 0.82, top ?? wood[1]);
export const waterBarrel = (k, x, y, r, h) => barrel(k, x, y, 0, r, h, water);
/** Slamený stoh. */
export const hay = (k, x, y, scale = 1) => k.cyl(x, y, 0, 1.1 * scale, 0.9 * scale, straw) + k.cyl(x, y, 0.9 * scale, 0.85 * scale, 0.6 * scale, straw);
/** Hromada guľatiny, konce k divákovi vpravo. */
export const logs = (k, x, y, rows, length = 3) => {
  const each = (draw) => times(rows, (row) => times(rows - row, (index) => draw(y + index * 1.02 + row * 0.51, row * 0.84)));
  return each((left, z) => k.box(x, left, z, length, 1, 0.92, [wood[0], '#b57b47', wood[2]]))
    + each((left, z) => k.plane('side', x + length, left + 0.5, z + 0.46, C(0, 0, 0.5, '#ecc794') + C(0, 0, 0.3, '#c98d55') + C(0, 0, 0.17, '#ecc794'), k.u));
};
/** Vozík s rudou. */
export const cart = (k, x, y, ore) =>
  k.box(x, y, 0.45, 2.6, 1.7, 1.1, wood) + k.front(x, y + 1.72, 0.85, 2.6, 0.18, iron[2]) + k.side(x + 2.62, y, 0.85, 1.7, 0.18, iron[2])
  + k.flat(x + 0.15, y + 0.15, 1.56, 2.3, 1.4, '#5e391d')
  + [[0.5, 0.5], [1.2, 0.4], [1.9, 0.5], [0.8, 1], [1.6, 1.05]].map(([a, b], index) => { const [cx, cy] = k.at(x + a, y + b, 1.65); return rock(cx, cy, k.u / 26, ore[index % ore.length]); }).join('')
  + [[0.55, 1.75], [2.05, 1.75]].map(([a, b]) => k.plane('front', x + a, y + b, 0.42, C(0, 0, 0.42 * k.u, iron[2]) + C(0, 0, 0.16 * k.u, iron[0]))).join('');
export const ironOre = ['#a9adb8', '#80858f', '#646973'];
export const copperOre = ['#e59a74', '#b9704e', '#8f5238'];

/** Roh nákovy: vychádza z bodu (x, y, z) proti osi x, half je polovica šírky pri čele. */
export function horn(k, x, y, z, length, half, deep, [light, dark]) {
  const curve = Array.from({ length: 11 }, (_, i) => [x - (length * i) / 10, half * (1 - (i / 10) ** 1.7)]);
  const front = curve.map(([a, w]) => [a, y + w, z]);
  return k.poly([...front, [x - length * 0.5, y + half * 0.3, z - deep * 0.62], [x, y + half * 0.55, z - deep]], dark)
    + k.poly([...front, ...curve.reverse().map(([a, w]) => [a, y - w, z])], light)
    + k.poly([...front, [x, y, z]], dark, 'opacity=".5"');
}
/** Nákova na pníku, k je izometria, (x, y) stred. Level je úroveň lepšej nákovy. */
export function anvil(k, x, y, level = 0) {
  const top = [['#c3cdcc', '#8fa3aa', '#647b84'], ['#dfe6e4', '#a9b9bd', '#7b9097'], ['#f4f7f3', '#bccbcd', '#8da1a7']][level];
  const base = [iron, ['#a3b4b9', '#758b93', '#566d76'], ['#a3b4b9', '#758b93', '#566d76']][level];
  const ring = level === 2 ? ['#ffd56b', '#e0a53a', '#b57a26'] : iron;
  return k.cyl(x, y, 0, 1.4, 1.1, wood) + k.band(x, y, 0.45, 1.43, 0.2, ring)
    + k.box(x - 0.85, y - 0.75, 1.12, 1.7, 1.5, 0.4, base) + k.box(x - 0.45, y - 0.42, 1.5, 0.95, 0.85, 0.55, base)
    + horn(k, x - 1.5, y, 3, 1.55, 0.62, 0.6, top)
    + k.box(x - 1.5, y - 0.7, 2.05, 3.1, 1.4, 0.95, top)
    + (level ? k.front(x - 1.5, y + 0.71, 2.2, 3.1, 0.16, ring[1]) + k.side(x + 1.61, y - 0.7, 2.2, 1.4, 0.16, ring[2]) : '');
}
