// Miesta na obrázkoch. Súradnice sú v bodoch obrázka, telefón z neho vidí na šírku 390.
import { balance, type AnimalKind, type Building } from '../rules/balance';
import { isAdult, isDead, needsWater, ownsShop, vegetablesLeft, yardMinutes, type GameState, type Visit } from '../rules/state';
import { text, type TextKey } from '../texts';
import type { IconName } from './dom';
import { SLOPE, chimney, fire, smithy, type Life } from './life';
import type { Area, Decor, View } from './scene';

export type PlaceName = 'map' | 'workshop' | 'town' | 'inn' | 'well' | 'yard' | 'shop';
export type Target =
  | PlaceName | 'forge' | 'orders' | 'board' | 'office' | 'sleep' | 'client' | 'smithStall' | 'foodStall' | 'bar' | 'bench' | 'mine' | 'forest' | 'water' | 'castle' | 'lot' | 'sellShop' | 'story' | 'workers' | 'furnace' | Building | `plot${number}` | `guest${number}`;

export interface Spot {
  label: TextKey;
  target: Target;
  /** Kam sa dá ťuknúť. Nápis je dole v strede alebo pri okraji. */
  area: Area;
  align?: 'left' | 'right';
}

interface Place extends Pick<View, 'picture' | 'safe' | 'above' | 'windows'> {
  title: TextKey;
  /** Nápis tlačidla späť. Na mape nie je, tam je ikona nastavení. */
  back?: TextKey;
  /** Kam vedie Späť, inak na mapu. */
  parent?: PlaceName;
  /** Vonku sa počas dňa mení svetlo. */
  outside?: true;
  status?: IconName[];
  spots: Spot[];
  decor?: (state: GameState) => Decor[];
  life?: (state: GameState) => Life[];
}

/** Roh dielne, od neho sa merajú veci pri stenách. */
const ROOM = { x: 195, y: 250 };
const animalFrame: Record<AnimalKind, number> = { chicken: 0, pig: 2, cow: 4 };
const deadFrame: Record<AnimalKind, number> = { chicken: 6, pig: 7, cow: 8 };
/** Každá druhá dospelá sliepka je hnedá. */
const RED_HEN = 9;
/** Kde stojí zviera z daného miesta v GameState.animals. */
const animalSpots = [[26, 344], [66, 336], [106, 344], [146, 336], [44, 366], [86, 370], [128, 366], [168, 372], [212, 352], [268, 346], [324, 352], [240, 384], [352, 384]];
const plotX = [68, 195, 322];
/** Miesta pomocníkov na lavici a pri práci na dvore. */
const seats = [[110, 541], [145, 562], [180, 582]];
const yardSpots = [[131, 540], [258, 536], [232, 592]];
/** Stoly hostí v hostinci. */
const tables = [[74, 470], [196, 528], [318, 480]];
const FURNACE = { x: 70, y: 590 };
/** Ohnisko v dielni: hore okraj digestora, dolu obruba s uhlím. */
const HEARTH = [[124.3, 251.9], [170.1, 278.3], [232.4, 242.3], [249, 163.6], [163.8, 212.8], [109.8, 181.6]] as const;
/** Šírka a výška pece v kockách podľa úrovne. */
const furnaceSize = [[3.2, 1.9], [3.8, 2.4], [4.4, 2.7]];
/** Dom na námestí: stred spodku, komín a otvorená vyhňa, pozri lot() v tools/grafika/sprites.mjs. */
const LOT = { x: 196, y: 466 };
const LOT_CHIMNEY = [16.9, -78.8] as const;
const LOT_FIRE = [-29.2, 8.6] as const;
const lotOpening = [[-40.3, 3], [-18.2, 15.8], [-18.2, -9], [-40.3, -21.7]].map(([x, y]) => [LOT.x + x, LOT.y + y] as const);
const smelts = (state: GameState) => state.workers.some((worker) => worker?.task === 'smelt');
/** Podoba klienta podľa toho, čo chce. */
export const clientLook: Record<Visit['kind'], number> = { make: 0, repair: 1, material: 2, food: 3 };
export const workerNames = Array.from({ length: balance.workerNames }, (_, name) => `WORKER_${name + 1}` as TextKey);

