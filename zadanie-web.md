# Prompt: Pressburg Smithy ako webová aplikácia pre mobil (PWA)

Si skúsený vývojár webových hier. Hru o kováčskej dielni, ktorá je hotová pre Game Boy Advance (C++, Butano), prerob na webovú aplikáciu pre mobil. Komunikuj so mnou po slovensky.

Toto nie je nový návrh hry. Pravidlá sú hotové, schválené a otestované. Prenes ich presne a zmeň iba ovládanie, rozloženie a techniku tak, aby sa hra dobre hrala prstom na telefóne.

## Pravidlá spolupráce

1. **Nevymýšľaj si herný dizajn.** Ak niečo chýba alebo sa dá pochopiť viacerými spôsobmi, opýtaj sa. Ponúkni 2 až 4 možnosti a povedz, ktorú odporúčaš.
2. Čisto technické rozhodnutia rob sám a stručne ich vysvetli.
3. Skôr než napíšeš kód, polož mi otázky označené **[pred W1]**.
4. Pracuj po etapách. Ďalšiu začni, až keď predošlú vyskúšam na telefóne a schválim.
5. Funkcie z neskorších etáp neprogramuj vopred.
6. API prehliadača a nastavenia PWA si over v aktuálnej dokumentácii, nepíš ich spamäti.
7. Hodnoty vyváženia nemeň bez dohody. Vyváženie je samostatná téma na záver.

## Podklady

Pôvodný projekt je v `C:\gba\pressburg-smithy`. Iba z neho čítaj, neupravuj ho.

| Čo | Kde |
|---|---|
| Všetky číselné hodnoty | `include/balance.h` |
| Pravidlá dielne (energia, trh, zákazky, dvor, zamestnanci) | `src/game_state.cpp`, `include/game_state.h` |
| Pravidlá minihier | `src/smithing.cpp`, `include/smithing.h` |
| Miesta na obrázkoch | `include/places.h` |
| Priebeh obrazoviek | `src/scenes.cpp`, `src/workshop_scenes.cpp` |
| Texty | `src/texts.cpp`, kľúče v `include/texts.h` |
| Automatické testy pravidiel | `src/tests.cpp` |
| Schválené rozhodnutia s históriou | `docs/rozhodnutia.md` |
| Grafika a zvuky pre web | `web-podklady/` (PNG a WAV), znova ich vytvorí `python tools/export_web.py` |

Ak sa toto zadanie a kód líšia, platí kód. Na rozdiel ma upozorni. Ak k projektu nemáš prístup, vyžiadaj si tieto súbory skôr, než začneš.

## Technický základ

- **Typ:** jednostránková aplikácia (SPA), inštalovateľná na plochu ako PWA. Bez servera, účtov, reklám a sledovania.
- **Cieľ:** aktuálny Chrome na Androide a Safari na iPhone. Na počítači má ísť hrať myšou aj klávesnicou.
- **Offline:** po prvom otvorení funguje celá hra bez internetu. Nová verzia sa ponúkne hláškou a nikdy sa nenačíta uprostred kovania.
- **Odporúčaný základ:** TypeScript, Vite, Canvas 2D na obrázky a minihry, bežné HTML a CSS na texty, zoznamy a tlačidlá. Bez herného enginu a veľkého frameworku. Ak navrhneš niečo iné, zdôvodni to.
- **Oddelenie:** pravidlá sú čistý kód bez grafiky, zvuku a prístupu k stránke. Náhoda sa do nich odovzdáva zvonka, aby sa dali testovať.
- **Čas v minihrách:** pravidlá bežia pevným krokom 60-krát za sekundu, nezávisle od obnovovacej frekvencie displeja (60, 90 aj 120 Hz). Hodnoty „snímok“ v tomto zadaní znamenajú tieto kroky. Pri prepnutí na inú aplikáciu sa minihra pozastaví a po návrate nepreskočí dopredu.
- **Texty:** iba v jazykových tabuľkách s kľúčmi, nič priamo v kóde. Písmo musí mať slovenskú diakritiku.
- **Vyváženie:** všetky hodnoty na jednom mieste v dátovej tabuľke.
- **Obrázky:** pixel art 240×160 sa zväčšuje bez rozmazania. Texty kresli v plnom rozlíšení displeja, nie ako súčasť malého obrázka.
- **Rozmery:** použi celú výšku obrazovky, rešpektuj výrez a spodný pruh telefónu. Dvojité ťuknutie nesmie stránku priblížiť, ťahanie ju nesmie obnoviť a dlhé podržanie nesmie označiť text.
- **Zvuk:** odomkne sa prvým ťuknutím. Zvuk úderu musí zaznieť bez citeľného oneskorenia. Zvuk aj vibrácie sa dajú vypnúť. Kde prehliadač vibrácie nepodporuje, hra ide ďalej bez nich.
- **Prístupnosť:** tlačidlá aspoň 44×44 px, dobrý kontrast. Zelená zóna sa nesmie rozoznávať iba podľa farby.

