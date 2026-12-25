// Miesta na obrázkoch. Obdĺžniky sú v bodoch obrázka 480 × 640: [vľavo, hore, vpravo, dole].
import { balance, type AnimalKind, type Building } from '../rules/balance';
import { isAdult, isDead, needsWater, vegetablesLeft, yardMinutes, type GameState, type Visit } from '../rules/state';
import { text, type TextKey } from '../texts';
import type { IconName } from './dom';
import type { PlacePicture, SpriteName } from './pictures';

export type PlaceName = 'map' | 'workshop' | 'town' | 'inn' | 'well' | 'yard';
export type Target =
  | PlaceName | 'forge' | 'orders' | 'board' | 'office' | 'sleep' | 'client' | 'smithStall' | 'foodStall' | 'bar' | 'bench' | 'mine' | 'forest' | 'water' | 'workers' | 'furnace' | Building | `plot${number}` | `guest${number}`;

export interface Spot {
  label: TextKey;
  target: Target;
  area: [number, number, number, number];
}

/** Obrázok navrchu, x a y sú ľavý horný roh. */
export interface Decor {
  sprite: SpriteName;
  frame: number;
  x: number;
  y: number;
}

interface Place {
  title: TextKey;
  picture: PlacePicture;
  /** Nápis tlačidla späť. Na mape nie je, tam je ikona nastavení. */
  back?: TextKey;
  /** Kam vedie Späť, inak na mapu. */
  parent?: PlaceName;
  /** Vonku sa počas dňa mení svetlo. */
  outside?: true;
  status?: IconName[];
  spots: Spot[];
  decor?: (state: GameState) => Decor[];
}

export const PICTURE = { width: 480, height: 640 };

const animalFrame: Record<AnimalKind, number> = { chicken: 0, pig: 2, cow: 4 };
const deadFrame: Record<AnimalKind, number> = { chicken: 6, pig: 7, cow: 8 };
/** Kde stojí zviera z daného miesta v GameState.animals. */
const animalSpots = [[14, 234], [64, 258], [116, 232], [-10, 272], [150, 268], [36, 296], [88, 292], [136, 300], [232, 262], [322, 276], [374, 246], [278, 294], [384, 300]];
const plotX = [16, 176, 336];
/** Podoba klienta podľa toho, čo chce. */
export const clientLook: Record<Visit['kind'], number> = { make: 0, repair: 1, material: 2, food: 3 };
const guestX = [46, 196, 346];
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
  if (!target.startsWith('guest')) return text(label);
  const guest = state.candidates[Number(target.slice(5))];
  return guest && text(workerNames[guest.name]);
}

/** Koľko minút vezme ťuknutie na miesto, 0 keď nič. */
export function spotMinutes(state: GameState, { target }: Spot) {
  if (target === 'water') return yardMinutes(state, balance.drawMinutes);
  return target.startsWith('plot') ? yardMinutes(state, plotWork(state, Number(target.slice(4)))[1]) : 0;
}

