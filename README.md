# Pressburg Smithy, web

Hra o kováčskej dielni pre mobil (PWA). Pravidlá sú prenesené z verzie pre Game Boy Advance (`C:\gba\pressburg-smithy`), zadanie je v `zadanie-web.md`, rozhodnutia v `docs/rozhodnutia-web.md`.

**Stav:** etapa W1, kovanie podkovy a meča. Kuje sa s prvou úrovňou zručnosti, bez energie, materiálu a ukladania. Tie prídu vo W2.

## Ovládanie

| | Dotyk | Klávesnica |
|---|---|---|
| Vyhňa a nákova | tlačidlo vľavo | B |
| Miesto úderu | ťuknutie na obrázok | šípky |
| Úder, kalenie, brúsenie | veľké tlačidlo | medzerník alebo Enter |
| Pauza | prepnutie aplikácie, Späť | Esc |

## Príkazy

Treba Node.js 22.12 alebo novší.

| Príkaz | Čo robí |
|---|---|
| `npm install` | nainštaluje nástroje, stačí raz |
| `npm run dev` | spustí hru na počítači počas vývoja, bez offline režimu |
| `npm test` | automatické testy pravidiel a času |
| `npm run build` | zostaví hru do `dist/` |
| `npm run preview` | spustí zostavenú hru na `http://localhost:4173` aj s offline režimom |
| `node tools/grafika/index.mjs` | znova nakreslí grafiku |
| `node tools/icons.mjs` | znova vytvorí ikony |

## Nasadenie

Hra beží na https://jumperko.github.io/pressburg-smithy/. Po odoslaní zmien do vetvy `main` ju GitHub sám otestuje, zostaví a nasadí (`.github/workflows/pages.yml`). Ak testy neprejdú, zostane predošlá verzia. Obsah `dist/` sa dá nahrať aj na iný statický hosting s HTTPS, cesty sú relatívne. Bez HTTPS nefunguje inštalácia na plochu ani offline režim.

Každé zostavenie má vlastnú verziu. Otvorená hra ju stiahne na pozadí a v ponuke sa opýta, či ju má načítať.

## Kde čo je

- `src/rules/`: hodnoty na ladenie (`balance.ts`) a pravidlá kovania. Bez grafiky, zvuku a stránky.
- `src/game/`: pevný krok 60-krát za sekundu a priebeh kovania.
- `src/ui/`: kreslenie, ozdoby, zvuk, nastavenia, offline režim.
- `src/texts.ts`: všetky texty, slovensky a anglicky.
- `src/assets/grafika/`: nová grafika. `pozadia/` a `obrazky/` sú pôvodné obrázky z GBA pre neskoršie etapy.
- `tools/grafika/`: program, ktorý grafiku kreslí. Jedna jednotka pravidiel sú 2 body obrázka.
- `tools/sw.js`: šablóna offline režimu.

Písmo Jersey 20 má licenciu OFL (`public/licencie/`).
