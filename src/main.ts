import './style.css';
import { StepClock } from './game/clock';
import { SmithingSession, type Feedback, type SoundName } from './game/session';
import { products, type Product } from './rules/balance';
import { noControls, type Controls, type Quality } from './rules/smithing';
import { languages, setLanguage, text, type Language, type TextKey } from './texts';
import { Audio, canVibrate } from './ui/audio';
import { loadPictures } from './ui/pictures';
import { loadSettings, saveSettings } from './ui/settings';
import { Stage } from './ui/stage';
import { watchUpdates } from './ui/updates';

// V etape W1 ešte nie je postup hráča, kuje sa s prvou úrovňou zručnosti.
const SKILL_LEVEL = 1;

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

const settings = loadSettings();
const audio = new Audio(settings);
const stage = new Stage($<HTMLCanvasElement>('stage'));

const productText: Record<Product['id'], TextKey> = { horseshoe: 'PRODUCT_HORSESHOE', sword: 'PRODUCT_SWORD' };
const feedbackText: Record<Feedback, TextKey> = {
  perfect: 'HIT_PERFECT', good: 'HIT_GOOD', poor: 'HIT_POOR', cold: 'HIT_COLD', overworked: 'HIT_OVERWORKED',
};
const qualityText: Record<Quality, TextKey> = {
  poor: 'QUALITY_POOR', common: 'QUALITY_COMMON', fine: 'QUALITY_FINE', masterwork: 'QUALITY_MASTERWORK',
};

type Screen = 'loading' | 'menu' | 'play' | 'result';
let screen: Screen = 'loading';
let session: SmithingSession | null = null;
let held = false;
let paused = false;
let pending: Partial<Controls> = {};
let applyUpdate: (() => void) | null = null;

function show(next: Screen) {
  screen = next;
  for (const name of ['loading', 'menu', 'play', 'result']) $(name).hidden = name !== next;
  // Nová verzia sa ponúka iba mimo kovania.
  $('update').hidden = !applyUpdate || next !== 'menu';
}

function setText(element: HTMLElement, value: string) {
  if (element.textContent !== value) element.textContent = value;
}

function translate() {
  setLanguage(settings.language);
  for (const element of document.querySelectorAll<HTMLElement>('[data-text]')) {
    setText(element, text(element.dataset.text as TextKey));
  }
  for (const element of document.querySelectorAll<HTMLElement>('[data-label]')) {
    element.setAttribute('aria-label', text(element.dataset.label as TextKey));
  }
  const state = (on: boolean) => text(on ? 'ON' : 'OFF');
  setText($('sound'), `${text('SOUND')}: ${state(settings.sound)}`);
  setText($('vibration'), `${text('VIBRATION')}: ${state(settings.vibration)}`);
  $('sound').setAttribute('aria-pressed', String(settings.sound));
  $('vibration').setAttribute('aria-pressed', String(settings.vibration));
  setText($('language'), languages[settings.language].LANGUAGE_NAME);
}

// ---------- Kovanie ----------

const clock = new StepClock((withInput, late) => {
  if (!session) return;
  session.step({ ...noControls(), aHeld: held, ...(withInput ? pending : null), late });
  if (session.phase === 'result') clock.stop();
});

function startForging(product: Product) {
  const random = (limit: number) => Math.floor(Math.random() * limit);
  session = new SmithingSession(product, SKILL_LEVEL, random, (name: SoundName, volume) => audio.play(name, volume));
  if (import.meta.env.DEV) Object.assign(window, { session });
  held = false;
  setPaused(false);
  show('play');
  layout();
  // Tlačidlo Späť na Androide kovanie iba pozastaví.
  if (history.state !== 'play') history.pushState('play', '');
  clock.start(performance.now());
  requestAnimationFrame(frame);
}

function frame(now: number) {
  if (screen !== 'play' || !session) return;
  if (!paused) clock.advance(now);
  if (session.phase === 'result') {
    showResult(session);
    return;
  }
  stage.draw(session, now);
  drawControls(session);
  requestAnimationFrame(frame);
}

