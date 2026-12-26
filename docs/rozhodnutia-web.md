# Rozhodnutia pre web

Schválené 23. 12. 2026:

- Telefón sa drží na výšku. Obrázok je hore, tlačidlá pri palci.
- Ťuknutie vyberie miesto, udiera veľké tlačidlo.
- Slovenčina a angličtina s prepínačom.
- Hosting GitHub Pages. Na bezplatnom účte musí byť kód verejný. Zverejniť až po osobitnom súhlase.
- Projekt je v doterajšom pracovnom priečinku, nie v `C:\web`.
- Ikona je podkova na tmavom pozadí.

Zmena grafiky (hráč, počas W1): modernejší, detailnejší pixel art s náladou ako Graveyard Keeper. Kresby sú vlastné. Pravidlá a miesta úderov sa nezmenili. W1 je prekreslená, ostatné obrazovky dostanú nový štýl vo svojich etapách.

W1 beriem ako schválenú pokynom „pokračuj“ (24. 12. 2026).

Od W3 je v hre zoznam noviniek (changelog). Každá zverejnená verzia v ňom má svoj zápis, slovensky aj anglicky (hráč, 24. 12. 2026).

W2 a W3 schválené hráčom 24. 12. 2026.

Technické rozhodnutia:

- Teplota, tlak a rýchlosti sa počítajú v celých číslach ako na GBA (12 desatinných bitov), aby výsledky sedeli.
- Úder sa hodnotí podľa času dotyku, nie podľa času, keď ho prehliadač doručil.
- Po návrate do aplikácie hra čaká na ťuknutie. Kto pred prestávkou držal tlačidlo, pokračuje opätovným podržaním.
- Späť na Androide kovanie iba pozastaví.
- Spánok sa opýta, iba ak zostala energia. Posteľ sa dá na telefóne ľahko ťuknúť omylom.
- Vypredaný riadok na trhu zostane do odchodu vypnutý, aby rýchle ťukanie nepredalo tovar pod ním.
- Záloha je súbor `.txt`, lebo textové súbory sa na telefóne dajú zdieľať.
- Hra požiada o trvalé úložisko. Prehliadač rozhodne sám, preto je v ponuke záloha.
- iPhone pri dlhšom podržaní ukazoval ponuku prehliadača aj pri zakázanom označovaní textu. Hra preto dotyk na začiatku zruší a ťuknutie aj ťahanie zoznamu za tlačidlo vyhodnotí sama (`src/ui/touch.ts`).
- Uloženie má od W3 verziu 2. Hra z W2 sa prevedie sama a dostane 2 jedlá a 2 vody ako nová hra.
- Na večeru sa hra pýta, iba keď je mäso. Bežné jedlo a voda sa použijú samy.
- Zabitie zvieraťa sa potvrdzuje, lebo sa nedá vrátiť.
- Po bani a lese je tlačidlo na ďalšiu cestu 0,6 sekundy vypnuté, aby ho nespustilo ťukanie z minihry.
- Vylepšenia, stavby, zvieratá a záhony sú samostatné obrázky položené na pozadí miesta (`src/ui/places.ts`).
- Uloženie má od W4 verziu 3. Hra z W3 sa nezmení, iba dostane prvých uchádzačov ako pri prevode na GBA.
- Uchádzači sedia v hostinci pri stole a najímajú sa ťuknutím na nich. Najatý zo stola zmizne a stojí v dielni.
- Úloha pomocníka sa vyberá zo zoznamu, kde vidno, čo za deň prinesie. Na GBA sa úlohy prepínali do strán.
- Práca pomocníkov je v rannom prehľade pod správami o noci, nie na osobitnej obrazovke.
- Pomocník pri nákove stojí v ľavom dolnom rohu obrázka. Miesto z GBA by bolo na telefóne mimo záberu.

Zmeny pravidiel oproti GBA, dohodnuté s hráčom 24. 12. 2026 (verzia 0.5):