## Ukladanie

- Ukladá sa v zariadení s číslom verzie, kontrolným súčtom a dvoma striedanými kópiami. Ak je novšia poškodená, načíta sa predošlá.
- Kedy: po každom kovaní, obchode, ťažbe, stavbe, práci na dvore, zmene zamestnanca a po spánku. Presné miesta sú vo volaniach `save_game` v `src/workshop_scenes.cpp`.
- Prehliadač môže dáta stránky zmazať. Požiadaj o trvalé úložisko a pridaj zálohu: uloženie pozície do súboru a jej načítanie. Načítaný súbor skontroluj, poškodený alebo cudzí odmietni a existujúcu hru nechaj tak.
- Nová hra sa pri existujúcej pozícii najprv opýta.
- Formát sa dá v ďalších verziách rozšíriť bez straty rozohranej hry.

## Hra v skratke

- **Prostredie:** Pressburg, 15. storočie. Bez fantasy prvkov.
- **Inšpirácia:** pocit z kováčskeho remesla v Kingdom Come: Deliverance 2. Nekopíruj postavy, názvy, texty ani grafiku.
- **Slučka:** zohnať materiál → vykovať → predať alebo odovzdať zákazku → vylepšiť dielňu → lepšie zákazky.
- **Pohyb:** žiadna chôdza. Hráč vyberá miesta na obrázku mapy, mesta, dielne a dvora. Zoznamové menu namiesto obrázkov som už raz odmietol, obrázky teda ponechaj.
- **Čas:** dni, bez hodín. Deň obmedzuje energia a končí sa spánkom.

## Obrazovky

| Obrazovka | Obsah |
|---|---|
| Titul | Continue (ak je uložená hra), New game |
| Mapa | dielňa, mesto, baňa, les, studňa, dvor |
| Dielňa | nákova (kovanie), tabuľa (zákazky), posteľ (spánok), pracovný stôl (vylepšenia), zamestnanci, dvere |
| Mesto | trh, hostinec (najímanie), brána |
| Dvor | 3 záhony, kurín, búda, brána |
| Kovanie | výber výrobku, vyhňa, nákova, kalenie, brúsenie, výsledok |
| Baňa, les | minihra na načasovanie |
| Večera a ráno | výber jedla, čo sa stalo, výsledok práce zamestnancov |

Vylepšenia, stavby, zvieratá, rast zeleniny a zamestnancov vidno priamo na obrázkoch. Obrázkové obrazovky ukazujú deň, energiu a peniaze, zoznamy a výber výrobku aj zásoby.

## Presné pravidlá

### Energia a spánok

- Nový deň: 100 energie. Spánok ju vždy doplní celú, aj bez jedla a vody.
- Jedlo a voda sú **iba bonus, nikdy trest**: bežné jedlo +20, mäso +40, voda +10. Každú noc sa minie najviac 1 jedlo a 1 voda.
- Ak má hráč mäso, pred spaním si vyberie, čo zje. Inak sa automaticky zje bežné jedlo.
- Komfort pridáva ráno ďalších 5 energie za úroveň.
- Činnosť, na ktorú nie je dosť energie, sa nedá začať.

### Suroviny

Od každého druhu najviac 99, vody 5. Železo, drevo, jedlo, voda, meď, mäso, klince, semená.

| Surovina | Na začiatku | Nákup | Predaj |
|---|---|---|---|
| Železo | 5 | 10 | 6 |
| Drevo | 5 | 2 | 1 |
| Jedlo | 2 | 5 | 3 |
| Voda | 2 | zadarmo zo studne | nie |
| Meď | 0 | nie | 12 |
| Mäso | 0 | nie | 8 |
| Klince | 0 | nie | nie |
| Semená | 0 | 2 | nie |

Hráč začína s 0 denármi. Najhoršia podkova v najhoršom týždni musí vždy zaplatiť svoje železo a drevo, aby sa hra nedala zaseknúť. Kontroluj to testom.

