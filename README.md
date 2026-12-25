# Pressburg Smithy, web

Hra o kováčskej dielni pre mobil (PWA). Pravidlá sú prenesené z verzie pre Game Boy Advance (`C:\gba\pressburg-smithy`), zadanie je v `zadanie-web.md`, rozhodnutia v `docs/rozhodnutia-web.md`.

**Stav:** etapa W5 (verzia 0.12), vyváženie podľa hrania: hodiny a týždeň namiesto energie, dane na úrade, dva stánky s denným dopytom a zásobou, učenie pomocníkov, pomoc na dvore, mlieko a vajcia, tavenie rudy v peci, prehľad dielne, osem výrobkov, oceľ a zdobenie, tabuľa so zákazkami v meste. Oproti verzii pre GBA sa tým pravidlá zámerne líšia, pozri docs/rozhodnutia-web.md.

## Ovládanie

| | Dotyk | Klávesnica |
|---|---|---|
| Vyhňa a nákova | tlačidlo vľavo | B |
| Úder, kalenie, brúsenie, ťažba, rúbanie, mechy pri peci | veľké tlačidlo | medzerník alebo Enter |
| Pauza | prepnutie aplikácie, Späť | Esc |

## Uložená hra

Hra sa ukladá v zariadení po každej zmene (kovanie, ťažba, tavenie, obchod, zákazka, voda, dvor, vylepšenie, pomocníci, spánok), v dvoch striedaných kópiách s kontrolným súčtom. Zálohu do súboru a jej načítanie nájdeš v hlavnej ponuke. Pri zmene tvaru `GameState` zvýš `SAVE_VERSION` v `src/game/save.ts` a doplň prevod do `upgrades`.

**Skúšobný režim:** pridaj na koniec adresy `?test`. Má vlastnú uloženú hru a tlačidlá na suroviny a preskočenie dňa.

## Nová verzia

Pred každým zverejnením pridaj na začiatok `src/news.ts` zápis v oboch jazykoch a zvýš verziu v `package.json`. Kto už hral a zápis nevidel, má tlačidlo Novinky zvýraznené.

## Príkazy

Treba Node.js 22.12 alebo novší.

| Príkaz | Čo robí |
|---|---|
| `npm install` | nainštaluje nástroje, stačí raz |
| `npm run dev` | spustí hru na počítači počas vývoja, bez offline režimu |
| `npm test` | automatické testy pravidiel, času a ukladania |
| `npm run build` | zostaví hru do `dist/` |
| `npm run preview` | spustí zostavenú hru na `http://localhost:4173` aj s offline režimom |
| `node tools/grafika/index.mjs` | znova nakreslí grafiku |
| `node tools/icons.mjs` | znova vytvorí ikony |

## Nasadenie

Hra beží na https://jumperko.github.io/pressburg-smithy/. Po odoslaní zmien do vetvy `main` ju GitHub sám otestuje, zostaví a nasadí (`.github/workflows/pages.yml`). Ak testy neprejdú, zostane predošlá verzia. Obsah `dist/` sa dá nahrať aj na iný statický hosting s HTTPS, cesty sú relatívne. Bez HTTPS nefunguje inštalácia na plochu ani offline režim.

Každé zostavenie má vlastnú verziu. Otvorená hra ju stiahne na pozadí a v ponuke sa opýta, či ju má načítať.

## Kde čo je

- `src/rules/`: hodnoty na ladenie (`balance.ts`), pravidlá kovania a dielne (`state.ts`). Bez grafiky, zvuku a stránky.
- `src/game/`: pevný krok 60-krát za sekundu priebeh kovania, tavenia a zberu surovín, uložená hra.
- `src/ui/`: kreslenie, ozdoby, zvuk, miesta na obrázkoch (`places.ts`), nastavenia, záloha, offline režim.
- `src/texts.ts`: všetky texty, slovensky a anglicky.
- `src/assets/grafika/`: nová grafika. `pozadia/` a `obrazky/` sú pôvodné obrázky z GBA pre neskoršie etapy.
- `tools/grafika/`: program, ktorý grafiku kreslí. Jedna jednotka pravidiel sú 2 body obrázka.
- `tools/sw.js`: šablóna offline režimu.

Písmo Jersey 20 má licenciu OFL (`public/licencie/`).
