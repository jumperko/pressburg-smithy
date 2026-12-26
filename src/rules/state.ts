// Pravidlá dielne: peniaze, čas, zručnosť, trh, zákazky, vylepšenia, dvor a zamestnanci. Prenesené zo src/game_state.cpp.
import {
  ANIMAL_SLOTS, animals, areas, balance, buildings, castleWants, forest, goods, meatOf, metals, guildPiece, mine, nails, oreOf, practices, products, taskArea, taskProduct, tasks, upgrades, visitGoods,
  type AnimalKind, type Area, type Building, type Good, type Metal, type Practice, type Product, type Task, type Upgrade, type YardGood,
} from './balance';
import { qualities, qualityOf, type RandomInt } from './smithing';
export { qualities };

export const QUALITIES = qualities.length;
/** Prevedenie kusa: bit 1 oceľ, bit 2 medené zdobenie. */
export const VARIANTS = 4;
export const STEEL = 1;
export const DECORATED = 2;
/** Druh kusa v sklade: prevedenie × 4 + kvalita. Železné kusy bez zdobenia sú 0 až 3. */
export const GRADES = QUALITIES * VARIANTS;
export const qualityIn = (grade: number) => grade % QUALITIES;
export const variantIn = (grade: number) => Math.trunc(grade / QUALITIES);
export type OrderStatus = 'empty' | 'offered' | 'accepted';

export interface Order {
  status: OrderStatus;
  product: number;
  count: number;
  minQuality: number;
  days: number; // čas na splnenie po prijatí
  lastDay: number; // posledný platný deň ponuky alebo prijatej zákazky
  reward: number;
  steel: boolean; // musí byť z ocele
  hard: boolean; // náročná: kratší termín, vyššia odmena, väčší vplyv na meno
}

/** Drobná práca na tabuli v meste, materiál donesie zákazník. */
export interface Job {
  kind: 'sharpen' | 'repair';
  product: number;
}

/** Úloha od klienta, ktorý prišiel k okienku dielne. */
export interface Visit {
  kind: 'make' | 'repair' | 'material' | 'food';
  status: 'waiting' | 'accepted';
  product: number; // pri výrobe a oprave
  good: Good; // pri surovinách a potravinách
  count: number;
  minQuality: number;
  days: number; // koľko dní po prijatí
  lastDay: number;
  reward: number;
}

export interface Animal {
  kind: AnimalKind;
  boughtDay: number;
  extra: number; // dni navyše vďaka pomocníkovi na dvore
}

export interface Candidate {
  name: number; // 0 až balance.workerNames - 1
  skills: Record<Area, Skill>;
}

/** Skúsenosť v jednej práci. */
export interface Skill {
  level: number;
  days: number; // odpracované od poslednej úrovne
}

/** Čo sa dá naučiť: výrobok alebo tavenie. */
export type Craft = Product['id'] | 'smelting';
/** Čo sa pomocník naučil pri výrobku alebo pri peci. */
export interface Lesson {
  count: number; // pri koľkých kusoch asistoval, najviac balance.teachPieces
  best: number; // body najlepšieho z nich
}

export interface Worker extends Candidate {
  lessons: Partial<Record<Craft, Lesson>>;
  progress: number; // percentá rozrobeného výrobku
  task: Task;
  unpaid: number; // nezaplatené dni
  busy: boolean; // dnes už pomohol, úlohu zmení až zajtra
}

/** Zasiaty záhon. */
export interface Plot {
  grown: number; // poliate dni
  dry: number; // nepoliate dni za sebou
  watered: boolean; // dnes
}

/** Čaká na povesť, ponuka hradu, dodávka pre hrad, skúška cechu, kúpa dielne, mestský kováč. */
export const pathStages = ['closed', 'offered', 'castle', 'guild', 'shop', 'done'] as const;
/** Cesta k mestskému kováčovi. */
export interface Path {
  stage: (typeof pathStages)[number];
  delivered: number[]; // [položka castleWants]
  lastDay: number; // termín hradu
  examDay: number; // deň poslednej skúšky
  finished: number; // deň, keď sa stal mestským kováčom
}
export const newPath = (): Path => ({ stage: 'closed', delivered: castleWants.map(() => 0), lastDay: 0, examDay: 0, finished: 0 });

/** Iba čísla a texty, ukladá sa ako JSON. Pri zmene tvaru zvýš SAVE_VERSION v save.ts. */
export interface GameState {
  day: number;
  time: number; // minúty od polnoci
  pace: number; // percent bežného trvania práce, podľa večere a vody
  money: number;
  goods: Record<Good, number>;
  skillPoints: number;
  made: number[]; // [výrobok] koľko ich kováč sám vykoval, podľa toho rastie najlepšia kvalita
  practice: Record<Practice, number>;
  reputation: number;
  stock: number[][]; // [výrobok][druh kusa]
  demand: number[]; // percentá k cene
  orders: Order[]; // prijaté
  board: { job: Job | null; offers: Order[] }; // tabuľa v meste, každé ráno nová: bežná a náročná ponuka
  visit: Visit | null; // klient pri okienku alebo jeho prijatá úloha
  nextVisit: number; // deň, keď príde ďalší
  path: Path;
  upgrades: Record<Upgrade, number>; // úrovne
  buildings: Record<Building, number>; // úroveň, 0 nestojí
  uncollected: Record<YardGood, number>; // vajcia a mlieko, ktoré čakajú na zber
  plots: (Plot | null)[];
  animals: (Animal | null)[];
  workers: (Worker | null)[];
  candidates: (Candidate | null)[]; // null je už najatý
  sold: number[]; // predané kusy výrobku tento týždeň, znižujú jeho cenu
  trends: Record<Good, number>; // percentá k cenám surovín a potravín tento týždeň
  today: Today;
  earned: number; // tržby tento týždeň, z nich sa počítajú dane
  tax: number; // dane, ktoré treba dnes zaplatiť na úrade
  debt: number; // čo vyberač daní nenašiel
  totals: { since: number; forged: number; orders: number; earned: number; clients: number }; // štatistiky od dňa since
}

/** Čo sa dnes na trhu predalo a kúpilo, ráno začína od nuly. */
export interface Today {
  pieces: number[]; // [výrobok]
  sold: Record<Good, number>;
  bought: Record<Good, number>;
}

/** Od najlacnejšieho. */
export const meals = ['food', 'eggs', 'meat', 'goose'] as const;
export const drinks = ['water', 'milk', 'beer', 'wine'] as const;
export type Supper = 'nothing' | (typeof meals)[number];
export type Drink = 'nothing' | (typeof drinks)[number];

export interface WorkReport {
  result: 'worked' | 'nothing_to_do' | 'not_paid' | 'left';
  name: number;
  task: Task;
  first: number; // železná ruda alebo prúty, drevo, výrobky, klince alebo predané kusy, 0 pri rozrobenom výrobku
  second: number; // medená ruda alebo prúty, zarobené peniaze, kvalita výrobku alebo percentá rozrobeného
  newLevel: number; // 0, ak sa nezlepšil
}

export interface DayReport {
  newWeek: boolean;
  orderFailed: boolean;
  nameLost: number; // za nesplnené zákazky
  clientCame: boolean; // ráno prišiel nový klient
  clientLost: 'left' | 'failed' | null; // odišiel bez odpovede, nedočkal sa úlohy
  castle: 'came' | 'failed' | null; // posol z hradu, nestihnutý termín
  ate: boolean;
  drank: boolean;
  overtime: number; // o koľko minút sa preto vstáva neskôr
  eggs: number; // čaká na dvore
  milk: number;
  vegetables: boolean; // niektorá zelenina práve dorástla
  dry: number; // záhony, ktoré dnes bez vody uschnú
  withered: number; // uschnuté záhony
  old: { kind: AnimalKind; left: number }[]; // zvieratá na konci života, left -1 v noci uhynulo
  wages: number;
  work: WorkReport[]; // bez tých, čo odpočívali
  collector: boolean; // v noci prišiel vyberač daní
  collected: number;
}

const between = (random: RandomInt, min: number, max: number) => min + random(max - min + 1);

