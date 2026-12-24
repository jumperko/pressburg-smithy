// Obrazovka kovania, tavenia, bane a lesa: kreslenie, ovládanie a prestávka. Pravidlá sú v game/session.ts, game/smelting.ts a game/gathering.ts.
import { StepClock } from '../game/clock';
import { random } from '../game/game';
import { GatheringSession, type GatheringKind } from '../game/gathering';
import { SmeltingSession } from '../game/smelting';
import { SmithingSession, type Feedback, type SoundName } from '../game/session';
import type { Product } from '../rules/balance';
import { noControls, type Controls } from '../rules/smithing';
import type { Worker } from '../rules/state';
import { text, type TextKey } from '../texts';
import { $, setText } from './dom';
import { Stage } from './stage';

const feedbackText: Record<Feedback, TextKey> = {
  perfect: 'HIT_PERFECT', good: 'HIT_GOOD', poor: 'HIT_POOR', cold: 'HIT_COLD', overworked: 'HIT_OVERWORKED',
};

const stage = new Stage($<HTMLCanvasElement>('stage'));
let playSound: (name: SoundName, volume?: number) => void = () => {};
let openScreen = () => {};
type Session = SmithingSession | GatheringSession | SmeltingSession;
let onFinished = () => {};
let session: Session | null = null;
let active = false;
let held = false;
let paused = false;
let pending: Partial<Controls> = {};

export function setupPlay(options: { play: typeof playSound; open: () => void }) {
  playSound = options.play;
  openScreen = options.open;
}

const clock = new StepClock((withInput, late) => {
  if (!session) return;
  session.step({ ...noControls(), aHeld: held, ...(withInput ? pending : null), late });
  if (session.phase === 'result') clock.stop();
});

export function startForging(product: Product, skill: number, helper: Worker | null, finished: (session: SmithingSession) => void) {
  const next = new SmithingSession(product, skill, random, playSound, helper && { name: helper.name, level: helper.level });
  start(next, () => finished(next));
}

export function startGathering(kind: GatheringKind, finished: (points: number) => void) {
  const next = new GatheringSession(kind, random, playSound);
  start(next, () => finished(next.part.points));
}

export function startSmelting(helper: Worker | null, finished: (score: number) => void) {
  const next = new SmeltingSession(playSound, helper);
  start(next, () => finished(next.part.score));
}

function start(next: Session, finished: () => void) {
  session = next;
  onFinished = finished;
  if (import.meta.env.DEV) Object.assign(window, { session });
  held = false;
  setPaused(false);
  active = true;
  openScreen();
  layout();
  clock.start(performance.now());
  requestAnimationFrame(frame);
}

function frame(now: number) {
  if (!active || !session) return;
  if (!paused) clock.advance(now);
  if (session.phase === 'result') {
    active = false;
    onFinished();
    return;
  }
  stage.draw(session, now);
  drawControls(session);
  requestAnimationFrame(frame);
}

function drawControls(current: Session) {
  const button = $<HTMLButtonElement>('action');
  if ('kind' in current && current.kind === 'smelt') {
    setText($('phase'), text('PLACE_FURNACE'));
    setText($('hint'), text('HINT_SMELT'));
    setText($('feedback'), '');
    $('move').hidden = true;
    setText(button, text('BUTTON_SMELT'));
    button.classList.remove('off');
    button.setAttribute('aria-disabled', 'false');
    return;
  }
  if ('kind' in current) {
    const mining = current.kind === 'mine';
    setText($('phase'), `${text(mining ? 'PLACE_MINE' : 'PLACE_FOREST')}: ${text('STRIKES_LEFT', current.part.strikesLeft)}`);
    setText($('hint'), text('HINT_GATHER'));
    setText($('feedback'), current.feedback ? text(current.feedback === 'poor' ? 'HIT_MISS' : feedbackText[current.feedback]) : '');
    $('feedback').dataset.kind = current.feedback ?? '';
    $('move').hidden = true;
    setText(button, text(mining ? 'BUTTON_MINE' : 'BUTTON_CHOP'));
    button.classList.remove('off');
    button.setAttribute('aria-disabled', 'false');
    return;
  }
  const { phase, forging, feedback } = current;
  const inFire = phase === 'forging' && forging.inFire;
  setText($('phase'), text(
    phase === 'quenching' ? 'PHASE_QUENCH' : phase === 'grinding' ? 'PHASE_GRIND' : inFire ? 'PHASE_FIRE' : 'PHASE_ANVIL',
  ));
  setText($('hint'), text(
    phase === 'quenching' ? 'HINT_QUENCH' : phase === 'grinding' ? 'HINT_GRIND' : inFire ? 'HINT_FIRE' : 'HINT_ANVIL',
  ));
  setText($('feedback'), feedback ? text(feedbackText[feedback]) : '');
  $('feedback').dataset.kind = feedback ?? '';

  const move = $<HTMLButtonElement>('move');
  move.hidden = phase !== 'forging';
  setText(move, text(inFire ? 'BUTTON_TO_ANVIL' : 'BUTTON_TO_FIRE'));
  move.classList.toggle('main', inFire);
  setText(button, text(
    phase === 'quenching' ? 'BUTTON_QUENCH' : phase === 'grinding' ? 'BUTTON_GRIND' : 'BUTTON_STRIKE',
  ));
  button.classList.toggle('off', inFire);
  button.setAttribute('aria-disabled', String(inFire));
}

