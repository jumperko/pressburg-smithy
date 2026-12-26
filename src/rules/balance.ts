// Všetky hodnoty na ladenie. Prenesené z include/balance.h (verzia pre GBA), nemeniť bez dohody.
// Časy sú v krokoch, 60 za sekundu. Ukazovatele majú rozsah 0 až 128.

export interface Spot {
  x: number; // od stredu výrobku
  y: number;
  hits: number;
}

export interface Product {
  id: 'horseshoe' | 'sword' | 'nails' | 'knife' | 'axe' | 'falchion' | 'longsword' | 'halberd';
  picture: number; // snímka vo workpieces.svg
  spots: readonly Spot[];
  ringPeriod: number; // kruh sa stretne s cieľom po 2/3 periódy
  perfectWindow: number; // ± kroky
  goodWindow: number;
  quenchDips: number; // 0: hotové na nákove, bez kalenia a brúsenia
  quenchZone: number;
  grindFrames: number;
  grindZone: number;
  grindZoneSpeed: number;
  skillLevel: number; // potrebná na kovanie
  minutes: number; // koľko trvá
  iron: number;
  steel: number; // koľko z prútov môže byť oceľových, 0: iba železný a bez zdobenia
  wood: number;
  basePrice: number;
  customers: number; // koľko kusov za deň kúpi trh pri bežnom dopyte
  orderMin: number; // kusov v zákazke
  orderMax: number;
}

