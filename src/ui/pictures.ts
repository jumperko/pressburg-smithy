import info from '../assets/grafika/grafika.json';

// Ikony, výrobky a klientov zobrazuje iba CSS, pozri sheets.ts.
const urls = import.meta.glob<string>(['../assets/grafika/*.svg', '!../assets/grafika/{clients,icons,workpieces}.svg'], { eager: true, query: '?url', import: 'default' });

export type SpriteName = Exclude<keyof typeof info, 'clients' | 'icons' | 'workpieces'>;
export type PlacePicture = 'bg_map' | 'bg_workshop' | 'bg_town' | 'bg_well' | 'bg_yard' | 'bg_inn' | 'bg_title' | 'bg_end';
/** Pozadia minihier, stred výrobku je uprostred. */
export type StagePicture = 'bg_fire' | 'bg_anvil' | 'bg_bucket' | 'bg_wheel' | 'bg_mine' | 'bg_forest' | 'bg_furnace';

/** Obrázky miest: ľavý horný roh a rozmery v bodoch obrázka. Telefón z nich vidí stredných 390 bodov. */
export const PLACE = { x: -155, y: -40, width: 700, height: 940 };
/** Pozadia minihier siahajú 350 bodov na každú stranu od stredu. */
export const STAGE_HALF = 350;

export const pictures = {} as Record<SpriteName | PlacePicture | StagePicture, HTMLImageElement>;

export async function loadPictures() {
  await Promise.all(
    Object.entries(urls).map(([path, url]) => new Promise<void>((resolve, reject) => {
      const image = new Image();
      image.onload = () => {
        pictures[path.slice(path.lastIndexOf('/') + 1, -4) as SpriteName] = image;
        resolve();
      };
      image.onerror = () => reject(new Error(`Obrázok ${path} sa nenačítal`));
      image.src = url;
    })),
  );
}

const rasters = new Map<string, HTMLCanvasElement>();
/** Snímka v rozlíšení displeja. SVG sa do plátna kreslí pomaly, preto iba raz pre každú veľkosť. */
function raster(name: SpriteName, frame: number, scale: number) {
  const key = `${name} ${frame} ${scale.toFixed(2)}`;
  const ready = rasters.get(key);
  if (ready) return ready;
  const { width, height } = info[name];
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(width * scale);
  canvas.height = Math.ceil(height * scale);
  canvas.getContext('2d')!.drawImage(pictures[name], 0, frame * height, width, height, 0, 0, width * scale, height * scale);
  if (rasters.size > 120) rasters.clear();
  rasters.set(key, canvas);
  return canvas;
}

/** Nakreslí snímku na bod (x, y) priamo zo SVG. Na obrázky, ktoré sa nehýbu. */
export function drawPicture(context: CanvasRenderingContext2D, name: SpriteName, x = 0, y = 0, frame = 0) {
  const { x: left, y: top, width, height } = info[name];
  context.drawImage(pictures[name], 0, frame * height, width, height, x + left, y + top, width, height);
}

/** Nakreslí snímku na bod (x, y). Zväčšenie berie z plátna, otáčanie teda ostrosť nekazí. */
export function drawSprite(context: CanvasRenderingContext2D, name: SpriteName, x = 0, y = 0, frame = 0) {
  const { a, b } = context.getTransform();
  const scale = Math.hypot(a, b);
  const image = raster(name, frame, scale);
  context.drawImage(image, x + info[name].x, y + info[name].y, image.width / scale, image.height / scale);
}
