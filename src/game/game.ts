// Rozohraná hra a jej uloženie v zariadení.
import { newGame, type GameState } from '../rules/state';
import type { RandomInt } from '../rules/smithing';
import { SaveSlots } from './save';

/** Skúšobný režim má vlastnú uloženú hru a zapne sa iba adresou s ?test. */
export const testMode = new URLSearchParams(location.search).has('test');
export const random: RandomInt = (limit) => Math.floor(Math.random() * limit);

const slots = new SaveSlots(
  {
    getItem: (key) => {
      try {
        return localStorage.getItem(key);
      } catch {
        return null; // úložisko je v prehliadači vypnuté
      }
    },
    setItem: (key, value) => localStorage.setItem(key, value),
  },
  testMode ? 'pressburg-smithy.test' : 'pressburg-smithy.save',
);

export class Game {
  state: GameState;
  /** Je v zariadení hra, v ktorej sa dá pokračovať? */
  saved: boolean;

  constructor(private readonly onSaveFailed: () => void) {
    const loaded = slots.load();
    this.saved = loaded !== null;
    this.state = loaded ?? newGame(random);
  }

  save() {
    try {
      slots.save(this.state);
      this.saved = true;
    } catch (error) {
      console.warn('Hru sa nepodarilo uložiť', error);
      this.onSaveFailed();
    }
  }

  replace(state: GameState) {
    this.state = state;
    this.save();
  }
}

/** Prehliadač rozhodne sám, hra funguje aj bez povolenia. */
export function keepStorage() {
  navigator.storage?.persist?.().catch(() => {});
}