export const balance = {
  gaugeMax: 128,

  // Teplota
  fireHeating: 0.5,
  anvilCooling: 0.1,
  coldLimit: 40,
  heatGoodFrom: 72,
  heatGoodTo: 112,
  lukewarmPercent: 70,
  overheatedPercent: 60,

  // Údery
  perfectScore: 100,
  goodScore: 75,
  poorScore: 25,
  strikePause: 18,
  inputLagFrames: 0,
  anvilHits: (hits: number, level: number) => Math.max(hits - level, 1), // lepšia nákova

  // Materiál kusa: oceľové ostrie a medené zdobenie
  steelPricePercent: 160,
  decorPricePercent: 125,
  steelCoolingPercent: 125,
  decorCopper: 1,

  // Kalenie
  quenchSpeed: 1.1,
  quenchPerfectMargin: 4,
  quenchGoodScore: 75,
  quenchMissScore: 25,
  quenchZoneMin: 16,
  quenchZoneMax: 80,

  // Brúsenie
  grindAcceleration: 0.07,
  grindMaxSpeed: 1.6,
  grindWarmup: 90,

  // Zručnosť rozširuje toleranciu úderov
  skillPerfectBonus: (level: number) => Math.trunc((level - 1) / 2),
  skillGoodBonus: (level: number) => level - 1,

  // Kvalita
  forgingWeight: 60,
  quenchingWeight: 20,
  grindingWeight: 20,
  qualityFrom: [0, 45, 70, 85, 95], // body, od ktorých je kus C, B, A, A+ a S

  // Deň v minútach od polnoci. Po konci dňa sa dá robiť nadčas, o ten sa ráno vstáva neskôr.
  dayStart: 6 * 60,
  dayEnd: 20 * 60,
  latest: 22 * 60,
  timeStep: 5, // na koľko minút sa zaokrúhľuje trvanie
  // Tempo na ďalší deň: o koľko percent dlhšie trvá práca
  hungrySlower: 15,
  thirstySlower: 10,
  // O koľko percent kratšie trvá práca na druhý deň
  eggMinutes: 10, // pozbierať všetky vajcia
  milkMinutes: 15, // podojiť jednu kravu
  yardKeepsDays: 2, // koľko denných znášok počká na zber
  mealFaster: { food: 0, eggs: 0, meat: 10, goose: 15 },
  drinkFaster: { water: 0, milk: 3, beer: 6, wine: 10 },

  // Týždeň, deň 1 je pondelok
  daysPerWeek: 7,
  taxDay: 0,
  marketDay: 2,
  marketDayCustomers: 150, // percent bežného počtu kupcov
  restDay: 6, // stánky sú zavreté
  stallsFrom: 8 * 60,
  stallsTo: 18 * 60,
  innFrom: 17 * 60, // cez víkend celý deň
  weekendFrom: 5,

  // Trvanie ostatných prác v minútach. Kovanie, baňa a les ho majú pri sebe, obchod a zákazky čas neberú.
  smeltMinutes: 120, // jeden výpal, bez ohľadu na počet dávok
  plantMinutes: 25,
  harvestMinutes: 25,
  drawMinutes: 10,
  buildMinutes: 120, // aj vylepšenie
  slaughterMinutes: 30,
  waterMinutes: 10, // poliať jeden záhon

  // Zručnosť: body za kus podľa kvality a body potrebné na úroveň
  skillPoints: [1, 2, 3, 4, 4],
  skillLevelPoints: [0, 20, 50, 90, 140],
  // Majstrovstvo výrobku: prvé kusy sú najviac B, od toľkých vykovaných sa dá A, A+ a S
  masteryFrom: [3, 10, 20],
  // Ostatné zručnosti kováča: koľko treba na 2. až 5. úroveň. Cesty do bane a lesa, výpaly, práce na dvore, tržby.
  practiceFrom: { mine: [6, 18, 38, 65], forest: [6, 18, 38, 65], furnace: [6, 18, 38, 65], yard: [35, 110, 230, 390], trade: [800, 3000, 7500, 14000] },
  practiceTimePercent: 5, // o koľko je práca kratšia za každú úroveň nad prvou
  practicePricePercent: 2, // o koľko viac dá trh za každú úroveň obchodu

  // Trh
  maxGoods: 99, // z každého druhu
  bucketWater: [5, 8, 12], // podľa úrovne vedra
  qualityPercent: [75, 100, 130, 160, 210],
  demandMin: -30,
  demandMax: 40,
  demandStep: 10,

  glutPercent: 3, // o koľko zlacnie výrobok každým predaným kusom do nového týždňa
  glutMax: 45,

  // Dane sa platia v pondelok na úrade, v utorok príde vyberač a vezme viac
  taxBase: 50,
  taxShare: 25, // percent z tržieb za týždeň
  taxPenalty: 10,

  // Zákazky: na tabuli v meste je každé ráno jedna bežná, jedna náročná a jedna drobná práca
  orderPlaces: (prestige: number) => 3 + prestige, // koľko ich môže byť naraz prijatých
  maxOrders: 6,
  orderDaysMin: 4,
  orderDaysMax: 7,
  orderRewardPercent: 150, // z bežnej ceny
  masterworkOrdersLevel: 3,
  reputationDone: 2,
  reputationFailed: 2,
  hardDaysMin: 2,
  hardDaysMax: 3,
  hardRewardPercent: 200,
  hardReputationDone: 3,
  hardReputationFailed: 4,
  hardFromBest: 3, // z koľkých najťažších výrobkov, ktoré hráč vie, sa vyberá

  // Povesť: od koľkých bodov je ktorý stupeň a o koľko percent zvýši odmeny za zákazky a úlohy
  fameFrom: [0, 15, 40, 80, 150],
  fameRewardPercent: 5,

  // Klient pri okienku dielne: rozostup 2 až 3 dni znamená dve až štyri návštevy v každom týždni
  firstVisitDay: 3,
  visitGapMin: 2,
  visitGapMax: 3,
  visitReputation: 5, // za splnenú úlohu
  visitRefused: 5, // stratí sa za odmietnutie aj za klienta bez odpovede
  visitFailed: 8, // stratí sa za prijatú a nesplnenú úlohu
  visitRewardPercent: 150, // z toho, čo zaplatí trh
  visitRepairPay: 30,
  visitRepairQuality: 1, // horšiu opravu klient neprevezme
  visitMinutes: 480, // viac kovania naraz nechce
  visitLongMinutes: 240, // dlhšia práca má deň navyše

  // Cesta k mestskému kováčovi: zbrojnica hradu, skúška cechu, dielňa v meste
  castleReputation: 100, // od koľkej povesti príde posol z hradu
  castleDays: 28,
  castleFailed: 15, // povesť za nestihnutý termín, odovzdané kusy platia ďalej
  guildFee: 100,
  guildScore: 90, // body, od ktorých cech skúšku uzná
  shopCost: { money: 3000, wood: 60, nails: 30 },
  shopPricePercent: 15, // o koľko drahšie sa predáva vo vlastnej dielni v meste

  // Drobné práce: trvanie a odmena pri 0 a 100 bodoch
  jobMinutes: { sharpen: 30, repair: 60 },
  jobPay: { sharpen: [8, 14], repair: [12, 20] },
  repairSpots: 4,
  sharpening: { grindFrames: 240, grindZone: 40, grindZoneSpeed: 0.2 },

  // Baňa a les
  gatheringPause: 36,
  gatheringPerfectPoints: 2,
  gatheringGoodPoints: 1,
  minedIronOre: (points: number) => 2 * (1 + Math.trunc(points / 4)),
  minedCopperOre: (points: number) => 2 * Math.trunc(points / 5),
  cutWood: (points: number) => 2 + Math.trunc((points * 6) / 10),

  // Tavenie: dávka je ruda jedného kovu a drevo, prúty sú hotové ráno
  smeltOre: 6,
  smeltWood: 2,
  smeltFrom: [50, 80], // percentá času v správnom žiari na 3 a 4 prúty
  smeltBars: (score: number): number => 2 + balance.smeltFrom.filter((from) => score >= from).length,
  workerSmeltBars: (level: number) => 2 + Math.trunc((level - 1) / 2),
  furnaceBatches: (level: number) => 1 + level, // na jeden výpal
  /** Lepší krompáč a sekera: o polovicu viac za každú úroveň. */
  toolPercent: (level: number) => 100 + level * 50,
  steelIron: 4, // dávka ocele, bez minihry
  steelWood: 4,
  steelBars: 2,

  // Vylepšenia dielne
  prestigeRewardPercent: 10,
  comfortTimePercent: 10, // o koľko kratšie trvá kovanie
  comfortMorning: 30, // o koľko minút skôr sa vstáva
  designPricePercent: 5,

  // Dvor
  plots: 3,
  vegetablesDays: 3, // poliate dni do zberu
  vegetablesFood: 6,
  witherDays: 2, // toľko nepoliatych dní za sebou zelenina nevydrží
  adultDays: 5,

  nailsMade: [6, 8, 10, 12, 12], // podľa kvality

  // Zamestnanci
  maxWorkers: 3,
  candidates: 3,
  workerNames: 8,
  maxWorkerLevel: 5,
  candidateMaxLevel: 3,
  unpaidDaysLimit: 3, // potom odíde
  workerDaysPerLevel: 5, // odpracované dni na ďalšiu úroveň v tej práci: úroveň × toto
  workerOutput: (level: number) => Math.round(50 + (level - 1) * 12.5), // percent toho, čo zvládne majster
  workerPlaces: (prestige: number) => Math.min(prestige + 1, 3), // prvé miesto hneď, ďalšie za prestíž
  workerWage: (level: number) => 2 + level * 3,
  workerMineTrips: 2,
  workerForestTrips: 3,
  workerFirings: (level: number) => (level < 3 ? 1 : 2), // výpaly za deň
  workerPoints: (level: number) => level * 2, // ako v minihre
  teachPieces: 3, // pri toľkých kusoch pomocník asistuje, kým výrobok vie
  taughtBelowBest: 20, // o koľko bodov je strop pod najlepším kusom pri učení
  taughtPerLevel: 5, // o koľko menej za každú úroveň pod najvyššou
  workerSales: (level: number) => 2 + level * 2,
  workerPricePercent: (level: number) => 100 + level * 5,
  helperTimePercent: (level: number) => 5 + level * 3, // ušetrený čas
  helperCoolingPercent: (level: number) => 100 - level * 10,
  yardTimePercent: (level: number) => 15 + level * 5, // o koľko kratšie trvajú kováčovi práce na dvore a pri studni
  yardLifeDays: (level: number) => (level < 4 ? 1 : 2), // o koľko dlhšie žijú zvieratá

  // Skúšobný režim: čo pridá jedno ťuknutie
  testMoney: 500,
  testGoods: 30,
  testSkill: 20,
  testReputation: 5,
} as const;

