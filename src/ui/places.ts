// Miesta na obrázkoch. Obdĺžniky sú v bodoch obrázka 480 × 640: [vľavo, hore, vpravo, dole].
import { balance, type AnimalKind, type Building } from '../rules/balance';
import { duration, isAdult, vegetablesLeft, type GameState } from '../rules/state';
import { text, type TextKey } from '../texts';
import type { IconName } from './dom';
import type { PlacePicture, SpriteName } from './pictures';

export type PlaceName = 'map' | 'workshop' | 'town' | 'inn' | 'well' | 'yard';
export type Target =
  | PlaceName | 'forge' | 'orders' | 'board' | 'office' | 'sleep' | 'smithStall' | 'foodStall' | 'bench' | 'mine' | 'forest' | 'water' | 'workers' | 'furnace' | Building | `plot${number}` | `guest${number}`;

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
/** Kde stojí zviera z daného miesta v GameState.animals. */
const animalSpots = [[18, 236], [74, 256], [124, 230], [236, 270], [330, 276]];
const plotX = [16, 176, 336];
const guestX = [46, 196, 346];
export const workerNames = Array.from({ length: balance.workerNames }, (_, name) => `WORKER_${name + 1}` as TextKey);

/** Prázdny, zasiaty dnes, rastie, zrelý. */
export function plotFrame(state: GameState, plot: number) {
  if (!state.plots[plot]) return 0;
  const left = vegetablesLeft(state, plot);
  return left === 0 ? 3 : left === balance.vegetablesDays ? 1 : 2;
}

function plotLabel(state: GameState, plot: number) {
  const frame = plotFrame(state, plot);
  return frame === 0 ? text('PLOT_PLANT') : frame === 3 ? text('PLOT_HARVEST') : text('PLOT_DAYS', vegetablesLeft(state, plot));
}

/** Nápis na mieste, null keď tam dnes nič nie je. */
export function spotLabel(state: GameState, { target, label }: Spot) {
  if (target.startsWith('plot')) return plotLabel(state, Number(target.slice(4)));
  if (!target.startsWith('guest')) return text(label);
  const guest = state.candidates[Number(target.slice(5))];
  return guest && text(workerNames[guest.name]);
}

/** Koľko minút vezme ťuknutie na miesto, 0 keď nič. */
export function spotMinutes(state: GameState, { target }: Spot) {
  if (target === 'water') return duration(state, balance.drawMinutes);
  const frame = target.startsWith('plot') ? plotFrame(state, Number(target.slice(4))) : -1;
  return duration(state, frame === 0 ? balance.plantMinutes : frame === 3 ? balance.harvestMinutes : 0);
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
    ],
    decor: ({ upgrades: { prestige, comfort, design, anvil, pickaxe, axe }, workers }) => [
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
  },
  yard: {
    title: 'PLACE_YARD',
    picture: 'bg_yard',
    outside: true,
    back: 'TO_MAP',
    status: ['food', 'seeds', 'ironOre'],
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
      { sprite: 'furnace', frame: state.upgrades.furnace * 2 + Number(state.workers.some((worker) => worker?.task === 'smelt')), x: 6, y: 484 },
      ...(['coop', 'shed'] as const).map((sprite) => ({
        sprite, frame: Number(state.buildings[sprite]), x: sprite === 'coop' ? 20 : 238, y: sprite === 'coop' ? 98 : 90,
      })),
      ...state.plots.map((_, plot) => ({ sprite: 'plot' as const, frame: plotFrame(state, plot), x: plotX[plot], y: 366 })),
      ...state.animals.flatMap((animal, slot) =>
        animal
          ? [{ sprite: 'animals' as const, frame: animalFrame[animal.kind] + Number(isAdult(state, animal)), x: animalSpots[slot][0], y: animalSpots[slot][1] }]
          : [],
      ),
    ],
  },
};
