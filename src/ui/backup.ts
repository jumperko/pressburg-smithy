// Záloha do súboru. Prípona .txt, lebo textové súbory sa na telefónoch dajú zdieľať, JSON nemusí.
import { decode, encode, type DecodeResult } from '../game/save';
import type { GameState } from '../rules/state';

const MAX_SIZE = 100_000;

export async function saveBackup(state: GameState) {
  const file = new File([encode(state)], `pressburg-smithy-${state.day}.txt`, { type: 'text/plain' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (error) {
      if ((error as Error).name === 'AbortError') return false; // hráč si to rozmyslel
    }
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return true;
}

export async function readBackup(file: File): Promise<DecodeResult> {
  if (file.size > MAX_SIZE) return { ok: false, reason: 'foreign' };
  return decode(await file.text());
}