- Činža za dielňu sa platí ráno prvého dňa týždňa: 50 denárov a štvrtina tržieb za týždeň. Tržby sú trh, suroviny, zákazky aj predaj pomocníkom.
- Kto na činžu nemá, nezaplatí nič a celá sa pripočíta k dlhu. S dlhom sa nedá najímať ani vylepšovať. Splatí sa v prehľade dielne alebo sám s ďalšou činžou.
- Každý predaný kus zníži cenu toho výrobku o 3 %, najviac o 45 %, do nového týždňa. Zákaziek sa to netýka.
- Pomocník sa výrobok naučí, keď pri nákove pomôže s 3 kusmi. Potom vyrobí 1 kus (alebo várku klincov) za deň, aj meč.
- Jeho kvalita je najlepší kus pri učení mínus 20 bodov a mínus 5 za každú úroveň pod piatou. Po troch kusoch strop rastie ďalej, ak mu ukážeš lepší kus.
- Pomoc na dvore: zber, sadenie zo zásoby semien, voda do plna a jedlo navyše podľa úrovne. Množstvo jedla (1 až 3) som určil sám.
- Uloženie má verziu 4. Kto vo W4 koval podkovy alebo klince, ten ich vie, akoby sa učil na 90 bodoch.
- Simulácia, dobrá práca s pomocníkmi a vylepšeniami, 70 dní: predtým asi 22 200 denárov, teraz asi 10 500.

Dva stánky, dohodnuté s hráčom 24. 12. 2026 (verzia 0.6):

- Kováčsky stánok má výrobky, železo, drevo a meď. Potraviny majú jedlo, semená, mlieko, vajcia, mäso a mláďatá. Každý má zvlášť predaj a nákup.
- Trh denne kúpi pri bežnom dopyte 6 podkov a 2 meče. Dopyt -30 až +40 % mení cenu aj počet kupcov. Kvality majú spoločných kupcov. Predaj cez pomocníka berie tých istých kupcov.
- Zľava 3 % za každý predaný kus do nového týždňa zostáva z verzie 0.5.
- Suroviny a potraviny majú denný počet kupcov, dennú zásobu a týždennú zmenu ceny v rovnakom rozsahu. Čísla sú v tabuľke `goods` v balance.ts, okrem medi (25 denárov, 3 denne) a príkladov z dohody (15 železa, 20 dreva, 8 jedál) som ich určil sám.
- Prvý týždeň novej alebo prevedenej hry platia bežné ceny surovín.
- Krava dáva denne 2 mlieka, sliepka 1 vajce. Na večeru dajú +20 ako jedlo. Bez pýtania sa zje najprv jedlo, potom vajce, potom mlieko.
- Mäso stánok iba kupuje, nepredáva.
- Uloženie má verziu 5.
- Simulácia, dobrá práca s pomocníkmi, 70 dní: asi 10 700 denárov, vo verzii 0.5 asi 10 500.

Tavenie rudy, dohodnuté s hráčom 24. 12. 2026 (verzia 0.7):

- Z bane sa nosí železná a medená ruda, dvakrát viac kusov než predtým železa a medi. Kuje sa a stavia z prútov.
- Dávka je 6 kusov rudy a 2 drevá. Mechmi sa drží žiar v zóne: pod 50 % času 2 prúty, od 50 % 3, od 80 % 4. Hranice som určil sám. Prúty sú hotové ráno.
- Malá pec stojí na dvore od začiatku, jedna dávka denne. Väčšia zvládne 2 a 3. Cenu (150 a 350 denárov s materiálom) som určil sám.
- Železný prút stojí v kováčskom stánku 20 denárov, 8 denne. Medený zostal za 25, 3 denne.
- Ruda sa dá lacno predať (železná 2, medená 4), kúpiť nie. Železný prút sa vykupuje za 8. Určil som sám.
- Pomocník sa tavenie naučí, keď pri peci pomôže trikrát (úloha Pomoc pri nákove a peci). Potom naplní dávky, ktoré hráč nechal voľné, a začne kovom, ktorého rudy je viac. Dávka mu dá 2 až 4 prúty podľa úrovne.
- Každá práca berie energiu: dávka v peci 10, zasadenie 4, zber 4, voda 2, stavba aj vylepšenie 20, zabitie zvieraťa 5. Nákup, predaj, zákazky a najímanie sú zadarmo. Pomocník pri nákove a peci šetrí rovnaké percento pri kovaní aj tavení, vylepšenie Komfort iba pri kovaní. Práca pomocníkov kováčovi energiu neberie.
- Uloženie má verziu 6. Železo a meď zo staršej hry sú prúty, nič sa nestratí.
- Simulácia, dobrá práca s vylepšeniami, 70 dní: sám asi 6 100 denárov, s pomocníkmi asi 7 800. Verzia 0.6 mala asi 6 300 a 10 700. Prvý týždeň je pomalší, asi 290 až 420 denárov namiesto 550.

