// Oheň, dym, iskry a para. Iba ozdoba: pravidlá o nich nevedia.
// Súradnice sú v bodoch obrázka, čas v krokoch pravidiel, 60 za sekundu.
type Context = CanvasRenderingContext2D;

export const hash = (a: number, b: number) => {
  const value = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return value - Math.floor(value);
};
const SPARK_COLORS = ['#fffbe0', '#ffe27a', '#ffb545', '#f2792f', '#c04a24'];
const STONE_COLORS = ['#d6d3c6', '#a9a598', '#8c887b'];
const WOOD_COLORS = ['#fbe3bb', '#ecc794', '#c98d55'];
export type Debris = 'sparks' | 'stone' | 'wood';

function dot(context: Context, x: number, y: number, radius: number) {
  context.beginPath();
  context.arc(x, y, Math.max(radius, 0), 0, Math.PI * 2);
  context.fill();
}

/** Kruhová žiara, ktorá zosvetlí okolie. */
export function glow(context: Context, x: number, y: number, radius: number, color: string, strength: number) {
  if (strength <= 0) return;
  const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, `rgba(${color}, ${strength})`);
  gradient.addColorStop(0.45, `rgba(${color}, ${strength * 0.4})`);
  gradient.addColorStop(1, `rgba(${color}, 0)`);
  context.save();
  context.globalCompositeOperation = 'lighter';
  context.fillStyle = gradient;
  context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  context.restore();
}

/** Vrstvy plameňa: farba, šírka a výška oproti celku. */
const FLAME = [['#ee6a26', 1, 1], ['#ff9d38', 0.74, 0.72], ['#ffd866', 0.46, 0.46]] as const;
/** Jazyk plameňa so základňou v bode (x, y), sway je o koľko sa špička vychýli. */
function tongue(context: Context, x: number, y: number, half: number, tall: number, sway: number) {
  context.moveTo(x - half, y);
  context.bezierCurveTo(x - half * 1.3, y - tall * 0.42, x - half * 0.15 + sway * 0.3, y - tall * 0.55, x + sway, y - tall);
  context.bezierCurveTo(x + half * 0.4 + sway * 0.5, y - tall * 0.6, x + half * 1.3, y - tall * 0.38, x + half, y);
  context.quadraticCurveTo(x, y + half * 0.8, x - half, y);
}
/** Horiaci oheň. Stred spodku je v bode (x, y), jazyky sa vlnia každý svojím tempom. */
export function flames(context: Context, x: number, y: number, width: number, height: number, time: number, seed = 1) {
  const count = Math.max(3, Math.round(width / 16));
  for (const [color, wide, high] of FLAME) {
    context.fillStyle = color;
    context.beginPath();
    for (let i = 0; i < count; ++i) {
      const part = i / (count - 1) - 0.5;
      const phase = hash(i, seed) * 6.3;
      const speed = 0.1 + hash(i, seed + 1) * 0.07;
      const slow = Math.sin(time * speed + phase);
      const fast = Math.sin(time * speed * 2.3 + phase * 1.7);
      const tall = height * high * (1 - Math.abs(part) * 0.95) * (0.8 + slow * 0.17 + fast * 0.09);
      const half = (width / count) * (0.55 + wide * 0.45);
      tongue(context, x + part * width * 0.78 * wide, y - Math.abs(part) * 2, half, tall, (slow * 0.6 + fast * 0.4) * width * 0.09);
    }
    context.fill();
  }
  // Odtrhnuté plamienky nad ohňom
  for (let i = 0; i < 3; ++i) {
    const life = 32 + i * 9;
    const age = (time + i * 17) % life;
    const born = Math.floor((time + i * 17) / life);
    const part = age / life;
    const half = Math.min(width * 0.06, 5.5) * (1 - part);
    context.fillStyle = part < 0.4 ? FLAME[1][0] : FLAME[0][0];
    context.beginPath();
    tongue(context, x + (hash(born, i + seed) - 0.5) * width * 0.6 + Math.sin(age / 6 + i) * width * 0.03, y - height * (0.62 + part * 0.6), half, half * 4, Math.sin(age / 4) * half);
    context.fill();
  }
}