/** Čas dotyku je v rovnakých hodinách ako performance.now(). */
function eventTime(event: Event) {
  const now = performance.now();
  return Math.abs(now - event.timeStamp) < 1000 ? Math.min(event.timeStamp, now) : now;
}

function send(event: Event, values: Partial<Controls>) {
  if (!active || paused) return;
  pending = values;
  clock.input(eventTime(event));
}

function pressAction(event: Event) {
  if (!active) return;
  if (paused) {
    // Kto pred prestávkou držal, pokračuje opätovným podržaním.
    if (held) resume();
    return;
  }
  held = true;
  send(event, { aPressed: true });
}

function releaseAction(event: Event) {
  if (paused || !held) return;
  held = false;
  send(event, {});
}

function setPaused(value: boolean) {
  paused = value;
  $('paused').hidden = !value;
  $('resume').hidden = held;
  $('hold-again').hidden = !held;
}

export function pause() {
  if (!active || paused || session?.phase === 'result') return;
  clock.stop();
  setPaused(true);
}

function resume() {
  if (!paused) return;
  setPaused(false);
  clock.start(performance.now());
}

// ---------- Vstup ----------

const action = $('action');
let actionPointer: number | null = null;
action.addEventListener('pointerdown', (event) => {
  if (actionPointer !== null || (event.pointerType === 'mouse' && event.button !== 0)) return;
  actionPointer = event.pointerId;
  action.setPointerCapture(event.pointerId);
  action.classList.add('down');
  pressAction(event);
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
  action.addEventListener(type, (event) => {
    if (event.pointerId !== actionPointer) return;
    actionPointer = null;
    action.classList.remove('down');
    releaseAction(event);
  });
}

$('move').addEventListener('pointerdown', (event) => {
  if (event.pointerType === 'mouse' && event.button !== 0) return;
  if (session?.phase === 'forging') send(event, { bPressed: true });
});

stage.canvas.addEventListener('pointerdown', (event) => {
  if (session?.phase === 'forging' && !session.forging.inFire) {
    send(event, { spot: stage.spotAt(session, event.clientX, event.clientY) });
  }
});

const arrows: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
};
const isAction = (event: KeyboardEvent) => event.code === 'Space' || event.code === 'Enter';

addEventListener('keydown', (event) => {
  if (!active || event.ctrlKey || event.metaKey || event.altKey) return;
  const arrow = arrows[event.code];
  if (!arrow && !isAction(event) && event.code !== 'KeyB' && event.code !== 'Escape') return;
  event.preventDefault();
  if (event.repeat) return;
  if (event.code === 'Escape') {
    pause();
  } else if (isAction(event)) {
    if (paused && !held) resume();
    else pressAction(event);
  } else if (session?.phase === 'forging') {
    send(event, arrow ? { dx: arrow[0], dy: arrow[1] } : { bPressed: true });
  }
});
addEventListener('keyup', (event) => {
  if (active && isAction(event)) {
    event.preventDefault();
    releaseAction(event);
  }
});

$('resume').addEventListener('click', resume);
document.addEventListener('visibilitychange', () => document.hidden && pause());
addEventListener('pagehide', pause);

function layout() {
  const box = $('picture').getBoundingClientRect();
  if (!active || !box.width || !box.height) return;
  stage.resize(box.width, box.height);
  if (session) stage.draw(session, performance.now());
}
new ResizeObserver(layout).observe($('picture'));
