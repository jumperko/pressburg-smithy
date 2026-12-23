import { describe, expect, it } from 'vitest';
import { STEP_MS, StepClock } from '../src/game/clock';
import { SmithingSession } from '../src/game/session';
import { products } from '../src/rules/balance';
import { noControls, type Controls } from '../src/rules/smithing';

interface Tap { at: number; down?: boolean; values: Partial<Controls> }

/** Odohrá ten istý záznam dotykov pri danej frekvencii displeja, voliteľne s prestávkou. */
function play(hz: number, taps: Tap[], untilMs: number, pauseAt = Infinity, offset = 0) {
  const session = new SmithingSession(products[0], 1, () => 0);
  let held = false;
  let pending: Partial<Controls> = {};
  let steps = 0;
  const clock = new StepClock((withInput, late) => {
    ++steps;
    session.step({ ...noControls(), aHeld: held, ...(withInput ? pending : {}), late });
  });
  const frame = 1000 / hz;
  const queue = [...taps];
  let shift = 1000; // čas stránky nezačína nulou
  clock.start(shift);
  let paused = false;
  for (let now = offset; now <= untilMs; now += frame) {
    if (!paused && now >= pauseAt) {
      // Hra sa zastaví na hranici kroku a o minútu sa rozbehne znova.
      paused = true;
      clock.advance(shift + pauseAt);
      clock.stop();
      clock.advance(shift + pauseAt + 60_000);
      shift += 60_000;
      clock.start(shift + pauseAt);
    }
    while (queue.length && queue[0].at <= now) {
      const tap = queue.shift()!;
      if (tap.down !== undefined) held = tap.down;
      pending = tap.values;
      clock.input(shift + tap.at);
    }
    clock.advance(shift + now);
  }
  clock.advance(shift + untilMs);
  return { steps, phase: session.phase, heat: session.forging.heat, score: session.forging.score, quench: session.quenching.score, total: session.total };
}

// Vyhňa 3,4 s, potom úder na každé miesto podkovy a kalenie.
const at = (step: number) => step * STEP_MS + 5;
const taps: Tap[] = [{ at: at(204), values: { bPressed: true } }];
let step = 204;
for (const [spot, hits] of [[0, 1], [1, 1], [2, 2], [3, 2], [4, 1], [5, 1]]) {
  taps.push({ at: at(step + 5), values: { spot } });
  for (let hit = 0; hit < hits; ++hit) {
    step += taps.length === 2 ? 41 : 59;
    taps.push({ at: at(step), down: true, values: { aPressed: true } }, { at: at(step + 3), down: false, values: {} });
  }
}
taps.push({ at: at(step + 80), down: true, values: { aPressed: true } }, { at: at(step + 80 + 84), down: false, values: {} });
const end = at(step + 700);

describe('pevný krok času', () => {
  const expected = play(60, taps, end);

  it('záznam naozaj dohrá celé kovanie', () => {
    expect(expected.phase).toBe('result');
    expect(expected.score).toBeGreaterThan(80);
    expect(expected.quench).toBeGreaterThan(25);
  });

  it.each([30, 59.94, 90, 120, 144])('rovnaký výsledok pri %d Hz', (hz) => {
    expect(play(hz, taps, end)).toEqual(expected);
    expect(play(hz, taps, end, Infinity, 7)).toEqual(expected);
  });

  it.each([60, 120])('rovnaký výsledok po prepnutí aplikácie pri %d Hz', (hz) => {
    expect(play(hz, taps, end, STEP_MS * 230)).toEqual(expected);
  });

  it('zaseknutie bez upozornenia hru nepreskočí dopredu', () => {
    let steps = 0;
    const clock = new StepClock(() => ++steps);
    clock.start(0);
    clock.advance(100);
    clock.advance(10_000);
    expect(steps).toBeLessThanOrEqual(7);
  });

  it('dotyk sa spracuje hneď, nie až pri ďalšej snímke', () => {
    const seen: number[] = [];
    const clock = new StepClock((withInput, late) => withInput && seen.push(late));
    clock.start(0);
    clock.input(100);
    expect(seen).toEqual([0]);
    clock.advance(200);
    clock.input(150); // doručené neskoro
    expect(seen).toEqual([0, 3]);
  });
});