/** Dym z komína: obláčiky stúpajú, rastú a vietor ich nesie doprava, pri wind -1 doľava. */
export function smoke(context: Context, x: number, y: number, time: number, size = 1, strength = 0.9, wind = 1) {
  const count = 7;
  const life = 230;
  for (let i = 0; i < count; ++i) {
    const now = time + (i * life) / count;
    const part = (now % life) / life;
    const born = Math.floor(now / life);
    context.fillStyle = `rgba(255, 255, 255, ${(strength * Math.min(part * 8, 1) * (1 - part) ** 0.7).toFixed(3)})`;
    dot(context, x + (part ** 1.4 * 30 * wind + Math.sin(now / 28 + i * 2) * 3.5 * part) * size, y - part * 66 * size, (3.2 + part * 9) * (0.85 + hash(i, born) * 0.35) * size);
  }
}

/** Uhlíky stúpajúce z ohňa v páse širokom width. */
export function embers(context: Context, x: number, y: number, width: number, height: number, time: number, count = 14) {
  for (let i = 0; i < count; ++i) {
    const life = 60 + (i % 4) * 22;
    const now = time + i * 23;
    const part = (now % life) / life;
    const born = Math.floor(now / life);
    context.fillStyle = SPARK_COLORS[1 + Math.floor(part * 3.9)];
    dot(context, x + (hash(i, born) - 0.5) * width + Math.sin(now / 8 + i) * 6, y - part * height, 2.2 * (1 - part * 0.6));
  }
}

/** Letiaca iskra alebo trieska ako krátka čiara za smerom letu. */
function streak(context: Context, x: number, y: number, dx: number, dy: number, width: number) {
  context.lineWidth = width;
  context.beginPath();
  context.moveTo(x - dx, y - dy);
  context.lineTo(x, y);
  context.stroke();
}

/** Rozprsknutie po údere, age sú kroky od úderu. */
export function burst(context: Context, x: number, y: number, age: number, count: number, debris: Debris, seed: number) {
  if (age < 0) return;
  const hot = debris === 'sparks';
  const colors = hot ? SPARK_COLORS : debris === 'wood' ? WOOD_COLORS : STONE_COLORS;
  context.save();
  context.lineCap = 'round';
  for (let i = 0; i < count; ++i) {
    const life = 14 + hash(i, seed) * 16;
    if (age > life) continue;
    const angle = hash(i, seed + 1) * Math.PI * 2;
    const speed = 1.4 + hash(i, seed + 2) * 4.6;
    const at = (when: number) => [Math.cos(angle) * speed * when * (1 - when / 60), Math.sin(angle) * speed * when * 0.55 - when * 2 + when * when * 0.15] as const;
    const [px, py] = at(age);
    const color = colors[Math.min(Math.floor((age / life) * colors.length), colors.length - 1)];
    const size = (hot ? 2.6 : 3.6) * (1 - (age / life) * 0.6) * (i % 3 ? 1 : 1.5);
    context.strokeStyle = color;
    const [bx, by] = at(Math.max(age - (hot ? 1.6 : 0.4), 0));
    streak(context, x + px, y + py, px - bx, py - by, size);
  }
  context.restore();
}

/** Záblesk v mieste úderu: lúče a žiara. */
export function flash(context: Context, x: number, y: number, age: number, strong: boolean) {
  const life = strong ? 9 : 6;
  if (age < 0 || age > life) return;
  const part = age / life;
  glow(context, x, y, strong ? 95 : 60, '255, 205, 120', 0.75 * (1 - part));
  context.save();
  context.lineCap = 'round';
  context.strokeStyle = '#fffbe0';
  const rays = strong ? 10 : 6;
  for (let i = 0; i < rays; ++i) {
    const angle = (i / rays) * Math.PI * 2 + 0.3;
    const from = (strong ? 20 : 15) + part * (strong ? 36 : 18);
    const length = (strong ? 18 : 10) * (1 - part);
    const [c, s] = [Math.cos(angle), Math.sin(angle) * 0.62];
    streak(context, x + c * (from + length), y + s * (from + length), c * length, s * length, 3.4 * (1 - part) + 0.4);
  }
  context.restore();
}

