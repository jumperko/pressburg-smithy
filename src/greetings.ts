// Čím krčmár víta kováča, keď vojde do hostinca.
import { getLanguage, type Language } from './texts';

export const greetings: Record<Language, string>[] = [
  { sk: 'Kováč! Očisti si čižmy, tento rok som už podlahu umýval.', en: 'Smith! Wipe your boots, I washed the floor this year already.' },
  { sk: 'Len poď ďalej. Pivo je studené a polievka skoro teplá.', en: 'Come in, come in. The beer is cold and the soup nearly warm.' },
  { sk: 'Vedel som, že ideš ty. Dym vošiel prvý.', en: 'I knew it was you. The smoke came in first.' },
  { sk: 'Sadni si, kam chceš. Len nie na tú stoličku, tá to iba predstiera.', en: 'Sit anywhere. Just not on that stool, it is only pretending.' },
  { sk: 'Vitaj! Máme hus, pivo aj víno. A rady, tie sú zadarmo a aj tak chutia.', en: 'Welcome! We have goose, beer and wine. And advice, that one is free and tastes like it.' },
  { sk: 'Á, chlap s kladivom! Nechaj ho pri dverách, naposledy mi niekto preliačil stôl.', en: 'Ah, the man with the hammer! Leave it by the door, the last guest dented my table.' },
  { sk: 'Víno neriedim. To Dunaj sám, keď mi vyplaví pivnicu.', en: 'I do not water down the wine. The Danube does that by itself when it floods the cellar.' },
  { sk: 'Vyzeráš unavene. To je dobre, unavení sa nehádajú o účet.', en: 'You look tired. Good, tired men do not argue about the bill.' },
  { sk: 'Tvoja podkova mi visí nad dverami. Šťastie ešte neprišlo, zato kôň áno.', en: 'Your horseshoe hangs over my door. Luck has not come yet, but the horse has.' },
  { sk: 'Pivo pre kováča! Kto celý deň hltá iskry, toho treba uhasiť.', en: 'Beer for the smith! Whoever swallows sparks all day must be put out.' },
  { sk: 'Potichu, prosím. Hore spí vyberač daní a nič lepšie nerobí.', en: 'Quietly, please. The tax collector sleeps upstairs and it is the best thing he does.' },
  { sk: 'Hus je dnes čerstvá. Včera ma ešte uštipla.', en: 'Today the goose is fresh. Yesterday it still bit me.' },
  { sk: 'Keby sa pýtala žena, si tu od rána a ja som si ani raz nesadol.', en: 'If my wife asks, you have been here since morning and I never sat down.' },
  { sk: 'Bol tu potulný spevák. Zaplatili sme mu, aby prestal.', en: 'We had a minstrel here. We paid him to stop.' },
  { sk: 'Poď dnu! Nože mám také tupé, že sa im chlieb smeje.', en: 'Come in! My knives are so blunt that the bread laughs at them.' },
  { sk: 'Mám pre teba stôl pri ohni. Nech sa cítiš ako v robote.', en: 'I have a table by the fire for you. You must feel at home there.' },
  { sk: 'Mačka dnes chytila myš. Neboj sa, v ponuke nie je.', en: 'The cat caught a mouse today. Do not worry, it is not on the menu.' },
  { sk: 'Vraj kuješ lepšie, než spievaš. Prosím, nedokazuj mi to.', en: 'They say you forge better than you sing. Please do not prove it.' },
  { sk: 'Pi, kováč! Voda je pre kone a na kalenie.', en: 'Drink up, smith! Water is for horses and for quenching.' },
  { sk: 'Hľadáš pomocníkov? Títo sú najlepší. Tí lepší už odišli domov.', en: 'Looking for helpers? These three are the best. The better ones went home.' },
  { sk: 'Na dlh nenalievam. Raz som nalial a dodnes na neho spomíname.', en: 'I do not give credit. Well, I did once. We still remember him.' },
  { sk: 'Čo je nové? Richtár prehral v kockách a zrazu sa hralo iba zo žartu.', en: 'What news? The mayor lost at dice and suddenly it was only for fun.' },
  { sk: 'Pozor na trám! Je starší ako ty a ešte nikomu neuhol.', en: 'Mind the beam! It is older than you and has never moved aside.' },
  { sk: 'Ty voniaš uhlím, rybár rybou. Spolu ste údený pstruh.', en: 'You smell of coal, the fisherman of fish. Together you make a smoked trout.' },
  { sk: 'Kupec z Viedne mi pochválil pivo. Pravda, až po treťom.', en: 'A merchant from Vienna praised my beer. True, he had three first.' },
  { sk: 'Poď sa zohriať. Akoby si to pri tej svojej vyhni potreboval.', en: 'Come and warm yourself. As if you needed it, with that forge of yours.' },
  { sk: 'Máš sadze na nose. Nechaj tak, pristane ti to.', en: 'You have soot on your nose. Leave it, it suits you.' },
  { sk: 'Moje pivo má dve prednosti. Je mokré a na tú druhú si nespomeniem.', en: 'My beer has two virtues. It is wet and I cannot remember the other.' },
  { sk: 'Prišiel si jesť, piť alebo sa sťažovať? Pri jednom stole sa dá všetko troje.', en: 'Have you come to eat, to drink or to complain? You can do all three at one table.' },
  { sk: 'Mních tu prisahal, že už nikdy nebude piť. Zajtra príde zas.', en: 'A monk swore here he would never drink again. He is coming again tomorrow.' },
  { sk: 'Tie pánty od teba vôbec nevŕzgajú. Teraz neviem, kto mi utiekol bez platenia.', en: 'Those hinges you made do not squeak. Now I never know who has run off without paying.' },
  { sk: 'Vezmi si veľký krčah. Malý tečie a stredný je môj.', en: 'Take the big mug. The small one leaks and the middle one is mine.' },
  { sk: 'Snívalo sa mi, že si platil všetkým. Škoda bolo vstávať!', en: 'I dreamed you paid for a round for everyone. What a pity to wake up!' },
  { sk: 'Vitaj, majstre! Pre teba lavica bez triesok.', en: 'Welcome, master! For you the bench without splinters.' },
  { sk: 'Kuchárka vraví, že polievka je tajomstvo. Ani ja sa radšej nepýtam.', en: 'The cook says the soup is a secret. I would rather not ask either.' },
  { sk: 'Nevšímaj si ten krik, iba sa hádajú, kto je najtichší.', en: 'Do not mind the noise, they are only deciding who is the quietest.' },
];

/** Zamiešané vety. Žiadna sa nezopakuje, kým nezaznejú všetky. */
let deck: number[] = [];
let last = -1;

export function greeting(random: (count: number) => number) {
  if (!deck.length) {
    deck = greetings.map((_, index) => index).filter((index) => index !== last);
  }
  [last] = deck.splice(random(deck.length), 1);
  return greetings[last][getLanguage()];
}
