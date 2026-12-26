// Obrázok miesta cez celý priestor: pozadie s vecami v jednom plátne, nad ním živé časti a nápisy.
import { el } from './dom';
import { glow } from './effects';
import { resizeLife, setLife, type Life, type Light } from './life';
import { PLACE, drawPicture, pictures, type PlacePicture, type SpriteName } from './pictures';

/** Vec na pozadí, x a y je bod, na ktorom stojí. */
export interface Decor {
  sprite: SpriteName;
  frame: number;
  x: number;
  y: number;
}
export type Area = readonly [left: number, top: number, right: number, bottom: number];

export interface View {
  picture: PlacePicture;
  /** Čo musí byť vidno celé. Okolo toho obrázok pokračuje, aby vyplnil každý displej. */
  safe: Area;
  /** Aká časť voľného miesta zostane nad výrezom safe, inak polovica. */
  above?: number;
  decor?: Decor[];
  light?: Light;
  /** Okná, ktoré sa za šera rozsvietia: stred a polomer. */
  windows?: readonly (readonly [x: number, y: number, radius: number])[];
  life?: Life[];
}

export class Scene {
  private readonly canvas = el('canvas', 'scenery');
  private readonly layer = el('div', 'view');
  private view: View | null = null;
  private drawn = '';

  constructor(private readonly box: HTMLElement) {
    this.canvas.setAttribute('aria-hidden', 'true');
    box.prepend(this.canvas, this.layer);
    new ResizeObserver(() => this.fit()).observe(box);
  }

  /** labels sú nápisy a tlačidlá v bodoch obrázka. */
  show(view: View, labels: Node[] = []) {
    this.view = view;
    this.drawn = '';
    this.layer.replaceChildren(...setLife(view.life ?? [], view.light), ...labels);
    this.fit();
  }

  private fit() {
    const { view, canvas, layer } = this;
    const { clientWidth: width, clientHeight: height } = this.box;
    const ratio = Math.min(window.devicePixelRatio || 1, 3);
    const size = `${width} ${height} ${ratio}`;
    if (!view || !width || !height || size === this.drawn) return;
    this.drawn = size;

    const [left, top, right, bottom] = view.safe;
    const unit = Math.max(Math.min(width / (right - left), height / (bottom - top)), width / PLACE.width, height / PLACE.height);
    // Výrez je v strede, okraj obrázka však nesmie byť vidno.
    const place = (from: number, to: number, space: number, start: number, length: number, share: number) =>
      Math.round(Math.min(Math.max((space - (to - from) * unit) * share - (from - start) * unit, space - length * unit), 0) * ratio) / ratio;
    const x = place(left, right, width, PLACE.x, PLACE.width, 0.5);
    const y = place(top, bottom, height, PLACE.y, PLACE.height, view.above ?? 0.5);
    Object.assign(layer.style, { left: `${x}px`, top: `${y}px`, width: `${PLACE.width * unit}px`, height: `${PLACE.height * unit}px` });
    layer.style.setProperty('--unit', String(unit));

    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    const context = canvas.getContext('2d')!;
    const scale = unit * ratio;
    context.setTransform(scale, 0, 0, scale, x * ratio - PLACE.x * scale, y * ratio - PLACE.y * scale);
    context.drawImage(pictures[view.picture], PLACE.x, PLACE.y, PLACE.width, PLACE.height);
    for (const { sprite, frame, x: at, y: down } of view.decor ?? []) drawPicture(context, sprite, at, down, frame);
    if (view.light) {
      context.globalCompositeOperation = 'multiply';
      context.fillStyle = `rgb(${view.light.join(' ')})`;
      context.fillRect(PLACE.x, PLACE.y, PLACE.width, PLACE.height);
      context.globalCompositeOperation = 'source-over';
      const dark = Math.min(Math.max((225 - view.light[0]) / 110, 0), 1);
      for (const [at, down, radius] of view.windows ?? []) glow(context, at, down, radius, '255, 176, 70', dark * 0.8);
    }
    resizeLife(unit, ratio);
  }
}
