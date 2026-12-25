// Čisté pravidlá kovania: bez grafiky, zvuku a stránky. Prenesené zo src/smithing.cpp.
import { balance, type GatheringPlace, type Product } from './balance';

// Rovnaká aritmetika ako bn::fixed: celé čísla s 12 desatinnými bitmi, orezané k nule.
const SCALE = 4096;
export const fx = (value: number) => Math.trunc(value * SCALE);
const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high);

/** Náhodné celé číslo od 0 po limit - 1. Do pravidiel sa odovzdáva zvonka. */
export type RandomInt = (limit: number) => number;

export interface Controls {
  aPressed: boolean;
  aHeld: boolean;
  bPressed: boolean;
  /** O koľko krokov je udalosť staršia než tento krok (prehliadač ju doručil neskoro). */
  late: number;
}

export const noControls = (): Controls => ({
  aPressed: false,
  aHeld: false,
  bPressed: false,
  late: 0,
});

export type StrikeResult = 'none' | 'perfect' | 'good' | 'poor' | 'cold' | 'overworked';
export type Quality = 'poor' | 'common' | 'fine' | 'masterwork';

/** Kladivo chodí z miesta na miesto samo, aj cez hotové. Hráč určuje iba chvíľu úderu. */
export class Forging {
  private readonly perfectWindow: number;
  private readonly goodWindow: number;
  private readonly hits: number[];
  private readonly spoiled: boolean[];
  private readonly coolingFx: number;
  private heatFx = 0;
  private scoreSum = 0;
  private strikes = 0;
  inFire = true;
  spot = 0;
  ring = 0;
  pause = 0;

  constructor(
    private readonly product: Product,
    skillLevel: number,
    coolingPercent = 100,
    anvilLevel = 0,
  ) {
    this.coolingFx = Math.trunc((fx(balance.anvilCooling) * coolingPercent) / 100);
    this.perfectWindow = product.perfectWindow + balance.skillPerfectBonus(skillLevel);
    this.goodWindow = product.goodWindow + balance.skillGoodBonus(skillLevel);
    this.hits = product.spots.map((spot) => balance.anvilHits(spot.hits, anvilLevel));
    this.spoiled = this.hits.map(() => false);
  }

  get heat() {
    return this.heatFx / SCALE;
  }
  get ringTarget() {
    return Math.trunc((this.product.ringPeriod * 2) / 3);
  }
  get done() {
    return this.hits.every((hits) => hits === 0);
  }
  get score() {
    return this.strikes ? Math.trunc(this.scoreSum / this.strikes) : 0;
  }
  hitsLeft(spot: number) {
    return this.hits[spot];
  }

  /** Hráč udrel do hotového miesta. */
  isSpoiled(spot: number) {
    return this.spoiled[spot];
  }

  private next() {
    this.spot = (this.spot + 1) % this.hits.length;
  }

  update(input: Controls): StrikeResult {
    if (input.bPressed) {
      if (this.pause) this.next();
      this.inFire = !this.inFire;
      // Od vyhne sa pokračuje na najbližšom nehotovom mieste.
      while (!this.inFire && !this.done && !this.hits[this.spot]) this.next();
      this.ring = 0;
      this.pause = 0;
      return 'none';
    }

    if (this.inFire) {
      this.heatFx = Math.min(this.heatFx + fx(balance.fireHeating), fx(balance.gaugeMax));
      return 'none';
    }

    this.heatFx = Math.max(this.heatFx - this.coolingFx, 0);

    if (this.pause) {
      if (--this.pause === 0) this.next();
      return 'none';
    }

    // Dotyk spred príchodu na toto miesto neplatí, patril ešte predošlému.
    if (input.aPressed && this.ring >= input.late) {
      return this.strike(input.late);
    }

    this.ring = (this.ring + 1) % this.product.ringPeriod;
    if (this.ring === 0) this.next();
    return 'none';
  }