export type Stall = 'smith' | 'food' | 'inn';
const ware = (stall: Stall | null, start: number, buy = 0, supply = 0, sell = 0, customers = 0) => ({ stall, start, buy, supply, sell, customers });

/** Kde sa tovar kupuje a predáva, zásoba na začiatku, nákupná cena a denná zásoba stánku, predajná cena a denný počet kupcov. */
export const goods = {
  iron: ware('smith', 5, 20, 8, 8, 10), // prúty
  steel: ware('smith', 0, 55, 2, 18, 4), // prúty
  ironOre: ware('smith', 0, 0, 0, 2, 12),
  wood: ware('smith', 5, 2, 20, 1, 20),
  food: ware('food', 2, 5, 8, 3, 8),
  water: ware(null, 2),
  copper: ware('smith', 0, 25, 3, 12, 4), // prúty
  copperOre: ware('smith', 0, 0, 0, 4, 6),
  meat: ware('food', 0, 0, 0, 8, 6),
  nails: ware(null, 0),
  seeds: ware('food', 0, 2, 9),
  milk: ware('food', 0, 6, 4, 4, 6),
  eggs: ware('food', 0, 5, 6, 3, 6),
  // Predáva iba krčmár a stále za rovnakú cenu.
  goose: ware('inn', 0, 30, 2),
  beer: ware('inn', 0, 10, 4),
  wine: ware('inn', 0, 20, 2),
} as const;
export type Good = keyof typeof goods;

