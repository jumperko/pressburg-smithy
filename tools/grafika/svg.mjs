// Základ kreslenia: tvary SVG, farby a izometria. Svetlo ide zľava, vrch je najsvetlejší a pravé steny najtmavšie.

export const n1 = (value) => +value.toFixed(1);

/** Zapíše farbu výplne a prípadné ďalšie atribúty. */
const paint = (fill, extra) => `fill="${fill}"${extra ? ` ${extra}` : ''}`;
export const P = (d, fill, extra = '') => `<path d="${d}" ${paint(fill, extra)}/>`;
export const R = (x, y, w, h, fill, r = 0, extra = '') => `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}"${r ? ` rx="${r}"` : ''} ${paint(fill, extra)}/>`;
export const C = (x, y, r, fill, extra = '') => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" ${paint(fill, extra)}/>`;
export const E = (x, y, rx, ry, fill, extra = '') => `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(rx)}" ry="${n1(ry)}" ${paint(fill, extra)}/>`;
/** Čiara s oblými koncami. */
export const L = (d, stroke, w, extra = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${extra ? ` ${extra}` : ''}/>`;
/** Skupina posunutá na miesto a zväčšená. */
export const G = (x, y, scale, body) => `<g transform="translate(${n1(x)} ${n1(y)})${scale === 1 ? '' : ` scale(${scale})`}">${body}</g>`;
export const put = (x, y, body) => G(x, y, 1, body);
export const times = (count, draw) => Array.from({ length: count }, (_, index) => draw(index)).join('');

let clips = 0;
export const clip = (shape, body) => {
  const id = `c${++clips}`;
  return `<clipPath id="${id}">${shape}</clipPath><g clip-path="url(#${id})">${body}</g>`;
};

/** Stále rovnaké „náhodné“ číslo od 0 do 1, aby sa obrázky pri každom spustení nemenili. */
export const hash = (a, b = 0) => {
  const value = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return value - Math.floor(value);
};

// ---------- Farby: vrch, ľavá stena, pravá stena ----------

export const cream = ['#fff3d9', '#f8e6c2', '#dcc193'];
export const ochre = ['#f7c988', '#f0b767', '#cf9345'];
export const stone = ['#d6d3c6', '#b9b5a8', '#979387'];
export const darkStone = ['#a9a598', '#8c887b', '#6f6b60'];
export const wood = ['#c98d55', '#a86f3e', '#87552d'];
export const darkWood = ['#a3703f', '#825230', '#663f24'];
export const straw = ['#f0c75c', '#d3a53c', '#b48828'];
export const soil = ['#8f5d38', '#754927', '#5e391d'];
export const wetSoil = ['#6b4124', '#5a351c', '#482913'];
export const iron = ['#8fa3aa', '#647b84', '#48606a'];
export const steel = ['#e2e6e2', '#a9b6b8', '#82949a'];
export const copper = ['#f2a57c', '#d3754a', '#ad5835'];
export const brass = ['#ffd56b', '#e0a53a', '#b57a26'];
export const teal = ['#4f9aa0', '#357a82', '#285f68'];
export const leaf = ['#86bb6c', '#5f9a4e', '#457a3a'];
export const rust = ['#d9533b', '#b84431', '#8f3223'];
export const white = ['#ffffff', '#f1ead8', '#dcd2ba'];
export const roofRed = ['#d9533b', '#a93a29'];
export const roofTeal = ['#4f9aa0', '#357a82'];
export const roofStraw = ['#e6bb55', '#b48828'];
export const ink = '#24434a';
export const night = '#1f3d44';
export const lit = '#ffd56b';
export const paper = '#fff8e6';
export const water = '#3ba4b4';
export const waterDark = '#2c8797';
export const foam = '#8fd3d6';
export const sky = '#a9dbe0';
export const grass = '#b4cc70';
export const grassLight = '#bfd57e';
export const grassDark = '#a7c062';
export const grassShade = '#8fae55';
export const earth = '#e0cb92';
export const road = '#ecd9a2';

/** Izometrické kreslenie. Jednotka má u bodov, os x ide doprava dolu, os y doľava dolu, z hore. */
export function iso(u) {
  const at = (x, y, z = 0) => [n1((x - y) * 0.866 * u), n1((x + y) * 0.5 * u - z * u)];
  const shape = (points) => `M${points.map((point) => at(...point).join(' ')).join('L')}Z`;
  /** Plocha. Tenký obrys rovnakej farby zakryje škáry medzi susedmi. */
  const poly = (points, fill) => `<path d="${shape(points)}" fill="${fill}" stroke="${fill}"/>`;
  /** Veľa plôch jednej farby naraz. */
  const polys = (list, fill) => (list.length ? `<path d="${list.map(shape).join('')}" fill="${fill}"/>` : '');
  const box = (x, y, z, w, d, h, [top, left, right]) =>
    poly([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]], top)
    + poly([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]], left)
    + poly([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]], right);
  const flat = (x, y, z, w, d, fill) => poly([[x, y, z], [x + w, y, z], [x + w, y + d, z], [x, y + d, z]], fill);
  /** Stena otočená doľava dolu, rovnobežná s osou x. */
  const front = (x, y, z, w, h, fill) => poly([[x, y, z], [x + w, y, z], [x + w, y, z + h], [x, y, z + h]], fill);
  /** Stena otočená doprava dolu, rovnobežná s osou y. */
  const side = (x, y, z, w, h, fill) => poly([[x, y, z], [x, y + w, z], [x, y + w, z + h], [x, y, z + h]], fill);
  /** Sedlová strecha s hrebeňom po osi x. */
  const roof = (x, y, z, w, d, h, [top, edge], gable, over = 0.35) => {
    const e = z - (over * h) / (d / 2);
    const middle = y + d / 2;
    return poly([[x + w, y, z], [x + w, y + d, z], [x + w, middle, z + h]], gable)
      + poly([[x - over, middle, z + h], [x + w + over, middle, z + h], [x + w + over, y + d + over, e], [x - over, y + d + over, e]], top)
      + poly([[x + w + over, middle, z + h], [x + w + over, y + d + over, e], [x + w + over, y + d + over, e - 0.35], [x + w + over, middle, z + h - 0.35]], edge);
  };
  /** Ihlanová strecha. */
  const spire = (x, y, z, w, h, [top, edge]) =>
    poly([[x, y + w, z], [x + w, y + w, z], [x + w / 2, y + w / 2, z + h]], top)
    + poly([[x + w, y, z], [x + w, y + w, z], [x + w / 2, y + w / 2, z + h]], edge);
  /** Valec stojaci na z, r je polomer. */
  const cyl = (x, y, z, r, h, [top, left, right]) => {
    const [cx, cy] = at(x, y, z);
    const rx = n1(r * 1.2247 * u);
    const ry = n1(r * 0.7071 * u);
    const high = n1(h * u);
    return P(`M${n1(cx - rx)} ${n1(cy - high)}V${cy}A${rx} ${ry} 0 0 0 ${n1(cx + rx)} ${cy}V${n1(cy - high)}Z`, left)
      + P(`M${n1(cx + rx * 0.25)} ${n1(cy - high)}V${n1(cy + ry * 0.968)}A${rx} ${ry} 0 0 0 ${n1(cx + rx)} ${cy}V${n1(cy - high)}Z`, right)
      + E(cx, cy - high, rx, ry, top);
  };
  /** Obruč okolo valca. */
  const band = (x, y, z, r, h, [, left, right]) => {
    const [cx, cy] = at(x, y, z);
    const rx = n1(r * 1.2247 * u);
    const ry = n1(r * 0.7071 * u);
    const high = n1(h * u);
    const ring = (from, dy, color) => P(`M${n1(cx + from)} ${n1(cy + dy)}A${rx} ${ry} 0 0 0 ${n1(cx + rx)} ${cy}v${-high}A${rx} ${ry} 0 0 1 ${n1(cx + from)} ${n1(cy + dy - high)}Z`, color);
    return ring(-rx, 0, left) + ring(rx * 0.25, ry * 0.968, right);
  };
  const cone = (x, y, z, r, h, [left, right]) => {
    const [cx, cy] = at(x, y, z);
    const rx = n1(r * 1.2247 * u);
    const ry = n1(r * 0.7071 * u);
    const high = n1(h * u);
    return P(`M${cx} ${n1(cy - high)}L${n1(cx - rx)} ${cy}A${rx} ${ry} 0 0 0 ${n1(cx + rx)} ${cy}Z`, left)
      + P(`M${cx} ${n1(cy - high)}L${n1(cx + rx * 0.25)} ${n1(cy + ry * 0.968)}A${rx} ${ry} 0 0 0 ${n1(cx + rx)} ${cy}Z`, right);
  };
  /** Kruh ležiaci na zemi. */
  const disc = (x, y, z, r, fill, extra = '') => {
    const [cx, cy] = at(x, y, z);
    return E(cx, cy, r * 1.2247 * u, r * 0.7071 * u, fill, extra);
  };
  /** Kresba v rovine: na zemi, na ľavej stene (rovnobežnej s y) alebo na pravej (rovnobežnej s x). Mierka je v bodoch. */
  const plane = (kind, x, y, z, body, scale = 1) => {
    const [cx, cy] = at(x, y, z);
    const m = { ground: [0.866, 0.5, -0.866, 0.5], front: [0.866, 0.5, 0, 1], side: [-0.866, 0.5, 0, 1] }[kind].map((value) => +(value * scale).toFixed(3));
    return `<g transform="matrix(${m.join(' ')} ${cx} ${cy})">${body}</g>`;
  };
  return { u, at, shape, poly, polys, box, flat, front, side, roof, spire, cyl, band, cone, disc, plane };
}

/** Celý súbor SVG. */
export const file = ([x, y, w, h], body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}"><g stroke-width=".6" stroke-linejoin="round">${body}</g></svg>\n`;

/** Snímky pod sebou. Vnorené svg každú oreže, aby nezasahovala do susednej. */
export const sheet = ([x, y, w, h], frames) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h * frames.length}" viewBox="0 0 ${w} ${h * frames.length}"><g stroke-width=".6" stroke-linejoin="round">${
    frames.map((body, index) => `<svg y="${index * h}" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}">${body}</svg>`).join('')}</g></svg>\n`;