/** Prázdny, zasiaty, rastie, zrelý, potom poliaty zasiaty a rastúci, vädnúci zasiaty a rastúci. */
export function plotFrame(state: GameState, index: number) {
  const plot = state.plots[index];
  if (!plot) return 0;
  if (!vegetablesLeft(state, index)) return 3;
  return Number(plot.grown > 0) + (plot.watered ? 4 : plot.dry ? 6 : 1);
}

/** Čo sa dá na záhone práve urobiť a koľko to trvá. */
function plotWork(state: GameState, plot: number): [string, number] {
  return !state.plots[plot] ? [text('PLOT_PLANT'), balance.plantMinutes]
    : !vegetablesLeft(state, plot) ? [text('PLOT_HARVEST'), balance.harvestMinutes]
    : needsWater(state, plot) ? [text('PLOT_WATER'), balance.waterMinutes]
    : [text('PLOT_DAYS', vegetablesLeft(state, plot)), 0];
}

/** Nápis na mieste, null keď tam dnes nič nie je. */
export function spotLabel(state: GameState, { target, label }: Spot) {
  if (target.startsWith('plot')) return plotWork(state, Number(target.slice(4)))[0];
  if (target === 'client' && state.visit?.status === 'waiting') return text('CLIENT_WAITS');
  if (target === 'lot') {
    const { stage } = state.path;
    return stage === 'guild' ? text('PLACE_GUILD') : stage === 'shop' ? text('PLACE_FOR_SALE') : stage === 'done' ? text('PLACE_SHOP') : null;
  }
  if (!target.startsWith('guest')) return text(label);
  const guest = state.candidates[Number(target.slice(5))];
  return guest && text(workerNames[guest.name]);
}

/** Koľko minút vezme ťuknutie na miesto, 0 keď nič. */
export function spotMinutes(state: GameState, { target }: Spot) {
  if (target === 'water') return yardMinutes(state, balance.drawMinutes);
  return target.startsWith('plot') ? yardMinutes(state, plotWork(state, Number(target.slice(4)))[1]) : 0;
}

/** Dielňa zblízka na titulnej obrazovke a na konci cesty. */
const bigWorkshop = [chimney(193, 172, 1.2), fire(151.5, 357, 24, 32, { slope: SLOPE, opening: [[127.3, 345.6], [176.1, 373.7], [176.1, 327.5], [127.3, 299.4]] }), smithy(202, 442, 0.74)];

