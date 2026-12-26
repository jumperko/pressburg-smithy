// Obrázok minihry: pozadie, výrobok, náradie, oheň a ukazovateľ. Kreslí sa v rozlíšení displeja.
// Stred výrobku alebo miesto úderu je v bode (0, 0), vidno okolo neho aspoň 360 × 330 bodov.
import shapes from '../assets/grafika/pieces.json';
import type { GatheringSession } from '../game/gathering';
import type { SmeltingSession } from '../game/smelting';
import type { SmithingSession } from '../game/session';
import { balance, smelting } from '../rules/balance';
import { burst, embers, flames, flash, glow, leaves, ripples, smoke, steam, stream } from './effects';
import { STAGE_HALF, drawSprite, pictures, type SpriteName, type StagePicture } from './pictures';

type Context = CanvasRenderingContext2D;
type Point = { x: number; y: number };
interface Part { kind: string; d: string; w?: number; core?: string; coreW?: number }
interface Shape { reach: number; parts: Part[]; holes?: number[][]; rivets?: number[][]; eye?: number[] }

const SAFE_WIDTH = 360;
const SAFE_HEIGHT = 330;
/** Pás s ukazovateľom nad obrázkom, v bodoch CSS. */
const GAUGE_HEIGHT = 60;
const GAUGE_TOP = 27;
const GAUGE_BAR = 22;
/** O koľko bodov displeja je pozadie väčšie, aby pri otrase nebolo vidno okraj. */
const PAD = 16;

// Výrobok leží na nákove šikmo, dĺžkou zľava zhora doprava dole.
const LENGTH = 1.5;
const ACROSS = 0.866 * LENGTH;
const DOWN = 0.5 * LENGTH;
const THICK = 9;
const onPiece = ({ x, y }: Point): Point => ({ x: (x - y) * 2 * ACROSS, y: (x + y) * 2 * DOWN });
/** Polomery kruhu v bodoch tvaru: začiatok, cieľ. */
const RING_FROM = 31;
const RING_TARGET = 14;

/** Teplota, hrana, stred a spodok rozžeraveného kovu. */
const HEAT: [heat: number, edge: string, core: string, side: string][] = [
  [0, '#8fa3aa', '#b9c6ca', '#5a7079'],
  [22, '#8c7f80', '#ae9c99', '#5b5a60'],
  [40, '#a03f30', '#c45a3e', '#642b28'],
  [60, '#d9562a', '#f0803a', '#93351f'],
  [72, '#f07a2c', '#ffb04a', '#c04a24'],
  [96, '#ff9238', '#ffcb68', '#d2502a'],
  [112, '#ffab45', '#ffdf86', '#e0622c'],
  [124, '#ffe27a', '#fffbe0', '#f0a03c'],
];
const channels = (color: string) => [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));
const mix = (a: string, b: string, part: number) => {
  const to = channels(b);
  return `rgb(${channels(a).map((value, index) => Math.round(value + (to[index] - value) * part)).join(' ')})`;
};
function heatColors(heat: number) {
  const next = Math.max(HEAT.findIndex(([from]) => from >= heat), 1);
  const [to, ...hot] = HEAT[heat > HEAT.at(-1)![0] ? HEAT.length - 1 : next];
  const [from, ...cold] = HEAT[(heat > HEAT.at(-1)![0] ? HEAT.length - 1 : next) - 1];
  const part = Math.min(Math.max((heat - from) / (to - from), 0), 1);
  return cold.map((color, index) => mix(color, hot[index], part));
}
const FIXED: Record<string, [top: string, side: string]> = { wood: ['#c98d55', '#87552d'], brass: ['#efbd55', '#a8741f'] };

const smooth = (value: number) => { const t = Math.min(Math.max(value, 0), 1); return t * t * (3 - 2 * t); };
const rad = (degrees: number) => (degrees * Math.PI) / 180;
const turn = (point: Point, angle: number): Point => ({
  x: point.x * Math.cos(angle) - point.y * Math.sin(angle), y: point.x * Math.sin(angle) + point.y * Math.cos(angle),
});