export const emptyOrder = (): Order => ({
  status: 'empty', product: 0, count: 0, minQuality: 0, days: 0, lastDay: 0, reward: 0, steel: false, hard: false,
});

function rollPercent(random: RandomInt) {
  const steps = (balance.demandMax - balance.demandMin) / balance.demandStep + 1;
  return balance.demandMin + random(steps) * balance.demandStep;
}
const rollDemand = (random: RandomInt) => products.map(() => rollPercent(random));

const forGoods = (value: (good: Good) => number) => Object.fromEntries((Object.keys(goods) as Good[]).map((good) => [good, value(good)])) as Record<Good, number>;
const newToday = (): Today => ({ pieces: products.map(() => 0), sold: forGoods(() => 0), bought: forGoods(() => 0) });
/** Bežné ceny a nedotknutý trh, platí v prvom týždni a po prevode staršej hry. */
export const newTrade = () => ({ trends: forGoods(() => 0), today: newToday() });

/** Dielňa bez vylepšení a prázdny dvor. */
export const emptySurroundings = () => ({
  upgrades: { prestige: 0, comfort: 0, design: 0, furnace: 0, anvil: 0, pickaxe: 0, axe: 0, bucket: 0 },
  buildings: { coop: 0, shed: 0 },
  uncollected: { eggs: 0, milk: 0 },
  plots: Array<Plot | null>(balance.plots).fill(null),
  animals: Array<Animal | null>(ANIMAL_SLOTS).fill(null),
});

/** Vo všetkom rovnaká úroveň, okrem práce, v ktorej sa vyzná. */
export const skillsOf = (level: number, best?: Area, bestLevel = level) =>
  Object.fromEntries(areas.map((area) => [area, { level: area === best ? bestLevel : level, days: 0 }])) as Record<Area, Skill>;
/** Každý človek sa vyzná v jednej práci, vždy v tej istej. */
export const candidateOf = (name: number, level: number): Candidate => ({ name, skills: skillsOf(1, areas[name % areas.length], level) });

/** Nikto nemá meno, ktoré už má zamestnanec alebo iný uchádzač. */
function rollCandidates(workers: (Worker | null)[], random: RandomInt) {
  const names = Array.from({ length: balance.workerNames }, (_, name) => name)
    .filter((name) => !workers.some((worker) => worker?.name === name));
  return Array.from({ length: balance.candidates }, () =>
    candidateOf(names.splice(random(names.length), 1)[0], between(random, 1, balance.candidateMaxLevel)),
  );
}

export const noWorkers = () => Array<Worker | null>(balance.maxWorkers).fill(null);
/** Začiatok počítania trhu, daní a štatistík. */
export const newAccounts = (day: number) => ({
  sold: products.map(() => 0), earned: 0, tax: 0, debt: 0, totals: { since: day, forged: 0, orders: 0, earned: 0, clients: 0 },
});
/** Pre hry uložené pred W4, v tvare z tých čias, ďalší prevod im doplní skúsenosti. */
export const firstCandidates = () => Array.from({ length: balance.candidates }, (_, index) => ({ name: index, level: 1 + (index % 2), wage: balance.workerWage(1 + (index % 2)) }));

export const noPractice = () => Object.fromEntries(practices.map((name) => [name, 0])) as Record<Practice, number>;

export function newGame(random: RandomInt): GameState {
  const state: GameState = {
    day: 1,
    time: balance.dayStart,
    pace: 100,
    money: 0,
    goods: Object.fromEntries(Object.entries(goods).map(([good, { start }]) => [good, start])) as Record<Good, number>,
    skillPoints: 0,
    made: products.map(() => 0),
    practice: noPractice(),
    reputation: 0,
    stock: products.map(() => Array<number>(GRADES).fill(0)),
    demand: rollDemand(random),
    orders: Array.from({ length: balance.maxOrders }, emptyOrder),
    board: { job: null, offers: [] },
    visit: null,
    nextVisit: 0,
    path: newPath(),
    ...emptySurroundings(),
    workers: noWorkers(),
    candidates: rollCandidates([], random),
    ...newAccounts(1),
    ...newTrade(),
  };
  state.board = rollBoard(state, random);
  state.nextVisit = balance.firstVisitDay + random(2);
  return state;
}

export const skillLevel = (state: GameState) =>
  balance.skillLevelPoints.filter((points) => state.skillPoints >= points).length;

/** Najlepší stupeň kvality, na aký už kováč pri výrobku má skúsenosť. Klince ju nepotrebujú. */
export const bestQuality = (state: GameState, product: Product) =>
  product === nails ? QUALITIES - 1 : 1 + balance.masteryFrom.filter((from) => state.made[products.indexOf(product)] >= from).length;
/** Koľko kusov chýba do lepšieho stupňa, 0 pri najlepšom. */
export const piecesToBetter = (state: GameState, product: Product) => {
  const next = balance.masteryFrom[bestQuality(state, product) - 1];
  return next === undefined ? 0 : next - state.made[products.indexOf(product)];
};
/** Stupeň, ktorý kus naozaj dostane. */
export const qualityFor = (state: GameState, product: Product, score: number) =>
  Math.min(qualities.indexOf(qualityOf(score)), bestQuality(state, product));

/** 1 až 5. */
export const practiceLevel = (state: GameState, name: Practice) =>
  1 + balance.practiceFrom[name].filter((from) => state.practice[name] >= from).length;
/** O koľko percent je práca kratšia, alebo pri obchode cena vyššia. */
export const practiceBonus = (state: GameState, name: Practice) =>
  (practiceLevel(state, name) - 1) * (name === 'trade' ? balance.practicePricePercent : balance.practiceTimePercent);
/** Dve úspory naraz: druhá skracuje už skrátený čas. */
const bothSave = (one: number, other: number) => 100 - ((100 - one) * (100 - other)) / 100;

export const unlocked = (state: GameState, product: Product) => skillLevel(state) >= product.skillLevel;

function helperSaves(state: GameState) {
  const helper = helperOf(state);
  return helper ? balance.helperTimePercent(helper.skills.smithing.level) : 0;
}

/** Koľko dnes práca naozaj trvá. Hladný a smädný pracuje pomalšie. */
export function duration(state: GameState, minutes: number, saved = 0) {
  if (!minutes) return 0;
  const { timeStep } = balance;
  return Math.max(Math.round((minutes * (100 - saved) * state.pace) / 10000 / timeStep) * timeStep, timeStep);
}

/** Či sa práca stihne ešte dnes, aj s nadčasom. */
export const fits = (state: GameState, minutes: number) => state.time + minutes <= balance.latest;

const yardSaves = (state: GameState) => { const helper = yardHelper(state); return helper ? balance.yardTimePercent(helper.skills.yard.level) : 0; };
/** Práca na dvore alebo pri studni, pomocník na dvore ju skráti. */
export const yardMinutes = (state: GameState, minutes: number) =>
  duration(state, minutes, bothSave(yardSaves(state), practiceBonus(state, 'yard')));
/** Cesta do bane alebo do lesa. */
export const gatherMinutes = (state: GameState, kind: 'mine' | 'forest') =>
  duration(state, (kind === 'mine' ? mine : forest).minutes, practiceBonus(state, kind));
function spendInYard(state: GameState, minutes: number) {
  const took = yardMinutes(state, minutes);
  if (!fits(state, took)) return false;
  state.time += took;
  ++state.practice.yard;
  const helper = yardHelper(state);
  if (helper) helper.busy = true;
  return true;
}

export function forgeMinutes(state: GameState, product: Product) {
  const saved = state.upgrades.comfort * balance.comfortTimePercent + helperSaves(state);
  return duration(state, product.minutes, saved);
}

export function addGood(state: GameState, good: Good, count: number) {
  state.goods[good] = Math.min(state.goods[good] + count, balance.maxGoods);
}

export type ForgeCheck = 'ok' | 'locked' | 'no_time' | 'no_iron' | 'no_steel' | 'no_copper' | 'no_wood';

/** Materiál na kus. Oceľ nahradí iba časť železa, robí sa z nej ostrie. */
export function materials(product: Product, variant = 0) {
  const steel = variant & STEEL ? product.steel : 0;
  return { iron: product.iron - steel, steel, copper: variant & DECORATED ? balance.decorCopper : 0, wood: product.wood };
}