export const places: Record<PlaceName, Place> = {
  map: {
    title: 'PLACE_MAP',
    picture: 'bg_map',
    safe: [0, 106, 390, 726],
    above: 0.25,
    outside: true,
    windows: [[197, 398, 22], [238, 400, 26], [285, 192, 20], [318, 208, 20], [250, 238, 16], [290, 258, 16]],
    spots: [
      { label: 'PLACE_TOWN', target: 'town', area: [200, 218, 384, 333] },
      { label: 'PLACE_CASTLE', target: 'castle', area: [226, 104, 384, 216], align: 'right' },
      { label: 'PLACE_MINE', target: 'mine', area: [14, 110, 162, 305] },
      { label: 'PLACE_WORKSHOP', target: 'workshop', area: [112, 268, 278, 497] },
      { label: 'PLACE_FOREST', target: 'forest', area: [0, 452, 132, 583] },
      { label: 'PLACE_WELL', target: 'well', area: [262, 408, 374, 570] },
      { label: 'PLACE_YARD', target: 'yard', area: [104, 572, 286, 705] },
    ],
    // Po zotmení už pred dielňou nikto nekuje.
    life: ({ time }) => [chimney(194, 280, 0.85, -1), fire(163.5, 405.5, 17, 23, { slope: SLOPE, opening: [[146.5, 397.5], [181.6, 417.7], [181.6, 386.2], [146.5, 366]] }), ...(time < balance.dayEnd ? [smithy(200, 445, 0.5)] : [])],
  },
  workshop: {
    title: 'PLACE_WORKSHOP',
    picture: 'bg_workshop',
    safe: [0, 118, 390, 662],
    back: 'TO_MAP',
    spots: [
      { label: 'PLACE_BOARD', target: 'orders', area: [240, 170, 336, 266] },
      { label: 'PLACE_BED', target: 'sleep', area: [236, 340, 390, 497], align: 'right' },
      { label: 'PLACE_BENCH', target: 'bench', area: [0, 380, 136, 497] },
      { label: 'PLACE_DOOR', target: 'map', area: [8, 190, 108, 337] },
      { label: 'PLACE_WORKERS', target: 'workers', area: [66, 500, 222, 648] },
      { label: 'PLACE_WINDOW', target: 'client', area: [320, 200, 390, 328], align: 'right' },
      { label: 'PLACE_ANVIL', target: 'forge', area: [140, 270, 254, 452] },
    ],
    decor: ({ upgrades: { prestige, comfort, design, pickaxe, axe }, workers, visit }) => [
      ...(prestige ? [{ sprite: 'banner', frame: prestige - 1, ...ROOM } as const] : []),
      ...(design ? [{ sprite: 'shelf', frame: design - 1, ...ROOM } as const] : []),
      ...(visit?.status === 'waiting' ? [{ sprite: 'client_window', frame: clientLook[visit.kind], ...ROOM } as const] : []),
      { sprite: 'bed', frame: comfort, ...ROOM },
      { sprite: 'leaning', frame: 3 + axe, x: 335, y: 566 },
      { sprite: 'leaning', frame: pickaxe, x: 345, y: 604 },
      ...seats.slice(0, balance.workerPlaces(prestige)).map(([x, y], index) => {
        const worker = workers[index];
        return worker ? { sprite: 'workers', frame: worker.name, x, y } as const : { sprite: 'seat', frame: 0, x, y } as const;
      }),
    ],
    life: ({ upgrades: { anvil } }) => [fire(179, 251, 36, 40, { more: [[-27, 3, 13, 18], [25, -4, 12, 16], [-6, 14, 18, 17]], opening: HEARTH }), smithy(195, 404, 1, anvil)],
  },
  town: {
    title: 'PLACE_TOWN',
    picture: 'bg_town',
    safe: [0, 74, 390, 654],
    outside: true,
    windows: [[258, 160, 18], [282, 172, 18], [302, 188, 18], [338, 184, 18], [366, 168, 18], [338, 218, 18], [366, 206, 18], [303, 222, 18], [260, 198, 18]],
    back: 'TO_MAP',
    spots: [
      { label: 'PLACE_INN', target: 'inn', area: [254, 70, 386, 281] },
      { label: 'PLACE_OFFICE', target: 'office', area: [14, 78, 142, 231] },
      { label: 'PLACE_SMITH_STALL', target: 'smithStall', area: [14, 254, 180, 439] },
      { label: 'PLACE_FOOD_STALL', target: 'foodStall', area: [240, 302, 390, 490] },
      { label: 'PLACE_BOARD', target: 'board', area: [250, 498, 358, 621] },
      { label: 'PLACE_GATE', target: 'map', area: [44, 526, 236, 641], align: 'left' },
      { label: 'PLACE_GUILD', target: 'lot', area: [126, 396, 236, 536] },
    ],
    decor: (state) => (spotLabel(state, { label: 'PLACE_GUILD', target: 'lot', area: [0, 0, 0, 0] }) === null ? [] : [{ sprite: 'lot', frame: Number(ownsShop(state)), ...LOT }]),
    life: (state) => [chimney(320, 101, 0.8), ...(ownsShop(state) ? [chimney(LOT.x + LOT_CHIMNEY[0], LOT.y + LOT_CHIMNEY[1], 0.7), fire(LOT.x + LOT_FIRE[0], LOT.y + LOT_FIRE[1], 11, 16, { slope: SLOPE, opening: lotOpening })] : [])],
  },
  inn: {
    title: 'PLACE_INN',
    picture: 'bg_inn',
    safe: [0, 106, 390, 640],
    back: 'TO_TOWN',
    parent: 'town',
    spots: [
      { label: 'PLACE_BAR', target: 'bar', area: [172, 150, 340, 366] },
      { label: 'PLACE_INN', target: 'guest0', area: [12, 366, 136, 522] },
      { label: 'PLACE_INN', target: 'guest1', area: [138, 424, 254, 580] },
      { label: 'PLACE_INN', target: 'guest2', area: [256, 376, 380, 532] },
      { label: 'PLACE_DOOR', target: 'town', area: [96, 140, 174, 296] },
    ],
    decor: ({ candidates }) =>
      candidates.flatMap((guest, index) => (guest ? [{ sprite: 'guests' as const, frame: guest.name, x: tables[index][0], y: tables[index][1] }] : []))
        .sort((a, b) => a.y - b.y),
    life: () => [fire(70.7, 342, 21, 36, { slope: -SLOPE, opening: [[91.5, 333], [49.9, 357], [49.9, 301.8], [91.5, 277.8]] })],
  },
  well: {
    title: 'PLACE_WELL',
    picture: 'bg_well',
    safe: [0, 122, 390, 580],
    outside: true,
    back: 'TO_MAP',
    spots: [{ label: 'WELL_DRAW', target: 'water', area: [70, 130, 320, 548] }],
    decor: ({ upgrades }) => [{ sprite: 'bucket', frame: upgrades.bucket, x: 306, y: 496 }],
  },
  shop: {
    title: 'TITLE_TOWN_SMITH',
    picture: 'bg_end',
    safe: [0, 70, 390, 580],
    outside: true,
    windows: [[185, 388, 24], [265, 392, 24]],
    back: 'TO_TOWN',
    parent: 'town',
    spots: [
      { label: 'SHOP_SELL', target: 'sellShop', area: [104, 170, 300, 486] },
      { label: 'SHOP_STORY', target: 'story', area: [250, 90, 390, 168], align: 'right' },
    ],
    life: () => bigWorkshop,
  },
  yard: {
    title: 'PLACE_YARD',
    picture: 'bg_yard',
    safe: [0, 104, 390, 662],
    outside: true,
    back: 'TO_MAP',
    status: ['food', 'seeds', 'water', 'ironOre'],
    spots: [
      { label: 'PLACE_COOP', target: 'coop', area: [14, 126, 170, 299] },
      { label: 'PLACE_SHED', target: 'shed', area: [214, 104, 390, 299] },
      { label: 'PLOT_PLANT', target: 'plot0', area: [4, 386, 131, 486] },
      { label: 'PLOT_PLANT', target: 'plot1', area: [132, 386, 258, 486] },
      { label: 'PLOT_PLANT', target: 'plot2', area: [259, 386, 386, 486] },
      { label: 'PLACE_FURNACE', target: 'furnace', area: [0, 494, 140, 650] },
      { label: 'PLACE_GATE', target: 'map', area: [262, 494, 384, 628], align: 'right' },
    ],
    decor: (state) => [
      ...(['coop', 'shed'] as const).map((sprite) => ({ sprite, frame: state.buildings[sprite], x: sprite === 'coop' ? 92 : 304, y: sprite === 'coop' ? 239 : 229 })),
      ...state.animals.flatMap((animal, slot) => {
        if (!animal) return [];
        const adult = isAdult(state, animal);
        const frame = isDead(state, animal) ? deadFrame[animal.kind] : animal.kind === 'chicken' && adult && slot % 2 ? RED_HEN : animalFrame[animal.kind] + Number(adult);
        return [{ sprite: 'animals' as const, frame, x: animalSpots[slot][0], y: animalSpots[slot][1] }];
      }).sort((a, b) => a.y - b.y),
      ...state.plots.map((_, plot) => ({ sprite: 'plot' as const, frame: plotFrame(state, plot), x: plotX[plot], y: 404 })),
      ...state.workers.flatMap((worker, index) => (worker?.task === 'yard' ? [{ sprite: 'workers' as const, frame: worker.name, x: yardSpots[index][0], y: yardSpots[index][1] }] : [])),
      { sprite: 'furnace', frame: state.upgrades.furnace * 2 + Number(smelts(state)), ...FURNACE },
    ],
    life: (state) => {
      const [wide, high] = furnaceSize[state.upgrades.furnace];
      if (!smelts(state)) return [];
      const [x, y, half, tall] = [FURNACE.x - wide * 6.5, FURNACE.y + wide * 3.75, wide * 2.73, high * 9.3];
      const [left, right] = [y - half * SLOPE, y + half * SLOPE];
      return [chimney(FURNACE.x, FURNACE.y - high * 30, 0.8),
        fire(x, y - 1, wide * 3.4, high * 7.4, { slope: SLOPE, opening: [[x - half, left], [x + half, right], [x + half, right - tall], [x - half, left - tall]] })];
    },
  },
};

/** Titulná obrazovka: dielňa pod hradom, pred ňou kuje kováč. */
/** Výrez na záverečnej obrazovke. */
export const endView: View = { picture: 'bg_end', safe: [30, 160, 360, 566], life: bigWorkshop };

export const titleView: View = {
  picture: 'bg_title',
  // Hore zostáva obloha pre názov hry.
  safe: [18, 0, 372, 486],
  above: 1,
  life: bigWorkshop,
};
