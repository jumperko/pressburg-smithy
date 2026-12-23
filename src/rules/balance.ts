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
} as const;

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
  },
];