export function canForge(state: GameState, product: Product, variant = 0): ForgeCheck {
  const need = materials(product, variant);
  if (!unlocked(state, product)) return 'locked';
  if (!fits(state, forgeMinutes(state, product))) return 'no_time';
  if (state.goods.iron < need.iron) return 'no_iron';
  if (state.goods.steel < need.steel) return 'no_steel';
  if (state.goods.copper < need.copper) return 'no_copper';
  return state.goods.wood < need.wood ? 'no_wood' : 'ok';
}

function teach(helper: Worker, craft: Craft, score: number) {
  const { count, best } = helper.lessons[craft] ?? { count: 0, best: 0 };
  helper.lessons[craft] = { count: Math.min(count + 1, balance.teachPieces), best: Math.max(best, score) };
  helper.busy = true;
}

/** Minie čas a materiál, uloží kus alebo klince, naučí pomocníka a vráti získané body zručnosti. */
export function finishForging(state: GameState, product: Product, score: number, variant = 0) {
  const quality = qualityFor(state, product, score);
  // Presné údery učia rovnako, aj keď majstrovstvo na lepší stupeň ešte nestačí.
  let points: number = balance.skillPoints[qualities.indexOf(qualityOf(score))];
  state.time += forgeMinutes(state, product);
  const helper = helperOf(state);
  // Pomocník sa nenaučí viac, než mu kováč naozaj ukázal.
  if (helper) teach(helper, product.id, Math.min(score, (balance.qualityFrom[quality + 1] ?? 101) - 1));
  ++state.totals.forged;
  const used = materials(product, variant);
  for (const good of ['iron', 'steel', 'copper', 'wood'] as const) state.goods[good] -= used[good];
  if (product === nails) {
    // Polovičný čas oproti podkove, preto aj polovičná skúsenosť.
    points = Math.trunc((points + 1) / 2);
    addGood(state, 'nails', balance.nailsMade[quality]);
  } else {
    ++state.stock[products.indexOf(product)][variant * QUALITIES + quality];
    ++state.made[products.indexOf(product)];
  }
  state.skillPoints += points;
  return points;
}

/** Kováč predáva vo vlastnej dielni v meste. */
export const ownsShop = (state: GameState) => state.path.stage === 'done';

/** O koľko percent je výrobok lacnejší, lebo ho je tento týždeň na trhu veľa. */
export const glut = (state: GameState, product: number) => Math.min(state.sold[product] * balance.glutPercent, balance.glutMax);

/** Koľko percent základnej ceny má kus podľa kvality a prevedenia. */
export const gradePercent = (grade: number) =>
  (balance.qualityPercent[qualityIn(grade)] * variantPercent(variantIn(grade))) / 100;
export const variantPercent = (variant: number) =>
  ((variant & STEEL ? balance.steelPricePercent : 100) * (variant & DECORATED ? balance.decorPricePercent : 100)) / 100;
/** Druhy kusov od najlacnejšieho. */
const byValue = Array.from({ length: GRADES }, (_, grade) => grade).sort((a, b) => gradePercent(a) - gradePercent(b));

export const price = (state: GameState, product: number, grade: number) =>
  Math.trunc(
    (products[product].basePrice *
      gradePercent(grade) *
      (100 + state.demand[product] + state.upgrades.design * balance.designPricePercent + practiceBonus(state, 'trade')) *
      (100 - glut(state, product)) *
      (100 + (ownsShop(state) ? balance.shopPricePercent : 0))) / 100000000,
  );

/** Každá tržba sa počíta do daní. */
/** Kováč predal alebo odovzdal sám, tržba ho učí obchodovať. */
function sellMyself(state: GameState, money: number) {
  earn(state, money);
  state.practice.trade += money;
}

function earn(state: GameState, money: number) {
  state.money += money;
  state.earned += money;
  state.totals.earned += money;
}

const withPercent = (value: number, percent: number) => value && Math.max(Math.round((value * (100 + percent)) / 100), 1);

/** Koľko kusov výrobku ešte dnes trh kúpi. Dopyt mení aj počet kupcov, nielen cenu. */
export const customersToday = (state: GameState, product: number) => crowd(state, withPercent(products[product].customers, state.demand[product]));
/** V trhový deň príde viac kupcov. */
const crowd = (state: GameState, count: number) => (weekday(state) === balance.marketDay ? Math.round((count * balance.marketDayCustomers) / 100) : count);
export const customersLeft = (state: GameState, product: number) => Math.max(customersToday(state, product) - state.today.pieces[product], 0);

/** To isté pre suroviny a potraviny a koľko ich má stánok dnes ešte na predaj. */
export const buyersLeft = (state: GameState, good: Good) =>
  Math.max(crowd(state, withPercent(goods[good].customers, state.trends[good])) - state.today.sold[good], 0);
export const supplyLeft = (state: GameState, good: Good) => Math.max(goods[good].supply - state.today.bought[good], 0);

export const buyPrice = (state: GameState, good: Good) => withPercent(goods[good].buy, state.trends[good]);
export const sellPrice = (state: GameState, good: Good) => withPercent(goods[good].sell, state.trends[good] + practiceBonus(state, 'trade'));

export function buyGood(state: GameState, good: Good) {
  const cost = buyPrice(state, good);
  if (!supplyLeft(state, good) || state.money < cost || state.goods[good] >= balance.maxGoods) return false;
  state.money -= cost;
  ++state.goods[good];
  ++state.today.bought[good];
  return true;
}

export function sellGood(state: GameState, good: Good) {
  if (!buyersLeft(state, good) || !state.goods[good]) return false;
  --state.goods[good];
  sellMyself(state, sellPrice(state, good));
  ++state.today.sold[good];
  return true;
}

export function sellPiece(state: GameState, product: number, grade: number) {
  if (!state.stock[product][grade] || !customersLeft(state, product)) return false;
  --state.stock[product][grade];
  sellMyself(state, price(state, product, grade));
  ++state.sold[product];
  ++state.today.pieces[product];
  return true;
}

// ---------- Zákazky ----------

/** Druhy kusov, ktoré zákazke vyhovujú, od najlacnejšieho. */
const gradesFor = (order: Order) =>
  byValue.filter((grade) => qualityIn(grade) >= order.minQuality && (!order.steel || variantIn(grade) & STEEL));

export const matchingStock = (state: GameState, order: Order) =>
  gradesFor(order).reduce((sum, grade) => sum + state.stock[order.product][grade], 0);

/** Kusy na zákazku vezme od najlacnejšieho, najlepšie zostanú. */
function takeFor(order: Order, pieces: number[]) {
  let left = order.count;
  for (const grade of gradesFor(order)) {
    const used = Math.min(pieces[grade], left);
    pieces[grade] -= used;
    left -= used;
  }
}

/** Koľko zákaziek ešte môže kováč prijať. */
export const orderPlacesLeft = (state: GameState) =>
  Math.max(balance.orderPlaces(state.upgrades.prestige) - state.orders.filter((order) => order.status === 'accepted').length, 0);

/** Prijme ponuku z tabule v meste. */
export function acceptOffer(state: GameState, index: number) {
  const offer = state.board.offers[index];
  const place = state.orders.findIndex((order) => order.status === 'empty');
  if (offer.status !== 'offered' || !orderPlacesLeft(state) || place < 0) return false;
  state.orders[place] = { ...offer, status: 'accepted', lastDay: state.day + offer.days };
  state.board.offers[index] = emptyOrder();
  return true;
}

export function deliverOrder(state: GameState, index: number) {
  const order = state.orders[index];
  if (order.status !== 'accepted' || matchingStock(state, order) < order.count) return false;
  takeFor(order, state.stock[order.product]);
  sellMyself(state, order.reward);
  ++state.totals.orders;
  state.reputation += order.hard ? balance.hardReputationDone : balance.reputationDone;
  state.orders[index] = emptyOrder();
  return true;
}

