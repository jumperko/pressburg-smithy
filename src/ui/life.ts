// Živé časti obrázkov miest: oheň, dym z komína a kováč, ktorý udiera na nákovu.
import { burst, embers, flames, flash, glow, smoke } from './effects';
import { PLACE, drawSprite } from './pictures';

type Context = CanvasRenderingContext2D;

export interface Life {
  /** Výrez obrázka, do ktorého sa kreslí: vľavo, hore, šírka, výška. */
  area: readonly [number, number, number, number];
  /** time sú kroky, 60 za sekundu. */
  draw: (context: Context, time: number) => void;
  /** Svieti, večerné šero ho nestmaví. */
  bright?: true;
}
/** Farba svetla vonku, bielou sa obrázok nemení. */
export type Light = readonly [red: number, green: number, blue: number];

interface Hearth {
  seed?: number;
  /** Sklon spodku: otvor v stene otočenej doľava má SLOPE, doprava -SLOPE. */
  slope?: number;
  /** Rohy otvoru, za jeho okraj oheň ani iskry neprejdú. */
  opening?: readonly (readonly [number, number])[];
  /** Menšie plamene okolo: posun, šírka a výška. */
  more?: readonly (readonly [x: number, y: number, width: number, height: number])[];
}
export const SLOPE = 0.577;
export const fire = (x: number, y: number, width: number, height: number, { seed = 1, slope = 0, opening, more = [] }: Hearth = {}): Life => ({
  area: [x - width * 1.6, y - height * 2.1, width * 3.2, height * 2.9],
  bright: true,
  draw(context, time) {
    glow(context, x, y - height * 0.4, width * 1.5, '255, 150, 60', 0.34 + Math.sin(time / 7) * 0.05 + Math.sin(time / 2.9) * 0.03);
    context.save();
    if (opening) {
      context.beginPath();
      for (const [a, b] of opening) context.lineTo(a, b);
      context.clip();
    }
    context.transform(1, slope, 0, 1, 0, -slope * x);
    flames(context, x, y, width, height, time, seed);
    more.forEach(([a, b, wide, high], index) => flames(context, x + a, y + b, wide, high, time, seed + 4 + index * 3));
    embers(context, x, y - height * 0.3, width * 0.8, height * 1.6, time, 5);
    context.restore();
  },
});

export const chimney = (x: number, y: number, size = 1, wind = 1): Life => ({
  area: [x - (wind > 0 ? 16 : 50) * size, y - 86 * size, 66 * size, 94 * size],
  draw: (context, time) => smoke(context, x, y, time, size, 0.9, wind),
});

// ---------- Kováč pri nákove ----------

const FEET = -46; // kováč stojí za nákovou
const SHOULDER = { x: 14.9, y: FEET - 36.5 };
const IRON = { x: 1, y: -53 };
const ARM = 27;
const rad = (degrees: number) => (degrees * Math.PI) / 180;
const smooth = (value: number) => { const t = Math.min(Math.max(value, 0), 1); return t * t * (3 - 2 * t); };

/** Tri údery a chvíľa oddychu. Vráti zdvih ramena od 0 do 1 a kroky od posledného úderu. */
const STRIKE = 44;
const FALL = 6;
const REST = 74;
function swing(time: number) {
  const cycle = STRIKE * 3 + REST;
  const at = time % cycle;
  const index = Math.floor(at / STRIKE);
  const step = at % STRIKE;
  if (index >= 3) return { raised: 1 - 0.35 * smooth((at - STRIKE * 3) / 16) + 0.35 * smooth((at - cycle + 16) / 16), since: Infinity, count: 0 };
  const raised = step < FALL ? 1 - (step / FALL) ** 2 : step < FALL + 5 ? Math.sin(((step - FALL) / 5) * Math.PI) * 0.07 : smooth((step - FALL - 5) / 22);
  return { raised, since: step - FALL, count: Math.floor(time / cycle) * 3 + index };
}

