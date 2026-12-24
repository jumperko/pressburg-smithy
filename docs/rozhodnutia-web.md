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

Rozdiely medzi zadaním a kódom GBA, platí kód:

- Pomocník pri nákove dostane mzdu, aj keď sa v ten deň nekovalo.
- Prepustenie pomocníka hneď po kovaní ušetrí jeho mzdu.
- Tri nezaplatené dni nemusia ísť po sebe, deň odpočinku počítadlo nevynuluje.
- Ukladá sa aj po prijatí a odovzdaní zákazky a po nabratí vody.
