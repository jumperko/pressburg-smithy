// Novinky v hre. Každá zverejnená verzia dostane hore svoj zápis v oboch jazykoch.
import type { Language } from './texts';

export interface News {
  version: string;
  date: string;
  title: Record<Language, string>;
  changes: Record<Language, string[]>;
}

export const news: News[] = [
  {
    version: '0.21',
    date: '26. 12. 2026',
    title: { sk: 'Krčmár má čo povedať', en: 'The innkeeper has a word' },
    changes: {
      sk: [
        'Pri zákazkách vidíš, koľko povesti získaš a koľko stratíš po termíne.',
        'Ranný súhrn má pri každej správe ikonu a dôležité časti sú zvýraznené. Hore sú straty, potom to, čo treba riešiť dnes.',
        'Rovnako vyzerajú aj upozornenia pred spaním.',
        'Krčmár ťa v hostinci privíta, vždy inak. Pozná 36 hlášok.',
      ],
      en: [
        'Orders show how much reputation you gain and how much you lose if you are late.',
        'Every message in the morning report has an icon and the important parts stand out. Losses come first, then what needs doing today.',
        'Warnings before sleep look the same way.',
        'The innkeeper greets you differently each time. He knows 36 lines.',
      ],
    },
  },
  {
    version: '0.20',
    date: '26. 12. 2026',
    title: { sk: 'Cesta k mestskému kováčovi', en: 'Road to town smith' },
    changes: {
      sk: [
        'Hra má cieľ a záver. Od 100 bodov povesti ťa zavolá hrad, kam sa ide z mapy.',
        'Zbrojnica hradu chce 15 kusov: podkovy a meče stupňa S, sekery, tesáky, dlhý meč a halapartňu od A+. Máš na to 4 týždne. Kto nestihne, stratí 15 povesti a skúsi to znova, odovzdané kusy platia ďalej.',
        'Potom ťa cech pozve na skúšku. V nedeľu za 100 denárov vykuješ bez pomocníka dlhý meč aspoň za 90 bodov.',
        'Po skúške si môžeš kúpiť vlastnú dielňu na námestí za 3000 denárov, 60 dreva a 30 klincov. Výrobky sa v nej predávajú o 15 % drahšie a aj v nedeľu.',
        'Kde práve si, vidíš v prehľade dielne. Po závere sa dá hrať ďalej.',
      ],
      en: [
        'The game has a goal and an ending. From 100 reputation the castle calls you, you go there from the map.',
        'The castle armory wants 15 pieces: horseshoes and swords of grade S, axes, falchions, a longsword and a halberd of at least A+. You have 4 weeks. If you are late, you lose 15 reputation and try again, delivered pieces still count.',
        'Then the guild invites you to an exam. On Sunday, for 100 denars, you forge a longsword without a helper for at least 90 points.',
        'After the exam you can buy your own workshop on the square for 3000 denars, 60 wood and 30 nails. Products sell for 15 % more there, even on Sunday.',
        'The workshop overview shows where you are. You can keep playing after the ending.',
      ],
    },
  },
  {
    version: '0.19',
    date: '26. 12. 2026',
    title: { sk: 'Klienti chodia častejšie', en: 'Clients come more often' },
    changes: {
      sk: ['Klient príde k okienku dielne každý druhý alebo tretí deň.', 'Odmietnutie klienta stojí 5 povesti, rovnako ako keď mu do večera neodpovieš.', 'Prijatá a nesplnená úloha vezme 8 povesti, predtým 5.', 'Pred spaním ťa hra upozorní, že klient ešte čaká.'],
      en: ['A client comes to the workshop window every two or three days.', 'Refusing a client costs 5 reputation, and so does leaving them without an answer until evening.', 'A task you accept but do not finish costs 8 reputation, before it was 5.', 'Before you sleep, the game warns you that a client is still waiting.'],
    },
  },
  {
    version: '0.18.1',
    date: '26. 12. 2026',
    title: { sk: 'Opravy novej grafiky', en: 'Fixes for the new graphics' },
    changes: {
      sk: ['Ikony surovín sa na iPhone už neposúvajú a nevidno pri nich kus inej ikony.', 'Oheň už neprečnieva z dverí dielne, vyhne, krbu ani pece.'],
      en: ['Goods icons no longer shift on iPhone or show a piece of another icon.', 'Fire no longer spills over the workshop door, forge, fireplace or furnace.'],
    },
  },
  {
    version: '0.18',
    date: '26. 12. 2026',
    title: { sk: 'Nová grafika a živý oheň', en: 'New graphics and living fire' },
    changes: {
      sk: [
        'Celá hra je nakreslená nanovo: jesenná krajina pod hradom, dielňa, mesto, dvor, hostinec, studňa, baňa aj les.',
        'Oheň horí, z komínov ide dym a kováč búcha na nákove. Vidno to na mape, v dielni aj na úvodnej obrazovke.',
        'Pri kovaní sa kladivo rozpriahne a udrie, letia iskry a nákova sa otrasie. Pri kalení stúpa para, v bani a v lese sa rozpriahne krompáč a sekera.',
        'Obrázky vypĺňajú celý displej a večer sa v oknách svieti.',
        'Nové je aj písmo a ikona hry.',
        'Pravidlá, ceny ani uložená hra sa nezmenili.',
      ],
      en: [
        'The whole game is redrawn: an autumn landscape under the castle, the workshop, town, yard, inn, well, mine and forest.',
        'Fire burns, smoke rises from the chimneys and the smith hammers at the anvil. You can see it on the map, in the workshop and on the title screen.',
        'When you forge, the hammer swings and lands, sparks fly and the anvil shakes. Steam rises when you quench, and the pickaxe and the axe swing too.',
        'Pictures fill the whole screen, and windows light up in the evening.',
        'There is a new font and a new game icon.',
        'Rules, prices and your saved game are unchanged.',
      ],
    },
  },
  {
    version: '0.17.1',
    date: '25. 12. 2026',
    title: { sk: 'Krajší zápis dňa', en: 'A nicer way to write the day' },
    changes: {
      sk: ['Namiesto W3D6 je hore So · 3. týždeň.'],
      en: ['Instead of W3D6 the top bar says Sat · week 3.'],
    },
  },
  {
    version: '0.17',
    date: '25. 12. 2026',
    title: { sk: 'Majstrovstvo a zručnosti', en: 'Mastery and skills' },
    changes: {
      sk: [
        'Každý výrobok sa učíš zvlášť. Prvé kusy sú najviac B, po 3 vykovaných kusoch A, po 10 A+ a po 20 S.',
        'Zákazky a klienti nikdy nechcú lepšiu prácu, než už pri danom výrobku dokážeš.',
        'Baňa, les, pec, dvor a obchod majú päť úrovní. Rastú tým, čo robíš: práca je kratšia až o 20 %, trh platí až o 8 % viac.',
        'Prehľad dielne je rozdelený na karty: Prehľad, Suroviny, Výrobky, Zručnosti a Dielňa.',
        'Dni sa píšu ako týždeň a deň, napríklad W3D6.',
      ],
      en: [
        'Each product has its own mastery. The first pieces are B at best, after 3 pieces you can make A, after 10 A+ and after 20 S.',
        'Orders and clients never ask for better work than you can already do with that product.',
        'The mine, forest, furnace, yard and trade have five levels. They grow with use: work is up to 20 % shorter, the market pays up to 8 % more.',
        'The workshop overview is split into tabs: Today, Goods, Pieces, Skills and Shop.',
        'Days are written as week and day, for example W3D6.',
      ],
    },
  },
  {
    version: '0.16',
    date: '25. 12. 2026',
    title: { sk: 'Zber vajec, dojenie a väčší kurín a búda', en: 'Egg collecting, milking and a bigger coop and shed' },
    changes: {
      sk: [
        'Čo ti na nákup, vylepšenie, kovanie či stavbu chýba, je odteraz červené.',
        'Vajcia v kuríne treba pozbierať a kravy v búde podojiť. Počet čakajúcich vidíš priamo na dvore.',
        'Nepozbierané vajcia a mlieko počkajú najviac 2 dni, viac sa ich nenahromadí.',
        'Kurín aj búda sa dajú dvakrát zväčšiť. Do kurína sa zmestí 3, 5 a 8 sliepok, do búdy 2, 3 a 5 veľkých zvierat.',
      ],
      en: [
        'Whatever you lack for buying, upgrading, forging or building is now shown in red.',
        'Eggs must be collected in the coop and cows milked in the shed. The yard shows how much is waiting.',
        'Eggs and milk left behind wait for 2 days at most, no more will pile up.',
        'The coop and the shed can each be enlarged twice. The coop holds 3, 5 and 8 hens, the shed 2, 3 and 5 large animals.',
      ],
    },
  },
  {
    version: '0.15',
    date: '25. 12. 2026',
    title: { sk: 'Klienti pri okienku a povesť', en: 'Clients at the window and reputation' },
    changes: {
      sk: [
        'Raz alebo dvakrát za týždeň zaklope na okienko dielne klient s úlohou: vyrobiť, opraviť, dodať materiál alebo potraviny.',
        'Úlohu môžeš prijať alebo odmietnuť. Na splnenie máš čas do konca zajtrajška, pri väčšej do konca pozajtrajška.',
        'Splnená úloha pridá 5 povesti, nesplnená 5 vezme. Odmietnutie nič nestojí.',
        'Meno sa odteraz volá povesť. V dielni má ukazovateľ a päť stupňov, od neznámeho po kráľovského kováča.',
        'Každý ďalší stupeň povesti pridá 5 % k odmenám za zákazky a úlohy.',
      ],
      en: [
        'Once or twice a week a client knocks at the workshop window with a task: forge, mend, or supply materials or food.',
        'You can accept or refuse. You have until the end of tomorrow, or of the day after for bigger tasks.',
        'A finished task adds 5 reputation, a missed one takes 5. Refusing costs nothing.',
        'Name is now called reputation. The workshop shows a bar and five ranks, from unknown to royal smith.',
        'Each further rank adds 5 % to rewards for orders and tasks.',
      ],
    },
  },
  {
    version: '0.14',
    date: '25. 12. 2026',
    title: { sk: 'Stupne kvality a krčmár', en: 'Grades and the innkeeper' },
    changes: {
      sk: [
        'Kvalita výrobkov má päť farebných stupňov: C, B, A, A+ a S. Kráľovský skvost S treba vykovať aspoň na 95 bodov.',
        'Mapa ukazuje hore všetky suroviny, spodný pás zmizol. Čo ti chýba, je stmavené.',
        'Pred spaním si vyberieš jedlo aj pitie. Lepšia večera zrýchli prácu na druhý deň.',
        'Krčmár v hostinci predáva pečenú hus, pivo a víno.',
        'Mlieko je odteraz na pitie, nie na jedenie.',
        'Doterajšie majstrovské diela majú stupeň A+.',
      ],
      en: [
        'Pieces have five coloured grades: C, B, A, A+ and S. A royal treasure, S, needs at least 95 points.',
        'The map shows all your goods at the top and the bottom bar is gone. What you are missing is dimmed.',
        'Before sleep you choose both food and drink. A better supper makes work faster the next day.',
        'The innkeeper sells roast goose, beer and wine.',
        'Milk is now a drink, not a meal.',
        'The masterworks you already have are grade A+.',
      ],
    },
  },
  {
    version: '0.13',
    date: '25. 12. 2026',
    title: { sk: 'Skúsenosti pomocníkov', en: 'Worker experience' },
    changes: {
      sk: [
        'Každý pomocník má vlastnú kartu. Otvoríš ju ťuknutím na človeka v zozname Pomocníci.',
        'Skúsenosti rastú zvlášť v bani, v lese, na dvore, v kováčstve a v predaji. Lepší sa iba v tom, čo robí.',
        'Každý človek z hostinca sa vyzná v inej práci.',
        'Začiatočník zvládne polovicu práce majstra, výrobok mu trvá dva dni.',
        'Mzda je podľa úrovne v práci, ktorú práve robí.',
        'Na dvore už pomocník nepracuje za teba. Tvoja práca tam a pri studni trvá o 20 až 40 % kratšie a zvieratá žijú o 1 až 2 dni dlhšie.',
        'Kto už v dielni pracuje, doterajšiu úroveň má vo všetkých prácach.',
      ],
      en: [
        'Every worker has their own card. Open it by tapping a person in the Workers list.',
        'Experience grows separately in the mine, the forest, the yard, smithing and trade. Workers get better only at what they do.',
        'Each person at the inn is good at a different kind of work.',
        'A beginner does half of what a master can, a piece takes them two days.',
        'The wage depends on the level in the work they are doing.',
        'A worker in the yard no longer works for you. Your work there and at the well takes 20 to 40 % less time and animals live 1 to 2 days longer.',
        'Workers you already have keep their level in every kind of work.',
      ],
    },
  },
  {
    version: '0.12',
    date: '25. 12. 2026',
    title: { sk: 'Polievanie, vek zvierat a vedro', en: 'Watering, ageing animals and a bucket' },
    changes: {
      sk: [
        'Záhony treba raz za deň poliať, jeden zoberie 1 vodu a 10 minút. Po troch poliatych dňoch zelenina dozrie.',
        'Bez vody rast stojí a po dvoch suchých dňoch za sebou zelenina uschne. Úroda stúpla z 3 na 6 jedál.',
        'Zvieratá starnú: sliepka žije 7 dní, prasa 14 a krava 28. Hra ťa ráno vopred upozorní.',
        'Mäso treba spracovať včas. Uhynuté zviera nič nedá a miesto uvoľníš, až keď ho upraceš.',
        'Na stole v dielni si kúpiš väčšie vedro, zmestí sa doň 8 a potom 12 vody.',
        'Pomocník na dvore aj polieva a upratuje.',
        'Zvieratá z rozohranej hry sú teraz najviac čerstvo dospelé, aby neuhynuli hneď.',
      ],
      en: [
        'Plots need watering once a day, each takes 1 water and 10 minutes. After three watered days the vegetables are ripe.',
        'Without water they stop growing, and after two dry days in a row they wither. The harvest went up from 3 to 6 food.',
        'Animals grow old: a chicken lives 7 days, a pig 14 and a cow 28. The game warns you in the morning beforehand.',
        'Process the meat in time. A dead animal gives nothing and its place is free only after you clear it away.',
        'Buy a bigger bucket at the bench in the workshop, it holds 8 and then 12 water.',
        'A worker in the yard also waters and clears up.',
        'Animals in a game in progress are now newly grown at most, so they do not die at once.',
      ],
    },
  },
  {
    version: '0.11',
    date: '25. 12. 2026',
    title: { sk: 'Rýchla pec, krompáč a sekera', en: 'A quick furnace, pickaxe and axe' },
    changes: {
      sk: [
        'Prúty sú hotové hneď po výpale, už nečakáš do rána. Výpal trvá 2 hodiny a za deň ich môže byť viac.',
        'Väčšia pec zmestí na jeden výpal viac rudy: 6, 12 alebo 18 kusov. Čas výpalu zostáva rovnaký.',
        'Rovnako hneď je hotová aj oceľ.',
        'Na stole v dielni si vylepšíš krompáč a sekeru. Každá úroveň prinesie o polovicu viac rudy alebo dreva.',
        'Lepšie náradie pomáha aj pomocníkom v bani a v lese. Pomocník pri peci spraví za deň dva výpaly.',
      ],
      en: [
        'Bars are ready right after the firing, no more waiting until morning. A firing takes 2 hours and you can do several a day.',
        'A bigger furnace holds more ore in one firing: 6, 12 or 18. The firing takes the same time.',
        'Steel is ready at once too.',
        'Improve your pickaxe and axe at the bench in the workshop. Each level brings half as much ore or wood again.',
        'Better tools also help workers in the mine and the forest. A worker at the furnace does two firings a day.',
      ],
    },
  },
  {
    version: '0.10',
    date: '25. 12. 2026',
    title: { sk: 'Hodiny, týždeň a dane', en: 'Hours, the week and taxes' },
    changes: {
      sk: [
        'Energia zmizla. Každá práca teraz trvá svoj čas a hodiny vidíš hore.',
        'Deň trvá od 6:00 do 20:00. Pracovať sa dá do 22:00, o nadčas však ráno vstaneš neskôr.',
        'Bez večere alebo vody trvá práca dlhšie, po mäse kratšie. Lepšia posteľ ťa zobudí skôr.',
        'Stánky majú otvorené od 8:00 do 18:00, v nedeľu sú zavreté. V stredu príde o polovicu viac kupcov.',
        'Hostinec je otvorený od 17:00, v sobotu a nedeľu celý deň. Na otvorenie môžeš počkať.',
        'Činžu nahradili dane. Platia sa v pondelok na úrade v meste a hra ti to ráno pripomenie.',
        'Kto v pondelok nezaplatí, tomu v utorok vezme vyberač o 10 % viac.',
      ],
      en: [
        'Energy is gone. Every kind of work now takes time and the clock is at the top.',
        'The day runs from 6:00 to 20:00. You can work until 22:00, but then you get up later.',
        'Without supper or water work takes longer, after meat it is faster. A better bed wakes you earlier.',
        'The stalls are open from 8:00 to 18:00 and closed on Sunday. On Wednesday half as many customers again come.',
        'The inn opens at 17:00, on Saturday and Sunday it is open all day. You can wait for it to open.',
        'Taxes replaced the rent. Pay them on Monday at the office in town, the game reminds you in the morning.',
        'If you do not pay on Monday, the collector takes 10 % more on Tuesday.',
      ],
    },
  },
  {
    version: '0.9',
    date: '25. 12. 2026',
    title: { sk: 'Nové zbrane, oceľ a tabuľa v meste', en: 'New weapons, steel and the town board' },
    changes: {
      sk: [
        'Päť nových výrobkov: nôž, sekera, tesák, dlhý meč a halapartňa. Odomykajú sa zručnosťou.',
        'V peci spravíš zo železných prútov oceľ. Oceľový kus sa predá drahšie, ale pri kovaní rýchlejšie chladne.',
        'Za jeden medený prút výrobok ozdobíš a predáš drahšie.',
        'Zákazky sa berú na novej tabuli v meste. Každé ráno je tam bežná aj náročná zákazka.',
        'Náročná zákazka má krátky termín a platí dvojnásobok. Keď ju nestihneš, meno klesne viac.',
        'Na tabuli je aj drobná práca: brúsenie alebo oprava. Trvá chvíľu a zákazník zaplatí hneď.',
        'Nástenka v dielni ukazuje prijaté zákazky. Odovzdáš ich tam aj v meste.',
      ],
      en: [
        'Five new products: knife, axe, falchion, longsword and halberd. Your skill unlocks them.',
        'Make steel from iron bars in the furnace. A steel piece sells for more but cools faster on the anvil.',
        'Decorate a piece with one copper bar and sell it for more.',
        'Take orders from the new board in town. Every morning it has a common and a hard order.',
        'A hard order has a short time and pays double. If you miss it, your name drops more.',
        'The board also has a small job: sharpening or a repair. It is quick and the customer pays at once.',
        'The board in the workshop shows accepted orders. Deliver them there or in town.',
      ],
    },
  },
  {
    version: '0.8',
    date: '24. 12. 2026',
    title: { sk: 'Kovanie jedným palcom', en: 'One-thumb forging' },
    changes: {
      sk: [
        'Kladivo chodí po výrobku samo. Stačí udrieť, keď kruhy splynú, na miesta už netreba ťukať.',
        'Zelené miesta sú hotové, nechaj ich prejsť. Úder do zeleného zhorší kvalitu a miesto sčervenie.',
        'Od vyhne kladivo pokračuje na najbližšom nehotovom mieste.',
        'Na pracovnom stole si dvakrát vylepšíš nákovu. Potom treba menej úderov, najviac to pomôže pri mečoch.',
        'Na mape je namiesto veľkého tlačidla malá ikona nastavení v rohu.',
      ],
      en: [
        'The hammer moves over the piece on its own. Just strike when the rings meet, no more tapping on spots.',
        'Green spots are finished, let them pass. Striking a green spot lowers the quality and turns it red.',
        'After the fire the hammer goes on at the nearest unfinished spot.',
        'Improve the anvil twice at the workbench. Then pieces need fewer strikes, swords most of all.',
        'The map has a small settings icon in the corner instead of the big button.',
      ],
    },
  },
  {
    version: '0.7',
    date: '24. 12. 2026',
    title: { sk: 'Tavenie rudy', en: 'Smelting ore' },
    changes: {
      sk: [
        'Z bane nosíš železnú a medenú rudu. Na dvore stojí pec, v ktorej ju vytavíš na prúty.',
        'Žiar držíš mechmi. Čím presnejšie, tým viac prútov: 2 až 4 z jednej dávky. Hotové sú ráno.',
        'Pec sa dá dvakrát zväčšiť, zvládne potom 2 a 3 dávky za deň.',
        'Hotové železné prúty predáva aj kováčsky stánok, ale draho: 20 denárov, najviac 8 za deň.',
        'Pomocník sa tavenie naučí, keď ti pri peci pomôže trikrát. Potom taví sám.',
        'Energiu berie každá práca: aj tavenie, záhony, voda, stavby a vylepšenia. Obchod je zadarmo.',
        'Železo a meď, ktoré si už mal, sú odteraz hotové prúty.',
      ],
      en: [
        'You bring iron and copper ore from the mine. Smelt it into bars in the new furnace in the yard.',
        'Keep the heat with the bellows. The better you do it, the more bars you get: 2 to 4 from a batch. They are ready in the morning.',
        'The furnace can be made bigger twice, for 2 and 3 batches a day.',
        'The smith’s stall sells iron bars too, but they are expensive: 20 denars, 8 a day at most.',
        'A worker learns smelting by helping you at the furnace three times. Then they smelt alone.',
        'Every kind of work takes energy: smelting, garden plots, water, buildings and improvements too. Trade is free.',
        'The iron and copper you already had are now finished bars.',
      ],
    },
  },
  {
    version: '0.6',
    date: '24. 12. 2026',
    title: { sk: 'Dva stánky', en: 'Two stalls' },
    changes: {
      sk: [
        'V meste sú dva stánky: kováčsky a potraviny. Každý má zvlášť nákup a predaj.',
        'Kupcov je každý deň obmedzený počet, asi 6 na podkovy a 2 na meče. Pri dobrom dopyte ich príde viac.',
        'Stánky majú dennú zásobu tovaru a ich ceny sa menia každý týždeň.',
        'Kravy dávajú mlieko a sliepky vajcia. Dajú sa zjesť na večeru, predať aj kúpiť.',
        'Meď sa dá kúpiť, najviac 3 za deň.',
      ],
      en: [
        'There are two stalls in the town: the smith’s stall and the food stall. Each has separate buying and selling.',
        'The number of customers is limited every day, about 6 for horseshoes and 2 for swords. Good demand brings more.',
        'Stalls have a daily supply of goods and their prices change every week.',
        'Cows give milk and chickens give eggs. Eat them for supper, sell them or buy them.',
        'You can buy copper, 3 a day at most.',
      ],
    },
  },
  {
    version: '0.5',
    date: '24. 12. 2026',
    title: { sk: 'Činža a učni', en: 'Rent and apprentices' },
    changes: {
      sk: [
        'Úlohu pomocníkovi vyberieš hneď po najatí, neskôr tlačidlom Zmeniť úlohu.',
        'Nová úloha: pomoc na dvore.',
        'Pomocník sa výrobok naučí, keď ti pri nákove pomôže s 3 kusmi. Potom vykuje 1 kus za deň, aj meč.',
        'Čím lepšie kuješ pri učení, tým lepšie bude kovať aj on.',
        'Raz za týždeň sa platí činža za dielňu: 50 denárov a štvrtina tržieb.',
        'Kto predá veľa rovnakých kusov, dostane za ďalšie menej, až do nového týždňa.',
        'Ťukni na lištu hore a uvidíš prehľad dielne s názvami všetkých ikon.',
      ],
      en: [
        'Choose a task right after hiring, later with the Change task button.',
        'New task: help in the yard.',
        'A worker learns a product by helping you with 3 pieces at the anvil. Then they forge 1 piece a day, even swords.',
        'The better you forge while teaching, the better they will forge.',
        'Rent for the workshop is paid once a week: 50 denars and a quarter of your sales.',
        'Selling many pieces of one kind lowers its price until the new week.',
        'Tap the bar at the top to see the workshop overview with the names of all icons.',
      ],
    },
  },
  {
    version: '0.4',
    date: '24. 12. 2026',
    title: { sk: 'Hostinec a pomocníci', en: 'The inn and the workers' },
    changes: {
      sk: [
        'Hostinec v meste je otvorený. Každý týždeň tam prídu traja noví ľudia.',
        'Najmi až troch pomocníkov. Prvé miesto je hneď, ďalšie otvorí prestíž.',
        'Pomocníci ťažia, rúbu, kujú, predávajú alebo ti pomáhajú pri nákove.',
        'Mzda sa platí iba za prácu. Prácou sa pomocníci zlepšujú.',
        'Ráno vidíš, čo kto spravil.',
      ],
      en: [
        'The inn in town is open. Three new people come every week.',
        'Hire up to three workers. The first place is free, prestige opens the others.',
        'Workers mine, cut wood, forge, sell or help you at the anvil.',
        'You pay only for work done, and workers get better with it.',
        'Every morning you see what they did.',
      ],
    },
  },
  {
    version: '0.3',
    date: '24. 12. 2026',
    title: { sk: 'Okolie a rast', en: 'Surroundings and growth' },
    changes: {
      sk: [
        'Baňa a les: železo, meď a drevo získaš presnými údermi.',
        'Studňa: naber si vodu zadarmo, najviac 5.',
        'Jedlo, mäso a voda pridajú ráno energiu navyše.',
        'Pracovný stôl: vylepši prestíž, komfort a dizajn dielne.',
        'Dvor: tri záhony, kurín, búda a zvieratá.',
        'Nový výrobok: klince na stavby.',
        'Rozohraná hra pokračuje, k nej máš 2 jedlá a 2 vody.',
      ],
      en: [
        'Mine and forest: precise strikes bring iron, copper and wood.',
        'Well: draw water for free, up to 5.',
        'Food, meat and water add extra energy in the morning.',
        'Workbench: improve the prestige, comfort and design of the workshop.',
        'Yard: three garden plots, a hen coop, a shed and animals.',
        'New product: nails for the buildings.',
        'Your saved game goes on, with 2 food and 2 water added.',
      ],
    },
  },
];
