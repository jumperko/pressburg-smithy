// Priebeh jedného kovania: vyhňa a nákova, kalenie, brúsenie, výsledok. Bez grafiky a zvuku.
// Zodpovedá scénam forging_scene, quenching_scene a grinding_scene zo src/scenes.cpp.
import { balance, type Product } from '../rules/balance';
import {
  Forging,
  Grinding,
  Quenching,
  pieceScore,
  qualityOf,
  type Controls,
  type RandomInt,
  type StrikeResult,
} from '../rules/smithing';

export type Phase = 'forging' | 'quenching' | 'grinding' | 'result';
export type Feedback = Exclude<StrikeResult, 'none'>;
export type SoundName = 'hit_perfect' | 'hit_good' | 'hit_poor' | 'hiss' | 'grind' | 'finish' | 'select' | 'chop' | 'splash';

const FEEDBACK_STEPS = 40;
const ENDING_STEPS = 50;

export class SmithingSession {
  readonly forging: Forging;
  readonly quenching: Quenching;
  readonly grinding: Grinding;
  phase: Phase = 'forging';
  feedback: Feedback | null = null;
  /** Kroky od posledného úderu a jeho miesto, na iskry. */
  sinceStrike = Infinity;
  struckSpot = 0;
  /** Stav ukazovateľa pri pustení, kým sa ukazuje výsledok ponorenia. */
  held: { heat: number; zoneFrom: number } | null = null;
  grindFrame = 0;
  private feedbackLeft = 0;
  private waiting = 0;

  constructor(
    readonly product: Product,
    skillLevel: number,
    random: RandomInt,
    private readonly onSound: (name: SoundName, volume?: number) => void = () => {},
    /** Pomocník pri mechoch: železo chladne pomalšie. */
    readonly helper: { name: number; level: number } | null = null,
    anvilLevel = 0,
    /** Oceľ chladne rýchlejšie. */
    steel = false,
  ) {
    const cooling = helper ? balance.helperCoolingPercent(helper.level) : 100;
    this.forging = new Forging(product, skillLevel, steel ? (cooling * balance.steelCoolingPercent) / 100 : cooling, anvilLevel);
    // Samotné brúsenie nemá časť na nákove.
    if (!product.spots.length) this.phase = 'grinding';
    this.quenching = new Quenching(product, random);
    this.grinding = new Grinding(product);
  }

  /** Medzi časťami sa chvíľu čaká, vstup vtedy neplatí. */
  get isWaiting() {
    return this.waiting > 0;
  }
  get total() {
    return pieceScore(this.product, this.forging.score, this.quenching.score, this.grinding.score);
  }
  get quality() {
    return qualityOf(this.total);
  }

  step(input: Controls) {
    ++this.sinceStrike;

    if (this.waiting) {
      if (--this.waiting === 0) this.afterWait();
      return;
    }

    if (this.phase === 'forging') this.stepForging(input);
    else if (this.phase === 'quenching') this.stepQuenching(input);
    else if (this.phase === 'grinding') this.stepGrinding(input);
  }

  private afterWait() {
    if (this.phase === 'forging') {
      this.feedback = null;
      if (this.product.quenchDips) this.phase = 'quenching';
      else this.finish();
    } else if (this.phase === 'quenching') {
      this.held = null;
      if (this.quenching.done) {
        this.phase = 'grinding';
        this.feedback = null;
      }
    }
  }

  private stepForging(input: Controls) {
    if (this.feedbackLeft && --this.feedbackLeft === 0) this.feedback = null;

    const result = this.forging.update(input);
    if (result === 'none') return;
    this.feedback = result;
    this.feedbackLeft = FEEDBACK_STEPS;
    this.sinceStrike = 0;
    this.struckSpot = this.forging.spot;
    this.onSound(result === 'perfect' ? 'hit_perfect' : result === 'good' ? 'hit_good' : 'hit_poor');
    if (this.forging.done) this.waiting = ENDING_STEPS;
  }

  private stepQuenching(input: Controls) {
    const wasDipping = this.quenching.dipping;
    const before = { heat: this.quenching.heat, zoneFrom: this.quenching.zoneFrom };
    const ended = this.quenching.update(input);

    if (this.quenching.dipping && !wasDipping) {
      this.feedback = null;
      this.onSound('hiss');
    }
    if (ended) {
      const score = this.quenching.lastScore;
      this.held = before;
      this.feedback = score >= balance.perfectScore ? 'perfect' : score >= balance.quenchGoodScore ? 'good' : 'poor';
      this.onSound(`hit_${this.feedback}` as SoundName);
      this.waiting = ENDING_STEPS;
    }
  }

  private stepGrinding(input: Controls) {
    if (this.grinding.inside && !this.grinding.warmingUp && this.grindFrame % 10 === 0) this.onSound('grind', 0.5);
    this.grinding.update(input);
    ++this.grindFrame;
    if (this.grinding.done) {
      this.finish();
    }
  }

  private finish() {
    this.phase = 'result';
    this.onSound('finish');
  }
}
