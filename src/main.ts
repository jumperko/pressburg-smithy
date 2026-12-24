import './style.css';
import { Game, keepStorage, random, testMode } from './game/game';
import type { SmithingSession } from './game/session';
import { balance, goods, products, type Good, type Product } from './rules/balance';
import type { Quality } from './rules/smithing';
import {
  acceptOrder, addTestGoods, buyGood, canForge, deliverOrder, finishForging, matchingStock, newGame, price, sellGood,
  sellPiece, skillLevel, sleep, unlocked, type ForgeCheck, type GameState,
} from './rules/state';
import { languages, setLanguage, text, type Language, type TextKey } from './texts';
import { Audio, canVibrate } from './ui/audio';
import { readBackup, saveBackup } from './ui/backup';
import { $, amount, el, icon, piece, setText } from './ui/dom';
import { pause, setupForging, startForging } from './ui/forging';
import { loadPictures, pictures } from './ui/pictures';
import { PICTURE, places, type PlaceName, type Spot } from './ui/places';
import { loadSettings, saveSettings } from './ui/settings';
import { setupTouch } from './ui/touch';
import { watchUpdates } from './ui/updates';

const settings = loadSettings();
const audio = new Audio(settings);
const game = new Game(() => notice('save-failed'));

const productText: Record<Product['id'], TextKey> = { horseshoe: 'PRODUCT_HORSESHOE', sword: 'PRODUCT_SWORD' };
const goodText: Record<Good, TextKey> = { iron: 'GOOD_IRON', wood: 'GOOD_WOOD' };
const qualities: Quality[] = ['poor', 'common', 'fine', 'masterwork'];
const qualityText: TextKey[] = ['QUALITY_POOR', 'QUALITY_COMMON', 'QUALITY_FINE', 'QUALITY_MASTERWORK'];
const forgeProblem: Record<Exclude<ForgeCheck, 'ok' | 'locked'>, TextKey> = {
  no_energy: 'NO_ENERGY', no_iron: 'NO_IRON', no_wood: 'NO_WOOD',
};
const productName = (index: number) => text(productText[products[index].id]);

// ---------- Prechody ----------

const screens = ['loading', 'title', 'place', 'sheet', 'play', 'result'] as const;
type Screen = (typeof screens)[number];
let screen: Screen = 'loading';
let applyUpdate: (() => void) | null = null;
/** Čo spraví tlačidlo Späť v telefóne na tejto obrazovke. */
let goBack: (() => void) | null = null;

function show(next: Screen, back: (() => void) | null) {
  screen = next;
  goBack = back;
  for (const name of screens) $(name).hidden = name !== next;
  // Nová verzia sa ponúka iba v hlavnej ponuke.
  $('update').hidden = !applyUpdate || next !== 'title';
  if (back && history.state !== 'inside') history.pushState('inside', '');
}

addEventListener('popstate', () => {
  goBack?.();
  if (goBack) history.pushState('inside', '');
});
setupTouch($('list'));
document.addEventListener('contextmenu', (event) => event.preventDefault());

const noticeTimers = new Map<string, number>();
function notice(id: string) {
  $(id).hidden = false;
  clearTimeout(noticeTimers.get(id));
  noticeTimers.set(id, window.setTimeout(() => ($(id).hidden = true), 5000));
}

function showStatus(extended = false) {
  const { state } = game;
  for (const bar of document.querySelectorAll('.status')) {
    bar.replaceChildren(
      amount('day', state.day),
      amount('energy', state.energy),
      amount('money', state.money),
      ...(extended
        ? [
            amount('iron', state.goods.iron), amount('wood', state.goods.wood),
            amount('skill', skillLevel(state)), amount('reputation', state.reputation),
          ]
        : []),
    );
  }
}

// ---------- Hlavná ponuka ----------

function showTitle() {
  $('continue').hidden = !game.saved;
  $('new-game').classList.toggle('main', !game.saved);
  $('test-note').hidden = !testMode;
  show('title', null);
}

function startNewGame() {
  game.replace(newGame(random));
  keepStorage();
  showPlace('map');
}

$('continue').addEventListener('click', () => {
  audio.play('select');
  keepStorage();
  showPlace('map');
});
$('new-game').addEventListener('click', () => {
  audio.play('select');
  if (!game.saved) startNewGame();
  else ask('ERASE_QUESTION', text('ERASE_DETAIL', game.state.day), 'ERASE_YES', startNewGame, showTitle);
});
$('backup').addEventListener('click', () => {
  audio.play('select');
  showBackup();
});

// ---------- Miesta na obrázkoch ----------

