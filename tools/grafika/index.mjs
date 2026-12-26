// Vytvorí grafiku do src/assets/grafika: node tools/grafika/index.mjs [názov]
// Všetko sú súbory SVG, preto sú ostré na každom displeji. Oheň, dym, iskry a údery kreslí hra v src/ui.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { pieces } from './pieces.mjs';
import { VIEW, end, inn, map, title, town, well, workshop, yard } from './places.mjs';
import { sprites } from './sprites.mjs';
import * as stages from './stages.mjs';
import { file, sheet } from './svg.mjs';

const only = process.argv[2];
const folder = fileURLToPath(new URL('../../src/assets/grafika/', import.meta.url));
mkdirSync(folder, { recursive: true });
const save = (name, content) => { if (!only || only === name) writeFileSync(`${folder}${name}`, content); };

for (const [name, draw] of Object.entries({ map, workshop, town, inn, well, yard, title, end })) save(`bg_${name}.svg`, file(VIEW, draw()));
const { anvil, fire, bucket, wheel, furnace, mine, forest, STAGE } = stages;
for (const [name, draw] of Object.entries({ anvil, fire, bucket, wheel, furnace, mine, forest })) save(`bg_${name}.svg`, file(STAGE, draw()));

const info = {};
for (const [name, { view, frames }] of Object.entries(sprites)) {
  const [x, y, width, height] = view;
  info[name] = { x, y, width, height, frames: frames.length };
  save(`${name}.svg`, sheet(view, frames));
}
writeFileSync(`${folder}grafika.json`, `${JSON.stringify(info, null, 2)}\n`);
writeFileSync(`${folder}pieces.json`, `${JSON.stringify(pieces, null, 2)}\n`);