/** Náradie: bod, ktorým sa udiera, uhol pri dopade a pri rozpriahnutí. */
interface Tool { tip: Point; down: number; up: number; lift: Point }
const HAMMER: Tool = { tip: { x: -106, y: 26 }, down: -12, up: 44, lift: { x: 8, y: -16 } };
const PICKAXE: Tool = { tip: { x: -106, y: 52 }, down: -14, up: 46, lift: { x: 4, y: -6 } };
const AXE: Tool = { tip: { x: -98, y: 49 }, down: 38, up: 92, lift: { x: 12, y: 0 } };
/** Kroky, za ktoré náradie dopadne. */
const FALL = 3;
/** Zdvih náradia po údere: dopad, krátky odskok a návrat hore. */
function raisedAfter(age: number, rest: number, ready: number) {
  if (age < FALL) return 1 - ((age + 1) / FALL) ** 2;
  if (age < FALL + rest) return Math.sin(((age - FALL) / rest) * Math.PI) * 0.06;
  return smooth((age - FALL - rest) / 14) * ready;
}

const calm = matchMedia('(prefers-reduced-motion: reduce)');

export class Stage {
  private readonly context: Context;
  private readonly backdrop = document.createElement('canvas');
  private backdropName: StagePicture | null = null;
  private readonly piece = document.createElement('canvas');
  private pieceKey = '';
  private readonly paths = new Map<string, Path2D>();
  /** Bodov displeja na bod CSS a na bod obrázka. */
  private ratio = 1;
  private scale = 1;
  /** Polovica viditeľnej šírky a výšky v bodoch obrázka. */
  private half = { x: SAFE_WIDTH / 2, y: SAFE_HEIGHT / 2 };
  private dip = 0;
  private lastDraw = 0;

  constructor(readonly canvas: HTMLCanvasElement) {
    this.context = canvas.getContext('2d')!;
  }

  resize(cssWidth: number, cssHeight: number) {
    this.ratio = Math.min(window.devicePixelRatio || 1, 3);
    this.canvas.width = Math.round(cssWidth * this.ratio);
    this.canvas.height = Math.round(cssHeight * this.ratio);
    this.canvas.style.width = `${cssWidth}px`;
    this.canvas.style.height = `${cssHeight}px`;
    const height = cssHeight - GAUGE_HEIGHT;
    const unit = Math.max(Math.min(cssWidth / SAFE_WIDTH, height / SAFE_HEIGHT), cssWidth / (STAGE_HALF * 2), height / (STAGE_HALF * 2));
    this.scale = unit * this.ratio;
    this.half = { x: cssWidth / unit / 2, y: height / unit / 2 };
    this.backdropName = null;
    this.pieceKey = '';
  }

  /** time v milisekundách poháňa iba ozdoby. */
  draw(session: SmithingSession | GatheringSession | SmeltingSession, time: number) {
    const tick = calm.matches ? 100 : time * 0.06;
    const passed = Math.min(Math.max(time - this.lastDraw, 0), 100);
    this.lastDraw = time;
    if ('kind' in session) {
      if (session.kind === 'smelt') this.drawSmelting(session, tick);
      else this.drawGathering(session, tick);
    }
    else if (session.phase === 'forging') this.drawForging(session, tick);
    else if (session.phase === 'quenching') this.drawQuenching(session, tick, passed);
    else if (session.phase === 'grinding') this.drawGrinding(session, tick);
  }

  // ---------- Spoločné ----------