function showPlace(name: PlaceName, message = text('HINT_PLACE')) {
  const place = places[name];
  const back = () => (name === 'map' ? showTitle() : showPlace('map'));
  const view = $('view');
  view.style.backgroundImage = `url("${pictures[place.picture].src}")`;
  view.replaceChildren(...place.spots.map((spot) => spotButton(name, spot)));
  setText($('place-name'), text(place.title));
  setText($('place-message'), message);
  setText($('place-back'), text(place.back));
  $('place-back').onclick = () => {
    audio.play('select');
    back();
  };
  $('test-tools').hidden = !testMode;
  showStatus();
  show('place', back);
  fitScene();
}

function spotButton(place: PlaceName, spot: Spot) {
  const closed = spot.target === 'closed';
  const waiting = spot.target === 'orders' ? game.state.orders.filter((order) => order.status !== 'empty').length : 0;
  const label = text(spot.label);
  const sign = el('span', 'sign', closed && icon('lock'), waiting ? `${label} (${waiting})` : label);
  const button = el('button', closed ? 'spot closed' : 'spot', sign);
  const [left, top, right, bottom] = spot.area;
  button.style.left = `${(left / PICTURE.width) * 100}%`;
  button.style.top = `${(top / PICTURE.height) * 100}%`;
  button.style.width = `${((right - left) / PICTURE.width) * 100}%`;
  button.style.height = `${((bottom - top) / PICTURE.height) * 100}%`;
  button.addEventListener('click', () => {
    audio.play(closed ? 'hit_poor' : 'select');
    if (spot.target === 'closed') setText($('place-message'), text('CLOSED_YET', label));
    else if (spot.target === 'forge') showForge();
    else if (spot.target === 'orders') showOrders();
    else if (spot.target === 'market') showMarket();
    else if (spot.target === 'sleep') askSleep(place);
    else showPlace(spot.target);
  });
  return button;
}

/** Celý obrázok, čo najväčší, bez skreslenia. */
function fitScene() {
  const box = $('scene').getBoundingClientRect();
  const scale = Math.min(box.width / PICTURE.width, box.height / PICTURE.height);
  $('view').style.width = `${Math.floor(PICTURE.width * scale)}px`;
  $('view').style.height = `${Math.floor(PICTURE.height * scale)}px`;
}
new ResizeObserver(fitScene).observe($('scene'));

$('test-goods').addEventListener('click', () => {
  addTestGoods(game.state);
  game.save();
  showStatus();
});
$('test-day').addEventListener('click', () => goSleep('map'));

// ---------- Zoznamy ----------

interface SheetButton {
  label: string;
  main?: boolean;
  action: () => void;
}

function showSheet(title: string, rows: Node[], buttons: SheetButton[], back: () => void, message = '') {
  const list = $('list');
  const same = screen === 'sheet' && $('sheet-title').textContent === title;
  const scroll = same ? list.scrollTop : 0;
  const focused = same ? (document.activeElement as HTMLElement | null)?.dataset.key : undefined;
  setText($('sheet-title'), title);
  setText($('sheet-message'), message);
  list.replaceChildren(...rows);
  $('sheet-buttons').replaceChildren(
    ...buttons.map(({ label, main, action }) => {
      const button = el('button', main ? 'main' : '', label);
      button.addEventListener('click', () => {
        audio.play('select');
        action();
      });
      return button;
    }),
  );
  showStatus(true);
  show('sheet', back);
  list.scrollTop = scroll;
  if (focused) list.querySelector<HTMLElement>(`[data-key="${focused}"]`)?.focus({ preventScroll: true });
}

const backButton = (action: () => void): SheetButton => ({ label: text('BACK'), action });

function ask(title: TextKey, detail: string, yes: TextKey, action: () => void, back: () => void) {
  showSheet(text(title), [el('p', 'detail', detail)], [
    { label: text('NO'), main: true, action: back },
    { label: text(yes), action },
  ], back);
}

const toWorkshop = () => showPlace('workshop');

// ---------- Kovanie ----------

function showForge(message = '') {
  const { state } = game;
  const rows = products.map((product, index) => {
    const open = unlocked(state, index);
    const costs = open
      ? el('span', 'costs', amount('energy', product.energy), amount('iron', product.iron), amount('wood', product.wood))
      : el('span', 'costs', icon('lock'), text('NEEDS_SKILL', product.skillLevel));
    const button = el('button', open ? 'product' : 'product closed', piece(product.id), el('span', 'info', productName(index), costs));
    button.id = `forge-${product.id}`;
    button.addEventListener('click', () => {
      const check = canForge(state, index);
      audio.play(check === 'ok' ? 'select' : 'hit_poor');
      if (check === 'ok') startForging(product, skillLevel(state));
      else showForge(check === 'locked' ? text('NEEDS_SKILL', product.skillLevel) : text(forgeProblem[check]));
    });
    return button;
  });
  showSheet(text('CHOOSE_PRODUCT'), rows, [backButton(toWorkshop)], toWorkshop, message);
}

