// Priebeh jednej cesty do bane alebo lesa. Zodpovedá gathering_scene zo src/scenes.cpp.
import { forest, mine } from '../rules/balance';
import { Gathering, type Controls, type RandomInt } from '../rules/smithing';
import type { Feedback, SoundName } from './session';

export type GatheringKind = 'mine' | 'forest';

export class GatheringSession {
  readonly part: Gathering;
  phase: 'gathering' | 'result' = 'gathering';
  feedback: Feedback | null = null;
  sinceStrike = Infinity;

  constructor(
    readonly kind: GatheringKind,
    random: RandomInt,
    private readonly onSound: (name: SoundName, volume?: number) => void = () => {},
    /** Úroveň krompáča alebo sekery, iba na obrázok. */
    readonly tool = 0,
  ) {
    this.part = new Gathering(kind === 'mine' ? mine : forest, random);
  }

  step(input: Controls) {
    if (this.phase === 'result') return;
    ++this.sinceStrike;
    const result = this.part.update(input);
    if (result === 'none') {
      if (!this.part.pause) this.feedback = null;
      if (this.part.done) {
        this.phase = 'result';
        this.onSound('finish');
      }
      return;
    }
    this.feedback = result as Feedback;
    this.sinceStrike = 0;
    if (result === 'poor') this.onSound('hit_poor');
    else if (this.kind === 'forest') this.onSound('chop', result === 'perfect' ? 1 : 0.6);
    else this.onSound(result === 'perfect' ? 'hit_perfect' : 'hit_good');
  }
}