  /** Pozadie, po údere sa celý obrázok trochu zatrasie. */
  private background(name: StagePicture, age = Infinity, strength = 0) {
    const { context, canvas, backdrop, scale } = this;
    if (this.backdropName !== name) {
      this.backdropName = name;
      backdrop.width = canvas.width + PAD * 2;
      backdrop.height = canvas.height + PAD * 2;
      const size = STAGE_HALF * 2 * scale;
      const { x, y } = this.middle();
      backdrop.getContext('2d')!.drawImage(pictures[name], x + PAD - size / 2, y + PAD - size / 2, size, size);
    }
    const shake = calm.matches || age > 10 ? 0 : strength * Math.exp(-age / 3) * Math.cos(age * 1.9);
    const [dx, dy] = [Math.round(shake * scale * 0.35), Math.round(shake * scale)].map((value) => Math.min(Math.max(value, -PAD), PAD));
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.drawImage(backdrop, dx - PAD, dy - PAD);
    const { x, y } = this.middle();
    context.setTransform(scale, 0, 0, scale, x + dx, y + dy);
  }
  private middle(): Point {
    return { x: this.canvas.width / 2, y: (this.canvas.height + GAUGE_HEIGHT * this.ratio) / 2 };
  }

  private path(d: string) {
    let path = this.paths.get(d);
    if (!path) this.paths.set(d, (path = new Path2D(d)));
    return path;
  }

  /** Výrobok so stredom v bode (x, y). Predkreslí sa, nanovo iba keď sa zmení farba. */
  private drawPiece(picture: number, heat: number, x: number, y: number, shadow = true, size = 1) {
    const { piece } = this;
    const scale = this.scale * size;
    const step = Math.round(heat / 2) * 2;
    const key = `${picture} ${step} ${shadow} ${scale}`;
    const [width, height] = [370, 250];
    if (key !== this.pieceKey) {
      this.pieceKey = key;
      piece.width = Math.ceil(width * scale);
      piece.height = Math.ceil(height * scale);
      const context = piece.getContext('2d')!;
      const { parts, holes = [], rivets = [], eye }: Shape = shapes[picture];
      const [edge, core, side] = heatColors(step);
      const lay = (dx: number, dy: number) => context.setTransform(ACROSS * scale, DOWN * scale, -ACROSS * scale, DOWN * scale, (width / 2 + dx) * scale, (height / 2 + dy) * scale);
      const fill = (d: string, color: string, w?: number) => {
        if (w) {
          context.strokeStyle = color;
          context.lineWidth = w;
          context.stroke(this.path(d));
        } else {
          context.fillStyle = color;
          context.fill(this.path(d));
        }
      };
      if (shadow) {
        lay(5, 5);
        for (const part of parts) fill(part.d, 'rgba(31, 61, 68, 0.28)', part.w);
      }
      for (let lift = 0; lift < THICK; lift += 0.75) {
        lay(0, -lift);
        for (const part of parts) fill(part.d, FIXED[part.kind]?.[1] ?? side, part.w);
      }
      lay(0, -THICK);
      for (const part of parts) {
        fill(part.d, FIXED[part.kind]?.[0] ?? edge, part.w);
        if (part.core) fill(part.core, core, part.coreW);
      }
      context.fillStyle = side;
      for (const [cx, cy] of holes) dot(context, cx, cy, 3);
      if (eye) context.fillRect(eye[0] - eye[2], eye[1] - eye[3], eye[2] * 2, eye[3] * 2);
      context.fillStyle = '#ffd56b';
      for (const [cx, cy] of rivets) dot(context, cx, cy, 3);
    }
    this.context.drawImage(piece, x - (width / 2) * size, y - (height / 2) * size, piece.width / this.scale, piece.height / this.scale);
  }

  private pieceGlow(heat: number, x: number, y: number) {
    glow(this.context, x, y, 175, '255, 140, 50', Math.min(heat / balance.heatGoodTo, 1) ** 2 * 0.4);
  }