Kovanie jedným palcom, dohodnuté s hráčom 24. 12. 2026 (verzia 0.8, nahrádza mierenie z GBA):

- Kladivo prechádza miestami dookola samo, aj cez hotové. Na každom je jeden kruh, po údere sa po pauze posunie. Hráč iba udiera.
- Úder do hotového miesta sa ráta za 0 bodov ako v GBA, miesto sčervenie a dostane krížik.
- Po návrate od vyhne sa pokračuje na najbližšom nehotovom mieste, aby sa pravidelným prihrievaním nedalo stále míňať to isté. Určil som sám.
- Lepšia nákova má dve úrovne za 400 a 900 denárov, 10 a 20 železných prútov a 20 energie. Každá uberie na mieste jeden úder, najmenej jeden zostane. Podkova má 8, 6, 6 úderov, meč 12, 7, 5, klince stále 3.
- Kupuje sa na pracovnom stole a v dielni ju vidno. Uloženie má verziu 7.
- Na mape je namiesto tlačidla Hlavná ponuka ikona nastavení v pravom dolnom rohu obrázka, vedie na tú istú ponuku.

Nové výrobky, oceľ a tabuľa v meste, dohodnuté s hráčom 24. 12. 2026 (verzia 0.9):

- Nôž od 1. úrovne zručnosti, sekera od 2., tesák od 3., dlhý meč od 4., halapartňa od 5. Energiu (15, 25, 40, 50, 60), materiál, ceny (20, 48, 95, 120, 150), počet kupcov a miesta úderov som určil sám.
- Oceľ: 4 železné prúty a 4 drevá dajú do rána 2 oceľové (dohodnutý pomer 2 : 1). Zaberie jednu dávku pece, berie 10 energie a nemá minihru. V meste stojí 55, 2 denne, vykupuje sa za 18; určil som sám.
- Z ocele je iba ostrie: nahradí 1 až 2 železné prúty. Kus sa predá o 60 % drahšie a chladne o štvrtinu rýchlejšie. Zdobenie berie 1 medený prút a pridá 25 %. Obe sa násobia. Podkova a klince sú iba železné.
- Sklad rozlišuje prevedenie aj kvalitu, kupci a zľava trhu sú spoločné pre celý výrobok.
- Tabuľa v meste má každé ráno drobnú prácu, bežnú a náročnú zákazku. Neprijaté ráno bez trestu zmiznú.
- Náročná zákazka: 2 až 3 dni, oceľ alebo najlepšia bežne žiadaná kvalita (dobrá, od 3. úrovne majstrovská), dvojnásobok ceny, meno +3 alebo −4. Bežná má 4 až 7 dní, 1,5-násobok, meno ±2. Čísla mena som určil sám.
- Naraz sa dajú prijať 3 zákazky, každá úroveň prestíže pridá jednu. Predtým prestíž zrýchľovala ponuky, tie sú teraz denné.
- Prijaté zákazky sa odovzdávajú v dielni aj v meste. Berú sa najlacnejšie vyhovujúce kusy.
- Brúsenie (5 energie, 8 až 14 denárov) je iba brúska, oprava (10 energie, 12 až 20 denárov) 3 až 4 údery. Zručnosť nepridávajú, pomocník ani lepšia nákova na ne nevplývajú.
- Pomocníci sa nové výrobky učia rovnako ako meč, kujú ich zo železa bez zdobenia.
- Uloženie má verziu 8. Prijaté zákazky zo staršej hry platia, prvá neprijatá ponuka sa presunie na tabuľu.
- Simulácia, dobrá práca, 70 dní: sám asi 9 100 denárov, s pomocníkmi 10 100. Vo verzii 0.7 to bolo asi 6 100 a 7 800.

