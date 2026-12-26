// Tvary výrobkov pri pohľade zhora, stred je v bode (0, 0). Jedna jednotka pravidiel sú dva body, miesta úderov preto ležia na kove.
// Hra z nich skladá výrobok na nákove, zoznamy majú z tých istých tvarov obrázky.
import { C, P, R, wood } from './svg.mjs';

/** w je hrúbka čiary, bez nej je tvar vyplnený. core je svetlejší stred, ktorý sa rozžeraví najviac. Pri výrobku je reach polovica dĺžky. */
const metal = (d, core, w, coreW) => ({ kind: 'metal', d, ...(w ? { w } : {}), core, ...(coreW ? { coreW } : {}) });
const grip = (x, w, h = 7) => ({ kind: 'wood', d: `M${x} ${-h}H${x + w}V${h}H${x}Z` });
const guard = (x, half) => ({ kind: 'brass', d: `M${x} ${-half}Q${x + 5} ${-half - 3} ${x + 9} ${-half}V${half}Q${x + 5} ${half + 3} ${x} ${half}Z` });
const pommel = (x, r) => ({ kind: 'brass', d: `M${x - r} 0A${r} ${r} 0 1 0 ${x + r} 0A${r} ${r} 0 1 0 ${x - r} 0Z` });
const SHOE = 'M-44 39C-65 2-50-46 0-46C50-46 65 2 44 39';
const nail = (x) => `M${x - 12}-39H${x + 12}V-25H${x + 5.5}L${x + 1.6} 44H${x - 1.6}L${x - 5.5}-25H${x - 12}Z`;
const nailCore = (x) => `M${x - 7}-35H${x + 7}V-29H${x + 2.4}L${x + 0.6} 30H${x - 0.6}L${x - 2.4}-29H${x - 7}Z`;

export const pieces = [
  { id: 'horseshoe', reach: 62, parts: [metal(SHOE, SHOE, 23, 11)], holes: [[-46.5, 22], [-52, 4], [-40, -27], [40, -27], [52, 4], [46.5, 22]] },
  { id: 'sword', reach: 127, parts: [metal('M-125 0L-103-13H70V13H-103Z', 'M-112 0L-99-5.5H66V5.5H-99Z'), grip(78, 30), guard(69, 28), pommel(114, 9)] },
  { id: 'nails', reach: 68, parts: [metal([-56, 0, 56].map(nail).join(''), [-56, 0, 56].map(nailCore).join(''))] },
  { id: 'knife', reach: 106, parts: [metal('M-106-14H36V14H-58Q-94 13-106-14Z', 'M-88-7H34V7H-56Q-78 6-88-7Z'), { kind: 'wood', d: 'M38-12H92Q104-11 104 0Q104 13 92 13Q66 9 38 13Z' }, { kind: 'brass', d: 'M32-15H41V15H32Z' }], rivets: [[56, 0], [82, 0]] },
  { id: 'axe', reach: 64, parts: [metal('M-62-56Q-84 0-62 56Q-38 27-8 20H48V-20H-8Q-38-27-62-56Z', 'M-60-38Q-72 0-60 38Q-36 16-8 10H40V-10H-8Q-36-16-60-38Z')], eye: [14, 0, 7, 11] },
  { id: 'falchion', reach: 122, parts: [metal('M-122-30Q-86-16-44-14H71V14H16Q-54 27-92 13Q-116 1-122-30Z', 'M-108-15Q-78-6-42-5H66V5H16Q-52 14-88 4Q-102-3-108-15Z'), grip(79, 28), guard(70, 24), pommel(113, 8)] },
  { id: 'longsword', reach: 127, parts: [metal('M-127 0L-107-11H54V11H-107Z', 'M-115 0L-103-4.5H50V4.5H-103Z'), grip(62, 48, 6.5), guard(53, 34), pommel(117, 9)] },
  { id: 'halberd', reach: 127, parts: [metal('M-127 0L-98-11L-50-8H-24L-37-49Q0-66 37-49L20-8H72V8H14Q9 30-3 56Q-17 30-20 8H-50L-98 11Z', 'M-114 0L-96-5L-50-3.5H-14L-24-43Q0-52 24-43L12-3.5H66V3.5H8Q4 24-3 40Q-12 24-15 3.5H-50L-96 5Z'), { kind: 'wood', d: 'M72-6H127V6H72Z' }] },
];

const colors = { metal: ['#8fa3aa', '#b4c2c6', '#5f7780'], wood: [wood[0], wood[0], wood[2]], brass: ['#e8b44c', '#ffd56b', '#a8741f'] };
/** Obrázok do zoznamov, 128 × 64 bodov. Kus je zospodu tmavší, aby mal hrúbku. */
export function picture({ parts, holes = [], rivets = [], eye }) {
  const draw = (part, color, core) => {
    const d = core ? part.core : part.d;
    const w = core ? part.coreW : part.w;
    return w ? `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}"/>` : P(d, color);
  };
  return `<g transform="scale(.49)"><g transform="translate(0 5)">${parts.map((part) => draw(part, colors[part.kind][2])).join('')}</g>${
    parts.map((part) => draw(part, colors[part.kind][0]) + (part.core ? draw(part, colors[part.kind][1], true) : '')).join('')}${
    holes.map(([x, y]) => C(x, y, 3, '#3d525a')).join('')}${rivets.map(([x, y]) => C(x, y, 3.2, '#ffd56b')).join('')}${eye ? R(eye[0] - eye[2], eye[1] - eye[3], eye[2] * 2, eye[3] * 2, '#3d525a', 5) : ''}</g>`;
}