function rollOffer(state: GameState, random: RandomInt, hard: boolean): Order {
  let known = products.filter((product) => unlocked(state, product));
  if (hard) known = known.sort((a, b) => b.skillLevel - a.skillLevel || b.basePrice - a.basePrice).slice(0, balance.hardFromBest);
  const data = known[random(known.length)];
  const steel = hard && data.steel > 0 && random(2) === 1;
  const master = skillLevel(state) >= balance.masterworkOrdersLevel;
  // Náročná chce oceľ, alebo najlepšiu prácu, akú od kováča čakajú.
  // Nikdy však viac, než už pri tomto výrobku dokáže.
  const minQuality = Math.min(!hard ? random(master ? 4 : 3) : steel ? 1 + random(2) : master ? 3 : 2, bestQuality(state, data));
  const count = hard ? Math.min(data.orderMin + random(2), data.orderMax) : between(random, data.orderMin, data.orderMax);
  const percent = (hard ? balance.hardRewardPercent : balance.orderRewardPercent) + rewardBonus(state);
  return {
    status: 'offered',
    product: products.indexOf(data),
    count,
    minQuality,
    days: hard ? between(random, balance.hardDaysMin, balance.hardDaysMax) : between(random, balance.orderDaysMin, balance.orderDaysMax),
    lastDay: state.day,
    reward: Math.trunc((count * data.basePrice * gradePercent((steel ? STEEL * QUALITIES : 0) + minQuality) * percent) / 10000),
    steel,
    hard,
  };
}

function rollJob(random: RandomInt): Job {
  const kind = random(2) ? 'repair' : 'sharpen';
  // Podkova sa nebrúsi.
  const suitable = products.filter((product) => kind === 'repair' || product.steel > 0);
  return { kind, product: products.indexOf(suitable[random(suitable.length)]) };
}

/** Nové ponuky na dnešný deň, včerajšie bez trestu zmiznú. */
// ---------- Povesť a klienti pri okienku ----------

/** 0 až 4. */
export const fameLevel = (state: GameState) => Math.max(balance.fameFrom.filter((from) => state.reputation >= from).length - 1, 0);
/** O koľko percent bežnej ceny viac platia zákazníci. */
export const rewardBonus = (state: GameState) =>
  state.upgrades.prestige * balance.prestigeRewardPercent + fameLevel(state) * balance.fameRewardPercent;

/** Úrodu chce iba od toho, kto ju má z čoho mať. */
function canGive(state: GameState, good: Good) {
  if (good === 'food') return state.plots.some((plot) => plot !== null);
  if (good === 'eggs' || good === 'milk') return state.animals.some((animal) => animal && givesNow(state, animal, good));
  return true;
}

function rollVisit(state: GameState, random: RandomInt): Visit {
  const percent = balance.visitRewardPercent + rewardBonus(state);
  const visit: Visit = { kind: 'make', status: 'waiting', product: 0, good: 'iron', count: 1, minQuality: 0, days: 1, lastDay: state.day, reward: 0 };
  const known = products.filter((product) => unlocked(state, product));
  const wanted = visitGoods.filter(({ good, skill }) => skillLevel(state) >= skill && canGive(state, good));
  const kinds = (['make', 'repair', 'material', 'food'] as const).filter((kind) => kind === 'make' || kind === 'repair' || wanted.some((entry) => entry.kind === kind));
  visit.kind = kinds[random(kinds.length)];
  if (visit.kind === 'make' || visit.kind === 'repair') {
    const data = known[random(known.length)];
    visit.product = products.indexOf(data);
    if (visit.kind === 'repair') {
      visit.minQuality = balance.visitRepairQuality;
      visit.reward = Math.trunc((balance.visitRepairPay * percent) / balance.visitRewardPercent);
      return visit;
    }
    visit.count = between(random, 1, Math.min(Math.max(Math.trunc(balance.visitMinutes / data.minutes), 1), 3));
    visit.minQuality = Math.min(random(skillLevel(state) >= balance.masterworkOrdersLevel ? 4 : 3), bestQuality(state, data));
    visit.days = visit.count * data.minutes > balance.visitLongMinutes ? 2 : 1;
    visit.reward = Math.trunc((visit.count * data.basePrice * gradePercent(visit.minQuality) * percent) / 10000);
    return visit;
  }
  const choice = wanted.filter((entry) => entry.kind === visit.kind);
  const { good, min, max, days } = choice[random(choice.length)];
  Object.assign(visit, { good, days, count: between(random, min, max) });
  visit.reward = Math.trunc((visit.count * goods[good].sell * percent) / 100);
  return visit;
}

/** Kusy pre klienta vyberá rovnako ako pre zákazku. */
const visitOrder = ({ product, count, minQuality }: Visit): Order => ({ ...emptyOrder(), product, count, minQuality });

/** Koľko z úlohy je hotové. Oprava sa robí naraz. */
export function visitReady(state: GameState, visit: Visit) {
  if (visit.kind === 'repair') return 0;
  return Math.min(visit.kind === 'make' ? matchingStock(state, visitOrder(visit)) : state.goods[visit.good], visit.count);
}

export function acceptVisit(state: GameState) {
  const { visit } = state;
  if (visit?.status !== 'waiting') return false;
  visit.status = 'accepted';
  visit.lastDay = state.day + visit.days;
  return true;
}

/** Odmietnuť sa dá iba pred prijatím a stojí to povesť. */
export function refuseVisit(state: GameState) {
  if (state.visit?.status !== 'waiting') return false;
  state.reputation -= balance.visitRefused;
  state.visit = null;
  return true;
}

function visitDone(state: GameState, { reward }: Visit) {
  sellMyself(state, reward);
  ++state.totals.clients;
  state.reputation += balance.visitReputation;
  state.visit = null;
}

export function deliverVisit(state: GameState) {
  const { visit } = state;
  if (visit?.status !== 'accepted' || visit.kind === 'repair' || visitReady(state, visit) < visit.count) return false;
  if (visit.kind === 'make') takeFor(visitOrder(visit), state.stock[visit.product]);
  else state.goods[visit.good] -= visit.count;
  visitDone(state, visit);
  return true;
}

export const visitJob = ({ product }: Visit): Job => ({ kind: 'repair', product });
export const canRepairVisit = (state: GameState) =>
  state.visit?.status === 'accepted' && state.visit.kind === 'repair' && fits(state, jobMinutes(state, visitJob(state.visit)));

/** Zaberie čas. Slabú opravu klient neprevezme, dá sa skúsiť znova. */
export function finishVisitRepair(state: GameState, score: number) {
  const { visit } = state;
  if (!visit || !canRepairVisit(state)) return false;
  state.time += jobMinutes(state, visitJob(visit));
  if (qualities.indexOf(qualityOf(score)) < visit.minQuality) return false;
  visitDone(state, visit);
  return true;
}

/** Ráno: kto nestihol úlohu alebo klientovi neodpovedal, stratí povesť. Potom môže prísť ďalší. */
function morningVisit(state: GameState, report: DayReport, random: RandomInt) {
  const { visit } = state;
  if (visit && state.day > visit.lastDay) {
    report.clientLost = visit.status === 'accepted' ? 'failed' : 'left';
    state.reputation -= visit.status === 'accepted' ? balance.visitFailed : balance.visitRefused;
    state.visit = null;
  }
  if (state.visit || state.day < state.nextVisit) return;
  state.visit = rollVisit(state, random);
  state.nextVisit = state.day + between(random, balance.visitGapMin, balance.visitGapMax);
  report.clientCame = true;
}

// ---------- Cesta k mestskému kováčovi ----------

/** Ráno: hrad pošle posla, alebo prepadne termín. Potom sa dá ponuka prijať znova. */
function morningCastle(state: GameState, report: DayReport) {
  const { path } = state;
  if (path.stage === 'castle' && state.day > path.lastDay) {
    path.stage = 'offered';
    state.reputation -= balance.castleFailed;
    report.castle = 'failed';
  } else if (path.stage === 'closed' && state.reputation >= balance.castleReputation) {
    path.stage = 'offered';
    report.castle = 'came';
  }
}

export function acceptCastle({ path, day }: GameState) {
  if (path.stage !== 'offered') return false;
  path.stage = 'castle';
  path.lastDay = day + balance.castleDays;
  return true;
}