### Výrobky

| | Podkova | Meč | Klince |
|---|---|---|---|
| Energia | 20 | 40 | 10 |
| Železo / drevo | 1 / 1 | 3 / 2 | 1 / 1 |
| Potrebná zručnosť | 1 | 2 | 1 |
| Základná cena | 24 | 90 | nepredávajú sa |
| Kusov v zákazke | 2 až 5 | 1 až 2 | nie sú |
| Perióda kruhu (kroky) | 60 | 51 | 60 |
| Perfect / Good (± kroky) | 2 / 7 | 2 / 5 | 2 / 7 |
| Kalenie | 1-krát, zóna 40 | 2-krát, zóna 24 | bez kalenia |
| Brúsenie | 180 krokov, zóna 48, stojí | 420 krokov, zóna 32, hýbe sa 0,35 | bez brúsenia |

Miesta úderov (x, y od stredu výrobku, počet úderov):

- **Podkova:** (-22, 16, 1), (-27, -2, 1), (-14, -19, 2), (14, -19, 2), (27, -2, 1), (22, 16, 1)
- **Meč:** (-48, 0, 2), (-30, 0, 2), (-12, 0, 3), (6, 0, 3), (22, 0, 2)
- **Klince:** (-28, -14, 1), (0, -14, 1), (28, -14, 1)

Materiál sa pri zlom kovaní nestráca, klesne iba kvalita. Klincov vznikne podľa kvality 6, 8, 10 alebo 12.

### Kovanie

Ukazovatele majú rozsah 0 až 128.

- **Teplota:** vo vyhni rastie o 0,5 za krok, na nákove klesá o 0,1. Medzi vyhňou a nákovou sa dá ľubovoľne prechádzať.
- **Pásma:** pod 40 studené, 72 až 112 správne, nad 112 prehriate.
- **Kruh:** zmenšuje sa počas celej periódy, cieľ je v dvoch tretinách periódy. Odchýlka úderu od cieľa určí výsledok.
- **Body:** Perfect 100, Good 75, Poor 25. Vlažný kov (40 až 72) dáva 70 % bodov, prehriaty 60 %.
- Úder do studeného kovu dá 0 bodov a miesto sa nezmení. Úder na hotové miesto dá tiež 0 bodov.
- Po údere nasleduje pauza 18 krokov, potom kruh začne odznova. Kov medzitým chladne.
- Skóre je priemer všetkých úderov. Hotovo je, keď žiadnemu miestu nechýba úder.
- **Zručnosť** rozširuje toleranciu: Perfect o (úroveň - 1) / 2 zaokrúhlené nadol, Good o úroveň - 1.
- Kov mení farbu podľa teploty: tmavočervená, oranžová, jasnožltá.

### Kalenie a brúsenie

- **Kalenie:** teplota začína na 128. Kým hráč drží, klesá o 1,1 za krok. Zelená zóna leží náhodne medzi 16 a 80. Pustenie do 4 od stredu zóny je 100 bodov, inde v zóne 75, mimo 25. Pri viacerých ponoreniach platí priemer.
- **Brúsenie:** držanie zrýchľuje ukazovateľ o 0,07 za krok, pustenie ho rovnako spomaľuje, najvyššia rýchlosť je 1,6 oboma smermi. Na okraji sa zastaví. Prvých 90 krokov sa nehodnotí. Skóre je percento času v zelenej.

### Kvalita

Podkova a meč: 60 % kovanie, 20 % kalenie, 20 % brúsenie. Klince iba kovanie.

| | Poor | Common | Fine | Masterwork |
|---|---|---|---|---|
| Od bodov | 0 | 45 | 70 | 90 |
| Cena | 75 % | 100 % | 130 % | 170 % |
| Body zručnosti | 1 | 2 | 3 | 4 |

Klince dávajú polovicu bodov zručnosti, zaokrúhlenú nahor. Úrovne zručnosti 1 až 5 sú od 0, 20, 50, 90 a 140 bodov.

### Trh a zákazky