/** Kováč kuje rozžeravené železo. Bod (x, y) je stred spodku nákovy. */
export const smithy = (x: number, y: number, size: number, anvil = 0): Life => ({
  area: [x - 78 * size, y - 152 * size, 156 * size, 184 * size],
  draw(context, time) {
    const { raised, since, count } = swing(time);
    context.save();
    context.translate(x, y);
    context.scale(size, size);
    drawSprite(context, 'smith', 0, FEET - raised * 0.8);
    drawSprite(context, 'anvil', 0, 0, anvil);
    // Železo leží pozdĺž nákovy
    context.fillStyle = '#c04a24';
    bar(context, 0);
    context.fillStyle = since >= 0 && since < 8 ? '#ffdf86' : '#ff9238';
    bar(context, -3.4);
    drawSprite(context, 'smith', 0, FEET, 1);
    if (since >= 0) {
      flash(context, IRON.x, IRON.y, since * 1.2, false);
      burst(context, IRON.x, IRON.y, since, 11, 'sparks', count + 1);
    }
    // Rameno sa otáča v pleci, kladivo v zápästí
    const arm = rad(62 - 122 * raised);
    context.translate(SHOULDER.x, SHOULDER.y - raised * 0.8);
    context.rotate(arm);
    drawSprite(context, 'smith_arm');
    context.translate(ARM, 0);
    context.rotate(rad(178 + 100 * raised ** 0.8) - arm);
    drawSprite(context, 'smith_hammer');
    context.restore();
  },
});
function bar(context: Context, lift: number) {
  context.beginPath();
  for (const [a, b] of [[-0.75, -0.24], [0.75, -0.24], [0.75, 0.24], [-0.75, 0.24]]) context.lineTo(IRON.x + (a - b) * 15.2, IRON.y + 1 + (a + b) * 8.75 + lift);
  context.fill();
}

// ---------- Kreslenie ----------

interface Shown {
  life: Life;
  canvas: HTMLCanvasElement;
  /** Bodov displeja na bod obrázka a ľavý horný roh plátna v bodoch displeja. */
  scale: number;
  corner: [number, number];
}
const calm = matchMedia('(prefers-reduced-motion: reduce)');
/** Pri obmedzenom pohybe zostane jeden pokojný obrázok. */
const CALM_TIME = 100;
let shown: Shown[] = [];
let shade = '';
let request = 0;
let last = 0;

function paint({ life, canvas, scale, corner }: Shown, time: number) {
  const context = canvas.getContext('2d')!;
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.setTransform(scale, 0, 0, scale, -PLACE.x * scale - corner[0], -PLACE.y * scale - corner[1]);
  life.draw(context, time);
  if (!shade || life.bright) return;
  const [x, y, width, height] = life.area;
  context.globalCompositeOperation = 'source-atop';
  context.fillStyle = shade;
  context.fillRect(x, y, width, height);
  context.globalCompositeOperation = 'source-over';
}

function loop(now: number) {
  request = requestAnimationFrame(loop);
  // Na ozdobu stačí 30 obrázkov za sekundu, šetrí to batériu.
  if (now - last < 30) return;
  last = now;
  for (const picture of shown) paint(picture, now * 0.06);
}

/** Pripraví plátna pre živé časti obrázka. Predošlé sa zastavia. */
export function setLife(lives: readonly Life[], light?: Light) {
  stopLife();
  shown = lives.map((life) => {
    const canvas = document.createElement('canvas');
    canvas.className = 'life';
    return { life, canvas, scale: 1, corner: [0, 0] };
  });
  // Šero ako priehľadná farba, ktorá z bielej spraví práve farbu svetla.
  const dark = light ? 1 - Math.min(...light) / 255 : 0;
  shade = dark ? `rgba(${light!.map((value) => Math.round((value - 255 * (1 - dark)) / dark)).join(', ')}, ${dark.toFixed(3)})` : '';
  return shown.map(({ canvas }) => canvas);
}

/** Umiestni plátna do obrázka, unit je bodov CSS na bod obrázka. */
export function resizeLife(unit: number, ratio: number) {
  for (const picture of shown) {
    const { canvas, life: { area: [x, y, width, height] } } = picture;
    const scale = unit * ratio;
    const [left, top] = [(x - PLACE.x) * scale, (y - PLACE.y) * scale].map(Math.floor);
    picture.scale = scale;
    picture.corner = [left, top];
    canvas.width = Math.ceil(width * scale) + 1;
    canvas.height = Math.ceil(height * scale) + 1;
    Object.assign(canvas.style, { left: `${left / ratio}px`, top: `${top / ratio}px`, width: `${canvas.width / ratio}px`, height: `${canvas.height / ratio}px` });
    paint(picture, calm.matches ? CALM_TIME : performance.now() * 0.06);
  }
  cancelAnimationFrame(request);
  if (shown.length && !calm.matches) request = requestAnimationFrame(loop);
}

export function stopLife() {
  cancelAnimationFrame(request);
  // iPhone má na plátna málo pamäte a odstránené uvoľňuje neskoro, preto sa zmenšia hneď.
  for (const { canvas } of shown) canvas.width = canvas.height = 0;
  shown = [];
}