export const castleProduct = (index: number) => products.findIndex(({ id }) => id === castleWants[index].product);
/** Čo z položky ešte chýba, v tvare zákazky. */
export function castleOrder(state: GameState, index: number): Order {
  const { count, minQuality } = castleWants[index];
  return { ...emptyOrder(), product: castleProduct(index), count: count - state.path.delivered[index], minQuality };
}
/** Hrad platí za kus bežnú cenu. */
export const castlePay = (index: number) => Math.trunc((products[castleProduct(index)].basePrice * gradePercent(castleWants[index].minQuality)) / 100);

/** Odovzdá, čo je hotové. Vráti počet kusov. */
export function deliverCastle(state: GameState, index: number) {
  const { path } = state;
  if (path.stage !== 'castle') return 0;
  const order = castleOrder(state, index);
  const given = Math.min(matchingStock(state, order), order.count);
  if (!given) return 0;
  takeFor(order, state.stock[order.product]);
  path.delivered[index] += given;
  sellMyself(state, given * castlePay(index));
  if (castleWants.every(({ count }, item) => path.delivered[item] >= count)) path.stage = 'guild';
  return given;
}

export const guildProduct = () => products.find(({ id }) => id === guildPiece)!;
/** Na skúške nepomáha nikto. */
export const guildMinutes = (state: GameState) => duration(state, guildProduct().minutes, state.upgrades.comfort * balance.comfortTimePercent);
export type GuildCheck = 'ok' | 'not_sunday' | 'tomorrow' | 'no_money' | 'no_time';
/** Skúša sa v nedeľu, raz za deň. */
export function canTakeExam(state: GameState): GuildCheck {
  if (weekday(state) !== balance.restDay) return 'not_sunday';
  if (state.path.examDay === state.day) return 'tomorrow';
  if (state.money < balance.guildFee) return 'no_money';
  return fits(state, guildMinutes(state)) ? 'ok' : 'no_time';
}
/** Skúšobný kus aj materiál patrí cechu. Vráti, či skúška vyšla. */
export function finishExam(state: GameState, score: number) {
  if (state.path.stage !== 'guild' || canTakeExam(state) !== 'ok') return false;
  state.money -= balance.guildFee;
  state.time += guildMinutes(state);
  state.path.examDay = state.day;
  if (score < balance.guildScore) return false;
  state.path.stage = 'shop';
  return true;
}

export const shopMinutes = (state: GameState) => duration(state, balance.buildMinutes);
export function canBuyShop(state: GameState): UpgradeCheck {
  const { money, wood, nails: needed } = balance.shopCost;
  if (state.path.stage !== 'shop') return 'finished';
  if (state.debt) return 'debt';
  if (state.money < money) return 'no_money';
  if (state.goods.wood < wood || state.goods.nails < needed) return 'no_material';
  return fits(state, shopMinutes(state)) ? 'ok' : 'no_time';
}
export function buyShop(state: GameState) {
  if (canBuyShop(state) !== 'ok') return false;
  const { money, wood, nails: needed } = balance.shopCost;
  state.money -= money;
  state.goods.wood -= wood;
  state.goods.nails -= needed;
  state.time += shopMinutes(state);
  state.path.stage = 'done';
  state.path.finished = state.day;
  return true;
}

function rollBoard(state: GameState, random: RandomInt): GameState['board'] {
  return { job: rollJob(random), offers: [rollOffer(state, random, false), rollOffer(state, random, true)] };
}

// ---------- Drobné práce ----------

/** Brúsenie je iba brúska, oprava iba pár úderov. */
export function jobProduct({ kind, product }: Job): Product {
  const data = products[product];
  return kind === 'sharpen'
    ? { ...data, spots: [], quenchDips: 0, ...balance.sharpening }
    : { ...data, spots: data.spots.slice(0, balance.repairSpots).map((spot) => ({ ...spot, hits: 1 })), quenchDips: 0, grindFrames: 0 };
}

export function jobPay({ kind }: Job, score: number) {
  const [least, most] = balance.jobPay[kind];
  return least + Math.trunc(((most - least) * score) / 100);
}

export const canDoJob = (state: GameState) => state.board.job !== null && fits(state, jobMinutes(state, state.board.job));
export const jobMinutes = (state: GameState, job: Job) => duration(state, balance.jobMinutes[job.kind]);

/** Zaberie čas, zákazník zaplatí hneď. Vráti odmenu. */
export function finishJob(state: GameState, score: number) {
  const { job } = state.board;
  if (!job || !canDoJob(state)) return 0;
  const pay = jobPay(job, score);
  state.time += jobMinutes(state, job);
  earn(state, pay);
  state.board.job = null;
  return pay;
}

// ---------- Baňa, les a studňa ----------

/** S lepším náradím sa za ten istý čas prinesie viac. */
export const withTool = (state: GameState, tool: 'pickaxe' | 'axe', count: number) =>
  Math.trunc((count * balance.toolPercent(state.upgrades[tool])) / 100);
const mined = (state: GameState, points: number) => ({
  ironOre: withTool(state, 'pickaxe', balance.minedIronOre(points)),
  copperOre: withTool(state, 'pickaxe', balance.minedCopperOre(points)),
});
const cutDown = (state: GameState, points: number) => withTool(state, 'axe', balance.cutWood(points));

/** Zaberú čas a uložia, čo sa našlo. */
export function finishMining(state: GameState, points: number) {
  const found = mined(state, points);
  state.time += gatherMinutes(state, 'mine');
  ++state.practice.mine;
  addGood(state, 'ironOre', found.ironOre);
  addGood(state, 'copperOre', found.copperOre);
  return found;
}

export function finishCutting(state: GameState, points: number) {
  const found = { wood: cutDown(state, points) };
  state.time += gatherMinutes(state, 'forest');
  ++state.practice.forest;
  addGood(state, 'wood', found.wood);
  return found;
}

/** Koľko vody sa zmestí do vedra. */
export const bucketSize = (state: GameState) => balance.bucketWater[state.upgrades.bucket];

export function drawWater(state: GameState) {
  if (state.goods.water >= bucketSize(state) || !spendInYard(state, balance.drawMinutes)) return false;
  ++state.goods.water;
  return true;
}

// ---------- Pec ----------

/** Koľko dávok sa zmestí na jeden výpal. */
export const furnaceSize = (state: GameState) => balance.furnaceBatches(state.upgrades.furnace);

/** Jeden výpal trvá rovnako, nech je v peci dávok koľkokoľvek. */
export const smeltMinutes = (state: GameState) => duration(state, balance.smeltMinutes, bothSave(helperSaves(state), practiceBonus(state, 'furnace')));

export type SmeltCheck = 'ok' | 'full' | 'no_time' | 'no_ore' | 'no_wood';
/** Či je na dávky miesto a materiál, čas pomocníka netreba rátať. */
function canLoad(state: GameState, metal: Metal, batches = 1) {
  if (furnaceSize(state) < batches) return 'full';
  if (state.goods[oreOf[metal]] < batches * balance.smeltOre) return 'no_ore';
  return state.goods.wood < batches * balance.smeltWood ? 'no_wood' : 'ok';
}

export function canSmelt(state: GameState, metal: Metal, batches = 1): SmeltCheck {
  const check = canLoad(state, metal, batches);
  return check === 'ok' && !fits(state, smeltMinutes(state)) ? 'no_time' : check;
}

function smelt(state: GameState, metal: Metal, batches: number, bars: number) {
  state.goods[oreOf[metal]] -= batches * balance.smeltOre;
  state.goods.wood -= batches * balance.smeltWood;
  addGood(state, metal, batches * bars);
  return batches * bars;
}

/** Zaberie čas, vytaví prúty a naučí pomocníka. Vráti počet prútov. */
export function finishSmelting(state: GameState, metal: Metal, batches: number, score: number) {
  const helper = helperOf(state);
  state.time += smeltMinutes(state);
  ++state.practice.furnace;
  if (helper) teach(helper, 'smelting', score);
  return smelt(state, metal, batches, balance.smeltBars(score));
}