- Dopyt má každý výrobok zvlášť, od -30 do +40 % po 10. Mení sa každých 7 dní a hráč ho vidí.
- Cena = základ × kvalita × (100 + dopyt + 5 za úroveň dizajnu) %.
- Prvá ponuka príde na 2. deň, ďalšie po 2 až 4 dňoch. Naraz najviac 3 ponuky a zákazky spolu.
- Zákazka určuje výrobok, počet a najnižšiu kvalitu. Ponúka iba odomknuté výrobky. Masterwork žiada až od zručnosti 3.
- Ponuka platí 3 dni, zmizne bez trestu. Prijatá zákazka má termín 4 až 7 dní.
- Odmena je 150 % bežnej ceny podľa žiadanej kvality, prestíž pridáva 10 percentuálnych bodov za úroveň.
- Pri odovzdaní sa použijú najhoršie vyhovujúce kusy.
- Splnenie: meno +2. Nesplnenie: meno -2. Hra sa tým nekončí.

### Baňa, les a studňa

| | Baňa | Les |
|---|---|---|
| Energia | 15 | 10 |
| Údery | 5 | 5 |
| Zóna, Perfect od stredu | 24, 4 | 32, 5 |
| Rýchlosť ukazovateľa | 1,9 | 1,6 |

Perfect dá 2 body, zásah zóny 1. Po údere je pauza 36 krokov a zóna sa premiestni.
Železo = 1 + body / 4, meď = body / 5, drevo = 2 + body × 6 / 10, všetko zaokrúhlené nadol.

### Vylepšenia

| | 1. úroveň | 2. úroveň | 3. úroveň |
|---|---|---|---|
| **Prestíž** | 80 den., 10 dreva, 2 železa, 2 medi, meno 2 | 200, 20, 5, 6, meno 8 | 450, 25, 10, 12, meno 18 |
| **Komfort** | 60 den., 15 dreva, 2 železa | 160, 25, 6, 4 medi | 350, 40, 10, 10 medi |
| **Dizajn** | 100 den., 10 dreva, 3 železa, 4 medi | 250, 20, 6, 8 | 500, 30, 10, 15 |

- Meno stačí mať, neminie sa.
- Prestíž skracuje medzery medzi ponukami na 2 až 3, 1 až 3 a 1 až 2 dni.
- Komfort znižuje energiu na kovanie o 10 % za úroveň.

### Dvor

- **Záhony:** 3. Semeno sa zasadí, po 3 dňoch dá zber 3 jedlá.
- **Kurín:** 15 dreva a 10 klincov, 3 miesta. **Búda:** 30 dreva a 20 klincov, 2 miesta pre kravu a prasa v ľubovoľnej kombinácii.
- Mláďatá sa kupujú na trhu, keď stojí ich stavba. Dospelé sú po 5 dňoch. Nestarnú, neuhynú a nepotrebujú starostlivosť.

| | Cena | Mäso z dospelého | Jedlo denne |
|---|---|---|---|
| Sliepka | 15 | 3 | 1 |
| Prasa | 60 | 12 | 0 |
| Krava | 120 | 15 | 2 |

Mäso = 1 + (mäso dospelého - 1) × vek / 5, zaokrúhlené nadol, vek sa počíta najviac 5. Porážka sa musí potvrdiť.

### Zamestnanci

- Najviac 3: prvý hneď, druhý od prestíže 1, tretí od prestíže 2. Každých 7 dní prídu 3 noví uchádzači so zručnosťou 1 až 3.
- Mzda je 2 + 3 × zručnosť pri najatí a potom sa nemení.
- Úlohy: odpočinok, baňa, les, podkovy, klince, pomoc pri nákove, predaj. Platia, kým ich hráč nezmení. Práca sa vyhodnotí cez noc v tomto poradí.
- Bez práce a pri odpočinku sa mzda neplatí. Bez peňazí nepracuje a po 3 nezaplatených dňoch za sebou odíde. Hráč sa nikdy nezadlží.
- Zručnosť rastie po (úroveň × 5) odpracovaných dňoch, najviac na 5.

| Úloha | Výsledok za deň (Z = zručnosť) |
|---|---|
| Baňa | 2 cesty, každá za 2 × Z bodov ako v minihre |
| Les | 3 cesty, každá za 2 × Z bodov |
| Podkovy, klince | 1 + Z / 2 kusov alebo várok (nadol), skóre 30 + 10 × Z + 0 až 20, z materiálu hráča |
| Predaj | 2 + 2 × Z kusov za 100 + 5 × Z % ceny, najhoršie prvé, kusy na prijaté zákazky nechá |
| Pomoc | kovanie stojí o 5 + 3 × Z % menej energie, chladnutie je o 10 × Z % pomalšie |

Pomáha iba najlepší dostupný pomocník. Kto dnes pomohol, zmení úlohu až zajtra a mzdu dostane vždy. Jeho úspora energie sa sčíta s komfortom. Prepustenie sa musí potvrdiť.

