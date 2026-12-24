// Obrázok kovania. Kreslí sa v pôvodných bodoch a zväčší sa bez vyhladzovania, takže zostane ostrý.
import type { GatheringSession } from '../game/gathering';
import type { SmeltingSession } from '../game/smelting';
import type { SmithingSession } from '../game/session';
import { balance, smelting } from '../rules/balance';
import { burst, embers, glow, steam, stream } from './effects';
import { DENSITY, drawSprite, pictures, type BackgroundName } from './pictures';

// V jednotkách pravidiel od stredu obrázka
const PIECE_Y = -2;
const LOWERED_PIECE_Y = -12;
const GAUGE_Y = -52;
const GAUGE_LEFT = -balance.gaugeMax / 2;
const MIN_WIDTH = 140;
const MIN_HEIGHT = 136;
const SCENE = 240;
// Kam dopadá čakan a sekera
const GATHER_X = -10;
const GATHER_Y = 8;

type Color = [number, number, number];
const GLOW_COLD: Color = [175, 38, 22];
const GLOW_LUKEWARM: Color = [236, 78, 20];
const GLOW_GOOD: Color = [255, 146, 38];
const GLOW_OVERHEATED: Color = [255, 244, 160];
const GREEN = ['#c4e889', '#8fce5a', '#67b04a', '#4d9443', '#3a7a3d', '#2c6238'];
const BLUE = ['#8fb6d8', '#5f8dbd', '#47719f', '#385b86', '#2c486d', '#223857'];

export class Stage {
  private readonly context: CanvasRenderingContext2D;
  private readonly piece = document.createElement('canvas');
  private pieceKey = '';
  /** Koľko bodov obrázka je vidieť; stred obrázka zostáva v strede. */
  private width = SCENE;
  private height = SCENE;

  constructor(readonly canvas: HTMLCanvasElement) {
    this.context = canvas.getContext('2d')!;
    this.piece.width = 256;
    this.piece.height = 128;
  }

  resize(cssWidth: number, cssHeight: number) {
    const ratio = window.devicePixelRatio || 1;
    const deviceWidth = Math.floor(cssWidth * ratio);
    const deviceHeight = Math.floor(cssHeight * ratio);
    // Čo najväčšie priblíženie, pri ktorom vidno celý výrobok aj ukazovateľ.
    const fit = Math.min(deviceWidth / MIN_WIDTH, deviceHeight / MIN_HEIGHT) / DENSITY;
    // Pri veľkom zväčšení celý násobok. Pri malom by zaokrúhlenie zmenšilo miesta úderov, preto presná veľkosť.
    const scale = fit >= 4 ? Math.floor(fit) : fit;
    // O bod viac než treba, aby pri okraji nezostala medzera; presah skryje rám.
    const visible = (size: number) => Math.min(SCENE * DENSITY, (Math.ceil(size / scale) + 1) & ~1);
    this.canvas.width = visible(deviceWidth);
    this.canvas.height = visible(deviceHeight);
    this.width = this.canvas.width / DENSITY;
    this.height = this.canvas.height / DENSITY;
    this.canvas.style.width = `${(this.canvas.width * scale) / ratio}px`;
    this.canvas.style.height = `${(this.canvas.height * scale) / ratio}px`;
  }