  /** Náradie zdvihnuté od 0 do 1 nad miestom, kam udrie. */
  private drawTool(sprite: SpriteName, frame: number, { tip, down, up, lift }: Tool, target: Point, raised: number, alpha = 1) {
    const { context } = this;
    const from = turn(tip, rad(down));
    context.save();
    context.globalAlpha = alpha;
    context.translate(target.x - from.x + lift.x * raised, target.y - from.y + lift.y * raised);
    context.rotate(rad(down + (up - down) * raised));
    drawSprite(context, sprite, 0, 0, frame);
    context.restore();
  }
  /** Úder náradím: pri páde za sebou nechá rozmazanú stopu. */
  private strikeTool(sprite: SpriteName, frame: number, tool: Tool, target: Point, raised: number, age: number) {
    if (age < FALL && !calm.matches) {
      this.drawTool(sprite, frame, tool, target, Math.min(raised + 0.36, 1), 0.16);
      this.drawTool(sprite, frame, tool, target, Math.min(raised + 0.18, 1), 0.3);
    }
    this.drawTool(sprite, frame, tool, target, raised);
  }

  /** Podobizeň pomocníka v ľavom dolnom rohu, nech je obrázok akokoľvek veľký. */
  private drawHelper({ name }: { name: number }) {
    const { context, half } = this;
    const size = 0.7;
    const [width, height] = [88 * size, 100 * size];
    context.save();
    context.translate(12 - half.x, half.y - height - 12);
    context.fillStyle = '#fff8e6';
    box(context, -3, -3, width + 6, height + 6, 12);
    rounded(context, 0, 0, width, height, 9);
    context.clip();
    context.fillStyle = '#cfe3dc';
    context.fillRect(0, 0, width, height);
    context.scale(size, size);
    drawSprite(context, 'people', 0, 0, name);
    context.restore();
  }
  /** Mechy v pravom dolnom rohu, open od 0 do 1. */
  private drawBellows(open: number, tick: number) {
    const { context, half } = this;
    const x = half.x - 98;
    const y = half.y - 34;
    if (open < 0.6) smoke(context, x - 96, y - 14, tick * 3, 0.4, 0.5 * (1 - open));
    drawSprite(context, 'bellows', x, y, Math.round((1 - open) * 4));
  }

  // ---------- Vyhňa a nákova ----------

  private drawForging(session: SmithingSession, tick: number) {
    if (session.forging.inFire) this.drawFire(session, tick);
    else this.drawAnvil(session, tick);
    this.drawGauge(session.forging.heat, balance.heatGoodFrom, balance.heatGoodTo - balance.heatGoodFrom, balance.coldLimit, balance.gaugeMax - balance.heatGoodTo);
  }

  private drawFire({ forging, product, helper }: SmithingSession, tick: number) {
    const { context } = this;
    this.background('bg_fire');
    glow(context, 0, -20, 250, '255, 130, 40', 0.3 + Math.sin(tick / 7) * 0.05 + Math.sin(tick / 2.9) * 0.03);
    flames(context, -4, -46, 190, 96, tick, 2);
    flames(context, 78, -14, 62, 58, tick, 5);
    flames(context, -86, -10, 66, 62, tick, 7);
    this.pieceGlow(forging.heat, 0, 0);
    this.drawPiece(product.picture, forging.heat, 0, 4, false);
    // Predné plamene kus čiastočne zakryjú
    flames(context, -44, 66, 46, 44, tick, 11);
    flames(context, 48, 70, 42, 38, tick, 13);
    flames(context, 2, 92, 58, 34, tick, 17);
    embers(context, 0, 70, 260, 230, tick, 20);
    if (helper) {
      this.drawHelper(helper);
      this.drawBellows(0.5 + Math.cos(tick / 9) * 0.5, tick);
    }
  }