/** Dávka ocele zo železných prútov. Nemá minihru, výťažok je vždy rovnaký. */
export function canMakeSteel(state: GameState, batches = 1): SmeltCheck | 'no_iron' {
  if (furnaceSize(state) < batches) return 'full';
  if (state.goods.iron < batches * balance.steelIron) return 'no_iron';
  if (state.goods.wood < batches * balance.steelWood) return 'no_wood';
  return fits(state, smeltMinutes(state)) ? 'ok' : 'no_time';
}

/** Vráti počet oceľových prútov. */
export function makeSteel(state: GameState, batches = 1) {
  if (canMakeSteel(state, batches) !== 'ok') return 0;
  state.time += smeltMinutes(state);
  ++state.practice.furnace;
  state.goods.iron -= batches * balance.steelIron;
  state.goods.wood -= batches * balance.steelWood;
  addGood(state, 'steel', batches * balance.steelBars);
  return batches * balance.steelBars;
}

/** Kov, ktorý pomocník taví ďalší: ten, ktorého rudy je viac. */
const nextMetal = (state: GameState) =>
  [...metals].sort((a, b) => state.goods[oreOf[b]] - state.goods[oreOf[a]]).find((metal) => canLoad(state, metal) === 'ok');

// ---------- Vylepšenia ----------

export type UpgradeCheck = 'ok' | 'finished' | 'debt' | 'no_reputation' | 'no_money' | 'no_material' | 'no_time';

export function canUpgrade(state: GameState, upgrade: Upgrade): UpgradeCheck {
  const cost = upgrades[upgrade][state.upgrades[upgrade]];
  if (!cost) return 'finished';
  if (state.debt) return 'debt';
  if (state.reputation < cost.reputation) return 'no_reputation';
  if (state.money < cost.money) return 'no_money';
  const { wood, iron, copper, steel } = state.goods;
  return wood < cost.wood || iron < cost.iron || copper < cost.copper || steel < cost.steel ? 'no_material' : fits(state, duration(state, balance.buildMinutes)) ? 'ok' : 'no_time';
}

export function buyUpgrade(state: GameState, upgrade: Upgrade) {
  if (canUpgrade(state, upgrade) !== 'ok') return false;
  const cost = upgrades[upgrade][state.upgrades[upgrade]];
  state.time += duration(state, balance.buildMinutes);
  state.money -= cost.money;
  state.goods.wood -= cost.wood;
  state.goods.iron -= cost.iron;
  state.goods.copper -= cost.copper;
  state.goods.steel -= cost.steel;
  ++state.upgrades[upgrade];
  return true;
}

// ---------- Dvor ----------

/** Poliate dni do zberu, 0 je zrelé. Na prázdnom záhone nič nerastie. */
export const vegetablesLeft = (state: GameState, plot: number) => balance.vegetablesDays - (state.plots[plot]?.grown ?? 0);
/** Rastie a dnes ho ešte nikto nepolial. */
export const needsWater = (state: GameState, plot: number) =>
  state.plots[plot] !== null && !state.plots[plot].watered && vegetablesLeft(state, plot) > 0;

export function plant(state: GameState, plot: number) {
  if (state.plots[plot] || !state.goods.seeds || !spendInYard(state, balance.plantMinutes)) return false;
  --state.goods.seeds;
  state.plots[plot] = { grown: 0, dry: 0, watered: false };
  return true;
}

export function waterPlot(state: GameState, plot: number) {
  if (!needsWater(state, plot) || !state.goods.water || !spendInYard(state, balance.waterMinutes)) return false;
  --state.goods.water;
  state.plots[plot]!.watered = true;
  return true;
}

/** Cez noc: poliate narástlo, nepoliate čaká a po druhom suchom dni uschne. */
function growPlots(state: GameState, report: DayReport) {
  state.plots.forEach((plot, index) => {
    if (!plot || !vegetablesLeft(state, index)) return;
    if (plot.watered) {
      state.plots[index] = { grown: plot.grown + 1, dry: 0, watered: false };
      if (!vegetablesLeft(state, index)) report.vegetables = true;
    } else if (++plot.dry >= balance.witherDays) {
      state.plots[index] = null;
      ++report.withered;
    } else ++report.dry;
  });
}

export function harvest(state: GameState, plot: number) {
  if (!state.plots[plot] || vegetablesLeft(state, plot) || !spendInYard(state, balance.harvestMinutes)) return false;
  state.plots[plot] = null;
  addGood(state, 'food', balance.vegetablesFood);
  return true;
}

/** Cena postavenia alebo ďalšieho zväčšenia, undefined keď je stavba najväčšia. */
export const nextBuilding = (state: GameState, building: Building) => buildings[building].levels.at(state.buildings[building]);

export function canBuild(state: GameState, building: Building): UpgradeCheck {
  const cost = nextBuilding(state, building);
  if (!cost) return 'finished';
  if (cost.money && state.debt) return 'debt';
  if (state.money < cost.money) return 'no_money';
  if (state.goods.wood < cost.wood || state.goods.nails < cost.nails) return 'no_material';
  return fits(state, duration(state, balance.buildMinutes)) ? 'ok' : 'no_time';
}

/** Postaví stavbu alebo ju zväčší. */
export function build(state: GameState, building: Building) {
  const cost = nextBuilding(state, building);
  if (!cost || canBuild(state, building) !== 'ok') return false;
  state.time += duration(state, balance.buildMinutes);
  state.money -= cost.money;
  state.goods.wood -= cost.wood;
  state.goods.nails -= cost.nails;
  ++state.buildings[building];
  return true;
}

export const animalAge = (state: GameState, animal: Animal) => state.day - animal.boughtDay;
export const isAdult = (state: GameState, animal: Animal) => animalAge(state, animal) >= balance.adultDays;
/** O koľko dní dlhšie žijú zvieratá, o ktoré sa stará pomocník. */
const careDays = (state: GameState) => { const helper = yardHelper(state); return helper ? balance.yardLifeDays(helper.skills.yard.level) : 0; };
/** Vek, v ktorom má zviera posledný deň. Uhynutému už pomocník nepomôže. */
export function lifeOf(state: GameState, animal: Animal) {
  const life = animals[animal.kind].life + animal.extra;
  return animalAge(state, animal) > life ? life : life + Math.max(careDays(state) - animal.extra, 0);
}
/** Koľko dní ešte bude žiť, 0 je posledný deň a menej je uhynuté. */
export const daysToLive = (state: GameState, animal: Animal) => lifeOf(state, animal) - animalAge(state, animal);
export const isDead = (state: GameState, animal: Animal) => daysToLive(state, animal) < 0;

/** Poradové čísla miest, ktoré patria stavbe. */
export const slotsOf = (state: GameState, building: Building) => {
  const { firstSlot, levels } = buildings[building];
  return Array.from({ length: levels[state.buildings[building] - 1]?.slots ?? 0 }, (_, index) => firstSlot + index);
};

const givesNow = (state: GameState, animal: Animal, good: YardGood) => animals[animal.kind].gives === good && isAdult(state, animal) && !isDead(state, animal);
/** Vajcia sa zbierajú naraz, dojí sa každá krava zvlášť. */
export const collectMinutes = (state: GameState, good: YardGood) =>
  yardMinutes(state, good === 'eggs' ? balance.eggMinutes
    : balance.milkMinutes * Math.max(state.animals.filter((animal) => animal && givesNow(state, animal, good)).length, 1));

/** Pozbiera vajcia alebo podojí. Vráti počet, čo sa nezmestí do zásob, zostane čakať. */
export function collect(state: GameState, good: YardGood) {
  const count = Math.min(state.uncollected[good], balance.maxGoods - state.goods[good]);
  const took = collectMinutes(state, good);
  if (count <= 0 || !fits(state, took)) return 0;
  state.time += took;
  ++state.practice.yard;
  const helper = yardHelper(state);
  if (helper) helper.busy = true;
  state.uncollected[good] -= count;
  addGood(state, good, count);
  return count;
}

export function buyAnimal(state: GameState, kind: AnimalKind) {
  const { building, price: cost } = animals[kind];
  const slot = slotsOf(state, building).find((index) => !state.animals[index]);
  if (!state.buildings[building] || state.money < cost || slot === undefined) return false;
  state.animals[slot] = { kind, boughtDay: state.day, extra: 0 };
  state.money -= cost;
  return true;
}