  /** Miesto úderu najbližšie k dotyku. */
  spotAt(session: SmithingSession, clientX: number, clientY: number) {
    const rect = this.canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width - 0.5) * this.width;
    const y = ((clientY - rect.top) / rect.height - 0.5) * this.height - PIECE_Y;
    let best = 0;
    let bestDistance = Infinity;
    session.product.spots.forEach((spot, index) => {
      const distance = Math.hypot(spot.x - x, spot.y - y);
      if (distance < bestDistance) {
        best = index;
        bestDistance = distance;
      }
    });
    return best;
  }

  /** time v milisekundách poháňa iba ozdoby. */
  draw(session: SmithingSession | GatheringSession | SmeltingSession, time: number) {
    const { context } = this;
    context.setTransform(1, 0, 0, 1, this.canvas.width / 2, this.canvas.height / 2);
    const tick = time * 0.06;
    if ('kind' in session) {
      if (session.kind === 'smelt') this.drawSmelting(session, tick);
      else this.drawGathering(session);
    }
    else if (session.phase === 'forging') this.drawForging(session, tick);
    else if (session.phase === 'quenching') this.drawQuenching(session, tick);
    else if (session.phase === 'grinding') this.drawGrinding(session);
  }

  private background(name: BackgroundName) {
    this.context.drawImage(pictures[name], -SCENE, -SCENE);
  }

  private drawForging(session: SmithingSession, tick: number) {
    const { context } = this;
    const { forging, product } = session;
    this.background(forging.inFire ? 'bg_fire' : 'bg_anvil');
    if (forging.inFire) {
      const flicker = 0.13 + Math.sin(tick / 7) * 0.03 + Math.sin(tick / 2.9) * 0.02;
      glow(context, 0, -40, 230, '255, 120, 40', flicker);
      embers(context, tick);
    }
    if (session.helper) this.drawHelper(session.helper);
    this.pieceGlow(forging.heat, PIECE_Y);
    this.drawPiece(product.picture, forging.heat, 0, PIECE_Y);
    product.spots.forEach((spot, index) => {
      drawSprite(context, 'mark', spot.x, PIECE_Y + spot.y, forging.hitsLeft(index));
    });

    if (!forging.inFire) {
      const { x, y: spotY } = product.spots[forging.spot];
      const y = PIECE_Y + spotY;
      drawSprite(context, 'ring_target', x, y);
      if (!forging.pause) {
        drawSprite(context, 'ring', x, y, Math.min(Math.trunc((forging.ring * 16) / forging.ringTarget), 24));
      }
      // Po údere je kladivo dole a do konca pauzy sa dvíha.
      const down = forging.pause ? Math.min(forging.pause / 10, 1) : 0;
      const raised = 22 - 14 * down;
      drawSprite(context, 'hammer', x + raised, y - raised + 4);

      if (session.sinceStrike < 28) {
        const struck = product.spots[session.struckSpot];
        const count = session.feedback === 'perfect' ? 44 : session.feedback === 'good' ? 24 : 9;
        const hot = session.feedback !== 'cold';
        burst(context, struck.x * DENSITY, (PIECE_Y + struck.y) * DENSITY, session.sinceStrike, count, hot ? 'sparks' : 'stone', session.struckSpot + 1);
      }
    }

    this.drawGauge(forging.heat, balance.heatGoodFrom, balance.heatGoodTo - balance.heatGoodFrom, balance.coldLimit);
  }

  private drawQuenching(session: SmithingSession, tick: number) {
    const { quenching, product, held } = session;
    this.background('bg_bucket');
    const heat = held?.heat ?? quenching.heat;
    const under = Boolean(held) || quenching.dipping;
    const y = LOWERED_PIECE_Y + (under ? 22 : 0);
    this.pieceGlow(heat, y);
    this.drawPiece(product.picture, heat, 0, y);
    if (under) steam(this.context, y * DENSITY, product.picture ? 270 : 150, tick, 0.35 + (heat / balance.gaugeMax) * 0.65);
    this.drawGauge(heat, held?.zoneFrom ?? quenching.zoneFrom, product.quenchZone);
  }

  private drawGrinding(session: SmithingSession) {
    const { grinding, product, grindFrame } = session;
    this.background('bg_wheel');
    this.drawPiece(product.picture, 0, (Math.trunc(grindFrame / 4) % 9) - 4, LOWERED_PIECE_Y);
    if (grinding.inside && !grinding.warmingUp) stream(this.context, 0, -14, grindFrame);
    this.drawGauge(grinding.pressure, grinding.zoneFrom, product.grindZone);
  }

  /** Pomocník stojí v ľavom dolnom rohu, nech je obrázok orezaný akokoľvek. */
  private drawHelper({ name }: { name: number }) {
    drawSprite(this.context, 'people', 22 - this.width / 2, this.height / 2 - 25, name);
  }

  private drawSmelting(session: SmeltingSession, tick: number) {
    const { context } = this;
    const { part, pumping } = session;
    this.background('bg_furnace');
    glow(context, 0, 70, 210, '255, 120, 40', 0.08 + (part.pressure / balance.gaugeMax) * 0.45 + Math.sin(tick / 5) * 0.02);
    if (part.pressure > part.zoneFrom) embers(context, tick);
    // Mechy vpravo dole tiež vidno pri každom orezaní.
    const frame = pumping ? [1, 2, 1, 0][(pumping >> 3) % 4] : 0;
    drawSprite(context, 'bellows', Math.min(this.width / 2 - 28, 73), Math.min(this.height / 2 - 20, 75), frame);
    if (session.helper) this.drawHelper(session.helper);
    this.drawGauge(part.pressure, part.zoneFrom, smelting.grindZone);
  }

  private drawGathering(session: GatheringSession) {
    const { part, kind, sinceStrike } = session;
    this.background(kind === 'mine' ? 'bg_mine' : 'bg_forest');
    // Po údere je náradie dole, potom sa zdvihne.
    const raised = part.pause > balance.gatheringPause - 10 ? 8 : 22;
    drawSprite(this.context, 'tools', GATHER_X + raised, GATHER_Y - raised + 6, kind === 'mine' ? 0 : 1);
    if (sinceStrike < 28) {
      const x = GATHER_X * DENSITY;
      const y = GATHER_Y * DENSITY;
      const count = session.feedback === 'perfect' ? 40 : session.feedback === 'good' ? 22 : 7;
      burst(this.context, x, y, sinceStrike, count, kind === 'mine' ? 'stone' : 'wood', part.strikesLeft + 1);
      if (kind === 'mine' && session.feedback === 'perfect') burst(this.context, x, y, sinceStrike, 14, 'sparks', part.strikesLeft + 9);
    }
    this.drawGauge(part.pointer, part.zoneFrom, part.place.zone);
  }

  private drawGauge(value: number, zoneFrom: number, zoneWidth: number, coldWidth = 0) {
    const { context } = this;
    drawSprite(context, 'gauge', 0, GAUGE_Y);
    const top = GAUGE_Y * DENSITY - 10;
    const band = (from: number, width: number, colors: string[]) => {
      const left = Math.round((GAUGE_LEFT + from) * DENSITY);
      colors.forEach((color, index) => {
        context.fillStyle = color;
        context.fillRect(left, top + [0, 2, 5, 9, 13, 17][index], width * DENSITY, [2, 3, 4, 4, 4, 3][index]);
      });
      return left;
    };

    // Studené pásmo je šrafované a zelená zóna má zátvorky, aby sa nerozoznávali iba farbou.
    if (coldWidth) {
      const left = band(0, coldWidth, BLUE);
      context.fillStyle = 'rgba(12, 16, 36, 0.6)';
      for (let y = 0; y < 20; ++y) for (let x = (y >> 1) % 8; x < coldWidth * DENSITY; x += 8) context.fillRect(left + x, top + y, 2, 1);
    }
    const left = band(zoneFrom, zoneWidth, GREEN);
    const right = left + zoneWidth * DENSITY;
    for (const [color, grow] of [['#17111f', 1], ['#fff6d8', 0]] as const) {
      context.fillStyle = color;
      for (const [x, tick] of [[left - 1, left - 1], [right - 2, right - 8]]) {
        context.fillRect(x - grow, top - 9 - grow, 3 + grow * 2, 38 + grow * 2);
        for (const y of [top - 9, top + 26]) context.fillRect(tick - grow, y - grow, 9 + grow * 2, 3 + grow * 2);
      }
    }
    drawSprite(context, 'gauge_pointer', GAUGE_LEFT + value, GAUGE_Y);
  }

  private pieceGlow(heat: number, y: number) {
    glow(this.context, 0, y * DENSITY, 170, '255, 130, 40', Math.min(heat / balance.heatGoodTo, 1) ** 2 * 0.42);
  }

  private drawPiece(frame: number, heat: number, x: number, y: number) {
    const color =
      heat < balance.coldLimit ? GLOW_COLD
      : heat < balance.heatGoodFrom ? GLOW_LUKEWARM
      : heat <= balance.heatGoodTo ? GLOW_GOOD
      : GLOW_OVERHEATED;
    const intensity = Math.trunc(Math.min((heat * 28) / balance.heatGoodFrom, 28));
    const key = `${frame} ${intensity} ${color}`;
    if (key !== this.pieceKey) {
      this.pieceKey = key;
      const context = this.piece.getContext('2d', { willReadFrequently: true })!;
      context.clearRect(0, 0, 256, 128);
      context.drawImage(pictures.workpieces, 0, frame * 128, 256, 128, 0, 0, 256, 128);
      const image = context.getImageData(0, 0, 256, 128);
      const { data } = image;
      for (let i = 0; i < data.length; i += 4) {
        // Záštita a rukoväť meča sa nežeravia.
        if (!data[i + 3] || (frame === 1 && (i / 4) % 256 >= 180)) continue;
        // Rozžeravený kov si nechá tieňovanie, obrys zostane tmavý.
        const light = (data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11) / 255;
        if (light < 0.12) continue;
        for (let channel = 0; channel < 3; ++channel) {
          const hot = Math.min(color[channel] * (0.5 + light * 0.75), 255);
          data[i + channel] += ((hot - data[i + channel]) * intensity) / 32;
        }
      }
      context.putImageData(image, 0, 0);
    }
    this.context.drawImage(this.piece, x * DENSITY - 128, Math.round(y * DENSITY) - 64);
  }
}