Čas namiesto energie, týždeň a dane, dohodnuté s hráčom 25. 12. 2026 (verzia 0.10, nahrádza energiu a činžu vyššie):

- Deň je od 6:00 do 20:00, pracovať sa dá do 22:00. O nadčas sa ráno vstáva neskôr. Starý bod energie je 6 minút: podkova 2 h, meč 4 h, baňa 1,5 h, les 1 h, dávka v peci 1 h, záhon 25 min, voda 10 min, stavba a vylepšenie 2 h, zabitie zvieraťa 30 min. Trvanie sa zaokrúhľuje na 5 minút.
- Práca, ktorá by skončila po 22:00, sa nezačne. Obchod, zákazky, najímanie a cesta čas neberú.
- Bez večere trvá práca o 15 % dlhšie, bez vody o 10 %, po mäse o 10 % kratšie. Rozdelenie štvrtiny na 15 a 10 som určil sám.
- Posteľ: každá úroveň zobudí o pol hodiny skôr. Kratšie kovanie o 10 % za úroveň zostalo.
- Deň 1 je pondelok. Stánky 8:00 až 18:00, v nedeľu zavreté, v stredu 1,5-násobok kupcov. Hostinec od 17:00, cez víkend celý deň. Tabuľa a úrad sú prístupné stále. V nedeľu nepredáva ani pomocník a mzdu nedostane.
- Čakať sa dá tlačidlom pri zavretom stánku alebo hostinci, do hodiny otvorenia.
- Dane: 50 denárov a štvrtina tržieb za minulý týždeň. V pondelok ráno okno, platí sa na úrade. V utorok ráno vyberač vezme o 10 % viac aj starý dlh, čo nenájde, zostane ako dlh. S dlhom sa nedá najímať ani vylepšovať, spláca sa na úrade.
- Farba svetla vonku sa mení podľa hodiny.
- Uložená hra z 0.9: zvyšok energie sa prepočíta na zvyšok dňa.

Pec bez čakania a náradie, dohodnuté s hráčom 25. 12. 2026 (verzia 0.11, nahrádza pec vyššie):

- Hráč stojí pri peci: jeden výpal trvá 2 hodiny a prúty sú hotové hneď. Počet výpalov za deň obmedzuje iba čas a ruda.
- Väčšia pec zmestí na jeden výpal 6, 12 a 18 rudy, čas sa nemení. Drevo na dávku, výťažok a ceny zostali. Oceľ sa taví rovnako dlho.
- Krompáč a sekera sa vylepšujú na stole: 200 denárov a 6 železných prútov, potom 500 denárov a 6 oceľových, 2 hodiny práce. Každá úroveň prinesie o 50 % viac, aj pomocníkom.
- Pomocník pri peci spraví najviac dva výpaly za deň, určil som sám. Kým má túto úlohu, pec na dvore horí.
- Uložená hra z 0.10: prúty, ktoré boli v peci, sú hotové.

Dvor a vedro, dohodnuté s hráčom 25. 12. 2026 (verzia 0.12):

