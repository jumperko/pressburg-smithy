// Vytvorí grafiku do src/assets/grafika: node tools/grafika/index.mjs [názov]
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { inn } from './people.mjs';
import { map, town, workshop } from './places.mjs';
import * as scenes from './scenes.mjs';
import { sprites } from './sprites.mjs';
import * as surroundings from './surroundings.mjs';
import { writePng } from './png.mjs';

const only = process.argv[2];
const target = (name) => fileURLToPath(new URL(`../../src/assets/grafika/${name}`, import.meta.url));
const save = (name, art) => writePng(target(`${name}.png`), art.w, art.h, art.render());

for (const [name, draw] of Object.entries({ ...scenes, map, workshop, town, inn, ...surroundings })) if (!only || only === name) save(`bg_${name}`, draw());

const info = {};
for (const [name, draw] of Object.entries(sprites)) {
  const art = draw();
  info[name] = { width: art.w, height: art.h / art.frames, frames: art.frames };
  if (!only || only === name) save(name, art);
}
writeFileSync(target('grafika.json'), JSON.stringify(info, null, 2) + '\n');
