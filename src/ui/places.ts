// Miesta na obrázkoch. Obdĺžniky sú v bodoch obrázka 480 × 640: [vľavo, hore, vpravo, dole].
import { balance, type AnimalKind, type Building } from '../rules/balance';
import { isAdult, vegetablesLeft, type GameState } from '../rules/state';
import { text, type TextKey } from '../texts';
import type { IconName } from './dom';
import type { PlacePicture, SpriteName } from './pictures';

export type PlaceName = 'map' | 'workshop' | 'town' | 'well' | 'yard';
export type Target =
  | PlaceName | 'forge' | 'orders' | 'sleep' | 'market' | 'bench' | 'mine' | 'forest' | 'water' | Building | `plot${number}` | 'closed';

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
  back: TextKey;
  status?: IconName[];
  spots: Spot[];
  decor?: (state: GameState) => Decor[];
}

export const PICTURE = { width: 480, height: 640 };

const animalFrame: Record<AnimalKind, number> = { chicken: 0, pig: 2, cow: 4 };
/** Kde stojí zviera z daného miesta v GameState.animals. */
const animalSpots = [[18, 236], [74, 256], [124, 230], [236, 270], [330, 276]];
const plotX = [16, 176, 336];

/** Prázdny, zasiaty dnes, rastie, zrelý. */
export function plotFrame(state: GameState, plot: number) {
  if (!state.plots[plot]) return 0;
  const left = vegetablesLeft(state, plot);
  return left === 0 ? 3 : left === balance.vegetablesDays ? 1 : 2;
}

export function plotLabel(state: GameState, plot: number) {
  const frame = plotFrame(state, plot);
  return frame === 0 ? text('PLOT_PLANT') : frame === 3 ? text('PLOT_HARVEST') : text('PLOT_DAYS', vegetablesLeft(state, plot));
}

export const places: Record<PlaceName, Place> = {
  map: {
    title: 'PLACE_MAP',
    picture: 'bg_map',
    back: 'TO_TITLE',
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
    ],
    decor: ({ upgrades: { prestige, comfort, design } }) => [
      ...(prestige ? [{ sprite: 'banner', frame: prestige - 1, x: 281, y: 0 } as const] : []),
      ...(design ? [{ sprite: 'shelf', frame: design - 1, x: 406, y: 36 } as const] : []),
      ...(comfort ? [{ sprite: 'bed', frame: comfort - 1, x: 326, y: 366 } as const] : []),
    ],
  },
  town: {
    title: 'PLACE_TOWN',
    picture: 'bg_town',
    back: 'TO_MAP',
    spots: [
      { label: 'PLACE_MARKET', target: 'market', area: [12, 296, 258, 484] },
      { label: 'PLACE_INN', target: 'closed', area: [276, 66, 474, 336] },
      { label: 'PLACE_GATE', target: 'map', area: [142, 500, 338, 636] },
    ],
  },
  well: {
    title: 'PLACE_WELL',
    picture: 'bg_well',
    back: 'TO_MAP',
    spots: [{ label: 'WELL_DRAW', target: 'water', area: [110, 230, 370, 500] }],
  },
  yard: {
    title: 'PLACE_YARD',
    picture: 'bg_yard',
    back: 'TO_MAP',
    status: ['food', 'seeds'],
    spots: [
      { label: 'PLACE_COOP', target: 'coop', area: [16, 100, 210, 252] },
      { label: 'PLACE_SHED', target: 'shed', area: [236, 90, 464, 270] },
      { label: 'PLOT_PLANT', target: 'plot0', area: [8, 372, 152, 484] },
      { label: 'PLOT_PLANT', target: 'plot1', area: [168, 372, 312, 484] },
      { label: 'PLOT_PLANT', target: 'plot2', area: [328, 372, 472, 484] },
      { label: 'PLACE_GATE', target: 'map', area: [170, 496, 310, 610] },
    ],
    decor: (state) => [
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