- Polievanie: záhon berie raz za deň 1 vodu a 10 minút. Zelenina dozrie po troch poliatych dňoch, jeden suchý deň ju zdrží, po dvoch za sebou uschne aj so semenom. Úroda je 6 jedál.
- Vek zvierat od kúpy: sliepka 7, prasa 14, krava 28 dní, posledný deň sa ešte dá spracovať mäso. Hra upozorní deň vopred aj v posledný deň. Uhynuté nedá mäso a zaberá miesto, upratanie trvá 30, 60 a 90 minút.
- Vedro sa vylepšuje na stole: 60 denárov na 8 vody a 150 denárov na 12, nabratie pridá stále 1. Trvá 2 hodiny ako iné vylepšenia.
- Pomocník na dvore aj polieva (priamo zo studne, vodu z vedra neberie) a uprace uhynuté zvieratá, mäso nespracúva. Určil som sám.
- Uložená hra z 0.11: dni od zasadenia sa rátajú ako poliate, staršie zvieratá majú vek 5 dní, aby hneď neuhynuli.

Skúsenosti pomocníkov, dohodnuté s hráčom 25. 12. 2026 (verzia 0.13, nahrádza spoločnú úroveň a prácu na dvore vyššie):

- Baňa, les, dvor, kováčstvo (kovanie, pec, pomoc) a predaj majú každá vlastnú úroveň 1 až 5. Rastie iba tá, ktorú pomocník robí: na ďalšiu úroveň treba úroveň × 5 dní.
- Mzda je podľa úrovne v práci, ktorú robí: 5, 8, 11, 14 a 17 denárov. Odpočinok je bez mzdy.
- Na dvore pomocník sám nič nerobí. Kováčove práce na dvore a pri studni trvajú o 20, 25, 30, 35 a 40 % kratšie, zvieratá žijú o 1 deň dlhšie, od 4. úrovne o 2. Stavba kurína a búdy sa neskracuje.
- V ostatných prácach pracuje sám, na 1. úrovni zvládne 50 % a na 5. úrovni 100 % doterajšieho množstva. Pri kovaní sa percentá sčítajú, kým nie je kus hotový. Pri peci je to jeden výpal za deň, od 3. úrovne dva.
- Určil som sám: človek z hostinca má úroveň 1 až 3 iba v jednej práci a tá závisí od mena; zmena úlohy zahodí rozrobený kus; pomocníka na dvore vidno na obrázku.
- Uložená hra z 0.12: najatí majú doterajšiu úroveň vo všetkých prácach, uchádzači v jednej.

Stupne kvality, mapa, večera a krčmár, dohodnuté s hráčom 25. 12. 2026 (verzia 0.14):

- Kvalita: C do 44 bodov, B od 45, A od 70, A+ od 85, S od 95. Cena je 75, 100, 130, 160 a 210 % základnej. Názvy: Učňovská, Tovarišská a Majstrovská práca, Cechový a Kráľovský skvost. S má fialový pohyblivý prechod, pri obmedzenom pohybe v telefóne stojí.
- Mapa nemá spodný pás. Horná lišta ukazuje všetky suroviny, dôležitý oznam je na obrázku hore.
- Jedlo a pitie sa vyberajú každý večer zvlášť. O koľko je práca na druhý deň kratšia: mäso 10 %, hus 15 %, mlieko 3 %, pivo 6 %, víno 10 %. Bez jedla je o 15 % dlhšia, bez pitia o 10 %. Účinky sa sčítajú.
- Krčmár má denne 2 husi po 30, 4 pivá po 10 a 2 vína po 20 denárov, otvorené má ako hostinec.
- Určil som sám: ceny krčmára sa počas týždňa nemenia a nič nevykupuje; vopred je vybraté najlacnejšie jedlo a pitie; zákazky chcú najviac A+; S dáva rovnako bodov zručnosti a klincov ako A+.
- Uložená hra z 0.13: majstrovské diela sú A+.

Klienti pri okienku a povesť, dohodnuté s hráčom 25. 12. 2026 (verzia 0.15):