  private drawAnvil(session: SmithingSession, tick: number) {
    const { context } = this;
    const { forging, product, feedback, helper } = session;
    const age = session.sinceStrike;
    const impact = age - FALL + 1;
    const strong = feedback === 'perfect';
    this.background('bg_anvil', impact < 0 ? Infinity : impact, strong ? 5 : 3);
    // Vyhňa v pozadí
    flames(context, -80, -115, 36, 40, tick, 3);
    glow(context, -83, -126, 80, '255, 150, 60', 0.3 + Math.sin(tick / 6) * 0.05);

    this.pieceGlow(forging.heat, 0, -4);
    this.drawPiece(product.picture, forging.heat, 0, 0);
    const spot = (index: number) => { const { x, y } = onPiece(product.spots[index]); return { x, y: y - THICK }; };
    product.spots.forEach((_, index) => this.drawMark(spot(index), forging.hitsLeft(index), forging.isSpoiled(index)));

    const target = spot(forging.spot);
    if (!forging.pause && !forging.done) {
      this.drawRing(target, RING_TARGET, '#1f3d44', '#fff8e6', 4.4);
      this.drawRing(target, RING_FROM - (RING_FROM - RING_TARGET) * Math.min(forging.ring / forging.ringTarget, 1.5), '#ffffff', '#1f3d44', 4.4);
    }
    // Rozžeravený kov trochu dymí
    if (forging.heat > balance.coldLimit) smoke(context, target.x * 0.3 - 6, -30, tick, 0.75, 0.2 * Math.min(forging.heat / balance.heatGoodTo, 1));

    // Kladivo sa rozpriahne, kým sa kruh sťahuje. Na nové miesto sa presunie plynulo, kruh je tam hneď.
    const ready = 0.78 + 0.22 * smooth(forging.ring / forging.ringTarget);
    const raised = forging.pause || forging.done ? raisedAfter(age, 3, 0.78) : ready;
    const from = spot((forging.spot + product.spots.length - 1) % product.spots.length);
    const left = forging.pause || forging.done ? 0 : Math.max(1 - forging.ring / 10, 0) ** 2;
    const struck = spot(session.struckSpot);
    if (impact >= 0 && impact < 30) {
      if (feedback !== 'cold') flash(context, struck.x, struck.y, impact, strong);
      burst(context, struck.x, struck.y, impact, strong ? 46 : feedback === 'good' ? 26 : 10, feedback === 'cold' ? 'stone' : 'sparks', session.struckSpot + 1);
    }
    this.strikeTool('hammer', 0, HAMMER, { x: target.x + (from.x - target.x) * left, y: target.y + (from.y - target.y) * left }, raised, age);
    if (helper) this.drawHelper(helper);
  }

  private drawRing({ x, y }: Point, radius: number, color: string, outline: string, width: number) {
    const { context } = this;
    context.beginPath();
    context.ellipse(x, y, radius * 1.2247 * LENGTH, radius * 0.7071 * LENGTH, 0, 0, Math.PI * 2);
    context.strokeStyle = outline;
    context.lineWidth = width + 2.6;
    context.stroke();
    context.strokeStyle = color;
    context.lineWidth = width;
    context.stroke();
  }

  /** Miesto úderu: bodky sú zostávajúce údery, fajka hotové, krížik pokazené. */
  private drawMark({ x, y }: Point, left: number, spoiled: boolean) {
    const { context } = this;
    context.fillStyle = 'rgba(31, 61, 68, 0.35)';
    oval(context, x, y + 1.6, 14.5, 9);
    context.fillStyle = spoiled ? '#a8321f' : left ? '#ffffff' : '#3c7d3f';
    oval(context, x, y, 14, 8.6);
    if (left && !spoiled) {
      context.fillStyle = '#1f3d44';
      for (let i = 0; i < left; ++i) dot(context, x + (i - (left - 1) / 2) * 7.4, y, 2.7);
      return;
    }
    context.strokeStyle = '#ffffff';
    context.lineWidth = 3;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.beginPath();
    if (spoiled) {
      context.moveTo(x - 4, y - 3.6);
      context.lineTo(x + 4, y + 3.6);
      context.moveTo(x + 4, y - 3.6);
      context.lineTo(x - 4, y + 3.6);
    } else {
      context.moveTo(x - 5.4, y);
      context.lineTo(x - 1.6, y + 3.6);
      context.lineTo(x + 5.6, y - 3.8);
    }
    context.stroke();
  }

