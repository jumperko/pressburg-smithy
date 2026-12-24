import info from '../assets/grafika/grafika.json';

/** Koľko bodov obrázka pripadá na jednu jednotku pravidiel (súradnice z balance.ts). */
export const DENSITY = 2;

const urls = import.meta.glob<string>(
  '../assets/grafika/*.png',
  { eager: true, query: '?url', import: 'default' },
);

export { info as spriteInfo };
export type SpriteName = keyof typeof info;
export type PlacePicture = 'bg_map' | 'bg_workshop' | 'bg_town' | 'bg_well' | 'bg_yard' | 'bg_inn';
export type BackgroundName = 'bg_fire' | 'bg_anvil' | 'bg_bucket' | 'bg_wheel' | 'bg_title' | 'bg_mine' | 'bg_forest' | 'bg_furnace' | PlacePicture;

export const pictures = {} as Record<SpriteName | BackgroundName, HTMLImageElement>;

export async function loadPictures() {
  await Promise.all(
    Object.entries(urls).map(async ([path, url]) => {
      const image = new Image();
      image.src = url;
      await image.decode();
      pictures[path.slice(path.lastIndexOf('/') + 1, -4) as SpriteName] = image;
    }),
  );
}

/** Nakreslí snímku so stredom v bode (x, y), v jednotkách pravidiel. */
export function drawSprite(
  context: CanvasRenderingContext2D,
  name: SpriteName,
  x: number,
  y: number,
  frame = 0,
  source: CanvasImageSource = pictures[name],
) {
  const { width, height } = info[name];
  context.drawImage(source, 0, frame * height, width, height, Math.round(x * DENSITY - width / 2), Math.round(y * DENSITY - height / 2), width, height);
}
