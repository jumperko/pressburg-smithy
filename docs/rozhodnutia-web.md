# Rozhodnutia pre web

Schválené 23. 12. 2026:

- Telefón sa drží na výšku. Obrázok je hore, tlačidlá pri palci.
- Ťuknutie vyberie miesto, udiera veľké tlačidlo.
- Slovenčina a angličtina s prepínačom.
- Hosting GitHub Pages. Na bezplatnom účte musí byť kód verejný. Zverejniť až po osobitnom súhlase.
- Projekt je v doterajšom pracovnom priečinku, nie v `C:\web`.
- Ikona je podkova na tmavom pozadí.

Zmena grafiky (hráč, počas W1): modernejší, detailnejší pixel art s náladou ako Graveyard Keeper. Kresby sú vlastné. Pravidlá a miesta úderov sa nezmenili. W1 je prekreslená, ostatné obrazovky dostanú nový štýl vo svojich etapách.

Technické rozhodnutia:

- Teplota, tlak a rýchlosti sa počítajú v celých číslach ako na GBA (12 desatinných bitov), aby výsledky sedeli.
- Úder sa hodnotí podľa času dotyku, nie podľa času, keď ho prehliadač doručil.
- Po návrate do aplikácie hra čaká na ťuknutie. Kto pred prestávkou držal tlačidlo, pokračuje opätovným podržaním.
- Späť na Androide kovanie iba pozastaví.

Rozdiely medzi zadaním a kódom GBA, platí kód:

- Pomocník pri nákove dostane mzdu, aj keď sa v ten deň nekovalo.
- Prepustenie pomocníka hneď po kovaní ušetrí jeho mzdu.
- Tri nezaplatené dni nemusia ísť po sebe, deň odpočinku počítadlo nevynuluje.
- Ukladá sa aj po prijatí a odovzdaní zákazky a po nabratí vody.