function showResult(finished: SmithingSession) {
  const { state } = game;
  const { quality, total, forging, quenching, grinding, product } = finished;
  const oldLevel = skillLevel(state);
  const points = finishForging(state, products.indexOf(product), qualities.indexOf(quality));
  // Kus je hotový a uložený ešte skôr, než hráč výsledok potvrdí.
  game.save();
  const level = skillLevel(state);

  setText($('result-product'), text(productText[product.id]));
  $('result-piece').dataset.product = product.id;
  setText($('result-quality'), text(qualityText[qualities.indexOf(quality)]));
  $('result-quality').dataset.quality = quality;
  setText($('result-total'), text('RESULT_TOTAL', total));
  setText($('score-forging'), String(forging.score));
  setText($('score-quenching'), String(quenching.score));
  setText($('score-grinding'), String(grinding.score));
  const news = [text('SKILL_GAINED', points)];
  if (level !== oldLevel) {
    news.push(text('NEW_SKILL', level));
    products.forEach((value, index) => value.skillLevel === level && news.push(text('NEW_PRODUCT', productName(index))));
  }
  $('result-news').replaceChildren(...news.map((line) => el('p', '', line)));
  show('result', () => showForge());
  // Ťukanie z brúsenia nesmie výsledok hneď preskočiť.
  const done = $<HTMLButtonElement>('done');
  done.disabled = true;
  setTimeout(() => (done.disabled = false), 600);
}

setupForging({
  play: (name, volume) => audio.play(name, volume),
  // Späť v telefóne kovanie iba pozastaví.
  open: () => show('play', pause),
  finished: showResult,
});
$('done').addEventListener('click', () => {
  audio.play('select');
  showForge();
});

// ---------- Trh ----------

function trade(done: boolean, message: string, shown: Set<string>) {
  if (done) {
    audio.play('hit_good', 0.5);
    game.save();
  } else {
    audio.play('hit_poor');
  }
  showMarket(message, shown);
}

/** Vypredané riadky zostanú do odchodu, aby rýchle ťukanie nepredalo tovar pod nimi. */
function showMarket(message = '', shown = new Set<string>()) {
  const { state } = game;
  const row = (key: string, name: Node | string, have: number, verb: TextKey, cost: number, enabled: boolean, action: () => void) => {
    const button = el('button', '', text(verb), amount('money', cost));
    button.dataset.key = key;
    button.disabled = !enabled;
    button.addEventListener('click', action);
    return el('div', 'row', el('span', 'info', name, el('small', '', text('MARKET_HAVE', have))), button);
  };

  const demand = products.map((product, index) => {
    const value = state.demand[index];
    return el('span', 'demand', `${text(productText[product.id])} ${value > 0 ? '+' : ''}${value} %`);
  });
  const names = Object.keys(goods) as Good[];
  const buying = names.map((good) =>
    row(`buy-${good}`, text(goodText[good]), state.goods[good], 'MARKET_BUY', goods[good].buy, true, () => {
      const poor = state.money < goods[good].buy;
      const done = buyGood(state, good);
      trade(done, done ? text('BOUGHT', text(goodText[good])) : text(poor ? 'NO_MONEY' : 'STORE_FULL'), shown);
    }),
  );
  const selling = names.map((good) =>
    row(`sell-${good}`, text(goodText[good]), state.goods[good], 'MARKET_SELL', goods[good].sell, state.goods[good] > 0, () =>
      trade(sellGood(state, good), text('SOLD', goods[good].sell), shown),
    ),
  );
  const pieces: Node[] = [];
  products.forEach((product, index) =>
    state.stock[index].forEach((count, quality) => {
      const key = `${product.id}-${quality}`;
      if (count) shown.add(key);
      if (!shown.has(key)) return;
      const cost = price(state, index, quality);
      const name = el('span', '', `${productName(index)} · ${text(qualityText[quality])}`);
      pieces.push(
        row(key, name, count, 'MARKET_SELL', cost, count > 0, () => trade(sellPiece(state, index, quality), text('SOLD', cost), shown)),
      );
    }),
  );
  const back = () => showPlace('town');
  showSheet(text('PLACE_MARKET'), [
    el('h3', '', text('MARKET_DEMAND')), el('div', 'demands', ...demand),
    el('h3', '', text('MARKET_SELL')),
    ...(pieces.length ? pieces : [el('p', 'detail', text('NOTHING_FORGED'))]),
    ...selling,
    el('h3', '', text('MARKET_BUY')), ...buying,
  ], [backButton(back)], back, message);
}

// ---------- Zákazky ----------