  // ---------- Kalenie a brúsenie ----------

  private drawQuenching(session: SmithingSession, tick: number, passed: number) {
    const { context } = this;
    const { quenching, product, held } = session;
    const heat = held?.heat ?? quenching.heat;
    const under = Boolean(held) || quenching.dipping;
    // Kus sa do vody ponára plynulo.
    this.dip += (Number(under) - this.dip) * (1 - Math.exp(-passed / 55));
    this.background('bg_bucket');
    const y = -34 + this.dip * 68;
    // Dlhá čepeľ sa celá zmestí do kade iba menšia.
    const size = Math.min(0.9, 76 / (shapes[product.picture] as Shape).reach);
    context.fillStyle = `rgba(31, 97, 108, ${(0.32 * (1 - this.dip)).toFixed(3)})`;
    oval(context, 4, 34, 104, 52);
    if (under) ripples(context, 0, 30, tick, 142);
    this.pieceGlow(heat, 0, y);
    this.drawPiece(product.picture, heat, 0, y, false, size);
    if (this.dip > 0.5) {
      // Hladina nad ponoreným kusom
      context.save();
      context.beginPath();
      context.ellipse(0, 30, 148, 84, 0, 0, Math.PI * 2);
      context.clip();
      context.fillStyle = `rgba(59, 164, 180, ${(this.dip * 0.5).toFixed(3)})`;
      context.fillRect(-150, 24 - 60, 300, 160);
      context.restore();
      steam(context, 24, 210, tick, this.dip * (0.4 + (heat / balance.gaugeMax) * 0.6));
    }
    this.drawGauge(heat, held?.zoneFrom ?? quenching.zoneFrom, product.quenchZone);
  }

  private drawGrinding(session: SmithingSession, tick: number) {
    const { context } = this;
    const { grinding, product, grindFrame } = session;
    this.background('bg_wheel');
    // Kameň sa točí: škvrny na boku a ryhy na obvode
    const angle = grindFrame * 0.075;
    const [half, radius] = [1.25 * 26, 4.1 * 26];
    context.save();
    context.transform(-0.866, 0.5, 0, 1, half * 0.866, half * 0.5 + radius);
    context.fillStyle = 'rgba(111, 107, 96, 0.55)';
    for (let i = 0; i < 9; ++i) {
      const at = angle + (i / 9) * Math.PI * 2;
      const far = radius * (0.5 + (i % 3) * 0.16);
      oval(context, Math.cos(at) * far, Math.sin(at) * far, 5 + (i % 4), 3.4 + (i % 3));
    }
    context.restore();
    context.strokeStyle = 'rgba(111, 107, 96, 0.4)';
    context.lineWidth = 2;
    for (let i = 0; i < 26; ++i) {
      const at = (angle + (i / 26) * Math.PI * 2) % (Math.PI * 2);
      const y = Math.cos(at) * radius;
      const z = Math.sin(at) * radius;
      // Obvod vidno iba zhora a z ľavej strany.
      if (z * 0.866 + y * 0.5 < radius * 0.12) continue;
      const left = { x: -half * 0.866 - y * 0.866, y: -half * 0.5 + y * 0.5 + radius - z };
      context.beginPath();
      context.moveTo(left.x + half * 0.2, left.y + half * 0.115);
      context.lineTo(left.x + half * (0.9 + (i % 3) * 0.22), left.y + half * (0.52 + (i % 3) * 0.127));
      context.stroke();
    }
    const grinds = grinding.inside && !grinding.warmingUp;
    const slide = Math.sin(grindFrame / 11) * 16;
    const press = (grinding.pressure / balance.gaugeMax) * 5;
    this.drawPiece(product.picture, 0, slide * 0.866, slide * 0.5 - 8 + press, false);
    if (grinds) stream(context, -8, 2, grindFrame);
    void tick;
    this.drawGauge(grinding.pressure, grinding.zoneFrom, product.grindZone);
  }

