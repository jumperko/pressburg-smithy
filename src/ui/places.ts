// Miesta na obrázkoch. Obdĺžniky sú v bodoch obrázka 480 × 640: [vľavo, hore, vpravo, dole].
import type { TextKey } from '../texts';
import type { PlacePicture } from './pictures';

export type PlaceName = 'map' | 'workshop' | 'town';
export type Target = PlaceName | 'forge' | 'orders' | 'sleep' | 'market' | 'closed';

export interface Spot {
  label: TextKey;
  target: Target;
  area: [number, number, number, number];
}

export const PICTURE = { width: 480, height: 640 };

export const places: Record<PlaceName, { title: TextKey; picture: PlacePicture; back: TextKey; spots: Spot[] }> = {
  map: {
    title: 'PLACE_MAP',
    picture: 'bg_map',
    back: 'TO_TITLE',
    spots: [
      { label: 'PLACE_WORKSHOP', target: 'workshop', area: [178, 246, 320, 384] },
      { label: 'PLACE_TOWN', target: 'town', area: [258, 28, 474, 236] },
      { label: 'PLACE_MINE', target: 'closed', area: [22, 60, 186, 220] },
      { label: 'PLACE_FOREST', target: 'closed', area: [4, 290, 170, 446] },
      { label: 'PLACE_WELL', target: 'closed', area: [322, 314, 466, 424] },
      { label: 'PLACE_YARD', target: 'closed', area: [172, 448, 332, 546] },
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
      { label: 'PLACE_BENCH', target: 'closed', area: [8, 372, 176, 486] },
      { label: 'PLACE_DOOR', target: 'map', area: [2, 90, 108, 262] },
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
};