function showOrders(message = '') {
  const { state } = game;
  const cards: Node[] = [];
  state.orders.forEach((order, index) => {
    if (order.status === 'empty') return;
    const offered = order.status === 'offered';
    const ready = matchingStock(state, order);
    const left = order.lastDay - state.day;
    const button = el('button', offered || ready >= order.count ? 'main' : '', text(offered ? 'ACCEPT' : 'DELIVER'));
    button.dataset.key = `order-${index}`;
    button.addEventListener('click', () => {
      if (acceptOrder(state, index)) {
        audio.play('select');
        game.save();
        showOrders(text('ORDER_TAKEN'));
      } else if (deliverOrder(state, index)) {
        audio.play('finish');
        game.save();
        showOrders(text('ORDER_DONE', order.reward));
      } else {
        audio.play('hit_poor');
        showOrders(text('ORDER_NOT_READY'));
      }
    });
    cards.push(
      el('div', 'order',
        el('small', '', text(offered ? 'ORDER_OFFER' : 'ORDER_ACCEPTED')),
        el('strong', '', `${order.count} × ${productName(order.product)}`),
        el('span', '', text('ORDER_QUALITY', text(qualityText[order.minQuality]))),
        el('span', '', offered ? text('ORDER_DAYS', order.days) : left ? text('ORDER_LEFT', left) : text('ORDER_LAST_DAY')),
        el('span', '', text('ORDER_READY', Math.min(ready, order.count), order.count)),
        amount('money', order.reward),
        button,
      ),
    );
  });
  showSheet(text('PLACE_BOARD'), cards.length ? cards : [el('p', 'detail', text('NO_ORDERS'))], [backButton(toWorkshop)], toWorkshop, message);
}

// ---------- Spánok ----------

function askSleep(place: PlaceName) {
  if (!game.state.energy) goSleep(place);
  else ask('SLEEP_QUESTION', text('SLEEP_DETAIL', game.state.energy), 'SLEEP_YES', () => goSleep(place), () => showPlace(place));
}

function goSleep(place: PlaceName) {
  const report = sleep(game.state, random);
  game.save();
  const lines = [text('MORNING_RESTED')];
  if (report.newWeek) lines.push(text('MORNING_WEEK'));
  if (report.newOffer) lines.push(text('MORNING_OFFER'));
  if (report.offerExpired) lines.push(text('MORNING_EXPIRED'));
  if (report.orderFailed) lines.push(text('MORNING_FAILED', balance.reputationFailed));
  const next = () => showPlace(place);
  showSheet(text('DAY', game.state.day), lines.map((line) => el('p', 'detail', line)), [{ label: text('CONTINUE'), main: true, action: next }], next);
}

// ---------- Záloha ----------

const backupProblem = { foreign: 'BACKUP_FOREIGN', damaged: 'BACKUP_DAMAGED', newer: 'BACKUP_NEWER' } satisfies Record<string, TextKey>;

function showBackup(message = '') {
  const save = el('button', '', text('BACKUP_SAVE'));
  save.disabled = !game.saved;
  save.addEventListener('click', async () => {
    if (await saveBackup(game.state)) setText($('sheet-message'), text('BACKUP_SAVED'));
  });
  const file = el('input');
  file.type = 'file';
  file.accept = '.txt,text/plain';
  file.hidden = true;
  file.addEventListener('change', async () => {
    if (!file.files?.[0]) return;
    const result = await readBackup(file.files[0]);
    if (!result.ok) {
      audio.play('hit_poor');
      showBackup(text(backupProblem[result.reason]));
    } else if (game.saved) {
      ask('RESTORE_QUESTION', text('RESTORE_DETAIL', result.state.day, game.state.day), 'RESTORE_YES', () => restore(result.state), showBackup);
    } else {
      restore(result.state);
    }
  });
  const load = el('button', '', text('BACKUP_LOAD'));
  load.addEventListener('click', () => file.click());
  showSheet(text('BACKUP_TITLE'), [el('p', 'detail', text('BACKUP_ABOUT')), save, load, file], [backButton(showTitle)], showTitle, message);
}

function restore(state: GameState) {
  game.replace(state);
  keepStorage();
  showPlace('map', text('RESTORED'));
}

// ---------- Nastavenia ----------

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

// ---------- Štart ----------

async function load() {
  $('load-text').dataset.text = 'LOADING';
  $('retry').hidden = true;
  translate();
  show('loading', null);
  try {
    await Promise.all([
      loadPictures(),
      audio.load(),
      document.fonts.load('16px "Jersey 20"', 'aľščťžýáíéúäôňŕĺď'),
    ]);
    showTitle();
  } catch (error) {
    console.error(error);
    $('load-text').dataset.text = 'LOAD_FAILED';
    $('retry').hidden = false;
    translate();
  }
}

if (import.meta.env.DEV) Object.assign(window, { game });
void load();
watchUpdates(
  (apply) => {
    applyUpdate = apply;
    if (screen === 'title') showTitle();
  },
  () => notice('offline'),
);