  // ---------- Pec, baňa a les ----------

  private drawSmelting(session: SmeltingSession, tick: number) {
    const { context } = this;
    const { part, pumping } = session;
    this.background('bg_furnace');
    const power = part.pressure / balance.gaugeMax;
    // Otvor pece je na ľavej stene, plamene sledujú jeho spodok.
    context.save();
    context.beginPath();
    for (const [x, y] of [[-94.9, 38.5], [-4.8, 90.5], [-4.8, 194.5], [-94.9, 142.5]]) context.lineTo(x, y);
    context.clip();
    context.fillStyle = `rgba(240, 106, 38, ${(0.18 + power * 0.42).toFixed(3)})`;
    context.fillRect(-100, 30, 100, 170);
    context.transform(0.866, 0.5, 0, 1, -50, 172);
    flames(context, 0, 8, 112, 56 + power * 96, tick, 2);
    flames(context, 4, 14, 80, 30 + power * 62, tick * 1.2, 6);
    context.restore();
    glow(context, -50, 120, 200, '255, 130, 40', 0.12 + power * 0.4 + Math.sin(tick / 5) * 0.03);
    embers(context, -50, 130, 90, 170, tick, part.pressure > part.zoneFrom ? 18 : 6);
    this.drawBellows(pumping ? 0.5 + Math.cos((pumping / 32) * Math.PI * 2) * 0.5 : 1, tick);
    if (session.helper) this.drawHelper(session.helper);
    this.drawGauge(part.pressure, part.zoneFrom, smelting.grindZone);
  }

  private drawGathering(session: GatheringSession, tick: number) {
    const { context } = this;
    const { part, kind, sinceStrike: age, feedback } = session;
    const mining = kind === 'mine';
    const impact = age - FALL + 1;
    const strong = feedback === 'perfect';
    this.background(mining ? 'bg_mine' : 'bg_forest', impact < 0 ? Infinity : impact, feedback === 'poor' ? 1.5 : strong ? 5 : 3);
    if (mining) glow(context, -152, -86, 130, '255, 190, 90', 0.32 + Math.sin(tick / 9) * 0.04 + Math.sin(tick / 3.7) * 0.02);
    else leaves(context, tick, this.half.x * 2, this.half.y * 2);
    if (impact >= 0 && impact < 32) {
      if (strong && mining) flash(context, 0, 0, impact, true);
      burst(context, 0, 0, impact, strong ? 40 : feedback === 'good' ? 24 : 8, mining ? 'stone' : 'wood', part.strikesLeft + 1);
      if (mining && strong) burst(context, 0, 0, impact, 16, 'sparks', part.strikesLeft + 9);
    }
    const raised = part.pause ? raisedAfter(age, 10, 0.86) : 0.86 + Math.sin(tick / 16) * 0.05;
    this.strikeTool('tools', (mining ? 0 : 3) + session.tool, mining ? PICKAXE : AXE, { x: 0, y: 0 }, raised, age);
    this.drawGauge(part.pointer, part.zoneFrom, part.place.zone);
  }

  // ---------- Ukazovateľ ----------