/** Práca sa cez noc vyhodnotí v tomto poradí, kováč tak použije železo z toho istého dňa. */
export const tasks = ['rest', 'mine', 'forest', 'yard', 'smelt', 'help', 'horseshoes', 'knives', 'swords', 'axes', 'falchions', 'longswords', 'halberds', 'nails', 'sell'] as const;
export type Task = (typeof tasks)[number];
/** V každej práci má pomocník vlastnú úroveň. */
export const areas = ['mine', 'forest', 'yard', 'smithing', 'trade'] as const;
export type Area = (typeof areas)[number];
export const taskArea = (task: Task): Area | null =>
  task === 'rest' ? null : task === 'mine' || task === 'forest' || task === 'yard' ? task : task === 'sell' ? 'trade' : 'smithing';
export const taskProduct: Partial<Record<Task, Product['id']>> = {
  horseshoes: 'horseshoe', knives: 'knife', swords: 'sword', axes: 'axe', falchions: 'falchion', longswords: 'longsword', halberds: 'halberd', nails: 'nails',
};

export interface GatheringPlace {
  minutes: number; // koľko trvá
  strikes: number;
  zone: number;
  perfectMargin: number; // od stredu zóny
  speed: number;
}
export const mine: GatheringPlace = { minutes: 90, strikes: 5, zone: 24, perfectMargin: 4, speed: 1.9 };
/** Mechy pri peci: ako brúska, treba držať žiar v zóne. */
export const smelting = { grindFrames: 360, grindZone: 40, grindZoneSpeed: 0.25 };
export const metals = ['iron', 'copper'] as const;
export type Metal = (typeof metals)[number];
export const oreOf = { iron: 'ironOre', copper: 'copperOre' } as const;

export const forest: GatheringPlace = { minutes: 60, strikes: 5, zone: 32, perfectMargin: 5, speed: 1.6 };

export interface UpgradeCost {
  money: number;
  wood: number;
  iron: number;
  copper: number;
  reputation: number; // stačí mať, neminie sa
  steel: number;
}
const cost = (money: number, wood: number, iron: number, copper: number, reputation = 0, steel = 0): UpgradeCost => ({
  money, wood, iron, copper, reputation, steel,
});
/** Zručnosti kováča okrem kovania. */
export type Practice = keyof typeof balance.practiceFrom;
export const practices = Object.keys(balance.practiceFrom) as Practice[];

export const upgrades = {
  prestige: [cost(80, 10, 2, 2, 2), cost(200, 20, 5, 6, 8), cost(450, 25, 10, 12, 18)],
  comfort: [cost(60, 15, 2, 0), cost(160, 25, 6, 4), cost(350, 40, 10, 10)],
  design: [cost(100, 10, 3, 4), cost(250, 20, 6, 8), cost(500, 30, 10, 15)],
  furnace: [cost(150, 15, 4, 0), cost(350, 25, 8, 6)],
  anvil: [cost(400, 0, 10, 0), cost(900, 0, 20, 0)],
  pickaxe: [cost(200, 0, 6, 0), cost(500, 0, 0, 0, 0, 6)],
  axe: [cost(200, 0, 6, 0), cost(500, 0, 0, 0, 0, 6)],
  bucket: [cost(60, 0, 0, 0), cost(150, 0, 0, 0)],
} as const;
export type Upgrade = keyof typeof upgrades;

/** Miesta stavby v GameState.animals od firstSlot. Prvá úroveň je postavenie, ďalšie zväčšenie, slots je počet miest po nej. */
export const buildings = {
  coop: { firstSlot: 0, gives: 'eggs', levels: [
    { money: 0, wood: 15, nails: 10, slots: 3 }, { money: 60, wood: 20, nails: 15, slots: 5 }, { money: 150, wood: 35, nails: 25, slots: 8 },
  ] },
  shed: { firstSlot: 8, gives: 'milk', levels: [
    { money: 0, wood: 30, nails: 20, slots: 2 }, { money: 120, wood: 35, nails: 25, slots: 3 }, { money: 300, wood: 60, nails: 40, slots: 5 },
  ] },
} as const;
export type Building = keyof typeof buildings;
export type YardGood = (typeof buildings)[Building]['gives'];
export const ANIMAL_SLOTS = 13;