  private strike(late: number): StrikeResult {
    const distance = Math.abs(this.ring - late - balance.inputLagFrames - this.ringTarget);
    this.ring = 0;
    this.pause = balance.strikePause;
    ++this.strikes;

    if (this.heatFx < fx(balance.coldLimit)) {
      return 'cold';
    }
    if (!this.hits[this.spot]) {
      this.spoiled[this.spot] = true;
      return 'overworked';
    }
    --this.hits[this.spot];

    let result: StrikeResult = 'poor';
    let points: number = balance.poorScore;
    if (distance <= this.perfectWindow) {
      result = 'perfect';
      points = balance.perfectScore;
    } else if (distance <= this.goodWindow) {
      result = 'good';
      points = balance.goodScore;
    }

    if (this.heatFx < fx(balance.heatGoodFrom)) {
      points = Math.trunc((points * balance.lukewarmPercent) / 100);
    } else if (this.heatFx > fx(balance.heatGoodTo)) {
      points = Math.trunc((points * balance.overheatedPercent) / 100);
    }

    this.scoreSum += points;
    return result;
  }
}

export class Quenching {
  private heatFx = 0;
  private dips = 0;
  private scoreSum = 0;
  zoneFrom = 0;
  lastScore = 0;
  dipping = false;

  constructor(
    private readonly product: Product,
    private readonly random: RandomInt,
  ) {
    this.startDip();
  }

  get heat() {
    return this.heatFx / SCALE;
  }
  get done() {
    return this.dips === this.product.quenchDips;
  }
  get score() {
    return this.dips ? Math.trunc(this.scoreSum / this.dips) : 0;
  }

  private startDip() {
    this.heatFx = fx(balance.gaugeMax);
    this.dipping = false;
    this.zoneFrom =
      balance.quenchZoneMin +
      this.random(balance.quenchZoneMax - balance.quenchZoneMin - this.product.quenchZone + 1);
  }

  /** Vráti true, keď sa ponorenie práve skončilo. */
  update(input: Controls): boolean {
    if (!this.dipping) {
      // Treba nové stlačenie, držanie z predošlej časti neplatí.
      this.dipping = input.aPressed;
      return false;
    }

    if (input.aHeld && this.heatFx > 0) {
      this.heatFx = Math.max(this.heatFx - fx(balance.quenchSpeed), 0);
      return false;
    }

    const heat = this.heatFx > 0
      ? Math.min(this.heatFx + input.late * fx(balance.quenchSpeed), fx(balance.gaugeMax))
      : 0;
    const distance = Math.abs(heat - fx(this.zoneFrom + this.product.quenchZone / 2));
    this.lastScore = balance.quenchMissScore;
    if (distance <= fx(balance.quenchPerfectMargin)) {
      this.lastScore = balance.perfectScore;
    } else if (distance <= fx(this.product.quenchZone / 2)) {
      this.lastScore = balance.quenchGoodScore;
    }

    this.scoreSum += this.lastScore;
    ++this.dips;
    if (!this.done) {
      this.startDip();
    }
    return true;
  }
}

export class Grinding {
  private pressureFx = 0;
  private speedFx = 0;
  private zoneFx: number;
  private zoneSpeedFx: number;
  private frame = 0;
  private insideFrames = 0;

  constructor(private readonly product: Pick<Product, 'grindFrames' | 'grindZone' | 'grindZoneSpeed'>) {
    this.zoneFx = fx((balance.gaugeMax - product.grindZone) / 2);
    this.zoneSpeedFx = fx(product.grindZoneSpeed);
  }

  get pressure() {
    return this.pressureFx / SCALE;
  }
  get speed() {
    return this.speedFx / SCALE;
  }
  get zoneFrom() {
    return this.zoneFx / SCALE;
  }
  get inside() {
    return this.pressureFx >= this.zoneFx && this.pressureFx <= this.zoneFx + fx(this.product.grindZone);
  }
  get warmingUp() {
    return this.frame < balance.grindWarmup;
  }
  get done() {
    return this.frame >= balance.grindWarmup + this.product.grindFrames;
  }
  get score() {
    return Math.trunc((this.insideFrames * 100) / this.product.grindFrames);
  }

