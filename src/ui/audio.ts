import type { SoundName } from '../game/session';
import type { Settings } from './settings';

const urls = import.meta.glob<string>('../assets/zvuky/{hit_perfect,hit_good,hit_poor,hiss,grind,finish,select,chop,splash}.wav', {
  eager: true,
  query: '?url',
  import: 'default',
});

const vibrations: Partial<Record<SoundName, number | number[]>> = {
  hit_perfect: 40,
  hit_good: 20,
  hit_poor: [10, 40, 10],
  finish: 60,
  chop: 30,
};

export const canVibrate = typeof navigator.vibrate === 'function';

/** Zvuky sú vopred dekódované v pamäti, prehratie nečaká na načítanie. */
export class Audio {
  private readonly context: AudioContext | null;
  private readonly buffers = new Map<string, AudioBuffer>();

  constructor(private readonly settings: Settings) {
    this.context = typeof AudioContext === 'undefined' ? null : new AudioContext({ latencyHint: 'interactive' });
    // Prehliadač povolí zvuk až po ťuknutí, po návrate do aplikácie ho treba znova prebudiť.
    for (const type of ['pointerdown', 'pointerup', 'touchend', 'keydown']) {
      addEventListener(type, () => this.unlock(), { capture: true, passive: true });
    }
  }

  async load() {
    await Promise.all(
      Object.entries(urls).map(async ([path, url]) => {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`${url}: ${response.status}`);
        const data = await response.arrayBuffer();
        const name = path.slice(path.lastIndexOf('/') + 1, -4);
        if (this.context) this.buffers.set(name, await this.context.decodeAudioData(data));
      }),
    );
  }

  private unlock() {
    if (this.context && this.context.state !== 'running') void this.context.resume().catch(() => {});
  }

  play(name: SoundName, volume = 1) {
    if (this.settings.vibration && canVibrate && vibrations[name]) navigator.vibrate(vibrations[name]);
    const buffer = this.buffers.get(name);
    if (!this.settings.sound || !this.context || !buffer) return;
    const source = this.context.createBufferSource();
    const gain = this.context.createGain();
    source.buffer = buffer;
    gain.gain.value = volume;
    source.connect(gain).connect(this.context.destination);
    source.start();
  }
}