## Grafika a zvuk

- Použi hotové obrázky z `web-podklady/`. Pozadia majú 240×160 px. Obrázky v `obrazky/` majú snímky pod sebou, rozmery a počty sú v `obrazky.json`.
- Súradnice v `include/places.h` a miesta úderov sa počítajú od stredu obrázka, teda od bodu (120, 80).
- Pozadia mapy, dielne, mesta a dvora majú hore a dole tmavý pruh pre text. Na telefóne ho môžeš orezať a text dať mimo obrázka.
- Kruh má 25 snímok, cieľu zodpovedá 17. snímka (index 16).
- Zvuky: `hit_perfect`, `hit_good`, `hit_poor`, `hiss` (kalenie), `grind`, `chop`, `splash`, `select`, `finish`.
- Nové obrázky rob v rovnakom štýle a až po dohode.

## Etapy

**W1: kovanie na telefóne.** Kostra aplikácie, inštalácia na plochu a offline režim, celé kovanie podkovy a meča s dotykovým ovládaním, zvukom a vibráciami.
*Hotovo, keď:* otvorím odkaz na telefóne, pridám hru na plochu, vykujem podkovu aj meč bez internetu a údery nemeškajú.

**W2: dielňa a obchod.** Titul, mapa, dielňa, mesto s trhom, zákazky, energia, spánok, ukladanie a záloha do súboru.
*Hotovo, keď:* predám podkovy, splním zákazku, zavriem aplikáciu a pokračujem tam, kde som skončil.

**W3: okolie a rast.** Baňa, les, studňa, jedlo a voda, vylepšenia dielne, dvor.

**W4: zamestnanci.** Hostinec, úlohy, mzdy, ranný prehľad. Týmto má web všetko, čo má verzia pre GBA.

**W5: vyváženie.** Spoločne podľa skutočného hrania.

## Testovanie

- Pravidlá pokry automatickými testami. Prenes všetky prípady z `src/tests.cpp`, ktoré sa netýkajú SRAM a GBA, vrátane simulácie 300 dní, v ktorej ani najhorší kováč neuviazne bez peňazí a materiálu.
- Pridaj testy na pevný krok času: rovnaký výsledok pri 60 aj 120 Hz a po prepnutí aplikácie.
- Prejdi hru automaticky v prehliadači v rozmeroch malého a veľkého telefónu. Skontroluj, že sa texty zmestia a tlačidlá neprekrývajú.
- Priprav skúšobný režim s vlastnou uloženou hrou, ktorý pridá suroviny a preskočí deň. V bežnej hre nesmie byť dostupný.
- V každej správe jasne napíš, čo si overil a čo nie. Skúšku na skutočnom telefóne robím ja.
- Do README napíš, ako hru spustiť, otestovať, zostaviť a nasadiť.

## Otvorené otázky

**[pred W1]**

1. **Ako sa má telefón držať?** A) na výšku, jednou rukou: obrázok hore, tlačidlá pri palci (odporúčam), B) na šírku ako konzola, C) oboje.
2. **Ako sa mieri a udiera?** A) ťuknutie na miesto ho vyberie, udiera veľké tlačidlo (odporúčam, mierenie a načasovanie zostanú oddelené), B) ťuknutie na miesto hneď udrie, C) tlačidlá ako na konzole.
3. **V akom jazyku bude hra?** A) angličtina a slovenčina s prepínačom (odporúčam), B) iba slovenčina, C) iba angličtina ako doteraz.
4. **Kde bude hra na internete?** Inštalácia na plochu a offline režim potrebujú zabezpečenú adresu (HTTPS). A) bezplatný statický hosting, napríklad GitHub Pages alebo Cloudflare Pages (odporúčam), B) vlastná doména. Nič nezverejňuj bez môjho súhlasu.
5. **Má byť projekt v novom priečinku?** A) áno, `C:\web\pressburg-smithy` (odporúčam), B) iné miesto.

**[neskôr]**

- Má sa dať preniesť uložená pozícia z verzie pre GBA?
- Majú pribudnúť sekery, palcáty, oceľ a ozdoby z drahokamov z pôvodného zadania?
- Má hra dostať hudbu, krátky návod pre nového hráča alebo upozornenia?

## Začni takto

Neprogramuj. Najprv si prečítaj podklady, v pár vetách zhrň, ako si zadanie pochopil, upozorni na rozpory a riziká a polož mi otázky označené **[pred W1]**.