/** Prúd iskier z brúsky, letí v smere otáčania doľava dole. */
export function stream(context: Context, x: number, y: number, time: number) {
  context.save();
  context.lineCap = 'round';
  for (let i = 0; i < 34; ++i) {
    const life = 16 + (i % 5) * 4;
    const now = time + i * 3.7;
    const born = Math.floor(now / life);
    const age = now % life;
    const speed = 3.4 + hash(i, born) * 4.4;
    const rise = hash(born, i) * 2.6 - 0.6;
    const at = (when: number) => [-when * speed * 0.86, when * speed * 0.42 - when * rise + when * when * 0.09] as const;
    const [px, py] = at(age);
    const [bx, by] = at(Math.max(age - 1.5, 0));
    context.strokeStyle = SPARK_COLORS[Math.min(Math.floor((age / life) * 5), 4)];
    streak(context, x + px, y + py, px - bx, py - by, 2.4 * (1 - age / life) + 0.8);
  }
  context.restore();
  glow(context, x, y, 70, '255, 190, 90', 0.5);
}

/** Para nad kaďou. Obláčiky podobného veku sú jeden tvar, aby sa im neprekrývali okraje. */
export function steam(context: Context, y: number, width: number, time: number, strength: number) {
  for (const [from, to, thick] of [[0.6, 1, 0.16], [0.3, 0.6, 0.3], [0, 0.3, 0.46]]) {
    context.fillStyle = `rgba(255, 255, 255, ${(strength * thick).toFixed(3)})`;
    context.beginPath();
    for (let i = 0; i < 26; ++i) {
      const life = 54 + (i % 5) * 10;
      const now = time + i * 17;
      const age = now % life;
      const part = age / life;
      if (part < from || part >= to) continue;
      const x = (hash(i, Math.floor(now / life)) - 0.5) * width + Math.sin(age / 11 + i) * 9;
      const top = y + hash(i, 4) * 26 - age * 2;
      const radius = 6 + age * 0.4;
      context.moveTo(x + radius, top);
      context.arc(x, top, radius, 0, Math.PI * 2);
    }
    context.fill();
  }
}

/** Kruhy na vode od ponoreného kusa. */
export function ripples(context: Context, x: number, y: number, time: number, width: number) {
  context.save();
  context.lineWidth = 2.4;
  for (let i = 0; i < 3; ++i) {
    const part = ((time + i * 22) % 66) / 66;
    context.strokeStyle = `rgba(190, 236, 238, ${(0.8 * (1 - part)).toFixed(3)})`;
    context.beginPath();
    context.ellipse(x, y, width * (0.55 + part * 0.45), width * (0.55 + part * 0.45) * 0.577, 0, 0, Math.PI * 2);
    context.stroke();
  }
  context.restore();
}

/** Padajúce lístie v lese. */
export function leaves(context: Context, time: number, width: number, height: number) {
  const colors = ['#e39a35', '#c9622f', '#f4bd61'];
  for (let i = 0; i < 9; ++i) {
    const life = 300 + i * 34;
    const now = time + i * 97;
    const part = (now % life) / life;
    const born = Math.floor(now / life);
    const turn = Math.sin(now / 17 + i);
    context.fillStyle = colors[i % 3];
    context.beginPath();
    context.ellipse((hash(i, born) - 0.5) * width + turn * 14 - part * 30, -height / 2 + part * height, 4.6, 2.4, turn * 0.9 + i, 0, Math.PI * 2);
    context.fill();
  }
}
