// Všetky hodnoty na ladenie. Prenesené z include/balance.h (verzia pre GBA), nemeniť bez dohody.
// Časy sú v krokoch, 60 za sekundu. Ukazovatele majú rozsah 0 až 128.

export interface Spot {
  x: number; // od stredu výrobku
  y: number;
  hits: number;
}

export interface Product {
  id: 'horseshoe' | 'sword' | 'nails';
  picture: number; // snímka vo workpieces.png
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
  energy: number;
  iron: number;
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
  commonFrom: 45,
  fineFrom: 70,
  masterworkFrom: 90,

  // Deň a energia. Jedlo a voda sú iba bonus na ďalší deň.
  energyMax: 100,
  foodEnergy: 20,
  meatEnergy: 40,
  waterEnergy: 10,
  daysPerWeek: 7,

  // Výdaj ostatných prác. Kovanie, baňa a les ho majú pri sebe, obchod a zákazky sú zadarmo.
  smeltEnergy: 10, // za dávku
  plantEnergy: 4,
  harvestEnergy: 4,
  drawEnergy: 2,
  buildEnergy: 20, // aj vylepšenie
  slaughterEnergy: 5,

  // Zručnosť: body za kus podľa kvality a body potrebné na úroveň
  skillPoints: [1, 2, 3, 4],
  skillLevelPoints: [0, 20, 50, 90, 140],

  // Trh
  maxGoods: 99, // z každého druhu
  maxWater: 5,
  qualityPercent: [75, 100, 130, 170],
  demandMin: -30,
  demandMax: 40,
  demandStep: 10,

  glutPercent: 3, // o koľko zlacnie výrobok každým predaným kusom do nového týždňa
  glutMax: 45,

  // Činža za dielňu, raz za týždeň
  rentBase: 50,
  rentShare: 25, // percent z tržieb za týždeň

  // Zákazky
  maxOrders: 3,
  firstOfferDay: 2,
  offerDays: 3, // neprijatá ponuka zmizne bez trestu
  orderDaysMin: 4,
  orderDaysMax: 7,
  orderRewardPercent: 150, // z bežnej ceny
  masterworkOrdersLevel: 3,
  reputationDone: 2,
  reputationFailed: 2,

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
  furnaceBatches: (level: number) => 1 + level, // za deň

  // Vylepšenia dielne
  prestigeGapMin: [2, 2, 1, 1], // dni medzi ponukami podľa úrovne
  prestigeGapMax: [4, 3, 3, 2],
  prestigeRewardPercent: 10,
  comfortEnergyPercent: 10, // o koľko menej energie stojí kovanie
  comfortSleepEnergy: 5,
  designPricePercent: 5,

  // Dvor
  plots: 3,
  vegetablesDays: 3,
  vegetablesFood: 3,
  adultDays: 5,

  nailsMade: [6, 8, 10, 12], // podľa kvality

  // Zamestnanci
  maxWorkers: 3,
  candidates: 3,
  workerNames: 8,
  maxWorkerLevel: 5,
  candidateMaxLevel: 3,
  unpaidDaysLimit: 3, // potom odíde
  workerDaysPerLevel: 5, // odpracované dni na ďalšiu úroveň: úroveň × toto
  workerPlaces: (prestige: number) => Math.min(prestige + 1, 3), // prvé miesto hneď, ďalšie za prestíž
  workerWage: (level: number) => 2 + level * 3,
  workerMineTrips: 2,
  workerForestTrips: 3,
  workerPoints: (level: number) => level * 2, // ako v minihre
  teachPieces: 3, // pri toľkých kusoch pomocník asistuje, kým výrobok vie
  taughtBelowBest: 20, // o koľko bodov je strop pod najlepším kusom pri učení
  taughtPerLevel: 5, // o koľko menej za každú úroveň pod najvyššou
  workerSales: (level: number) => 2 + level * 2,
  workerPricePercent: (level: number) => 100 + level * 5,
  helperEnergyPercent: (level: number) => 5 + level * 3, // ušetrená energia
  helperCoolingPercent: (level: number) => 100 - level * 10,
  yardCareFood: (level: number) => 1 + Math.trunc(level / 2), // jedlo navyše, keď je sa o čo starať

