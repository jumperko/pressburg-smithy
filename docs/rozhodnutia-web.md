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

Technické rozhodnutia:

- Teplota, tlak a rýchlosti sa počítajú v celých číslach ako na GBA (12 desatinných bitov), aby výsledky sedeli.
- Úder sa hodnotí podľa času dotyku, nie podľa času, keď ho prehliadač doručil.
- Po návrate do aplikácie hra čaká na ťuknutie. Kto pred prestávkou držal tlačidlo, pokračuje opätovným podržaním.
- Späť na Androide kovanie iba pozastaví.
- Miesta neskorších etáp sú na obrázkoch so zámkom. Jedlo a voda prídu až vo W3, preto ich trh ešte nemá.
- Spánok sa opýta, iba ak zostala energia. Posteľ sa dá na telefóne ľahko ťuknúť omylom.
- Vypredaný riadok na trhu zostane do odchodu vypnutý, aby rýchle ťukanie nepredalo tovar pod ním.
- Záloha je súbor `.txt`, lebo textové súbory sa na telefóne dajú zdieľať.
- Hra požiada o trvalé úložisko. Prehliadač rozhodne sám, preto je v ponuke záloha.
- iPhone pri dlhšom podržaní ukazoval ponuku prehliadača aj pri zakázanom označovaní textu. Hra preto dotyk na začiatku zruší a ťuknutie aj ťahanie zoznamu za tlačidlo vyhodnotí sama (`src/ui/touch.ts`).

Rozdiely medzi zadaním a kódom GBA, platí kód:

- Pomocník pri nákove dostane mzdu, aj keď sa v ten deň nekovalo.
- Prepustenie pomocníka hneď po kovaní ušetrí jeho mzdu.
- Tri nezaplatené dni nemusia ísť po sebe, deň odpočinku počítadlo nevynuluje.
- Ukladá sa aj po prijatí a odovzdaní zákazky a po nabratí vody.