- Klient príde raz alebo dvakrát za týždeň (rozostup 4 až 6 dní) a čaká iba v ten deň. Úloha: vyrobiť 1 až 3 kusy, opraviť predmet, dodať materiál alebo potraviny. Lehota je do konca nasledujúceho dňa, pri väčšej úlohe o deň viac.
- Splnená úloha dá povesť +5, nesplnená −5, odmietnutá nič. Zákazky z tabule menia povesť ako doteraz, nič iné ju nemení.
- Stupne povesti od 0, 15, 40, 80 a 150 bodov: Neznámy, Známy, Vážený, Slávny a Kráľovský kováč. Každý ďalší pridá 5 % k odmenám za nové zákazky a úlohy, pri poklese sa bonus stratí.
- Klient platí o polovicu viac než trh pri bežnej cene, za opravu 30 denárov. K tomu bonus za prestíž a povesť.
- Určil som sám: opravu klient prevezme od stupňa B, slabšia sa dá zopakovať; úrodu chce iba od toho, kto má zasiate záhony alebo dospelé zviera; meď od 2. a oceľ od 3. úrovne zručnosti; podobu klienta určuje druh úlohy.
- Uložená hra z 0.14: prvý klient príde hneď nasledujúci deň.

Zber, dojenie a väčšie stavby, dohodnuté s hráčom 25. 12. 2026 (verzia 0.16):

- Vajcia a mlieko ráno pribudnú na dvore, nie v zásobách. Všetky vajcia sa pozbierajú naraz za 10 minút, dojenie trvá 15 minút na každú dospelú kravu. Pomocník na dvore prácu skráti ako doteraz.
- Nepozbierané počká najviac v množstve dvoch denných znášok.
- Kurín má 3, 5 a 8 miest, búda 2, 3 a 5. Zväčšenie kurína stojí 60 denárov, 20 dreva a 15 klincov, potom 150, 35 a 25. Búda 120, 35 a 25, potom 300, 60 a 40. Každé trvá 2 hodiny a pri dlhu sa zväčšovať nedá, ako iné vylepšenia.
- Chýbajúce peniaze, suroviny, čas a povesť sú pri cenách červené.
- Určil som sám: po uhynutých alebo spracovaných zvieratách čakajúce vajcia a mlieko zostanú.

Majstrovstvo a zručnosti, dohodnuté s hráčom 25. 12. 2026 (verzia 0.17):

- Každý výrobok sa kováč učí zvlášť: prvé kusy sú najviac B, od 3 vykovaných A, od 10 A+ a od 20 S. Úroveň kováčstva naďalej odomyká výrobky.
- Zákazky z tabule ani klienti nechcú pri výrobku lepší stupeň, než kováč už dokáže.
- Baňa, les, pec, dvor a obchod majú úrovne 1 až 5, rastú vlastnou prácou. Každá úroveň skráti prácu o 5 %, obchod pridá 2 % k predajným cenám na trhu. Hranice sú nastavené simuláciou tak, aby 5. úroveň prišla asi po 6 až 7 týždňoch.
- Prehľad dielne má päť kariet. Deň sa píše „So · 3. týždeň“, v správach „Sobota, 3. týždeň“ (od 0.17.1, zápis W3D6 sa hráčovi nepáčil).
- Určil som sám: klince majstrovstvo nemajú; body kováčstva sa dávajú podľa presnosti, aj keď strop stupeň zníži; pomocník sa nenaučí viac, než mu kováč naozaj ukázal; úspora s pomocníkom sa násobí; trvanie sa zaokrúhľuje na 5 minút, preto sa 10-minútové práce samy zručnosťou neskrátia.
- Uložená hra z 0.16: majstrovstvo sa odhadne z úrovne kováčstva, skladu a prijatých úloh, obchod z doterajších tržieb, ostatné začínajú od začiatku.
- Ďalšia verzia: výskum receptov, podrobnosti ešte treba dohodnúť.

Nová grafika, dohodnutá s hráčom 26. 12. 2026 (verzia 0.18, nahrádza pixel art z W1 aj obrázky 240×160 zo zadania):