/** Uprace uhynuté zviera a uvoľní miesto. */
export function clearDead(state: GameState, slot: number) {
  const animal = state.animals[slot];
  if (!animal || !isDead(state, animal) || !spendInYard(state, animals[animal.kind].cleanMinutes)) return false;
  state.animals[slot] = null;
  return true;
}

/** Vráti množstvo mäsa. */
export function slaughter(state: GameState, slot: number) {
  const animal = state.animals[slot];
  if (!animal || isDead(state, animal) || !spendInYard(state, balance.slaughterMinutes)) return 0;
  const meat = meatOf(animal.kind, animalAge(state, animal));
  addGood(state, 'meat', meat);
  state.animals[slot] = null;
  return meat;
}

// ---------- Zamestnanci ----------

/** Prvé voľné miesto, -1 keď žiadne nie je. */
export const freeWorkerPlace = (state: GameState) =>
  state.workers.findIndex((worker, index) => !worker && index < balance.workerPlaces(state.upgrades.prestige));

/** Úroveň v danej úlohe, 0 pri odpočinku. */
export const levelIn = (worker: Candidate, task: Task) => { const area = taskArea(task); return area ? worker.skills[area].level : 0; };
/** Mzda za deň podľa úrovne v práci, ktorú robí. */
export const wageFor = (worker: Candidate, task: Task) => (task === 'rest' ? 0 : balance.workerWage(levelIn(worker, task)));

export const dailyWages = (state: GameState) =>
  state.workers.reduce((sum, worker) => sum + (worker ? wageFor(worker, worker.task) : 0), 0);

export function hire(state: GameState, index: number) {
  const candidate = state.candidates[index];
  const place = freeWorkerPlace(state);
  if (!candidate || place < 0 || state.debt) return false;
  state.workers[place] = { ...candidate, lessons: {}, progress: 0, task: 'rest', unpaid: 0, busy: false };
  state.candidates[index] = null;
  return true;
}

/** Výrobok, ktorý sa pri úlohe vyrába. */
export const productOf = (task: Task): Product | null =>
  [...products, nails].find(({ id }) => id === taskProduct[task]) ?? null;

/** Čo musí pomocník na úlohu vedieť. */
export const craftOf = (task: Task): Craft | null => (task === 'smelt' ? 'smelting' : (productOf(task)?.id ?? null));

export const knows = (worker: Worker, craft: Craft) => (worker.lessons[craft]?.count ?? 0) >= balance.teachPieces;

/** Body kusa, ktorý pomocník vyrobí sám. */
export const workerScore = (worker: Worker, product: Product) =>
  Math.max((worker.lessons[product.id]?.best ?? 0) - balance.taughtBelowBest - (balance.maxWorkerLevel - worker.skills.smithing.level) * balance.taughtPerLevel, 0);

/** Kto dnes pomohol, úlohu nezmení. Sám robí iba to, čo sa naučil. */
export function setTask(state: GameState, index: number, task: Task) {
  const worker = state.workers[index];
  const craft = craftOf(task);
  if (!worker || worker.busy || (craft && !knows(worker, craft))) return false;
  if (worker.task !== task) worker.progress = 0;
  worker.task = task;
  return true;
}

export function dismiss(state: GameState, index: number) {
  state.workers[index] = null;
}

/** Najlepší z tých, čo majú danú úlohu. Bez včerajšej mzdy nikto nepomáha. */
function bestWorker(state: GameState, task: Task) {
  let best: Worker | null = null;
  for (const worker of state.workers) {
    if (worker?.task === task && !worker.unpaid && (!best || levelIn(worker, task) > levelIn(best, task))) best = worker;
  }
  return best;
}
/** Kto pomáha pri nákove a peci. */
export const helperOf = (state: GameState) => bestWorker(state, 'help');
/** Kto pomáha na dvore a pri studni. */
export const yardHelper = (state: GameState) => bestWorker(state, 'yard');

/** Kusy, ktoré nepotrebujú prijaté zákazky ani hrad. Najprísnejšie zákazky vyberajú prvé. */
function freePieces(state: GameState, product: number) {
  const free = [...state.stock[product]];
  const castle = state.path.stage === 'castle' ? castleWants.map((_, index): Order => ({ ...castleOrder(state, index), status: 'accepted' })) : [];
  const orders = [...state.orders, ...castle]
    .filter((order) => order.status === 'accepted' && order.product === product)
    .sort((a, b) => Number(b.steel) - Number(a.steel) || b.minQuality - a.minQuality);
  for (const order of orders) takeFor(order, free);
  return free;
}

/** Predáva od najhorších kusov, iba kým sú kupci. */
function sellFree(state: GameState, limit: number, percent: number) {
  let sold = 0;
  let money = 0;
  const free = products.map((_, product) => freePieces(state, product));
  for (const grade of byValue) {
    products.forEach((_, product) => {
      for (let left = Math.min(free[product][grade], limit - sold, customersLeft(state, product)); left; --left) {
        --state.stock[product][grade];
        money += Math.trunc((price(state, product, grade) * percent) / 100);
        ++state.sold[product];
        ++state.today.pieces[product];
        ++sold;
      }
    });
  }
  earn(state, money);
  return { sold, money };
}

/** Niečo na dvore rastie alebo žije. */
const hasYard = (state: GameState) => state.plots.some(Boolean) || state.animals.some((animal) => animal && !isDead(state, animal));

/** Koľko percent výrobku pribudne za deň. */
export const forgedInDay = (worker: Worker) => balance.workerOutput(worker.skills.smithing.level);

function hasWork(state: GameState, worker: Worker) {
  const { task } = worker;
  const product = productOf(task);
  // Materiál treba, až keď sa kus dokončí.
  if (product) return worker.progress + forgedInDay(worker) < 100 || state.goods.iron >= product.iron && state.goods.wood >= product.wood;
  if (task === 'smelt') return nextMetal(state) !== undefined;
  if (task === 'yard') return hasYard(state);
  return task !== 'sell' || openHours(state, ownsShop(state) ? 'shop' : 'stalls') !== null && products.some((_, product) => customersLeft(state, product) > 0 && freePieces(state, product).some((count) => count > 0));
}

/** Začiatočník zvládne polovicu, majster všetko. */
const output = (amount: number, level: number) => Math.round((amount * balance.workerOutput(level)) / 100);

/** Čo donesie deň v bani alebo v lese. */
export function minedInDay(state: GameState, level: number) {
  const { ironOre, copperOre } = mined(state, balance.workerPoints(level));
  return { ironOre: output(ironOre * balance.workerMineTrips, level), copperOre: output(copperOre * balance.workerMineTrips, level) };
}
export const cutInDay = (state: GameState, level: number) => output(cutDown(state, balance.workerPoints(level)) * balance.workerForestTrips, level);
/** Koľko kusov za deň najviac predá. */
export const soldInDay = (level: number) => output(balance.workerSales(level), level);

function doWork(state: GameState, worker: Worker, report: WorkReport) {
  const { task } = worker;
  const level = levelIn(worker, task);
  const product = productOf(task);
  if (task === 'mine') {
    const { ironOre, copperOre } = minedInDay(state, level);
    addGood(state, 'ironOre', ironOre);
    addGood(state, 'copperOre', copperOre);
    Object.assign(report, { first: ironOre, second: copperOre });
  } else if (task === 'smelt') {
    for (let firing = 0; firing < balance.workerFirings(level); ++firing) {
      const metal = nextMetal(state);
      if (!metal) break;
      let batches = furnaceSize(state);
      while (canLoad(state, metal, batches) !== 'ok') --batches;
      report[metal === 'iron' ? 'first' : 'second'] += smelt(state, metal, batches, balance.workerSmeltBars(level));
    }
  } else if (task === 'forest') {
    report.first = cutInDay(state, level);
    addGood(state, 'wood', report.first);
  } else if (product) {
    worker.progress += forgedInDay(worker);
    if (worker.progress < 100) {
      report.second = worker.progress;
      return;
    }
    worker.progress -= 100;
    const quality = qualities.indexOf(qualityOf(workerScore(worker, product)));
    state.goods.iron -= product.iron;
    state.goods.wood -= product.wood;
    report.second = quality;
    report.first = product === nails ? balance.nailsMade[quality] : 1;
    if (product === nails) addGood(state, 'nails', report.first);
    else ++state.stock[products.indexOf(product)][quality];
  } else if (task === 'sell') {
    const { sold, money } = sellFree(state, soldInDay(level), balance.workerPricePercent(level));
    Object.assign(report, { first: sold, second: money });
  }
}

