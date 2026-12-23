// Pevný krok 60-krát za sekundu, nezávislý od frekvencie displeja.
export const STEP_MS = 1000 / 60;
/** Dlhšia medzera medzi snímkami (zaseknutie, uspatie) sa nedobieha. */
const MAX_GAP_MS = 250;
const MAX_LATE_STEPS = 6;

/** `late` je počet krokov, o ktoré je vstup starší než krok, v ktorom sa spracuje. */
export type StepFunction = (withInput: boolean, late: number) => void;

export class StepClock {
  private startMs = 0;
  private steps = 0;
  private lastMs = 0;
  private running = false;

  constructor(private readonly step: StepFunction) {}

  get isRunning() {
    return this.running;
  }

  start(nowMs: number) {
    this.startMs = nowMs;
    this.lastMs = nowMs;
    this.steps = 0;
    this.running = true;
  }

  stop() {
    this.running = false;
  }

  /** Dobehne kroky, ktoré sa mali stať do času nowMs. */
  advance(nowMs: number) {
    if (!this.running || nowMs <= this.lastMs) return;
    const gap = nowMs - this.lastMs;
    if (gap > MAX_GAP_MS) this.startMs += gap - STEP_MS;
    this.lastMs = nowMs;
    const due = this.dueSteps(nowMs);
    while (this.running && this.steps < due) {
      ++this.steps;
      this.step(false, 0);
    }
  }

  /** Vstup sa spracuje hneď v ďalšom kroku, takže odozva nečaká na snímku displeja. */
  input(eventMs: number) {
    if (!this.running) return;
    this.advance(eventMs);
    const late = Math.min(Math.max(this.steps - this.dueSteps(eventMs), 0), MAX_LATE_STEPS);
    ++this.steps;
    this.step(true, late);
  }

  private dueSteps(ms: number) {
    // Malá rezerva proti zaokrúhľovaniu času v prehliadačoch.
    return Math.floor((ms - this.startMs) / STEP_MS + 1e-6);
  }
}
