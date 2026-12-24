// Všetky hodnoty na ladenie. Prenesené z include/balance.h (verzia pre GBA), nemeniť bez dohody.
// Časy sú v krokoch, 60 za sekundu. Ukazovatele majú rozsah 0 až 128.

export interface Spot {
  x: number; // od stredu výrobku
  y: number;
  hits: number;
}

export interface Product {
  id: 'horseshoe' | 'sword';
  picture: number; // snímka vo workpieces.png
  spots: readonly Spot[];
  ringPeriod: number; // kruh sa stretne s cieľom po 2/3 periódy
  perfectWindow: number; // ± kroky
  goodWindow: number;
  quenchDips: number;
  quenchZone: number;
  grindFrames: number;
  grindZone: number;
  grindZoneSpeed: number;
  skillLevel: number; // potrebná na kovanie
  energy: number;
  iron: number;
  wood: number;
  basePrice: number;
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

  // Deň a energia
  energyMax: 100,
  daysPerWeek: 7,

  // Zručnosť: body za kus podľa kvality a body potrebné na úroveň
  skillPoints: [1, 2, 3, 4],
  skillLevelPoints: [0, 20, 50, 90, 140],

  // Trh
  maxGoods: 99,
  qualityPercent: [75, 100, 130, 170],
  demandMin: -30,
  demandMax: 40,
  demandStep: 10,

  // Zákazky
  maxOrders: 3,
  firstOfferDay: 2,
  offerGapMin: 2, // dni medzi ponukami
  offerGapMax: 4,
  offerDays: 3, // neprijatá ponuka zmizne bez trestu
  orderDaysMin: 4,
  orderDaysMax: 7,
  orderRewardPercent: 150, // z bežnej ceny
  masterworkOrdersLevel: 3,
  reputationDone: 2,
  reputationFailed: 2,

  // Skúšobný režim: čo pridá jedno ťuknutie
  testMoney: 500,
  testGoods: 30,
  testSkill: 20,
  testReputation: 5,
} as const;

/** Suroviny, ktoré hra už používa. Ďalšie pribudnú v neskorších etapách. */
export const goods = {
  iron: { start: 5, buy: 10, sell: 6 },
  wood: { start: 5, buy: 2, sell: 1 },
} as const;
export type Good = keyof typeof goods;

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
    orderMin: 1,
    orderMax: 2,
  },
];
