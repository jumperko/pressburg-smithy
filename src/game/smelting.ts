// Priebeh jedného tavenia: mechmi sa drží žiar v zelenej zóne. Pravidlo je rovnaké ako pri brúske.
import { smelting } from '../rules/balance';
import { Grinding, type Controls } from '../rules/smithing';
import type { SoundName } from './session';

export class SmeltingSession {
  readonly kind = 'smelt';
  readonly part = new Grinding(smelting);
  phase: 'smelting' | 'result' = 'smelting';
  frame = 0;
  /** Kroky od začiatku stlačenia mechov, 0 keď ich nikto netlačí. */
  pumping = 0;

  constructor(
    private readonly onSound: (name: SoundName, volume?: number) => void = () => {},
    readonly helper: { name: number } | null = null,
  ) {}

  step(input: Controls) {
    if (this.phase === 'result') return;
    ++this.frame;
    this.pumping = input.aHeld ? this.pumping + 1 : 0;
    if (this.pumping % 30 === 1) this.onSound('hiss', 0.25);
    this.part.update(input);
    if (this.part.done) {
      this.phase = 'result';
      this.onSound('finish');
    }
  }
}