  // Skúšobný režim: čo pridá jedno ťuknutie
  testMoney: 500,
  testGoods: 30,
  testSkill: 20,
  testReputation: 5,
} as const;

export type Stall = 'smith' | 'food';
const ware = (stall: Stall | null, start: number, buy = 0, supply = 0, sell = 0, customers = 0) => ({ stall, start, buy, supply, sell, customers });

/** Kde sa tovar kupuje a predáva, zásoba na začiatku, nákupná cena a denná zásoba stánku, predajná cena a denný počet kupcov. */
export const goods = {
  iron: ware('smith', 5, 20, 8, 8, 10), // prúty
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
} as const;
export type Good = keyof typeof goods;

/** Práca sa cez noc vyhodnotí v tomto poradí, kováč tak použije železo z toho istého dňa. */
export const tasks = ['rest', 'mine', 'forest', 'yard', 'smelt', 'help', 'horseshoes', 'swords', 'nails', 'sell'] as const;
export type Task = (typeof tasks)[number];

export interface GatheringPlace {
  energy: number;
  strikes: number;
  zone: number;
  perfectMargin: number; // od stredu zóny
  speed: number;
}
export const mine: GatheringPlace = { energy: 15, strikes: 5, zone: 24, perfectMargin: 4, speed: 1.9 };
/** Mechy pri peci: ako brúska, treba držať žiar v zóne. */
export const smelting = { grindFrames: 360, grindZone: 40, grindZoneSpeed: 0.25 };
export const metals = ['iron', 'copper'] as const;
export type Metal = (typeof metals)[number];
export const oreOf = { iron: 'ironOre', copper: 'copperOre' } as const;

export const forest: GatheringPlace = { energy: 10, strikes: 5, zone: 32, perfectMargin: 5, speed: 1.6 };

export interface UpgradeCost {
  money: number;
  wood: number;
  iron: number;
  copper: number;
  reputation: number; // stačí mať, neminie sa
}
const cost = (money: number, wood: number, iron: number, copper: number, reputation = 0): UpgradeCost => ({
  money, wood, iron, copper, reputation,
});
export const upgrades = {
  prestige: [cost(80, 10, 2, 2, 2), cost(200, 20, 5, 6, 8), cost(450, 25, 10, 12, 18)],
  comfort: [cost(60, 15, 2, 0), cost(160, 25, 6, 4), cost(350, 40, 10, 10)],
  design: [cost(100, 10, 3, 4), cost(250, 20, 6, 8), cost(500, 30, 10, 15)],
  furnace: [cost(150, 15, 4, 0), cost(350, 25, 8, 6)],
  anvil: [cost(400, 0, 10, 0), cost(900, 0, 20, 0)],
} as const;
export type Upgrade = keyof typeof upgrades;

/** Miesta stavby v GameState.animals: slots od firstSlot. */
export const buildings = {
  coop: { wood: 15, nails: 10, firstSlot: 0, slots: 3 },
  shed: { wood: 30, nails: 20, firstSlot: 3, slots: 2 },
} as const;
export type Building = keyof typeof buildings;
export const ANIMAL_SLOTS = 5;

export const animals = {
  chicken: { price: 15, adultMeat: 3, gives: 'eggs', daily: 1, building: 'coop' },
  pig: { price: 60, adultMeat: 12, gives: null, daily: 0, building: 'shed' },
  cow: { price: 120, adultMeat: 15, gives: 'milk', daily: 2, building: 'shed' },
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
    energy: 20,
    iron: 1,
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
    energy: 40,
    iron: 3,
    wood: 2,
    basePrice: 90,
    customers: 2,
    orderMin: 1,
    orderMax: 2,
  },
];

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
  energy: 10,
  iron: 1,
  wood: 1,
  basePrice: 0,
  customers: 0,
  orderMin: 0,
  orderMax: 0,
};