/** life je vek v dňoch, v ktorom má zviera posledný deň. cleanMinutes trvá upratať uhynuté. */
export const animals = {
  chicken: { price: 15, adultMeat: 3, gives: 'eggs', daily: 1, building: 'coop', life: 7, cleanMinutes: 30 },
  pig: { price: 60, adultMeat: 12, gives: null, daily: 0, building: 'shed', life: 14, cleanMinutes: 60 },
  cow: { price: 120, adultMeat: 15, gives: 'milk', daily: 2, building: 'shed', life: 28, cleanMinutes: 90 },
} as const;
export type AnimalKind = keyof typeof animals;

export const meatOf = (kind: AnimalKind, age: number) =>
  1 + Math.trunc(((animals[kind].adultMeat - 1) * Math.min(age, balance.adultDays)) / balance.adultDays);

/** Výrobky, ktoré majú kvalitu, predávajú sa a chcú ich zákazníci. */
export const products: readonly Product[] = [
  {
    id: 'horseshoe',
    picture: 0,
    spots: [
      { x: -22, y: 16, hits: 1 },
      { x: -27, y: -2, hits: 1 },
      { x: -14, y: -19, hits: 2 },
      { x: 14, y: -19, hits: 2 },
      { x: 27, y: -2, hits: 1 },
      { x: 22, y: 16, hits: 1 },
    ],
    ringPeriod: 60,
    perfectWindow: 2,
    goodWindow: 7,
    quenchDips: 1,
    quenchZone: 40,
    grindFrames: 180,
    grindZone: 48,
    grindZoneSpeed: 0,
    skillLevel: 1,
    minutes: 120,
    iron: 1,
    steel: 0,
    wood: 1,
    basePrice: 24,
    customers: 6,
    orderMin: 2,
    orderMax: 5,
  },
  {
    id: 'sword',
    picture: 1,
    spots: [
      { x: -48, y: 0, hits: 2 },
      { x: -30, y: 0, hits: 2 },
      { x: -12, y: 0, hits: 3 },
      { x: 6, y: 0, hits: 3 },
      { x: 22, y: 0, hits: 2 },
    ],
    ringPeriod: 51,
    perfectWindow: 2,
    goodWindow: 5,
    quenchDips: 2,
    quenchZone: 24,
    grindFrames: 420,
    grindZone: 32,
    grindZoneSpeed: 0.35,
    skillLevel: 2,
    minutes: 240,
    iron: 3,
    steel: 1,
    wood: 2,
    basePrice: 90,
    customers: 2,
    orderMin: 1,
    orderMax: 2,
  },
  {
    id: 'knife',
    picture: 3,
    spots: [
      { x: -38, y: 0, hits: 1 },
      { x: -20, y: 0, hits: 2 },
      { x: -2, y: 0, hits: 1 },
    ],
    ringPeriod: 57,
    perfectWindow: 2,
    goodWindow: 6,
    quenchDips: 1,
    quenchZone: 36,
    grindFrames: 240,
    grindZone: 40,
    grindZoneSpeed: 0.15,
    skillLevel: 1,
    minutes: 90,
    iron: 1,
    steel: 1,
    wood: 1,
    basePrice: 20,
    customers: 4,
    orderMin: 2,
    orderMax: 4,
  },
  {
    id: 'axe',
    picture: 4,
    spots: [
      { x: -24, y: -18, hits: 2 },
      { x: -26, y: 0, hits: 2 },
      { x: -24, y: 18, hits: 2 },
      { x: -2, y: 0, hits: 2 },
      { x: 16, y: 0, hits: 1 },
    ],
    ringPeriod: 54,
    perfectWindow: 2,
    goodWindow: 6,
    quenchDips: 1,
    quenchZone: 30,
    grindFrames: 240,
    grindZone: 38,
    grindZoneSpeed: 0.2,
    skillLevel: 2,
    minutes: 150,
    iron: 2,
    steel: 1,
    wood: 2,
    basePrice: 48,
    customers: 3,
    orderMin: 1,
    orderMax: 3,
  },
  {
    id: 'falchion',
    picture: 5,
    spots: [
      { x: -48, y: -5, hits: 2 },
      { x: -30, y: -1, hits: 3 },
      { x: -12, y: 1, hits: 3 },
      { x: 6, y: 1, hits: 2 },
      { x: 23, y: 0, hits: 2 },
    ],
    ringPeriod: 48,
    perfectWindow: 2,
    goodWindow: 5,
    quenchDips: 2,
    quenchZone: 24,
    grindFrames: 360,
    grindZone: 34,
    grindZoneSpeed: 0.35,
    skillLevel: 3,
    minutes: 240,
    iron: 3,
    steel: 1,
    wood: 2,
    basePrice: 95,
    customers: 2,
    orderMin: 1,
    orderMax: 2,
  },
  {
    id: 'longsword',
    picture: 6,
    spots: [
      { x: -54, y: 0, hits: 2 },
      { x: -36, y: 0, hits: 3 },
      { x: -18, y: 0, hits: 3 },
      { x: 0, y: 0, hits: 3 },
      { x: 18, y: 0, hits: 2 },
    ],
    ringPeriod: 48,
    perfectWindow: 2,
    goodWindow: 4,
    quenchDips: 2,
    quenchZone: 20,
    grindFrames: 420,
    grindZone: 30,
    grindZoneSpeed: 0.4,
    skillLevel: 4,
    minutes: 300,
    iron: 5,
    steel: 2,
    wood: 3,
    basePrice: 120,
    customers: 1,
    orderMin: 1,
    orderMax: 1,
  },
  {
    id: 'halberd',
    picture: 7,
    spots: [
      { x: -50, y: 0, hits: 2 },
      { x: -31, y: 0, hits: 2 },
      { x: -10, y: -20, hits: 3 },
      { x: 8, y: -20, hits: 3 },
      { x: -1, y: 18, hits: 2 },
      { x: 22, y: 0, hits: 2 },
    ],
    ringPeriod: 46,
    perfectWindow: 2,
    goodWindow: 4,
    quenchDips: 2,
    quenchZone: 20,
    grindFrames: 420,
    grindZone: 30,
    grindZoneSpeed: 0.4,
    skillLevel: 5,
    minutes: 360,
    iron: 6,
    steel: 2,
    wood: 4,
    basePrice: 150,
    customers: 1,
    orderMin: 1,
    orderMax: 1,
  },
];