  /** Pás nad obrázkom v bodoch CSS. Studené pásmo je šrafované a správna zóna má zátvorky, aby sa nerozoznávali iba farbou. */
  private drawGauge(value: number, zoneFrom: number, zoneWidth: number, coldWidth = 0, hotWidth = 0) {
    const { context, ratio } = this;
    const width = this.canvas.width / ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.fillStyle = '#1f3d44';
    context.fillRect(0, 0, width, GAUGE_HEIGHT);
    const long = Math.min(width - 44, 460);
    const left = (width - long) / 2;
    const at = (part: number) => left + (part / balance.gaugeMax) * long;
    const [top, bottom] = [GAUGE_TOP, GAUGE_TOP + GAUGE_BAR];
    context.fillStyle = '#0f262b';
    box(context, left - 5, top - 5, long + 10, GAUGE_BAR + 10, 9);
    context.save();
    rounded(context, left, top, long, GAUGE_BAR, 5);
    context.clip();
    context.fillStyle = coldWidth ? '#f0b95f' : '#4d7a82';
    context.fillRect(left, top, long, GAUGE_BAR);
    if (coldWidth) {
      context.fillStyle = '#7fc0cc';
      context.fillRect(left, top, at(coldWidth) - left, GAUGE_BAR);
      context.save();
      context.beginPath();
      context.rect(left, top, at(coldWidth) - left, GAUGE_BAR);
      context.clip();
      context.strokeStyle = '#3f8795';
      context.lineWidth = 2.6;
      for (let x = left - GAUGE_BAR; x < at(coldWidth); x += 11) {
        context.beginPath();
        context.moveTo(x, bottom);
        context.lineTo(x + GAUGE_BAR, top);
        context.stroke();
      }
      context.restore();
    }
    if (hotWidth) {
      context.fillStyle = '#d9533b';
      context.fillRect(at(balance.gaugeMax - hotWidth), top, long, GAUGE_BAR);
    }
    context.fillStyle = '#7cb850';
    context.fillRect(at(zoneFrom), top, at(zoneFrom + zoneWidth) - at(zoneFrom), GAUGE_BAR);
    context.restore();

    const [from, to] = [at(zoneFrom), at(zoneFrom + zoneWidth)];
    context.lineCap = 'round';
    context.lineJoin = 'round';
    for (const [color, thick] of [['#0f262b', 6.5], ['#fff8e6', 3.4]] as const) {
      context.strokeStyle = color;
      context.lineWidth = thick;
      context.beginPath();
      for (const [x, inside] of [[from, 7], [to, -7]]) {
        context.moveTo(x + inside, top - 6);
        context.lineTo(x, top - 6);
        context.lineTo(x, bottom + 6);
        context.lineTo(x + inside, bottom + 6);
      }
      context.stroke();
    }
    // Ručička
    const x = at(value);
    context.beginPath();
    context.moveTo(x - 10, top - 19);
    context.lineTo(x + 10, top - 19);
    context.lineTo(x + 2, top - 5);
    context.lineTo(x + 2, bottom + 4);
    context.lineTo(x - 2, bottom + 4);
    context.lineTo(x - 2, top - 5);
    context.closePath();
    context.strokeStyle = '#0f262b';
    context.lineWidth = 4;
    context.stroke();
    context.fillStyle = '#fff8e6';
    context.fill();
  }
}

function dot(context: Context, x: number, y: number, radius: number) {
  oval(context, x, y, radius, radius);
}
function oval(context: Context, x: number, y: number, rx: number, ry: number) {
  context.beginPath();
  context.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  context.fill();
}
/** Zaoblený obdĺžnik ako cesta. Hotová funkcia roundRect na iOS 15 ešte nie je. */
function rounded(context: Context, x: number, y: number, width: number, height: number, radius: number) {
  const [right, bottom] = [x + width, y + height];
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(right, y, right, bottom, radius);
  context.arcTo(right, bottom, x, bottom, radius);
  context.arcTo(x, bottom, x, y, radius);
  context.arcTo(x, y, right, y, radius);
  context.closePath();
}
function box(context: Context, x: number, y: number, width: number, height: number, radius: number) {
  rounded(context, x, y, width, height, radius);
  context.fill();
}

