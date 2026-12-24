// Iskry, para a žiara. Iba ozdoba: pravidlá o nich nevedia. Súradnice sú v bodoch obrázka.
type Context = CanvasRenderingContext2D;

const hash = (a: number, b: number) => {
  const value = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return value - Math.floor(value);
};
const SPARK_COLORS = ['#fff4b8', '#ffcf58', '#ff9a2c', '#ea6318', '#bb3512'];
const STONE_COLORS = ['#c2b69f', '#a0948a', '#7f7473'];
const WOOD_COLORS = ['#e4c795', '#cca46d', '#8e6039'];
export type Debris = 'sparks' | 'stone' | 'wood';

/** Kruhová žiara, ktorá zosvetlí okolie. */
export function glow(context: Context, x: number, y: number, radius: number, color: string, strength: number) {
  if (strength <= 0) return;
  const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, `rgba(${color}, ${strength})`);
  gradient.addColorStop(0.45, `rgba(${color}, ${strength * 0.4})`);
  gradient.addColorStop(1, `rgba(${color}, 0)`);
  context.globalCompositeOperation = 'lighter';
  context.fillStyle = gradient;
  context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  context.globalCompositeOperation = 'source-over';
}

/** Rozprsknutie po údere, age sú kroky od úderu. */
export function burst(context: Context, x: number, y: number, age: number, count: number, debris: Debris, seed: number) {
  const hot = debris === 'sparks';
  const colors = hot ? SPARK_COLORS : debris === 'wood' ? WOOD_COLORS : STONE_COLORS;
  for (let i = 0; i < count; ++i) {
    const life = 12 + hash(i, seed) * 16;
    if (age > life) continue;
    const angle = hash(i, seed + 1) * Math.PI * 2;
    const speed = (1.6 + hash(i, seed + 2) * 5) * (1 - age / 60);
    const px = x + Math.cos(angle) * speed * age;
    const py = y + Math.sin(angle) * speed * age * 0.6 - age * 1.5 + age * age * 0.13;
    context.fillStyle = colors[Math.min(Math.floor((age / life) * colors.length), colors.length - 1)];
    const size = age < life * 0.5 && i % 3 === 0 ? 3 : 2;
    context.fillRect(Math.round(px), Math.round(py), size, size);
  }
  if (hot && age < 5) glow(context, x, y, 60, '255, 200, 110', 0.7 * (1 - age / 5));
}

/** Prúd iskier z brúsky. */
export function stream(context: Context, x: number, y: number, frame: number) {
  for (let i = 0; i < 26; ++i) {
    const life = 14 + (i % 5) * 3;
    const born = Math.floor((frame + i * 3.7) / life);
    const age = (frame + i * 3.7) % life;
    const speed = 4 + hash(i, born) * 5;
    context.fillStyle = SPARK_COLORS[Math.min(Math.floor((age / life) * 5), 4)];
    const px = x + age * speed;
    const py = y - age * (hash(born, i) * 3.4 - 0.4) + age * age * 0.17;
    context.fillRect(Math.round(px), Math.round(py), 3, 2);
  }
  glow(context, x, y, 70, '255, 170, 70', 0.45);
}

/** Uhlíky stúpajúce z ohňa. */
export function embers(context: Context, frame: number) {
  for (let i = 0; i < 16; ++i) {
    const life = 70 + (i % 4) * 25;
    const born = Math.floor((frame + i * 23) / life);
    const age = (frame + i * 23) % life;
    const x = (hash(i, born) - 0.5) * 300 + Math.sin(age / 9 + i) * 7;
    context.fillStyle = SPARK_COLORS[1 + Math.floor((age / life) * 3.9)];
    context.fillRect(Math.round(x), Math.round(20 - age * 1.7), 2, 2);
  }
}

/** Para nad kaďou. */
export function steam(context: Context, y: number, width: number, frame: number, strength: number) {
  for (let i = 0; i < 22; ++i) {
    const life = 40 + (i % 5) * 9;
    const age = (frame + i * 17) % life;
    const x = (hash(i, 3) - 0.5) * width + Math.sin(age / 11 + i) * 8;
    const radius = Math.round(5 + age * 0.32);
    context.fillStyle = `rgba(222, 232, 232, ${(strength * 0.3 * (1 - age / life)).toFixed(3)})`;
    const top = Math.round(y - age * 1.9);
    // Zubatý kruh z obdĺžnikov, aby zostal v štýle pixel artu
    context.fillRect(Math.round(x) - radius, top - radius + 3, radius * 2, radius * 2 - 6);
    context.fillRect(Math.round(x) - radius + 3, top - radius, radius * 2 - 6, 3);
    context.fillRect(Math.round(x) - radius + 3, top + radius - 3, radius * 2 - 6, 3);
  }
}