/** Čo chce zbrojnica hradu. S sa dá až od 20 vykovaných kusov, preto ho chce iba pri tom, čo kováč kuje najviac. */
export const castleWants: readonly { product: Product['id']; count: number; minQuality: number }[] = [
  { product: 'horseshoe', count: 5, minQuality: 4 },
  { product: 'sword', count: 2, minQuality: 4 },
  { product: 'axe', count: 4, minQuality: 3 },
  { product: 'falchion', count: 2, minQuality: 3 },
  { product: 'longsword', count: 1, minQuality: 3 },
  { product: 'halberd', count: 1, minQuality: 3 },
];
/** Skúšobný kus cechu. */
export const guildPiece: Product['id'] = 'longsword';

/** Klince sú materiál, nie tovar: nemajú kvalitu ani cenu. */
export const nails: Product = {
  id: 'nails',
  picture: 2,
  spots: [
    { x: -28, y: -14, hits: 1 },
    { x: 0, y: -14, hits: 1 },
    { x: 28, y: -14, hits: 1 },
  ],
  ringPeriod: 60,
  perfectWindow: 2,
  goodWindow: 7,
  quenchDips: 0,
  quenchZone: 0,
  grindFrames: 0,
  grindZone: 0,
  grindZoneSpeed: 0,
  skillLevel: 1,
  minutes: 60,
  iron: 1,
  steel: 0,
  wood: 1,
  basePrice: 0,
  customers: 0,
  orderMin: 0,
  orderMax: 0,
};

/** Čo si klient môže vypýtať zo zásob: od akej zručnosti, koľko a dokedy. */
export const visitGoods: { good: Good; kind: 'material' | 'food'; skill: number; min: number; max: number; days: number }[] = [
  { good: 'wood', kind: 'material', skill: 1, min: 10, max: 15, days: 1 },
  { good: 'iron', kind: 'material', skill: 1, min: 4, max: 8, days: 2 },
  { good: 'copper', kind: 'material', skill: 2, min: 3, max: 6, days: 2 },
  { good: 'steel', kind: 'material', skill: 3, min: 2, max: 4, days: 2 },
  { good: 'food', kind: 'food', skill: 1, min: 4, max: 8, days: 2 },
  { good: 'eggs', kind: 'food', skill: 1, min: 3, max: 6, days: 2 },
  { good: 'milk', kind: 'food', skill: 1, min: 3, max: 6, days: 2 },
];