function drawControls(current: SmithingSession) {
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
  const action = $<HTMLButtonElement>('action');
  setText(action, text(
    phase === 'quenching' ? 'BUTTON_QUENCH' : phase === 'grinding' ? 'BUTTON_GRIND' : 'BUTTON_STRIKE',
  ));
  action.classList.toggle('off', inFire);
  action.setAttribute('aria-disabled', String(inFire));
}

/** Čas dotyku je v rovnakých hodinách ako performance.now(). */
function eventTime(event: Event) {
  const now = performance.now();
  return Math.abs(now - event.timeStamp) < 1000 ? Math.min(event.timeStamp, now) : now;
}

function send(event: Event, values: Partial<Controls>) {
  if (screen !== 'play' || paused) return;
  pending = values;
  clock.input(eventTime(event));
}

function pressAction(event: Event) {
  if (screen !== 'play') return;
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

function pause() {
  if (screen !== 'play' || paused || session?.phase === 'result') return;
  clock.stop();
  setPaused(true);
}

function resume() {
  if (!paused) return;
  setPaused(false);
  clock.start(performance.now());
}

function showResult(finished: SmithingSession) {
  const { quality, total, forging, quenching, grinding, product } = finished;
  setText($('result-product'), text(productText[product.id]));
  $('result-piece').dataset.product = product.id;
  setText($('result-quality'), text(qualityText[quality]));
  $('result-quality').dataset.quality = quality;
  setText($('result-total'), text('RESULT_TOTAL', total));
  setText($('score-forging'), String(forging.score));
  setText($('score-quenching'), String(quenching.score));
  setText($('score-grinding'), String(grinding.score));
  show('result');
  // Ťukanie z brúsenia nesmie výsledok hneď preskočiť.
  const done = $<HTMLButtonElement>('done');
  done.disabled = true;
  setTimeout(() => (done.disabled = false), 600);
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
  if (screen !== 'play' || event.ctrlKey || event.metaKey || event.altKey) return;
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
  if (screen === 'play' && isAction(event)) {
    event.preventDefault();
    releaseAction(event);
  }
});

$('resume').addEventListener('click', resume);
document.addEventListener('visibilitychange', () => document.hidden && pause());
addEventListener('pagehide', pause);
addEventListener('popstate', () => {
  if (screen !== 'play') return;
  pause();
  history.pushState('play', '');
});
document.addEventListener('contextmenu', (event) => event.preventDefault());

// ---------- Ponuka ----------

for (const product of products) {
  $(`forge-${product.id}`).addEventListener('click', () => {
    audio.play('select');
    startForging(product);
  });
}
$('done').addEventListener('click', () => {
  audio.play('select');
  show('menu');
});

function change(values: Partial<typeof settings>) {
  Object.assign(settings, values);
  saveSettings(settings);
  translate();
  audio.play('select');
}
$('sound').addEventListener('click', () => change({ sound: !settings.sound }));
$('vibration').addEventListener('click', () => {
  change({ vibration: !settings.vibration });
  if (settings.vibration) navigator.vibrate(30);
});
$('vibration').hidden = !canVibrate;
$('language').addEventListener('click', () => {
  const all = Object.keys(languages) as Language[];
  change({ language: all[(all.indexOf(settings.language) + 1) % all.length] });
});
$('update-now').addEventListener('click', () => applyUpdate?.());
$('retry').addEventListener('click', () => void load());

function layout() {
  const box = $('picture').getBoundingClientRect();
  if (screen !== 'play' || !box.width || !box.height) return;
  stage.resize(box.width, box.height);
  if (session) stage.draw(session, performance.now());
}
new ResizeObserver(layout).observe($('picture'));

async function load() {
  $('load-text').dataset.text = 'LOADING';
  $('retry').hidden = true;
  translate();
  show('loading');
  try {
    await Promise.all([
      loadPictures(),
      audio.load(),
      document.fonts.load('16px "Jersey 20"', 'aľščťžýáíéúäôňŕĺď'),
    ]);
    show('menu');
  } catch (error) {
    console.error(error);
    $('load-text').dataset.text = 'LOAD_FAILED';
    $('retry').hidden = false;
    translate();
  }
}

void load();
watchUpdates(
  (apply) => {
    applyUpdate = apply;
    if (screen === 'menu') show('menu');
  },
  () => {
    $('offline').hidden = false;
    setTimeout(() => ($('offline').hidden = true), 5000);
  },
);