function workDay(state: GameState, report: DayReport) {
  const reports: WorkReport[] = [];
  for (const task of tasks) {
    if (task === 'rest') continue;
    state.workers.forEach((worker, index) => {
      if (worker?.task !== task) return;
      const wage = wageFor(worker, task);
      const work: WorkReport = { result: 'worked', name: worker.name, task, first: 0, second: 0, newLevel: 0 };
      reports[index] = work;
      // Kto dnes už pomohol, dostane mzdu vždy.
      if (!worker.busy && !hasWork(state, worker)) {
        work.result = 'nothing_to_do';
      } else if (state.money < wage) {
        ++worker.unpaid;
        work.result = 'not_paid';
        if (worker.unpaid >= balance.unpaidDaysLimit) {
          work.result = 'left';
          state.workers[index] = null;
        }
      } else {
        state.money -= wage;
        report.wages += wage;
        worker.unpaid = 0;
        doWork(state, worker, work);
        const skill = worker.skills[taskArea(task)!];
        if (skill.level < balance.maxWorkerLevel && ++skill.days >= skill.level * balance.workerDaysPerLevel) {
          work.newLevel = ++skill.level;
          skill.days = 0;
        }
      }
    });
  }
  for (const worker of state.workers) if (worker) worker.busy = false;
  report.work = reports.filter(Boolean);
}

// ---------- Týždeň ----------

/** Deň v týždni, 0 je pondelok. */
export const weekday = (state: GameState) => (state.day - 1) % balance.daysPerWeek;
/** O koľko nocí je pondelok, 1 až 7. */
export const daysToNewWeek = (state: GameState) => balance.daysPerWeek - weekday(state);

/** Od kedy do kedy je dnes otvorené, null keď vôbec. */
export function openHours(state: GameState, place: 'stalls' | 'inn' | 'shop'): [from: number, to: number] | null {
  const day = weekday(state);
  if (place === 'inn') return [day >= balance.weekendFrom ? 0 : balance.innFrom, balance.latest];
  // Vlastná dielňa predáva aj v nedeľu.
  return day === balance.restDay && place === 'stalls' ? null : [balance.stallsFrom, balance.stallsTo];
}

export function isOpen(state: GameState, place: 'stalls' | 'inn' | 'shop') {
  const hours = openHours(state, place);
  return hours !== null && state.time >= hours[0] && (place === 'inn' || state.time < hours[1]);
}

/** Nechá prejsť čas do danej hodiny. */
export function waitUntil(state: GameState, time: number) {
  if (time <= state.time || time > balance.latest) return false;
  state.time = time;
  return true;
}

// ---------- Dane ----------

/** Dane za tento týždeň podľa doterajších tržieb, bez dlhu. */
export const taxSoFar = (state: GameState) => balance.taxBase + Math.trunc((state.earned * balance.taxShare) / 100);

/** Zaplatí dnešné dane na úrade. */
export function payTax(state: GameState) {
  if (!state.tax || state.money < state.tax) return false;
  state.money -= state.tax;
  state.tax = 0;
  return true;
}

export function payDebt(state: GameState) {
  if (!state.debt || state.money < state.debt) return false;
  state.money -= state.debt;
  state.debt = 0;
  return true;
}

/** Vyberač príde deň po termíne. Vezme dane s prirážkou aj starý dlh, čo nenájde, zostane ako dlh. */
function collectTax(state: GameState, report: DayReport) {
  if (!state.tax) return;
  const due = state.tax + Math.ceil((state.tax * balance.taxPenalty) / 100) + state.debt;
  report.collected = Math.min(due, state.money);
  report.collector = true;
  state.money -= report.collected;
  state.debt = due - report.collected;
  state.tax = 0;
}

/** Vypíše dane za minulý týždeň. */
function newTax(state: GameState) {
  state.tax = taxSoFar(state);
  state.earned = 0;
  state.sold.fill(0);
}

// ---------- Noc ----------

/** Bežná večera, na ktorú sa netreba pýtať. Najprv to, čo má najnižšiu cenu. */
/** Čo by si dal, keby nevyberal: najlacnejšie z toho, čo má. */
export const plainMeal = (state: GameState): Supper => meals.find((meal) => state.goods[meal] > 0) ?? 'nothing';
export const plainDrink = (state: GameState): Drink => drinks.find((drink) => state.goods[drink] > 0) ?? 'nothing';

/** Tempo práce na druhý deň v percentách. */
export const paceAfter = (supper: Supper, drink: Drink) =>
  100 + (supper === 'nothing' ? balance.hungrySlower : -balance.mealFaster[supper]) + (drink === 'nothing' ? balance.thirstySlower : -balance.drinkFaster[drink]);

export function sleep(state: GameState, random: RandomInt, supper: Supper = plainMeal(state), drink: Drink = plainDrink(state)): DayReport {
  const report: DayReport = {
    newWeek: false, orderFailed: false, nameLost: 0, clientCame: false, clientLost: null, castle: null,
    ate: false, drank: false, overtime: Math.max(state.time - balance.dayEnd, 0), eggs: 0, milk: 0, vegetables: false, dry: 0, withered: 0, old: [], wages: 0, work: [], collector: false, collected: 0,
  };
  workDay(state, report);
  ++state.day;
  state.today = newToday();
  state.time = balance.dayStart - state.upgrades.comfort * balance.comfortMorning + report.overtime;
  if (supper !== 'nothing' && state.goods[supper]) {
    --state.goods[supper];
    report.ate = true;
  }
  if (drink !== 'nothing' && state.goods[drink]) {
    --state.goods[drink];
    report.drank = true;
  }
  state.pace = paceAfter(report.ate ? supper : 'nothing', report.drank ? drink : 'nothing');

  for (const animal of state.animals) {
    if (!animal) continue;
    // Bez pomocníka by dnes uhynulo.
    if (animalAge(state, animal) === animals[animal.kind].life + animal.extra + 1 && animal.extra < careDays(state)) ++animal.extra;
    const { gives, daily } = animals[animal.kind];
    const left = daysToLive(state, animal);
    if (left >= -1 && left <= 1) report.old.push({ kind: animal.kind, left });
    if (gives && left >= 0 && isAdult(state, animal)) report[gives] += daily;
  }
  for (const good of ['eggs', 'milk'] as const) {
    const waiting = state.uncollected[good];
    report[good] = Math.max(waiting, Math.min(waiting + report[good], report[good] * balance.yardKeepsDays));
    state.uncollected[good] = report[good];
  }
  growPlots(state, report);

  collectTax(state, report);
  if (weekday(state) === balance.taxDay) {
    newTax(state);
    state.demand = rollDemand(random);
    state.trends = forGoods((good) => (goods[good].stall === 'inn' ? 0 : rollPercent(random)));
    state.candidates = rollCandidates(state.workers, random);
    report.newWeek = true;
  }

  state.orders.forEach((order, index) => {
    if (order.status === 'empty' || state.day <= order.lastDay) return;
    report.nameLost += order.hard ? balance.hardReputationFailed : balance.reputationFailed;
    report.orderFailed = true;
    state.orders[index] = emptyOrder();
  });

  state.reputation -= report.nameLost;
  state.board = rollBoard(state, random);
  morningVisit(state, report, random);
  morningCastle(state, report);
  return report;
}

/** Iba skúšobný režim. */
export function addTestGoods(state: GameState) {
  state.money += balance.testMoney;
  state.skillPoints += balance.testSkill;
  state.reputation += balance.testReputation;
  for (const good of Object.keys(goods) as Good[]) addGood(state, good, balance.testGoods);
  state.goods.water = bucketSize(state);
}