  update(input: Controls) {
    const max = fx(balance.gaugeMax);
    const maxSpeed = fx(balance.grindMaxSpeed);
    const acceleration = fx(balance.grindAcceleration);
    this.speedFx = clamp(this.speedFx + (input.aHeld ? acceleration : -acceleration), -maxSpeed, maxSpeed);
    this.pressureFx += this.speedFx;

    if (this.pressureFx <= 0 || this.pressureFx >= max) {
      this.pressureFx = clamp(this.pressureFx, 0, max);
      this.speedFx = 0;
    }

    if (!this.warmingUp) {
      this.zoneFx += this.zoneSpeedFx;
      if (this.zoneFx <= 0 || this.zoneFx + fx(this.product.grindZone) >= max) {
        this.zoneSpeedFx = -this.zoneSpeedFx;
      }
      if (this.inside) {
        ++this.insideFrames;
      }
    }
    ++this.frame;
  }
}

/** Baňa a les: ukazovateľ behá po stupnici, treba ho zastaviť v zelenej zóne. */
export class Gathering {
  private pointerFx = 0;
  private speedFx: number;
  zoneFrom = 0;
  pause = 0;
  strikesLeft: number;
  points = 0;

  constructor(
    readonly place: GatheringPlace,
    private readonly random: RandomInt,
  ) {
    this.speedFx = fx(place.speed);
    this.strikesLeft = place.strikes;
    this.placeZone();
  }

  get pointer() {
    return this.pointerFx / SCALE;
  }
  get done() {
    return !this.strikesLeft && !this.pause;
  }

  private placeZone() {
    // Nie hneď na začiatku, aby mal hráč čas zareagovať.
    this.zoneFrom = 24 + this.random(balance.gaugeMax - this.place.zone + 1 - 24);
  }

  update(input: Controls): StrikeResult {
    if (this.pause) {
      if (--this.pause === 0 && this.strikesLeft) {
        this.pointerFx = 0;
        this.speedFx = fx(this.place.speed);
        this.placeZone();
      }
      return 'none';
    }
    if (!this.strikesLeft) return 'none';

    if (!input.aPressed) {
      this.pointerFx += this.speedFx;
      if (this.pointerFx <= 0 || this.pointerFx >= fx(balance.gaugeMax)) {
        this.pointerFx = clamp(this.pointerFx, 0, fx(balance.gaugeMax));
        this.speedFx = -this.speedFx;
      }
      return 'none';
    }

    --this.strikesLeft;
    this.pause = balance.gatheringPause;
    const struck = this.pointerFx - this.speedFx * (balance.inputLagFrames + input.late);
    const distance = Math.abs(struck - fx(this.zoneFrom + this.place.zone / 2));
    if (distance <= fx(this.place.perfectMargin)) {
      this.points += balance.gatheringPerfectPoints;
      return 'perfect';
    }
    if (distance <= fx(this.place.zone / 2)) {
      this.points += balance.gatheringGoodPoints;
      return 'good';
    }
    return 'poor';
  }
}

export function totalScore(forging: number, quenching: number, grinding: number) {
  return Math.trunc(
    (forging * balance.forgingWeight + quenching * balance.quenchingWeight + grinding * balance.grindingWeight) / 100,
  );
}

/** Klince majú iba časť na nákove. */
export const pieceScore = (product: Product, forging: number, quenching: number, grinding: number) =>
  !product.spots.length ? grinding : product.quenchDips ? totalScore(forging, quenching, grinding) : forging;

export function qualityOf(score: number): Quality {
  if (score >= balance.masterworkFrom) return 'masterwork';
  if (score >= balance.fineFrom) return 'fine';
  return score >= balance.commonFrom ? 'common' : 'poor';
}