- Štýl „Krajina pod hradom“: hladké farebné plochy, jeseň, pohľad šikmo zhora. Hráč ho vybral zo šiestich návrhov, drevené hračky odmietol.
- Obrázky sú SVG, na každom displeji ostré, a vypĺňajú celú plochu bez čiernych pásov.
- Na prianie hráča sa hýbe oheň, dym a údery na nákove. Určil som sám: aj iskry, para, voda a lístie, kováč pri nákove na úvodnej obrazovke, na mape (iba do konca dňa) a v dielni. Kto má v telefóne obmedzený pohyb, vidí ich stáť.
- Určil som sám: písmo Signika namiesto Jersey 20, farby ponúk, žeravá podkova na ikone, tabuľa zákaziek v meste je vpravo, lebo vľavo by ju zakryli hradby.
- Zelená zóna má stále zátvorky a studené pásmo je šrafované, nerozoznávajú sa iba podľa farby.
- Pravidlá, miesta úderov, vyváženie ani uložená hra sa nezmenili.

Častejší klienti a prísnejšia povesť, dohodnuté s hráčom 26. 12. 2026 (verzia 0.19, mení dohodu z 0.15):

- Klient príde každý 2. až 3. deň. Odmietnutie aj klient bez odpovede do večera vezmú 5 povesti, prijatá a nesplnená úloha 8. Splnená dá stále +5.
- Určil som sám: upozornenie pred spaním, keď klient ešte čaká; ranná správa ohlási nesplnenú úlohu aj nového klienta naraz.
- Uložená hra: už naplánovaný ďalší klient príde v pôvodný deň, potom platí nový rozostup.

Cesta k mestskému kováčovi, dohodnutá s hráčom 26. 12. 2026 (verzia 0.20):

- Hráčovi chýbal cieľ a po kúpe vylepšení aj výzva. Jedna cesta s tromi krokmi, prehra v hre nie je.
- Zbrojnica hradu: otvorí sa pri 100 povesti. 5 podkov a 2 meče od S, 4 sekery, 2 tesáky, 1 dlhý meč a 1 halapartňa od A+. Termín 4 týždne, po ňom −15 povesti a ponuka sa zopakuje, odovzdané kusy platia ďalej.
- Skúška cechu: v nedeľu, 100 denárov, dlhý meč aspoň za 90 bodov bez pomocníka. Neúspech znamená počkať do ďalšej nedele.
- Dielňa v meste: 3000 denárov, 60 dreva a 30 klincov. Výrobky o 15 % drahšie a aj v nedeľu. Potom záver a hrá sa ďalej.
- Termín je overený simuláciou na pravidlách hry: hráč z 5. až 6. týždňa potrebuje pri priemernej hre asi 26 dní, dobrý 19, slabší dodá až v druhom termíne.
- Určil som sám: hrad platí bežnú cenu bez bonusov; materiál na skúšku dá cech a kus si nechá, do majstrovstva sa neráta; kupcov má mestská dielňa spoločných so stánkom, ktorý potom od kováča kupuje iba suroviny; o 15 % drahšie predáva aj pomocník; kúpa trvá 2 hodiny a s dlhom sa nedá; pomocník na predaji kusy pre hrad odkladá.
- Uložená hra z 0.19: kto má 100 povesti, tomu príde posol hneď ďalšie ráno.

Zákazky, ranný súhrn a krčmár, na želanie hráča 26. 12. 2026 (verzia 0.21):

- Zákazka ukazuje povesť za splnenie aj stratu po termíne. Hodnoty sa nezmenili.
- Ranný súhrn a upozornenia pred spaním: riadok s ikonou, dôležité hrubým a farbou. Poradie: vstávanie, straty, dnešné úlohy, ostatné. V textoch je dôležité medzi hviezdičkami.
- Krčmár víta 36 vetami (`src/greetings.ts`), iba keď hráč vojde z mesta. Žiadna sa nezopakuje, kým nezaznejú všetky.

Rozdiely medzi zadaním a kódom GBA, platí kód:

- Pomocník pri nákove dostane mzdu, aj keď sa v ten deň nekovalo.
- Prepustenie pomocníka hneď po kovaní ušetrí jeho mzdu.
- Tri nezaplatené dni nemusia ísť po sebe, deň odpočinku počítadlo nevynuluje.
- Ukladá sa aj po prijatí a odovzdaní zákazky a po nabratí vody.