export const places: Record<PlaceName, Place> = {
  map: {
    title: 'PLACE_MAP',
    picture: 'bg_map',
    outside: true,
    spots: [
      { label: 'PLACE_WORKSHOP', target: 'workshop', area: [178, 246, 320, 384] },
      { label: 'PLACE_TOWN', target: 'town', area: [258, 28, 474, 236] },
      { label: 'PLACE_MINE', target: 'mine', area: [22, 60, 186, 220] },
      { label: 'PLACE_FOREST', target: 'forest', area: [4, 290, 170, 446] },
      { label: 'PLACE_WELL', target: 'well', area: [322, 314, 466, 424] },
      { label: 'PLACE_YARD', target: 'yard', area: [172, 448, 332, 546] },
    ],
  },
  workshop: {
    title: 'PLACE_WORKSHOP',
    picture: 'bg_workshop',
    back: 'TO_MAP',
    spots: [
      { label: 'PLACE_ANVIL', target: 'forge', area: [180, 326, 314, 440] },
      { label: 'PLACE_BOARD', target: 'orders', area: [110, 84, 236, 204] },
      { label: 'PLACE_BED', target: 'sleep', area: [324, 364, 464, 560] },
      { label: 'PLACE_BENCH', target: 'bench', area: [8, 372, 176, 486] },
      { label: 'PLACE_DOOR', target: 'map', area: [2, 90, 108, 262] },
      { label: 'PLACE_WORKERS', target: 'workers', area: [8, 510, 182, 634] },
      { label: 'PLACE_WINDOW', target: 'client', area: [366, 92, 478, 236] },
    ],
    decor: ({ upgrades: { prestige, comfort, design, anvil, pickaxe, axe }, workers, visit }) => [
      ...(visit?.status === 'waiting' ? [{ sprite: 'client_window', frame: clientLook[visit.kind], x: 402, y: 92 } as const] : []),
      ...(anvil ? [{ sprite: 'anvil', frame: anvil - 1, x: 142, y: 322 } as const] : []),
      // Náradie visí na stene pod nástenkou
      ...(pickaxe ? [{ sprite: 'tools', frame: pickaxe, x: 101, y: 206 } as const] : []),
      ...(axe ? [{ sprite: 'tools', frame: 3 + axe, x: 150, y: 206 } as const] : []),
      ...workers.flatMap((worker, index) => (worker ? [{ sprite: 'workers', frame: worker.name, x: 24 + index * 48, y: 536 } as const] : [])),
      ...(prestige ? [{ sprite: 'banner', frame: prestige - 1, x: 281, y: 0 } as const] : []),
      ...(design ? [{ sprite: 'shelf', frame: design - 1, x: 406, y: 36 } as const] : []),
      ...(comfort ? [{ sprite: 'bed', frame: comfort - 1, x: 326, y: 366 } as const] : []),
    ],
  },
  town: {
    title: 'PLACE_TOWN',
    picture: 'bg_town',
    outside: true,
    back: 'TO_MAP',
    spots: [
      { label: 'PLACE_SMITH_STALL', target: 'smithStall', area: [12, 240, 258, 430] },
      { label: 'PLACE_INN', target: 'inn', area: [276, 66, 474, 336] },
      { label: 'PLACE_FOOD_STALL', target: 'foodStall', area: [268, 342, 474, 508] },
      { label: 'PLACE_GATE', target: 'map', area: [142, 516, 338, 636] },
      { label: 'PLACE_BOARD', target: 'board', area: [6, 438, 138, 566] },
      { label: 'PLACE_OFFICE', target: 'office', area: [4, 34, 102, 232] },
    ],
  },
  inn: {
    title: 'PLACE_INN',
    picture: 'bg_inn',
    back: 'TO_TOWN',
    parent: 'town',
    spots: [
      { label: 'PLACE_INN', target: 'guest0', area: [16, 326, 164, 506] },
      { label: 'PLACE_INN', target: 'guest1', area: [168, 326, 312, 506] },
      { label: 'PLACE_INN', target: 'guest2', area: [316, 326, 464, 506] },
      { label: 'PLACE_DOOR', target: 'town', area: [16, 56, 134, 296] },
      { label: 'PLACE_BAR', target: 'bar', area: [146, 110, 474, 306] },
    ],
    decor: ({ candidates }) =>
      candidates.flatMap((guest, index) => (guest ? [{ sprite: 'people', frame: guest.name, x: guestX[index], y: 340 }] : [])),
  },
  well: {
    title: 'PLACE_WELL',
    picture: 'bg_well',
    outside: true,
    back: 'TO_MAP',
    spots: [{ label: 'WELL_DRAW', target: 'water', area: [110, 230, 370, 500] }],
    decor: ({ upgrades }) => [{ sprite: 'bucket', frame: upgrades.bucket, x: 290, y: 486 }],
  },
  yard: {
    title: 'PLACE_YARD',
    picture: 'bg_yard',
    outside: true,
    back: 'TO_MAP',
    status: ['food', 'seeds', 'water', 'ironOre'],
    spots: [
      { label: 'PLACE_COOP', target: 'coop', area: [16, 100, 210, 252] },
      { label: 'PLACE_SHED', target: 'shed', area: [236, 90, 464, 270] },
      { label: 'PLOT_PLANT', target: 'plot0', area: [8, 372, 152, 484] },
      { label: 'PLOT_PLANT', target: 'plot1', area: [168, 372, 312, 484] },
      { label: 'PLOT_PLANT', target: 'plot2', area: [328, 372, 472, 484] },
      { label: 'PLACE_FURNACE', target: 'furnace', area: [8, 492, 164, 622] },
      { label: 'PLACE_GATE', target: 'map', area: [170, 496, 310, 610] },
    ],
    decor: (state) => [
      ...state.workers.flatMap((worker, index) => (worker?.task === 'yard' ? [{ sprite: 'workers' as const, frame: worker.name, x: 228 + index * 34, y: 308 }] : [])),
      { sprite: 'furnace', frame: state.upgrades.furnace * 2 + Number(state.workers.some((worker) => worker?.task === 'smelt')), x: 6, y: 484 },
      ...(['coop', 'shed'] as const).map((sprite) => ({
        sprite, frame: state.buildings[sprite], x: sprite === 'coop' ? 20 : 238, y: sprite === 'coop' ? 78 : 70,
      })),
      ...state.plots.map((_, plot) => ({ sprite: 'plot' as const, frame: plotFrame(state, plot), x: plotX[plot], y: 366 })),
      ...state.animals.flatMap((animal, slot) =>
        animal
          ? [{ sprite: 'animals' as const, frame: isDead(state, animal) ? deadFrame[animal.kind] : animalFrame[animal.kind] + Number(isAdult(state, animal)), x: animalSpots[slot][0], y: animalSpots[slot][1] }]
          : [],
      ),
    ],
  },
};
