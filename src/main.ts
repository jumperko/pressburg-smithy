import './style.css';
import { Game, keepStorage, random, testMode } from './game/game';
import type { GatheringKind } from './game/gathering';
import type { SmithingSession } from './game/session';
import { news } from './news';
import {
  animals, areas, balance, buildings, castleWants, goods, meatOf, metals, nails, oreOf, products, taskArea, tasks, upgrades,
  practices, type Area, type Practice,
  type AnimalKind, type Building, type Good, type Product, type Stall, type Task, type Upgrade,
} from './rules/balance';
import {
  furnaceSize, canSmelt, craftOf, finishSmelting, smeltMinutes, duration, fits, jobMinutes, isOpen, openHours, waitUntil, weekday, payTax, taxSoFar, buyPrice, buyersLeft, customersLeft, customersToday, plainMeal, sellPrice, supplyLeft,
  DECORATED, GRADES, STEEL, VARIANTS, acceptOffer, canDoJob, canMakeSteel, finishJob, jobProduct, makeSteel, materials, orderPlacesLeft, qualityIn, variantIn, variantPercent, addTestGoods, animalAge, bucketSize, clearDead, daysToLive, isDead, forgedInDay, levelIn, lifeOf, soldInDay, wageFor, yardMinutes, needsWater, waterPlot, build, buyAnimal, buyGood, buyUpgrade, canForge, canUpgrade, cutInDay,
  dailyWages, daysToNewWeek, deliverOrder, dismiss, drawWater, finishCutting, finishForging, finishMining, forgeMinutes, freeWorkerPlace,
  glut, harvest, helperOf, hire, isAdult, knows, matchingStock, minedInDay, newGame, payDebt, plant, price,
  acceptCastle, buyShop, canBuyShop, canTakeExam, castleOrder, castlePay, castleProduct, deliverCastle, finishExam, guildMinutes, guildProduct, ownsShop, shopMinutes,
  canBuild, collect, collectMinutes, nextBuilding, acceptVisit, canRepairVisit, deliverVisit, fameLevel, finishVisitRepair, refuseVisit, rewardBonus, visitJob, visitReady,
  bestQuality, gatherMinutes, piecesToBetter, practiceBonus, practiceLevel, qualityFor, drinks, meals, paceAfter, plainDrink, productOf, qualities, sellGood, sellPiece, setTask,
  skillLevel, slaughter, sleep, slotsOf, unlocked, vegetablesLeft, workerScore,
  type Animal, type Candidate, type Craft, type DayReport, type ForgeCheck, type Order, type GameState, type GuildCheck, type SmeltCheck, type Drink, type Supper, type UpgradeCheck, type Visit, type Worker, type WorkReport,
} from './rules/state';
import { qualityOf, type Quality } from './rules/smithing';
import { languages, setLanguage, text, type Language, type TextKey } from './texts';
import { Audio, canVibrate } from './ui/audio';
import { greeting } from './greetings';
import { readBackup, saveBackup } from './ui/backup';
import { $, amount, el, icon, piece, setText, type IconName } from './ui/dom';
import { stopLife, type Light } from './ui/life';
import { PLACE, loadPictures, pictures } from './ui/pictures';
import { places, spotMinutes, spotLabel, clientLook, endView, titleView, workerNames, type PlaceName, type Spot, type Target } from './ui/places';
import { pause, setupPlay, startForging, startGathering, startSmelting } from './ui/play';
import { Scene } from './ui/scene';
import { loadSettings, saveSettings } from './ui/settings';
import { setFrame } from './ui/sheets';
import { setupTouch } from './ui/touch';
import { watchUpdates } from './ui/updates';

const settings = loadSettings();
const audio = new Audio(settings);
const game = new Game(() => notice('save-failed'));

const productText: Record<Product['id'], TextKey> = { horseshoe: 'PRODUCT_HORSESHOE', sword: 'PRODUCT_SWORD', nails: 'PRODUCT_NAILS', knife: 'PRODUCT_KNIFE', axe: 'PRODUCT_AXE', falchion: 'PRODUCT_FALCHION', longsword: 'PRODUCT_LONGSWORD', halberd: 'PRODUCT_HALBERD' };
const craftText: Record<Craft, TextKey> = { ...productText, smelting: 'CRAFT_SMELTING' };
const goodText: Record<Good, TextKey> = {
  milk: 'GOOD_MILK', eggs: 'GOOD_EGGS', iron: 'GOOD_IRON', steel: 'GOOD_STEEL', wood: 'GOOD_WOOD', food: 'GOOD_FOOD', water: 'GOOD_WATER', copper: 'GOOD_COPPER', meat: 'GOOD_MEAT',
  nails: 'GOOD_NAILS', seeds: 'GOOD_SEEDS', ironOre: 'GOOD_IRON_ORE', copperOre: 'GOOD_COPPER_ORE', goose: 'GOOD_GOOSE', beer: 'GOOD_BEER', wine: 'GOOD_WINE',
};
const animalText: Record<AnimalKind, [young: TextKey, adult: TextKey]> = {
  chicken: ['CHICK', 'HEN'], pig: ['PIGLET', 'PIG'], cow: ['CALF', 'COW'],
};
const qualityText: TextKey[] = ['QUALITY_C', 'QUALITY_B', 'QUALITY_A', 'QUALITY_AP', 'QUALITY_S'];
const forgeProblem: Record<Exclude<ForgeCheck, 'ok' | 'locked'>, TextKey> = {
  no_time: 'NO_TIME', no_iron: 'NO_IRON', no_steel: 'NO_STEEL', no_copper: 'NO_COPPER', no_wood: 'NO_WOOD',
};
const productName = (index: number) => text(productText[products[index].id]);
/** Prevedenie kusa pre hráča, železný bez zdobenia nemá nič navyše. */
const variantNames = (variant: number) => [
  ...(variant & STEEL ? [text('VARIANT_STEEL')] : []), ...(variant & DECORATED ? [text('VARIANT_DECORATED')] : []),
];
const gradeName = (grade: number) => [text(qualityText[qualityIn(grade)]), ...variantNames(variantIn(grade))].join(', ');

/** Farba stupňa, S sa jemne prelieva. */
const gradeClass = (quality: number) => `grade-${qualityText[quality].slice('QUALITY_'.length).toLowerCase()}`;
/** Odznak so stupňom: C, B, A, A+ alebo S. */
const badge = (quality: number) => el('b', `badge ${gradeClass(quality)}`, el('span', '', qualities[quality]));
/** Miesto pre odznak v texte, doplní ho až withBadges. */
const badgeMark = (quality: number) => `\uE000${quality}`;
const withBadges = (line: string) => line.split(/\uE000(\d)/).map((part, index) => (index % 2 ? badge(Number(part)) : part));
const detail = (message: string) => el('p', 'detail', ...withBadges(message));
/** Dôležité časti sú v texte medzi hviezdičkami. */
const marked = (line: string) => line.split('*').flatMap((part, index) => (index % 2 ? [el('strong', '', ...withBadges(part))] : withBadges(part)));
/** bad je strata, warn treba riešiť dnes, good je zisk. */
type Tone = 'bad' | 'warn' | 'good' | '';
/** Riadok správy s ikonou toho, o čo ide. Ikona iba opakuje text, čítačka ju preto vynechá. */
function line(image: IconName | HTMLElement, tone: Tone, message: string) {
  const picture = typeof image === 'string' ? icon(image) : image;
  picture.setAttribute('aria-hidden', 'true');
  return el('p', `line ${tone}`, picture, el('span', '', ...marked(message)));
}
/** Názov výrobku s odznakom. */
const pieceTitle = (product: number, grade: number) => el('span', 'title', productName(product), badge(qualityIn(grade)));
function showQuality(name: string, quality: Quality) {
  const index = qualities.indexOf(quality);
  $('result-product').replaceChildren(name, badge(index));
  $('result-quality').replaceChildren(el('span', gradeClass(index), text(qualityText[index])));
}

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
  if (next !== 'title' && next !== 'place') stopLife();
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

/** 9:05 */
const clock = (minutes: number) => `${Math.trunc(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
/** 25 min, 2 h, 1:35 h */
const span = (minutes: number) => (minutes < 60 ? `${minutes}\u00a0min` : `${minutes % 60 ? clock(minutes) : minutes / 60}\u00a0h`);
/** Koľko času práca vezme. */
const took = (minutes: number) => amount('time', span(minutes));
/** Čo treba na nákup alebo prácu, červené keď to hráč nemá. */
function need(name: 'money' | Good, value: number) {
  const item = amount(name, value);
  item.classList.toggle('short', (name === 'money' ? game.state.money : game.state.goods[name]) < value);
  return item;
}
const needTime = (minutes: number) => {
  const item = took(minutes);
  item.classList.toggle('short', !fits(game.state, minutes));
  return item;
};
/** Deň v hre: „So · 3. týždeň“, v správach „Sobota, 3. týždeň“. */
const dayIn = (names: 'WEEK_SHORT' | 'WEEK_NAMES', day: number) => text(names).split(' ')[(day - 1) % balance.daysPerWeek];
const weekOf = (day: number) => text('WEEK_NUMBER', Math.ceil(day / balance.daysPerWeek));
const shortDay = (day: number) => `${dayIn('WEEK_SHORT', day)} · ${weekOf(day)}`;
const longDay = (day: number) => `${dayIn('WEEK_NAMES', day)}, ${weekOf(day)}`;

/** Deň, hodiny a peniaze vždy, k nim to, čo treba na danej obrazovke. */
/** Všetky suroviny na mape, v jednom riadku je osem. */
const allGoods: Good[] = ['iron', 'steel', 'copper', 'ironOre', 'copperOre', 'wood', 'nails', 'seeds', 'food', 'eggs', 'meat', 'goose', 'water', 'milk', 'beer', 'wine'];

const fameText: TextKey[] = ['FAME_1', 'FAME_2', 'FAME_3', 'FAME_4', 'FAME_5'];
/** Stupeň povesti a pás do ďalšieho. */
function fameBar() {
  const { reputation } = game.state;
  const level = fameLevel(game.state);
  const from = balance.fameFrom[level];
  const next = balance.fameFrom[level + 1];
  const bar = el('span', 'progress', el('i'));
  (bar.firstChild as HTMLElement).style.width = next ? percent(Math.max(reputation - from, 0), next - from) : '100%';
  return el('span', 'fame', icon('reputation'), el('span', '', text(fameText[level])), bar, el('span', '', next ? `${reputation}/${next}` : String(reputation)));
}

function showStatus(more: IconName[] = [], everything = false, fame = false) {
  const { state } = game;
  const values: Partial<Record<IconName, number | string>> = {
    ...state.goods, day: shortDay(state.day), time: clock(state.time), money: state.money, skill: skillLevel(state), reputation: state.reputation,
  };
  for (const bar of document.querySelectorAll('.status')) {
    const list = (names: IconName[]) => names.map((name) => amount(name, values[name] ?? 0));
    bar.replaceChildren(...list(['day', 'time', 'money']), el('span', 'more', 'i'), more.length ? el('span', 'extra', ...list(more)) : '',
      everything ? el('span', 'stock', ...allGoods.map((good) => { const item = amount(good, state.goods[good]); item.classList.toggle('none', !state.goods[good]); return item; })) : '', fame ? fameBar() : '');
    // Nadčas
    bar.children[1].classList.toggle('late', state.time > balance.dayEnd);
    bar.setAttribute('aria-description', text('OVERVIEW'));
  }
}

for (const bar of document.querySelectorAll('.status')) {
  bar.addEventListener('click', () => {
    audio.play('select');
    if (screen === 'place') {
      const message = $('place-message').textContent ?? '';
      showOverview(() => showPlace(currentPlace, message));
    } else if ($('sheet-title').textContent !== text('OVERVIEW')) {
      showOverview(reopenSheet);
    }
  });
}

// ---------- Hlavná ponuka ----------

const cover = new Scene($('cover'));

function showTitle() {
  $('continue').hidden = !game.saved;
  $('new-game').classList.toggle('main', !game.saved);
  $('test-note').hidden = !testMode;
  const fresh = game.saved && settings.seenNews !== news[0].version;
  setText($('news'), text(fresh ? 'NEWS_NEW' : 'NEWS'));
  $('news').classList.toggle('main', fresh);
  show('title', null);
  cover.show(titleView);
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
  else ask(text('ERASE_QUESTION'), text('ERASE_DETAIL', longDay(game.state.day)), 'ERASE_YES', startNewGame, showTitle);
});
$('news').addEventListener('click', () => {
  audio.play('select');
  settings.seenNews = news[0].version;
  saveSettings(settings);
  showNews();
});
$('backup').addEventListener('click', () => {
  audio.play('select');
  showBackup();
});

function showNews() {
  const { language } = settings;
  const entries = news.map(({ version, date, title, changes }) =>
    el('article', 'news', el('h3', '', title[language]), el('small', '', text('NEWS_VERSION', version, date)),
      el('ul', '', ...changes[language].map((change) => el('li', '', change)))),
  );
  showSheet(text('NEWS'), entries, [backButton(showTitle)], showTitle);
}

// ---------- Miesta na obrázkoch ----------

const scene = new Scene($('scene'));
let currentPlace: PlaceName = 'map';

/** Kto má pomocníka bez úlohy, ten sa to v dielni dozvie. */
const placeHint = (name: PlaceName) =>
  text(name === 'workshop' && game.state.visit?.status === 'waiting' ? 'HINT_CLIENT'
    : (name === 'workshop' || name === 'map') && visitDue() ? 'HINT_VISIT_DUE'
    : name === 'workshop' && idleWorkers() ? 'WORKER_IDLE'
    : (name === 'town' || name === 'map') && game.state.tax ? 'HINT_TAX'
    : (name === 'town' || name === 'map') && castleDue() ? 'HINT_CASTLE_LAST'
    : name === 'map' && game.state.path.stage === 'offered' ? 'HINT_CASTLE'
    : (name === 'town' || name === 'map') && examToday() ? 'HINT_GUILD'
    : name === 'map' && game.state.visit?.status === 'waiting' ? 'HINT_CLIENT_MAP'
    : game.state.time >= balance.dayEnd ? 'HINT_LATE' : 'HINT_PLACE');
/** Prijatú úlohu treba odovzdať ešte dnes. */
const visitDue = () => game.state.visit?.status === 'accepted' && game.state.visit.lastDay === game.state.day;
const castleDue = () => game.state.path.stage === 'castle' && game.state.path.lastDay === game.state.day;
/** Dnes sa dá ísť na skúšku do cechu. */
const examToday = () => game.state.path.stage === 'guild' && !['not_sunday', 'tomorrow'].includes(canTakeExam(game.state));
const idleWorkers = () => game.state.workers.filter((worker) => worker?.task === 'rest').length;

function showPlace(name: PlaceName, message = placeHint(name)) {
  currentPlace = name;
  message = withProgress(message);
  const place = places[name];
  const back = () => (name === 'map' ? showTitle() : showPlace(place.parent ?? 'map'));
  setText($('place-name'), text(place.title));
  setText($('place-message'), message);
  $('place').dataset.place = name;
  // Mapa nemá spodný pás, dôležitá správa je na obrázku.
  setText($('map-note'), name === 'map' && message !== text('HINT_PLACE') ? message : '');
  $('map-note').hidden = !$('map-note').textContent;
  const goBack = () => {
    audio.play('select');
    back();
  };
  $('place-back').hidden = !place.back;
  if (place.back) setText($('place-back'), text(place.back));
  $('open-settings').hidden = Boolean(place.back);
  $('open-settings').replaceChildren(icon('settings'));
  $('place-back').onclick = goBack;
  $('open-settings').onclick = goBack;
  $('test-tools').hidden = !testMode;
  showStatus(place.status, name === 'map', name === 'workshop');
  show('place', back);
  const { picture, safe, above, windows } = place;
  scene.show(
    { picture, safe, above, windows, decor: place.decor?.(game.state), light: place.outside && daylight(), life: place.life?.(game.state) },
    place.spots.flatMap((spot) => {
      const label = spotLabel(game.state, spot);
      return label === null ? [] : [spotButton(name, spot, label)];
    }),
  );
}

/** Farba svetla vonku podľa hodiny: úsvit, deň, podvečer, noc. */
const skies: [from: number, color: Light][] = [
  [4 * 60, [106, 128, 188]], [6 * 60, [255, 240, 226]], [8 * 60, [255, 255, 255]], [16 * 60 + 30, [255, 255, 255]],
  [18 * 60 + 30, [255, 214, 168]], [20 * 60, [170, 160, 206]], [22 * 60, [92, 118, 180]],
];
function daylight(): Light | undefined {
  const { time } = game.state;
  const next = Math.max(skies.findIndex(([from]) => from >= time), 1);
  const [from, a] = skies[next - 1];
  const [to, b] = skies[next];
  const part = Math.min(Math.max((time - from) / (to - from), 0), 1);
  const color = [0, 1, 2].map((index) => Math.round(a[index] + (b[index] - a[index]) * part));
  return color.every((value) => value === 255) ? undefined : [color[0], color[1], color[2]];
}

const percent = (value: number, whole: number) => `${(value / whole) * 100}%`;

function spotButton(place: PlaceName, spot: Spot, label: string) {
  const waiting = spot.target === 'coop' ? game.state.uncollected.eggs : spot.target === 'shed' ? game.state.uncollected.milk
    : spot.target === 'client' ? Number(game.state.visit?.status === 'accepted')
    : spot.target === 'orders' ? game.state.orders.filter((order) => order.status !== 'empty').length
    : spot.target === 'board' ? game.state.board.offers.filter((offer) => offer.status !== 'empty').length + Number(game.state.board.job !== null) : 0;
  const plot = spot.target.startsWith('plot') ? Number(spot.target.slice(4)) : -1;
  const minutes = spotMinutes(game.state, spot);
  const sign = el('span', plot >= 0 && minutes ? 'sign tall' : isShut(spot.target) ? 'sign shut' : (spot.target === 'office' && (game.state.tax || game.state.debt)) || (spot.target === 'client' && game.state.visit?.status === 'waiting') || (spot.target === 'castle' && (game.state.path.stage === 'offered' || castleDue())) || (spot.target === 'lot' && (examToday() || game.state.path.stage === 'shop')) ? 'sign due' : 'sign', waiting ? `${label} (${waiting})` : label, minutes > 0 && took(minutes));
  const button = el('button', `spot ${spot.align ?? ''}`, sign);
  const [left, top, right, bottom] = spot.area;
  button.style.left = percent(left - PLACE.x, PLACE.width);
  button.style.top = percent(top - PLACE.y, PLACE.height);
  button.style.width = percent(right - left, PLACE.width);
  button.style.height = percent(bottom - top, PLACE.height);
  button.addEventListener('click', () => {
    if (plot >= 0) usePlot(plot);
    else if (spot.target === 'water') takeWater();
    else {
      audio.play('select');
      openTarget(place, spot.target);
    }
  });
  return button;
}

/** Stánky a hostinec majú hodiny. */
const hoursOf = (target: Target) => (target === 'smithStall' || target === 'foodStall' ? 'stalls' : target === 'inn' ? 'inn' : target === 'sellShop' ? 'shop' : null);
const isShut = (target: Target) => {
  const place = hoursOf(target);
  return place !== null && !isOpen(game.state, place);
};

function showShut(target: Target, title: TextKey) {
  const { state } = game;
  const place = hoursOf(target)!;
  const from = openHours(state, place)?.[0] ?? 0;
  const home = place === 'shop' ? 'shop' : 'town';
  const back = () => showPlace(home);
  const rows: Node[] = [el('p', 'detail', text('SHUT_NOW')), el('p', 'detail', text(place === 'inn' ? 'HOURS_INN' : place === 'shop' ? 'HOURS_SHOP' : 'HOURS_STALLS'))];
  if (from > state.time) {
    const wait = el('button', 'main', text('WAIT_UNTIL', clock(from)));
    wait.id = 'wait';
    wait.addEventListener('click', () => {
      waitUntil(state, from);
      audio.play('select');
      game.save();
      openTarget(home, target);
    });
    rows.push(wait);
  }
  showSheet(text(title), rows, [backButton(back)], back);
}

function openTarget(place: PlaceName, target: Target) {
  if (target.startsWith('guest')) return showGuest(Number(target.slice(5)));
  if (isShut(target)) return showShut(target, target === 'inn' ? 'PLACE_INN' : target === 'sellShop' ? 'PLACE_SHOP' : target === 'foodStall' ? 'PLACE_FOOD_STALL' : 'PLACE_SMITH_STALL');
  switch (target) {
    case 'office': return showOffice();
    case 'castle': return showCastle();
    case 'lot': return game.state.path.stage === 'guild' ? showGuild() : ownsShop(game.state) ? showPlace('shop') : showForSale();
    case 'sellShop': return showStall('shop');
    case 'story': return showStory();
    case 'forge': return showForge();
    case 'client': return showVisit();
    case 'orders': return showOrders();
    case 'board': return showBoard();
    case 'smithStall': return showStall('smith');
    case 'foodStall': return showStall('food');
    case 'bar': return showStall('inn');
    case 'sleep': return showSupper(place);
    case 'bench': return showBench();
    case 'workers': return showWorkers();
    case 'furnace': return showFurnace();
    case 'inn': return enterInn();
    case 'mine':
    case 'forest': return showGathering(target);
    case 'coop':
    case 'shed': return game.state.buildings[target] ? showAnimals(target) : showBuild(target);
    case 'well': return showPlace('well', wellMessage());
    default: return showPlace(target as PlaceName);
  }
}

$('test-goods').addEventListener('click', () => {
  addTestGoods(game.state);
  game.save();
  showPlace(currentPlace);
});
$('test-day').addEventListener('click', () => goSleep(currentPlace));

// ---------- Zoznamy ----------

interface SheetButton {
  label: string;
  main?: boolean;
  action: () => void;
}

/** Znova otvorí zoznam, z ktorého sa išlo do prehľadu. */
let reopenSheet = () => {};

function showSheet(title: string, rows: Node[], buttons: SheetButton[], back: () => void, message = '', status: IconName[] = []) {
  message = withProgress(message);
  const list = $('list');
  const same = screen === 'sheet' && $('sheet-title').textContent === title;
  const scroll = same ? list.scrollTop : 0;
  const focused = same ? (document.activeElement as HTMLElement | null)?.dataset.key : undefined;
  setText($('sheet-title'), title);
  setText($('sheet-message'), message);
  list.replaceChildren(...rows);
  $('sheet-buttons').className = '';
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
  if (title !== text('OVERVIEW')) reopenSheet = () => showSheet(title, rows, buttons, back, message, status);
  showStatus(status);
  show('sheet', back);
  list.scrollTop = scroll;
  if (focused) list.querySelector<HTMLElement>(`[data-key="${focused}"]`)?.focus({ preventScroll: true });
}

/** Karty na prepínanie obsahu zoznamu. */
function tabBar<Name extends string>(names: Record<Name, TextKey>, current: Name, pick: (name: Name) => void) {
  return el('div', 'tabs', ...(Object.entries(names) as [Name, TextKey][]).map(([name, label]) => {
    const tab = el('button', name === current ? 'main' : '', text(label));
    tab.dataset.key = `tab-${name}`;
    tab.setAttribute('aria-pressed', String(name === current));
    tab.addEventListener('click', () => {
      audio.play('select');
      $('list').scrollTop = 0;
      pick(name);
    });
    return tab;
  }));
}

/** Úrovne zručností pri poslednej správe, aby hra ohlásila zlepšenie iba raz. */
let known: { state: GameState; levels: number[] } | null = null;
function withProgress(message: string) {
  const { state } = game;
  const levels = practices.map((name) => practiceLevel(state, name));
  const before = known?.state === state ? known.levels : levels;
  known = { state, levels };
  const news = practices.filter((_, index) => levels[index] > before[index]).map((name) => text('PRACTICE_UP', text(practiceText[name]), practiceLevel(state, name)));
  return [message, ...news].filter(Boolean).join(' ');
}

const backButton = (action: () => void): SheetButton => ({ label: text('BACK'), action });

function ask(title: string, detail: string, yes: TextKey, action: () => void, back: () => void) {
  showSheet(title, [el('p', 'detail', detail)], [
    { label: text('NO'), main: true, action: back },
    { label: text(yes), action },
  ], back);
}

const toWorkshop = () => showPlace('workshop');

// ---------- Kovanie ----------

/** Najlepší stupeň, na aký už má skúsenosť, a koľko kusov chýba do ďalšieho. */
function masteryText(product: Product) {
  const best = bestQuality(game.state, product);
  const missing = piecesToBetter(game.state, product);
  return missing ? text('MASTERY', badgeMark(best), badgeMark(best + 1), missing) : text('MASTERY_FULL', badgeMark(best));
}

/** Od najľahších po najťažšie. */
const bySkill = [...products].sort((a, b) => a.skillLevel - b.skillLevel || a.basePrice - b.basePrice);
/** Kam sa ide z výsledku. */
let leaveResult = () => {};

function showForge(message = '') {
  const { state } = game;
  const rows = [...bySkill, nails].map((product) => {
    const open = unlocked(state, product);
    const costs = open
      ? el('span', 'costs', needTime(forgeMinutes(state, product)), need('iron', product.iron), need('wood', product.wood))
      : el('span', 'costs', icon('lock'), text('NEEDS_SKILL', product.skillLevel));
    const button = el('button', open ? 'product' : 'product closed', piece(product.id), el('span', 'info', text(productText[product.id]), product === nails ? el('small', '', text('NAILS_USE')) : open && el('small', '', ...withBadges(masteryText(product))), costs));
    button.id = `forge-${product.id}`;
    button.addEventListener('click', () => {
      // Kde je na výber materiál, rozhodne až ďalšia obrazovka.
      if (open && product.steel) {
        audio.play('select');
        showVariants(product);
        return;
      }
      const check = canForge(state, product);
      audio.play(check === 'ok' ? 'select' : 'hit_poor');
      if (check === 'ok') forge(product, 0);
      else showForge(check === 'locked' ? text('NEEDS_SKILL', product.skillLevel) : text(forgeProblem[check]));
    });
    return button;
  });
  const helper = helperOf(state);
  const note = helper ? [el('p', 'detail', text('HELPED_BY', workerName(helper)))] : [];
  showSheet(text('CHOOSE_PRODUCT'), [...note, ...rows], [backButton(toWorkshop)], toWorkshop, message, ['iron', 'wood', 'skill']);
}

const forge = (product: Product, variant: number) => {
  const { state } = game;
  startForging(product, skillLevel(state), helperOf(state), state.upgrades.anvil, (variant & STEEL) > 0, (finished) => showResult(finished, variant));
};

/** Železo alebo oceľ, so zdobením alebo bez. */
function showVariants(product: Product, message = '') {
  const { state } = game;
  const rows = Array.from({ length: VARIANTS }, (_, variant) => {
    const used = materials(product, variant);
    const names = [text(variant & STEEL ? 'VARIANT_STEEL' : 'VARIANT_IRON'), ...(variant & DECORATED ? [text('VARIANT_DECORATED')] : [])];
    const button = el('button', canForge(state, product, variant) === 'ok' ? 'variant main' : 'variant', names.join(', '),
      el('span', 'costs', needTime(forgeMinutes(state, product)), ...(['iron', 'steel', 'copper', 'wood'] as const).map((good) => used[good] > 0 && need(good, used[good]))),
      variant > 0 && el('small', '', text('VARIANT_PRICE', Math.round(variantPercent(variant) - 100))));
    button.id = `variant-${variant}`;
    button.addEventListener('click', () => {
      const check = canForge(state, product, variant);
      audio.play(check === 'ok' ? 'select' : 'hit_poor');
      if (check === 'ok') forge(product, variant);
      else showVariants(product, check === 'locked' ? text('NEEDS_SKILL', product.skillLevel) : text(forgeProblem[check]));
    });
    return button;
  });
  const back = () => showForge();
  showSheet(text(productText[product.id]), [piece(product.id), detail(masteryText(product)), ...rows, el('p', 'detail', text('STEEL_COOLS'))], [backButton(back)], back, message, ['iron', 'steel', 'copper', 'wood']);
}

function showResult(finished: SmithingSession, variant: number) {
  const { state } = game;
  const { total, forging, quenching, grinding, product } = finished;
  const quality = qualityFor(state, product, total);
  const held = qualities[quality] !== finished.quality;
  const bestBefore = bestQuality(state, product);
  const oldLevel = skillLevel(state);
  const nailsBefore = state.goods.nails;
  const helper = helperOf(state);
  const points = finishForging(state, product, total, variant);
  // Kus je hotový a uložený ešte skôr, než hráč výsledok potvrdí.
  game.save();
  const level = skillLevel(state);

  showQuality([text(productText[product.id]), ...variantNames(variant)].join(', '), qualities[quality]);
  piece(product.id, $('result-piece'));
  setText($('result-total'), text('RESULT_TOTAL', total));
  setText($('score-forging'), String(forging.score));
  setText($('score-quenching'), String(quenching.score));
  setText($('score-grinding'), String(grinding.score));
  for (const part of document.querySelectorAll<HTMLElement>('#result .finishing')) part.hidden = !product.quenchDips;
  $('result-forging').hidden = false;
  const gained = [text('SKILL_GAINED', points)];
  if (product === nails) gained.unshift(text('FOUND', text('GOOD_NAILS'), state.goods.nails - nailsBefore));
  if (helper) {
    gained.push(lessonNews(helper, product.id));
  }
  if (bestQuality(state, product) > bestBefore) gained.push(text('MASTERY_UP', badgeMark(bestQuality(state, product))));
  else if (held) gained.push(masteryText(product));
  if (level !== oldLevel) {
    gained.push(text('NEW_SKILL', level));
    products.forEach((value, index) => value.skillLevel === level && gained.push(text('NEW_PRODUCT', productName(index))));
  }
  $('result-news').replaceChildren(...gained.map((line) => el('p', '', ...withBadges(line))));
  leaveResult = () => showForge();
  show('result', leaveResult);
  holdBack($<HTMLButtonElement>('done'));
}

/** Čo sa pomocník práve naučil. */
const lessonNews = (helper: Worker, craft: Craft) => knows(helper, craft)
  ? text('LEARNED', workerName(helper), text(craftText[craft]))
  : text('LEARNING', workerName(helper), helper.lessons[craft]!.count, balance.teachPieces);

/** Ťukanie z minihry nesmie ďalšiu obrazovku hneď preskočiť. */
function holdBack(button: HTMLButtonElement) {
  button.disabled = true;
  setTimeout(() => (button.disabled = false), 600);
}

setupPlay({
  play: (name, volume) => audio.play(name, volume),
  // Späť v telefóne minihru iba pozastaví.
  open: () => show('play', pause),
});
$('done').addEventListener('click', () => {
  audio.play('select');
  leaveResult();
});

// ---------- Baňa a les ----------

const toMap = () => showPlace('map');

function showGathering(kind: GatheringKind, message = '', afterGame = false) {
  const mining = kind === 'mine';
  const minutes = gatherMinutes(game.state, kind);
  const banner = el('div', 'banner');
  banner.style.backgroundImage = `url("${pictures[mining ? 'bg_mine' : 'bg_forest'].src}")`;
  const begin = el('button', 'main begin', text(mining ? 'MINE_START' : 'FOREST_START'), needTime(minutes));
  begin.addEventListener('click', () => {
    if (!fits(game.state, minutes)) {
      audio.play('hit_poor');
      showGathering(kind, text('NO_TIME'));
      return;
    }
    audio.play('select');
    startGathering(kind, game.state.upgrades[mining ? 'pickaxe' : 'axe'], (points) => {
      const found = mining ? finishMining(game.state, points) : finishCutting(game.state, points);
      game.save();
      const lines = (Object.entries(found) as [Good, number][]).filter(([, count]) => count);
      showGathering(kind, lines.map(([good, count]) => text('FOUND', text(goodText[good]), count)).join(', '), true);
    });
  });
  if (afterGame) holdBack(begin);
  showSheet(
    text(mining ? 'PLACE_MINE' : 'PLACE_FOREST'),
    [banner, begin, el('p', 'detail', text(mining ? 'MINE_ABOUT' : 'FOREST_ABOUT'))],
    [backButton(toMap)], toMap, message, mining ? ['ironOre', 'copperOre'] : ['wood'],
  );
}

// ---------- Studňa ----------

const wellMessage = () => text('WELL_WATER', game.state.goods.water, bucketSize(game.state));

function takeWater() {
  const drawn = drawWater(game.state);
  audio.play(drawn ? 'splash' : 'hit_poor');
  if (drawn) game.save();
  showPlace('well', drawn ? wellMessage() : text(game.state.goods.water < bucketSize(game.state) ? 'NO_TIME' : 'WELL_FULL'));
}

// ---------- Pracovný stôl ----------

const upgradeText: Record<Upgrade, TextKey> = { prestige: 'PRESTIGE', comfort: 'COMFORT', design: 'DESIGN', furnace: 'FURNACE_UPGRADE', anvil: 'ANVIL_UPGRADE', pickaxe: 'PICKAXE_UPGRADE', axe: 'AXE_UPGRADE', bucket: 'BUCKET_UPGRADE' };
const strikes = (product: Product, level: number) => product.spots.reduce((sum, { hits }) => sum + balance.anvilHits(hits, level), 0);
const upgradeProblem: Record<Exclude<UpgradeCheck, 'ok'>, TextKey> = {
  finished: 'UPGRADE_FINISHED', debt: 'DEBT_FIRST', no_reputation: 'NO_NAME', no_money: 'NO_MONEY', no_material: 'NO_MATERIAL', no_time: 'NO_TIME',
};
const upgradeEffect = (upgrade: Upgrade, level: number) =>
  upgrade === 'prestige' ? text('PRESTIGE_EFFECT', level * balance.prestigeRewardPercent, balance.orderPlaces(level))
  : upgrade === 'comfort' ? text('COMFORT_EFFECT', level * balance.comfortTimePercent, level * balance.comfortMorning)
  : upgrade === 'design' ? text('DESIGN_EFFECT', level * balance.designPricePercent)
  : upgrade === 'anvil' ? text('ANVIL_EFFECT', strikes(products[0], level), strikes(products[1], level))
  : upgrade === 'bucket' ? text('BUCKET_EFFECT', balance.bucketWater[level])
  : upgrade === 'pickaxe' ? text('PICKAXE_EFFECT', balance.toolPercent(level) - 100)
  : upgrade === 'axe' ? text('AXE_EFFECT', balance.toolPercent(level) - 100)
  : text('FURNACE_EFFECT', balance.furnaceBatches(level), balance.furnaceBatches(level) * balance.smeltOre);

function upgradeCard(upgrade: Upgrade, done: TextKey, again: (message: string) => void) {
  const { state } = game;
  const level = state.upgrades[upgrade];
  const cost = upgrades[upgrade][level];
  const card = el('div', 'order',
    el('strong', '', text(upgradeText[upgrade])),
    el('small', '', text('LEVEL', level, upgrades[upgrade].length)),
    level > 0 && el('span', '', upgradeEffect(upgrade, level)),
  );
  if (!cost) {
    card.append(el('span', 'finished', text('UPGRADE_FINISHED')));
    return card;
  }
  const button = el('button', canUpgrade(state, upgrade) === 'ok' ? 'main' : '', text('UPGRADE'));
  button.dataset.key = upgrade;
  button.addEventListener('click', () => {
    const check = canUpgrade(state, upgrade);
    if (check !== 'ok') {
      audio.play('hit_poor');
      again(text(upgradeProblem[check]));
      return;
    }
    buyUpgrade(state, upgrade);
    audio.play('finish');
    game.save();
    again(text(done));
  });
  card.append(
    el('span', '', text('NEXT_LEVEL', upgradeEffect(upgrade, level + 1))),
    el('span', 'costs', needTime(duration(game.state, balance.buildMinutes)), need('money', cost.money), ...(['wood', 'iron', 'copper', 'steel'] as const).map((good) => cost[good] > 0 && need(good, cost[good]))),
    ...(cost.reputation ? [el('span', state.reputation < cost.reputation ? 'short' : '', text('NAME_NEEDED', cost.reputation))] : []),
    button,
  );
  return card;
}

function showBench(message = '') {
  const cards = (['anvil', 'pickaxe', 'axe', 'bucket', 'prestige', 'comfort', 'design'] as const).map((upgrade) => upgradeCard(upgrade, 'UPGRADE_DONE', showBench));
  showSheet(text('UPGRADES'), cards, [backButton(toWorkshop)], toWorkshop, message, ['wood', 'iron', 'copper', 'steel', 'reputation']);
}

// ---------- Hostinec a pomocníci ----------

const taskText: Record<Task, TextKey> = {
  rest: 'TASK_REST', smelt: 'TASK_SMELT', mine: 'TASK_MINE', forest: 'TASK_FOREST', yard: 'TASK_YARD', swords: 'TASK_SWORDS', knives: 'TASK_KNIVES', axes: 'TASK_AXES', falchions: 'TASK_FALCHIONS', longswords: 'TASK_LONGSWORDS', halberds: 'TASK_HALBERDS', horseshoes: 'TASK_HORSESHOES', nails: 'TASK_NAILS',
  help: 'TASK_HELP', sell: 'TASK_SELL',
};
const workerName = ({ name }: { name: number }) => text(workerNames[name]);
const daysToNewPeople = () => daysToNewWeek(game.state);

function portrait({ name }: { name: number }) {
  const element = el('span', 'portrait');
  setFrame(element, 'people', name);
  return element;
}

const personCard = (person: Candidate, ...more: Node[]) =>
  el('div', 'person', portrait(person), el('span', 'info', el('strong', '', workerName(person)), ...more));

const areaText: Record<Area, TextKey> = { mine: 'AREA_MINE', forest: 'AREA_FOREST', yard: 'AREA_YARD', smithing: 'AREA_SMITHING', trade: 'AREA_TRADE' };
/** Päť dielikov za úrovne a pod nimi pás do ďalšej. */
function skillRow(name: string, level: number, done: number, needed: number, note: string, current = false) {
  const { maxWorkerLevel: most } = balance;
  const pips = el('span', 'pips', ...Array.from({ length: most }, (_, index) => el('i', index < level ? 'full' : '')));
  pips.setAttribute('role', 'img');
  pips.setAttribute('aria-label', text('SKILL_LEVEL', level, most));
  const bar = el('span', 'progress', el('i'));
  (bar.firstChild as HTMLElement).style.width = percent(level < most ? done : 1, level < most ? needed : 1);
  return el('div', current ? 'skill now' : 'skill', el('span', '', name), pips, bar, el('small', '', note));
}
/** Skúsenosti pomocníka. */
const skillRows = (person: Candidate, current: Area | null = null) => areas.map((area) => {
  const { level, days } = person.skills[area];
  const { maxWorkerLevel: most } = balance;
  const needed = level * balance.workerDaysPerLevel;
  const row = skillRow(text(areaText[area]), level, days, needed, level < most ? text('SKILL_DAYS', days, needed) : text('SKILL_MASTER'), area === current);
  row.dataset.key = `skill-${area}`;
  return row;
});

/** Krčmár privíta iba toho, kto práve vošiel. Pri návrate od stola už mlčí. */
function enterInn() {
  showInn();
  $('scene').querySelector('.view')!.append(el('p', 'speech', greeting((count) => Math.floor(Math.random() * count))));
}

function showInn(message = '') {
  const hint = game.state.candidates.some(Boolean) ? 'INN_HINT' : 'INN_EMPTY';
  showPlace('inn', message || text(hint, daysToNewPeople()));
}

function showGuest(index: number, message = '') {
  const { state } = game;
  const guest = state.candidates[index];
  if (!guest) return showInn();
  const button = el('button', freeWorkerPlace(state) < 0 || state.debt ? 'begin' : 'main begin', text('HIRE'));
  button.addEventListener('click', () => {
    const place = freeWorkerPlace(state);
    if (!hire(state, index)) {
      audio.play('hit_poor');
      showGuest(index, text(state.workers.every(Boolean) ? 'WORKERS_FULL' : freeWorkerPlace(state) < 0 ? 'WORKERS_PRESTIGE' : 'DEBT_FIRST'));
      return;
    }
    audio.play('finish');
    game.save();
    // Úlohu dostane hneď, aby nezostal v dielni bez práce.
    showTasks(place, showInn, text('HIRED', workerName(guest)));
  });
  const back = () => showInn();
  const used = state.workers.filter(Boolean).length;
  showSheet(text('PLACE_INN'), [
    el('div', 'order', personCard(guest, el('small', '', text('GUEST_WAGE', balance.workerWage(1), balance.workerWage(Math.max(...areas.map((area) => guest.skills[area].level))))))),
    el('div', 'order skills', ...skillRows(guest)), button,
    el('p', 'detail', text('WORKER_PLACES', used, balance.workerPlaces(state.upgrades.prestige))),
    el('p', 'detail', text('NEW_PEOPLE', daysToNewPeople())),
  ], [backButton(back)], back, message);
}

function showWorkers(message = '') {
  const { state } = game;
  const cards = state.workers.map((worker, index) => {
    if (!worker) {
      const open = index < balance.workerPlaces(state.upgrades.prestige);
      return el('div', 'row', open
        ? el('span', 'info', text('EMPTY_PLACE'), el('small', '', text('HIRE_IN_INN')))
        : el('span', 'amount locked', icon('lock'), text('NEEDS_PRESTIGE', index)));
    }
    const card = el('button', worker.task === 'rest' ? 'person main' : 'person', portrait(worker), el('span', 'info', el('strong', '', workerName(worker)), ...workerNotes(worker)));
    card.dataset.key = `worker-${index}`;
    card.addEventListener('click', () => {
      audio.play('select');
      showWorker(index);
    });
    return card;
  });
  showSheet(text('PLACE_WORKERS'), [...cards, el('p', 'detail', text(state.workers.some(Boolean) ? 'WORKER_HINT' : 'HIRE_IN_INN'))], [backButton(toWorkshop)], toWorkshop, message || text('WAGES_A_DAY', dailyWages(state)), ['iron', 'wood']);
}

/** Úloha, mzda a dlh na mzde. */
const workerNotes = (worker: Worker): Node[] => [
  el('small', '', text('TODAY_TASK', text(taskText[worker.task]))),
  el('small', '', worker.task === 'rest' ? text('EFFECT_REST') : text('WORKER_WAGE', wageFor(worker, worker.task))),
  ...(worker.unpaid ? [el('small', 'warning', text('WORKER_UNPAID', worker.unpaid, balance.unpaidDaysLimit))] : []),
];

/** Karta jedného pomocníka. */
function showWorker(index: number, message = '') {
  const { state } = game;
  const worker = state.workers[index];
  if (!worker) return showWorkers(message);
  const again = (next = '') => showWorker(index, next);
  const task = el('button', worker.task === 'rest' ? 'main' : '', text('CHANGE_TASK'));
  task.dataset.key = `task-${index}`;
  task.addEventListener('click', () => {
    audio.play(worker.busy ? 'hit_poor' : 'select');
    if (worker.busy) again(text('WORKER_BUSY', workerName(worker)));
    else showTasks(index, again);
  });
  const leave = el('button', '', text('DISMISS'));
  leave.dataset.key = `dismiss-${index}`;
  leave.addEventListener('click', () => {
    audio.play('select');
    ask(text('DISMISS_QUESTION', workerName(worker)), text('DISMISS_DETAIL'), 'DISMISS', () => {
      dismiss(state, index);
      game.save();
      showWorkers(text('DISMISSED', workerName(worker)));
    }, () => again());
  });
  const product = productOf(worker.task);
  const lessons = lessonLines(worker);
  showSheet(workerName(worker), [
    el('div', 'order', el('div', 'person', portrait(worker), el('span', 'info', ...workerNotes(worker))),
      worker.task !== 'rest' && taskEffect(worker.task, worker),
      product && worker.progress > 0 && el('small', '', text('WORK_PROGRESS', workerName(worker), text(productText[product.id]), worker.progress)),
      el('div', 'pair', task, leave)),
    el('h3', '', text('EXPERIENCE')), el('div', 'order skills', ...skillRows(worker, taskArea(worker.task))), el('p', 'detail', text('EXPERIENCE_ABOUT')),
    el('h3', '', text('KNOWS')), ...(lessons.length ? lessons : [text('KNOWS_NOTHING')]).map(detail),
  ], [backButton(() => showWorkers())], () => showWorkers(), message, ['iron', 'wood']);
}

/** Čo pomocník vie a čo sa práve učí. */
const lessonLines = (worker: Worker): string[] =>
  [null, ...products, nails].flatMap((product) => {
    const craft = product?.id ?? 'smelting';
    const lesson = worker.lessons[craft];
    const name = text(craftText[craft]);
    if (!lesson) return [];
    if (!knows(worker, craft)) return [text('LESSON', name, lesson.count, balance.teachPieces)];
    if (!product) return [text('LESSON_KNOWN', name)];
    return [text('LESSON_DONE', name, scoreText(workerScore(worker, product)))];
  });
const scoreText = (score: number) => text('SCORE_QUALITY', score, badgeMark(qualities.indexOf(qualityOf(score))));

/** Čo prinesie deň práce. */
function taskEffect(task: Task, worker: Worker): Node {
  const level = levelIn(worker, task);
  const product = productOf(task);
  const craft = craftOf(task);
  if (craft && !knows(worker, craft)) {
    return el('small', '', text('EFFECT_TEACH', worker.lessons[craft]?.count ?? 0, balance.teachPieces));
  }
  if (task === 'smelt') return el('small', '', text('EFFECT_SMELT', balance.workerFirings(level), balance.workerSmeltBars(level)));
  if (product) return el('small', '', ...withBadges(text('EFFECT_FORGE', scoreText(workerScore(worker, product)), forgedInDay(worker))));
  const { ironOre, copperOre } = minedInDay(game.state, level);
  if (task === 'mine') return el('span', 'costs', amount('ironOre', `+${ironOre}`), copperOre > 0 && amount('copperOre', `+${copperOre}`));
  if (task === 'forest') return el('span', 'costs', amount('wood', `+${cutInDay(game.state, level)}`));
  return el('small', '',
    task === 'rest' ? text('EFFECT_REST')
    : task === 'help' ? text('EFFECT_HELP', balance.helperTimePercent(level), 100 - balance.helperCoolingPercent(level))
    : task === 'yard' ? text('EFFECT_YARD', balance.yardTimePercent(level), balance.yardLifeDays(level))
    : text('EFFECT_SELL', soldInDay(level), balance.workerPricePercent(level) - 100));
}

function showTasks(index: number, back: (message?: string) => void, message = '') {
  const { state } = game;
  const worker = state.workers[index]!;
  // Výrobky, ktoré ešte nevie ani kováč, by zoznam iba predlžovali.
  const rows = tasks.filter((task) => { const product = productOf(task); return !product || unlocked(state, product) || knows(worker, product.id); }).map((task) => {
    const craft = craftOf(task);
    const unknown = craft !== null && !knows(worker, craft);
    const button = el('button', task === worker.task ? 'task main' : unknown ? 'task closed' : 'task', text(taskText[task]), task !== 'rest' && el('small', '', text('LEVEL_WAGE', levelIn(worker, task), wageFor(worker, task))), taskEffect(task, worker));
    button.id = `task-${task}`;
    button.addEventListener('click', () => {
      if (!setTask(state, index, task)) {
        audio.play('hit_poor');
        showTasks(index, back, text('TEACH_FIRST', workerName(worker)));
        return;
      }
      audio.play('select');
      game.save();
      back(text('TASK_SET', workerName(worker), text(taskText[task])));
    });
    return button;
  });
  showSheet(text('TASK_QUESTION', workerName(worker)), rows, [backButton(() => back())], () => back(), message, ['iron', 'wood']);
}

const workText: Record<Exclude<Task, 'rest'>, TextKey> = {
  mine: 'WORK_MINE', smelt: 'WORK_SMELT', forest: 'WORK_FOREST', yard: 'WORK_YARD', swords: 'WORK_PIECE', knives: 'WORK_PIECE', axes: 'WORK_PIECE', falchions: 'WORK_PIECE', longswords: 'WORK_PIECE', halberds: 'WORK_PIECE', horseshoes: 'WORK_PIECE', nails: 'WORK_NAILS', help: 'WORK_HELP', sell: 'WORK_SELL',
};
const workProblem: Record<Exclude<WorkReport['result'], 'worked'>, TextKey> = {
  nothing_to_do: 'WORK_NOTHING', not_paid: 'WORK_NOT_PAID', left: 'WORK_LEFT',
};

/** Čo cez deň spravili pomocníci, do ranného prehľadu. */
function workLines({ work, wages }: DayReport) {
  if (!work.length) return [];
  const lines = work.flatMap((report) => {
    const name = workerName(report);
    const { result, task, first, second, newLevel } = report;
    const done = task === 'mine' && !second ? 'WORK_IRON'
      : task === 'smelt' && !second ? 'WORK_SMELT_IRON'
      : task === 'smelt' && !first ? 'WORK_SMELT_COPPER'
      : workText[task as keyof typeof workText];
    const making = productOf(task);
    const message = result !== 'worked' ? text(workProblem[result], name)
      : making && !first ? text('WORK_PROGRESS', name, text(productText[making.id]), second)
      : done === 'WORK_PIECE' ? text(done, name, text(productText[making!.id]), badgeMark(second)) : text(done, name, first, second);
    const image = making ? piece(making.id, el('span', 'icon'))
      : task === 'mine' ? 'ironOre' : task === 'smelt' ? (first ? 'iron' : 'copper') : task === 'forest' ? 'wood' : task === 'yard' ? 'vegetables' : task === 'nails' ? 'nails' : task === 'sell' ? 'money' : 'skill';
    const row = line(image, result === 'worked' ? '' : 'bad', message);
    return newLevel ? [row, line('skill', 'good', text('WORK_LEVEL', name, text(areaText[taskArea(task)!]), newLevel))] : [row];
  });
  return [el('h3', '', text('WORK_TITLE')), ...lines, line('money', '', text('WORK_WAGES', wages))];
}

// ---------- Dvor ----------

const toYard = () => showPlace('yard');
const animalName = (animal: Animal) => text(animalText[animal.kind][Number(isAdult(game.state, animal))]);

function usePlot(plot: number) {
  const { state } = game;
  const watering = needsWater(state, plot);
  let message: string;
  let done = true;
  if (harvest(state, plot)) message = text('HARVESTED', balance.vegetablesFood);
  else if (waterPlot(state, plot)) message = text('WATERED', vegetablesLeft(state, plot));
  else if (needsWater(state, plot)) {
    message = text(state.goods.water ? 'NO_TIME' : 'NO_WATER');
    done = false;
  } else if (state.plots[plot]) {
    const left = vegetablesLeft(state, plot);
    message = left ? text('GROWING', left) : text('NO_TIME');
    done = false;
  } else if (plant(state, plot)) message = text('PLANTED', balance.vegetablesDays);
  else {
    message = text(state.goods.seeds ? 'NO_TIME' : 'NO_SEEDS');
    done = false;
  }
  audio.play(done ? (watering ? 'splash' : 'chop') : 'hit_poor', 0.6);
  if (done) game.save();
  showPlace('yard', message);
}

const buildingText = { coop: ['PLACE_COOP', 'BUILD_COOP', 'BIGGER_COOP'], shed: ['PLACE_SHED', 'BUILD_SHED', 'BIGGER_SHED'] } satisfies Record<Building, TextKey[]>;

const buildCosts = (cost: { money: number; wood: number; nails: number }) =>
  el('span', 'costs', needTime(duration(game.state, balance.buildMinutes)), cost.money > 0 && need('money', cost.money), need('wood', cost.wood), need('nails', cost.nails));

function showBuild(building: Building, message = '') {
  const { state } = game;
  const button = el('button', canBuild(state, building) === 'ok' ? 'main begin' : 'begin', text('BUILD'), buildCosts(nextBuilding(state, building)!));
  button.addEventListener('click', () => {
    const check = canBuild(state, building);
    if (check !== 'ok') {
      audio.play('hit_poor');
      showBuild(building, text(upgradeProblem[check]));
      return;
    }
    build(state, building);
    audio.play('finish');
    game.save();
    showPlace('yard', text('BUILT'));
  });
  const [title, about] = buildingText[building];
  showSheet(text(title), [el('p', 'detail', text(about)), button], [backButton(toYard)], toYard, message, ['wood', 'nails']);
}

/** Zväčšenie kurína alebo búdy. */
function biggerCard(building: Building) {
  const { state } = game;
  const level = state.buildings[building];
  const cost = nextBuilding(state, building);
  const card = el('div', 'order', el('strong', '', text(buildingText[building][2])), el('small', '', text('LEVEL', level, buildings[building].levels.length)));
  if (!cost) {
    card.append(el('span', 'finished', text('UPGRADE_FINISHED')));
    return card;
  }
  const button = el('button', canBuild(state, building) === 'ok' ? 'main' : '', text('UPGRADE'));
  button.dataset.key = `bigger-${building}`;
  button.addEventListener('click', () => {
    const check = canBuild(state, building);
    if (check !== 'ok') {
      audio.play('hit_poor');
      showAnimals(building, text(upgradeProblem[check]));
      return;
    }
    build(state, building);
    audio.play('finish');
    game.save();
    showPlace('yard', text('BIGGER_DONE'));
  });
  card.append(el('span', '', text('BUILDING_PLACES', slotsOf(state, building).length, cost.slots)), buildCosts(cost), button);
  return card;
}

/** Zber vajec alebo dojenie, keď je čo. */
function collectButton(building: Building) {
  const { state } = game;
  const good = buildings[building].gives;
  const count = state.uncollected[good];
  if (!count) return null;
  const minutes = collectMinutes(state, good);
  const button = el('button', fits(state, minutes) ? 'main begin' : 'begin', text(good === 'eggs' ? 'COLLECT_EGGS' : 'MILK_COWS'), el('span', 'costs', needTime(minutes), amount(good, `+${count}`)));
  button.dataset.key = `collect-${good}`;
  button.addEventListener('click', () => {
    const late = !fits(state, minutes);
    const got = collect(state, good);
    audio.play(got ? 'finish' : 'hit_poor');
    if (got) game.save();
    showAnimals(building, got ? text('FOUND', text(goodText[good]), got) : text(late ? 'NO_TIME' : 'STORE_FULL'));
  });
  return button;
}

/** Zvieratá v kuríne alebo v búde. */
function showAnimals(building: Building, message = '') {
  const { state } = game;
  const again = () => showAnimals(building);
  const slots = slotsOf(state, building);
  const empty = slots.filter((slot) => !state.animals[slot]).length;
  const rows = slots.filter((slot) => state.animals[slot]).map((slot) => {
    const animal = state.animals[slot]!;
    const { gives, daily, cleanMinutes } = animals[animal.kind];
    if (isDead(state, animal)) {
      const clean = el('button', 'narrow', text('CLEAN'), needTime(yardMinutes(state, cleanMinutes)));
      clean.addEventListener('click', () => {
        const done = clearDead(state, slot);
        audio.play(done ? 'chop' : 'hit_poor');
        if (done) game.save();
        showAnimals(building, text(done ? 'CLEANED' : 'NO_TIME'));
      });
      return el('div', 'row', el('span', 'info', animalName(animal), el('small', '', text('ANIMAL_DEAD'))), clean);
    }
    const meat = meatOf(animal.kind, animalAge(state, animal));
    const button = el('button', 'narrow', text('SLAUGHTER'), needTime(yardMinutes(state, balance.slaughterMinutes)));
    button.addEventListener('click', () => {
      if (!fits(state, yardMinutes(state, balance.slaughterMinutes))) {
        audio.play('hit_poor');
        showAnimals(building, text('NO_TIME'));
        return;
      }
      audio.play('select');
      ask(text('SLAUGHTER_QUESTION', animalName(animal)), text('SLAUGHTER_DETAIL', meat), 'SLAUGHTER', () => {
        slaughter(state, slot);
        audio.play('chop');
        game.save();
        showAnimals(building, text('FOUND', text('GOOD_MEAT'), meat));
      }, again);
    });
    return el('div', 'row', el('span', 'info', animalName(animal),
      el('small', '', text('ANIMAL_AGE', animalAge(state, animal), lifeOf(state, animal))),
      daysToLive(state, animal) === 0 && el('small', 'warning', text('ANIMAL_LAST')),
      el('small', '', text('ANIMAL_MEAT', meat)),
      isAdult(state, animal) && gives !== null && el('small', '', text('ANIMAL_GIVES', text(goodText[gives]), daily))), button);
  });
  if (empty) rows.push(el('div', 'row', el('span', 'info', text('EMPTY_PLACES', empty), el('small', '', text('EMPTY_ABOUT')))));
  const button = collectButton(building);
  showSheet(text(buildingText[building][0]), [...(button ? [button] : []), ...rows, biggerCard(building)], [backButton(toYard)], toYard, message,
    building === 'coop' ? ['eggs', 'meat', 'wood', 'nails'] : ['milk', 'meat', 'wood', 'nails']);
}

// ---------- Pec ----------

const smeltProblem: Record<Exclude<SmeltCheck, 'ok'>, TextKey> = { full: 'SMELT_FULL', no_time: 'NO_TIME', no_ore: 'SMELT_NO_ORE', no_wood: 'SMELT_NO_WOOD' };

function showFurnace(message = '', afterGame = false) {
  const { state } = game;
  const size = furnaceSize(state);
  const cards = metals.map((metal) => {
    const name = text(goodText[metal]);
    const ore = oreOf[metal];
    // Jedna dávka vždy, viac iba keď je na ne materiál.
    const counts = Array.from({ length: size }, (_, index) => index + 1).filter((count) => count === 1 || canSmelt(state, metal, count) === 'ok');
    const buttons = counts.map((count) => {
      const button = el('button', canSmelt(state, metal, count) === 'ok' ? 'begin main' : 'begin', text('SMELT_LOAD', count),
        el('span', 'costs', needTime(smeltMinutes(state)), need(ore, count * balance.smeltOre), need('wood', count * balance.smeltWood)));
      button.dataset.key = `smelt-${metal}-${count}`;
      button.addEventListener('click', () => {
        const check = canSmelt(state, metal, count);
        audio.play(check === 'ok' ? 'select' : 'hit_poor');
        if (check !== 'ok') {
          showFurnace(text(smeltProblem[check]));
          return;
        }
        const helper = helperOf(state);
        startSmelting(helper, (score) => {
          const bars = finishSmelting(state, metal, count, score);
          game.save();
          showFurnace([text('SMELT_DONE', score, name, bars), ...(helper ? [lessonNews(helper, 'smelting')] : [])].join(' '), true);
        });
      });
      if (afterGame) holdBack(button);
      return button;
    });
    return el('div', 'order', el('strong', '', name), ...buttons);
  });
  const steelButtons = Array.from({ length: size }, (_, index) => index + 1).filter((count) => count === 1 || canMakeSteel(state, count) === 'ok').map((count) => {
    const button = el('button', canMakeSteel(state, count) === 'ok' ? 'begin main' : 'begin', text('SMELT_LOAD', count),
      el('span', 'costs', needTime(smeltMinutes(state)), need('iron', count * balance.steelIron), need('wood', count * balance.steelWood)));
    button.dataset.key = `steel-${count}`;
    button.addEventListener('click', () => {
      const check = canMakeSteel(state, count);
      if (check !== 'ok') {
        audio.play('hit_poor');
        showFurnace(text(check === 'no_iron' ? 'NO_IRON' : smeltProblem[check]));
        return;
      }
      const bars = makeSteel(state, count);
      audio.play('finish');
      game.save();
      showFurnace(text('SMELT_READY', text('GOOD_STEEL'), bars), true);
    });
    if (afterGame) holdBack(button);
    return button;
  });
  cards.push(el('div', 'order', el('strong', '', text('GOOD_STEEL')), el('small', '', text('STEEL_ABOUT', balance.steelBars)), ...steelButtons));
  showSheet(text('PLACE_FURNACE'), [
    el('p', 'detail', text('SMELT_ABOUT')),
    el('p', 'detail', text('SMELT_SIZE', size * balance.smeltOre)),
    ...cards,
    el('p', 'detail', text('SMELT_BARS', balance.smeltFrom[0], balance.smeltFrom[1])),
    upgradeCard('furnace', 'FURNACE_DONE', showFurnace),
  ], [backButton(toYard)], toYard, message, ['ironOre', 'copperOre', 'iron', 'copper', 'steel', 'wood']);
}

// ---------- Stánky ----------

type Side = 'sell' | 'buy';
/** Stánky a vlastná dielňa v meste, tá iba predáva výrobky. */
type Counter = Stall | 'shop';
const stallText: Record<Counter, TextKey> = { shop: 'PLACE_SHOP', smith: 'PLACE_SMITH_STALL', food: 'PLACE_FOOD_STALL', inn: 'PLACE_BAR' };
/** Naposledy otvorená strana stánku. */
const stallSide: Record<Stall, Side> = { smith: 'sell', food: 'buy', inn: 'buy' };
const signed = (value: number) => `${value > 0 ? '+' : ''}${value}\u00a0%`;

/** Vypredané kusy zostanú do odchodu, aby rýchle ťukanie nepredalo tovar pod nimi. */
function showStall(stall: Counter, message = '', shown = new Set<string>()) {
  const { state } = game;
  const side = stall === 'shop' ? 'sell' : stallSide[stall];
  const trade = (done: boolean, result: string) => {
    if (done) {
      audio.play('hit_good', 0.5);
      game.save();
    } else {
      audio.play('hit_poor');
    }
    showStall(stall, result, shown);
  };
  const row = (key: string, image: IconName | null, name: Node | string, details: (Node | string)[], cost: number, enabled: boolean, action: () => void) => {
    const button = el('button', '', text(side === 'sell' ? 'MARKET_SELL' : 'MARKET_BUY'), side === 'sell' ? amount('money', cost) : need('money', cost));
    button.dataset.key = key;
    button.disabled = !enabled;
    button.addEventListener('click', action);
    return el('div', 'row', image && icon(image), el('span', 'info', name, ...details.map((line) => el('small', '', line))), button);
  };

  const wares = (Object.keys(goods) as Good[]).filter((good) => goods[good].stall === stall && goods[good][side]);
  const rows: Node[] = wares.map((good) => {
    const name = text(goodText[good]);
    const have = text('MARKET_HAVE', state.goods[good]);
    const trend = state.trends[good] ? [text('MARKET_TREND', signed(state.trends[good]))] : [];
    if (side === 'sell') {
      const left = buyersLeft(state, good);
      const cost = sellPrice(state, good);
      return row(`sell-${good}`, good, name, [`${have} · ${left ? text('MARKET_WANTS', left) : text('MARKET_ENOUGH')}`, ...trend], cost,
        left > 0 && state.goods[good] > 0, () => trade(sellGood(state, good), text('SOLD', cost)));
    }
    const left = supplyLeft(state, good);
    const cost = buyPrice(state, good);
    return row(`buy-${good}`, good, name, [...(stall === 'inn' ? [mealEffect(good as Meal)] : []), `${have} · ${left ? text('MARKET_SUPPLY', left) : text('MARKET_EMPTY')}`, ...trend], cost, left > 0, () => {
      const poor = state.money < cost;
      const done = buyGood(state, good);
      trade(done, done ? text('BOUGHT', name) : text(poor ? 'NO_MONEY' : 'STORE_FULL'));
    });
  });

  const own = ownsShop(state);
  if (stall === 'smith' && side === 'sell' && own) rows.unshift(el('p', 'detail', text('SELL_IN_SHOP')));
  if (stall === 'shop' || (stall === 'smith' && side === 'sell' && !own)) {
    rows.unshift(...bySkill.flatMap((product) => {
      const index = products.indexOf(product);
      const left = customersLeft(state, index);
      const cheaper = glut(state, index);
      const about = [text('MARKET_DEMAND', signed(state.demand[index])), left ? text('MARKET_CUSTOMERS', left, customersToday(state, index)) : text('MARKET_ENOUGH')];
      if (cheaper) about.push(text('GLUT', cheaper));
      const pieces = Array.from({ length: GRADES }, (_, grade) => grade).flatMap((grade) => {
        const count = state.stock[index][grade];
        const key = `${product.id}-${grade}`;
        if (count) shown.add(key);
        if (!shown.has(key)) return [];
        const cost = price(state, index, grade);
        return [row(key, null, pieceTitle(index, grade), [el('span', gradeClass(qualityIn(grade)), gradeName(grade)), text('MARKET_HAVE', count)], cost, count > 0 && left > 0, () =>
          trade(sellPiece(state, index, grade), text('SOLD', cost)))];
      });
      if (!pieces.length && !unlocked(state, product)) return [];
      return [
        el('h3', '', productName(index), el('small', '', about.join(' · '))),
        ...pieces,
      ];
    }), ...(stall === 'shop' ? [] : [el('h3', '', text('MARKET_MATERIALS'))]));
  }
  if (stall === 'food' && side === 'buy') rows.push(...youngAnimals(trade));

  if (stall === 'shop') {
    const home = () => showPlace('shop');
    return showSheet(text('PLACE_SHOP'), [el('p', 'detail', text('SHOP_ABOUT', balance.shopPricePercent)), ...rows], [backButton(home)], home, message);
  }
  const tabs = tabBar({ sell: 'TAB_SELL', buy: 'TAB_BUY' }, side, (name) => {
    stallSide[stall] = name;
    showStall(stall);
  });
  // Krčmár iba predáva.
  if (stall === 'inn') return showSheet(text(stallText[stall]), rows, [backButton(showInn)], showInn, message);
  const back = () => showPlace('town');
  showSheet(text(stallText[stall]), [tabs, ...rows], [backButton(back)], back, message);
}

/** Mláďatá sa kupujú, keď stojí ich stavba. */
function youngAnimals(trade: (done: boolean, result: string) => void) {
  const { state } = game;
  const young = (Object.keys(animals) as AnimalKind[]).filter((kind) => state.buildings[animals[kind].building]).map((kind) => {
    const { price: cost, building } = animals[kind];
    const slots = slotsOf(state, building);
    const used = slots.filter((slot) => state.animals[slot]).length;
    const name = text(animalText[kind][0]);
    const button = el('button', '', text('MARKET_BUY'), need('money', cost));
    button.dataset.key = `buy-${kind}`;
    button.addEventListener('click', () => {
      const poor = state.money < cost;
      const done = buyAnimal(state, kind);
      trade(done, done ? text('BOUGHT', name) : text(poor ? 'NO_MONEY' : 'NO_PLACE'));
    });
    return el('div', 'row', el('span', 'info', name, el('small', '', text('MARKET_PLACES', used, slots.length))), button);
  });
  return young.length ? [el('h3', '', text('MARKET_ANIMALS')), ...young] : [];
}

// ---------- Zákazky ----------

const orderReputation = (order: Order) => (order.hard ? balance.hardReputationDone : balance.reputationDone);
/** Čo zákazník chce a čo za to dá. */
function orderCard(order: Order, button: HTMLElement) {
  const { state } = game;
  const offered = order.status === 'offered';
  const left = order.lastDay - state.day;
  const gain = orderReputation(order);
  return el('div', order.hard ? 'order hard' : 'order',
    el('small', '', text(order.hard ? 'ORDER_HARD' : 'ORDER_COMMON')),
    el('strong', '', `${order.count} × ${productName(order.product)}`),
    el('span', '', ...withBadges([text('ORDER_QUALITY', `${badgeMark(order.minQuality)} ${text(qualityText[order.minQuality])}`), ...(order.steel ? [text('VARIANT_STEEL')] : [])].join(', '))),
    el('span', '', offered ? text('ORDER_DAYS', order.days) : left ? text('ORDER_LEFT', left) : text('ORDER_LAST_DAY')),
    el('span', '', text('ORDER_READY', Math.min(matchingStock(state, order), order.count), order.count)),
    el('span', 'costs', amount('money', order.reward), amount('reputation', `+${gain}`)),
    el('small', '', text('ORDER_LATE', order.hard ? balance.hardReputationFailed : balance.reputationFailed)),
    button,
  );
}

/** Prijaté zákazky sa dajú odovzdať v dielni aj v meste. */
function acceptedCards(again: (message: string) => void) {
  const { state } = game;
  return state.orders.flatMap((order, index) => {
    if (order.status !== 'accepted') return [];
    const button = el('button', matchingStock(state, order) >= order.count ? 'main' : '', text('DELIVER'));
    button.dataset.key = `order-${index}`;
    button.addEventListener('click', () => {
      const done = deliverOrder(state, index);
      audio.play(done ? 'finish' : 'hit_poor');
      if (done) game.save();
      again(done ? text('ORDER_DONE', order.reward, orderReputation(order)) : text('ORDER_NOT_READY'));
    });
    return [orderCard(order, button)];
  });
}

/** Nástenka v dielni: iba to, čo už kováč sľúbil. */
function showOrders(message = '') {
  const cards = acceptedCards(showOrders);
  showSheet(text('PLACE_BOARD'), [
    ...(cards.length ? cards : [el('p', 'detail', text('NO_ORDERS'))]), el('p', 'detail', text('ORDERS_IN_TOWN')),
  ], [backButton(toWorkshop)], toWorkshop, message, ['skill', 'reputation']);
}

/** Tabuľa v meste: drobná práca, bežná a náročná zákazka, každé ráno nové. */
function showBoard(message = '', afterGame = false) {
  const { state } = game;
  const { job, offers } = state.board;
  const cards: Node[] = [];
  if (job) {
    const [least, most] = balance.jobPay[job.kind];
    const button = el('button', canDoJob(state) ? 'main begin' : 'begin', text(job.kind === 'sharpen' ? 'BUTTON_SHARPEN' : 'BUTTON_REPAIR'), took(jobMinutes(state, job)));
    button.dataset.key = 'job';
    button.addEventListener('click', () => {
      if (!canDoJob(state)) {
        audio.play('hit_poor');
        showBoard(text('NO_TIME'));
        return;
      }
      audio.play('select');
      startForging(jobProduct(job), skillLevel(state), null, 0, false, showJobResult);
    });
    if (afterGame) holdBack(button);
    cards.push(el('div', 'order',
      el('small', '', text('JOB_SMALL')),
      el('strong', '', `${text(job.kind === 'sharpen' ? 'JOB_SHARPEN' : 'JOB_REPAIR')}: ${productName(job.product)}`),
      el('span', '', text('JOB_ABOUT')),
      amount('money', `${least} – ${most}`),
      button));
  }
  offers.forEach((offer, index) => {
    if (offer.status !== 'offered') return;
    const button = el('button', orderPlacesLeft(state) ? 'main' : '', text('ACCEPT'));
    button.dataset.key = `offer-${index}`;
    button.addEventListener('click', () => {
      const done = acceptOffer(state, index);
      audio.play(done ? 'select' : 'hit_poor');
      if (done) game.save();
      showBoard(text(done ? 'ORDER_TAKEN' : 'ORDER_NO_PLACE'));
    });
    cards.push(orderCard(offer, button));
  });
  const accepted = acceptedCards(showBoard);
  const back = () => showPlace('town');
  showSheet(text('PLACE_BOARD'), [
    ...(cards.length ? cards : [el('p', 'detail', text('BOARD_EMPTY'))]),
    el('p', 'detail', text('BOARD_ABOUT')),
    ...(accepted.length ? [el('h3', '', text('ORDER_ACCEPTED')), ...accepted] : []),
  ], [backButton(back)], back, message, ['skill', 'reputation']);
}

const showJobResult = (session: SmithingSession) =>
  showRepaired(session, text('JOB_PAID', finishJob(game.state, session.total)), () => showBoard('', true));

function showRepaired({ total, quality, product, forging, grinding }: SmithingSession, result: string, leave: () => void) {
  game.save();
  const sharpen = !product.spots.length;
  showQuality(`${text(sharpen ? 'JOB_SHARPEN' : 'JOB_REPAIR')}: ${text(productText[product.id])}`, quality);
  piece(product.id, $('result-piece'));
  setText($('result-total'), text('RESULT_TOTAL', total));
  setText($('score-forging'), String(forging.score));
  setText($('score-grinding'), String(grinding.score));
  for (const part of document.querySelectorAll<HTMLElement>('#result .finishing')) part.hidden = true;
  $('result-forging').hidden = sharpen;
  $('result-news').replaceChildren(el('p', '', result));
  leaveResult = leave;
  show('result', leaveResult);
  holdBack($<HTMLButtonElement>('done'));
}

// ---------- Klient pri okienku ----------

const clientText: Record<Visit['kind'], TextKey> = { make: 'CLIENT_MAKE', repair: 'CLIENT_REPAIR', material: 'CLIENT_MATERIAL', food: 'CLIENT_FOOD' };
const wishText: Record<Visit['kind'], TextKey> = { make: 'WISH_MAKE', repair: 'WISH_REPAIR', material: 'WISH_MATERIAL', food: 'WISH_FOOD' };

function visitCard(visit: Visit, ...buttons: HTMLElement[]) {
  const { state } = game;
  const { kind, count, minQuality, status, reward } = visit;
  const face = el('span', 'portrait client');
  setFrame(face, 'clients', clientLook[kind]);
  const left = status === 'waiting' ? visit.days : visit.lastDay - state.day;
  const what = kind === 'repair' ? `${text('JOB_REPAIR')}: ${productName(visit.product)}` : `${count} × ${kind === 'make' ? productName(visit.product) : text(goodText[visit.good])}`;
  return el('div', 'order',
    el('div', 'person', face, el('span', 'info', el('strong', '', text(clientText[kind])), el('small', '', text(wishText[kind])))),
    el('strong', '', what),
    kind !== 'material' && kind !== 'food' && el('span', '', ...withBadges(text('ORDER_QUALITY', `${badgeMark(minQuality)} ${text(qualityText[minQuality])}`))),
    el('span', '', text((['ORDER_LAST_DAY', 'VISIT_TOMORROW', 'VISIT_TWO_DAYS'] as const)[left])),
    kind !== 'repair' && el('span', '', text('ORDER_READY', visitReady(state, visit), count)),
    el('span', 'costs', amount('money', reward), amount('reputation', `+${balance.visitReputation}`)),
    ...buttons,
  );
}

function showVisit(message = '', afterGame = false) {
  const { state } = game;
  const { visit } = state;
  const action = (key: string, label: TextKey, main: boolean, act: () => boolean, done: () => string, failed: TextKey) => {
    const button = el('button', main ? 'main' : '', text(label));
    button.dataset.key = key;
    button.addEventListener('click', () => {
      const answer = done();
      const ok = act();
      audio.play(ok ? 'finish' : 'hit_poor');
      if (ok) game.save();
      showVisit(ok ? answer : text(failed));
    });
    return button;
  };
  const rows: Node[] = [];
  if (visit?.status === 'waiting') {
    rows.push(visitCard(visit,
      action('visit-accept', 'ACCEPT', true, () => acceptVisit(state), () => text('VISIT_TAKEN'), 'NO_TIME'),
      action('visit-refuse', 'REFUSE', false, () => refuseVisit(state), () => text('VISIT_REFUSED', balance.visitRefused), 'NO_TIME')),
    el('p', 'detail', text('VISIT_RULES', balance.visitReputation, balance.visitFailed, balance.visitRefused)));
  } else if (visit?.kind === 'repair') {
    const button = el('button', canRepairVisit(state) ? 'main begin' : 'begin', text('BUTTON_REPAIR'), needTime(jobMinutes(state, visitJob(visit))));
    button.dataset.key = 'visit-repair';
    button.addEventListener('click', () => {
      if (!canRepairVisit(state)) {
        audio.play('hit_poor');
        showVisit(text('NO_TIME'));
        return;
      }
      audio.play('select');
      startForging(jobProduct(visitJob(visit)), skillLevel(state), null, 0, false, showVisitResult);
    });
    if (afterGame) holdBack(button);
    rows.push(visitCard(visit, button));
  } else if (visit) {
    rows.push(visitCard(visit, action('visit-deliver', 'DELIVER', visitReady(state, visit) >= visit.count, () => deliverVisit(state),
      () => text('VISIT_DONE', visit.reward, balance.visitReputation), visit.kind === 'make' ? 'ORDER_NOT_READY' : 'VISIT_NOT_READY')));
  } else rows.push(el('p', 'detail', text('NO_CLIENT')));
  const bonus = rewardBonus(state);
  rows.push(el('h3', '', text('STATUS_NAME')), el('p', 'detail', fameBar()), el('p', 'detail', text('FAME_ABOUT', balance.fameRewardPercent)), ...(bonus ? [el('p', 'detail', text('FAME_NOW', bonus))] : []));
  showSheet(text('PLACE_WINDOW'), rows, [backButton(toWorkshop)], toWorkshop, message);
}

function showVisitResult(session: SmithingSession) {
  const reward = game.state.visit!.reward;
  const done = finishVisitRepair(game.state, session.total);
  showRepaired(session, text(done ? 'VISIT_DONE' : 'VISIT_POOR', reward, balance.visitReputation), () => showVisit('', true));
}

// ---------- Cesta k mestskému kováčovi ----------

const pathSteps: TextKey[] = ['STEP_CASTLE', 'STEP_GUILD', 'STEP_SHOP'];
/** Tri kroky cesty v prehľade: hotový, práve ten a ďalší. */
function pathRows() {
  const { path, reputation } = game.state;
  const now = { closed: 0, offered: 0, castle: 0, guild: 1, shop: 2, done: 3 }[path.stage];
  const given = path.delivered.reduce((sum, count) => sum + count, 0);
  const all = castleWants.reduce((sum, { count }) => sum + count, 0);
  const about = path.stage === 'closed' ? text('CASTLE_CLOSED', balance.castleReputation, reputation)
    : path.stage === 'offered' ? text('HINT_CASTLE')
    : path.stage === 'castle' ? text('CASTLE_PROGRESS', given, all, path.lastDay - game.state.day)
    : path.stage === 'guild' ? text('GUILD_WHEN') : path.stage === 'shop' ? text('SHOP_WHERE') : '';
  return [
    el('h3', '', text('PATH_TITLE')),
    ...pathSteps.map((step, index) => {
      const row = stat(text(step), index < now ? '✓' : `${index + 1}.`, index === now ? about : '');
      row.dataset.key = `path-${index}`;
      return row;
    }),
  ];
}

function showCastle(message = '') {
  const { state } = game;
  const { path } = state;
  const rows: Node[] = [];
  if (path.stage === 'closed') {
    rows.push(el('p', 'detail', text('CASTLE_CLOSED', balance.castleReputation, state.reputation)), fameBar(), el('p', 'detail', text('CASTLE_HINT')));
  } else if (path.stage === 'offered' || path.stage === 'castle') {
    const accepted = path.stage === 'castle';
    const left = path.lastDay - state.day;
    rows.push(el('p', 'detail', text('CASTLE_ABOUT')));
    if (accepted) rows.push(el('p', left < 4 ? 'detail short' : 'detail', left ? text('ORDER_LEFT', left) : text('ORDER_LAST_DAY')));
    else {
      const take = el('button', 'main', text('ACCEPT'));
      take.dataset.key = 'castle-accept';
      take.addEventListener('click', () => {
        acceptCastle(state);
        audio.play('finish');
        game.save();
        showCastle(text('CASTLE_TAKEN', balance.castleDays));
      });
      rows.push(el('p', 'detail', text('CASTLE_RULES', balance.castleDays, balance.castleFailed)), take);
    }
    castleWants.forEach(({ count, minQuality }, index) => {
      const order = castleOrder(state, index);
      const ready = Math.min(matchingStock(state, order), order.count);
      const card = el('div', 'order',
        el('strong', '', `${count} × ${productName(castleProduct(index))}`),
        el('span', '', ...withBadges(text('ORDER_QUALITY', `${badgeMark(minQuality)} ${text(qualityText[minQuality])}`))),
        order.count ? el('span', '', text('CASTLE_GIVEN', path.delivered[index], count)) : el('span', 'finished', text('CASTLE_ALL_GIVEN')));
      if (order.count) card.append(amount('money', text('CASTLE_PAYS', castlePay(index))));
      if (accepted && order.count) {
        const button = el('button', ready ? 'main' : '', text('CASTLE_DELIVER', ready));
        button.dataset.key = `castle-${index}`;
        button.addEventListener('click', () => {
          const given = deliverCastle(state, index);
          audio.play(given ? 'finish' : 'hit_poor');
          if (given) game.save();
          showCastle(!given ? text('ORDER_NOT_READY') : state.path.stage === 'guild' ? '' : text('CASTLE_THANKS', given * castlePay(index)));
        });
        card.append(button);
      }
      rows.push(card);
    });
  } else rows.push(el('p', 'detail', text('CASTLE_DONE')), ...(path.stage === 'guild' ? [el('p', 'detail', text('GUILD_WHEN'))] : []));
  showSheet(text('PLACE_CASTLE'), rows, [backButton(toMap)], toMap, message);
}

const toTown = () => showPlace('town');
const guildProblem: Record<Exclude<GuildCheck, 'ok'>, TextKey> = { not_sunday: 'GUILD_WHEN', tomorrow: 'GUILD_TOMORROW', no_money: 'NO_MONEY', no_time: 'NO_TIME' };

function showGuild(message = '') {
  const { state } = game;
  const product = guildProduct();
  const begin = el('button', canTakeExam(state) === 'ok' ? 'main begin' : 'begin', text('GUILD_START'), el('span', 'costs', needTime(guildMinutes(state)), need('money', balance.guildFee)));
  begin.dataset.key = 'exam';
  begin.addEventListener('click', () => {
    const check = canTakeExam(state);
    audio.play(check === 'ok' ? 'select' : 'hit_poor');
    if (check !== 'ok') return showGuild(text(guildProblem[check]));
    startForging(product, skillLevel(state), null, state.upgrades.anvil, false, showExamResult);
  });
  showSheet(text('PLACE_GUILD'), [
    piece(product.id), el('p', 'detail', text('GUILD_ABOUT', productName(products.indexOf(product)), balance.guildScore)),
    el('p', 'detail', text('GUILD_RULES')), begin, el('p', 'detail', text('GUILD_WHEN')),
  ], [backButton(toTown)], toTown, message);
}

function showExamResult(session: SmithingSession) {
  const passed = finishExam(game.state, session.total);
  game.save();
  const { total, quality, product, forging, quenching, grinding } = session;
  showQuality(text('GUILD_EXAM'), quality);
  piece(product.id, $('result-piece'));
  setText($('result-total'), text('RESULT_TOTAL', total));
  setText($('score-forging'), String(forging.score));
  setText($('score-quenching'), String(quenching.score));
  setText($('score-grinding'), String(grinding.score));
  for (const part of document.querySelectorAll<HTMLElement>('#result .finishing')) part.hidden = false;
  $('result-forging').hidden = false;
  $('result-news').replaceChildren(el('p', '', passed ? text('GUILD_PASSED') : text('GUILD_FAILED', balance.guildScore)));
  leaveResult = () => (passed ? showForSale() : showGuild());
  show('result', leaveResult);
  holdBack($<HTMLButtonElement>('done'));
}

function showForSale(message = '') {
  const { state } = game;
  const { money, wood, nails: needed } = balance.shopCost;
  const buy = el('button', canBuyShop(state) === 'ok' ? 'main begin' : 'begin', text('SHOP_BUY'), el('span', 'costs', needTime(shopMinutes(state)), need('money', money), need('wood', wood), need('nails', needed)));
  buy.dataset.key = 'buy-shop';
  buy.addEventListener('click', () => {
    const check = canBuyShop(state);
    if (check !== 'ok') {
      audio.play('hit_poor');
      showForSale(text(upgradeProblem[check]));
      return;
    }
    buyShop(state);
    audio.play('finish');
    game.save();
    showStory();
  });
  showSheet(text('PLACE_FOR_SALE'), [
    el('p', 'detail', text('SHOP_OFFER')), el('p', 'detail', text('SHOP_ABOUT', balance.shopPricePercent)), buy,
  ], [backButton(toTown)], toTown, message, ['wood', 'nails']);
}

/** Záver: obrázok dielne v meste a čo kováč dokázal. Dá sa kedykoľvek otvoriť znova. */
function showStory() {
  const { state } = game;
  const { totals, path } = state;
  const next = () => showPlace('shop');
  const banner = el('div', 'banner ending');
  showSheet(text('TITLE_TOWN_SMITH'), [
    banner, el('p', 'detail', text('ENDING_1')), el('p', 'detail', text('ENDING_2')),
    stat(text('ENDING_DAY'), shortDay(path.finished), '', 'day'),
    stat(text('STATUS_NAME'), state.reputation, text(fameText[fameLevel(state)]), 'reputation'),
    stat(text('TOTAL_FORGED'), totals.forged), stat(text('TOTAL_ORDERS'), totals.orders), stat(text('TOTAL_CLIENTS'), totals.clients), stat(text('TOTAL_EARNED'), totals.earned),
    el('p', 'detail', text('ENDING_GO_ON')),
  ], [{ label: text('CONTINUE'), main: true, action: next }], next);
  // Obrázok žije, preto sa po návrate z prehľadu kreslí nanovo.
  new Scene(banner).show(endView);
  reopenSheet = showStory;
}

// ---------- Spánok ----------

const sleepDetail = () => [
  ...(game.state.tax ? [line('money', 'bad', text('SLEEP_TAX', game.state.tax, balance.taxPenalty))] : []),
  ...(visitDue() ? [line('client', 'bad', text('SLEEP_VISIT', balance.visitFailed))] : []),
  ...(castleDue() ? [line('castle', 'bad', text('SLEEP_CASTLE', balance.castleFailed))] : []),
  ...(game.state.visit?.status === 'waiting' ? [line('client', 'bad', text('SLEEP_CLIENT', balance.visitRefused))] : []),
  ...(game.state.time < balance.dayEnd ? [line('time', '', text('SLEEP_DETAIL', clock(game.state.time), span(balance.dayEnd - game.state.time)))] : []),
];

type Meal = Exclude<Supper | Drink, 'nothing'>;
const mealEffect = (meal: Meal) => {
  const faster = { ...balance.mealFaster, ...balance.drinkFaster }[meal];
  return faster ? text('MEAL_FASTER', faster) : text('MEAL_NORMAL');
};

const shortEffect = (meal: Meal) => {
  const faster = { ...balance.mealFaster, ...balance.drinkFaster }[meal];
  return faster ? text('SHORT_FASTER', faster) : text('PACE_NORMAL');
};

/** Výber jedla a pitia pred spaním. Vopred je vybraté to najlacnejšie. */
function showSupper(place: PlaceName, supper = plainMeal(game.state), drink = plainDrink(game.state)) {
  const { state } = game;
  const back = () => showPlace(place);
  const choice = <T extends Supper | Drink>(kind: string, options: readonly T[], chosen: T, slower: number, choose: (value: T) => void) =>
    el('div', 'meals', ...options.filter((option) => option === 'nothing' || state.goods[option as Meal]).map((option) => {
      const good = option === 'nothing' ? null : (option as Meal);
      const button = el('button', option === chosen ? 'task main' : 'task',
        good ? el('span', 'costs', icon(good), `${text(goodText[good])} (${state.goods[good]})`) : text('SUPPER_NOTHING'),
        el('small', '', good ? shortEffect(good) : text('SHORT_SLOWER', slower)));
      button.dataset.key = `${kind}-${option}`;
      button.setAttribute('aria-pressed', String(option === chosen));
      button.addEventListener('click', () => {
        audio.play('select');
        choose(option);
      });
      return button;
    }));
  const pace = paceAfter(supper, drink);
  showSheet(text('SUPPER'), [
    ...sleepDetail(),
    el('h3', '', text('EAT')), choice('eat', [...meals, 'nothing'] as const, supper, balance.hungrySlower, (value) => showSupper(place, value, drink)),
    el('h3', '', text('DRINK')), choice('drink', [...drinks, 'nothing'] as const, drink, balance.thirstySlower, (value) => showSupper(place, supper, value)),
    el('p', 'detail', text('INN_SELLS')),
  ], [backButton(back), { label: text('SLEEP_YES'), main: true, action: () => goSleep(place, supper, drink) }], back,
  pace < 100 ? text('MEAL_FASTER', 100 - pace) : pace > 100 ? text('MEAL_SLOWER', pace - 100) : text('MEAL_NORMAL'));
  $('sheet-buttons').className = 'pair';
}

function goSleep(place: PlaceName, supper = plainMeal(game.state), drink = plainDrink(game.state)) {
  const report = sleep(game.state, random, supper, drink);
  audio.play('select');
  game.save();
  const { state } = game;
  const day = weekday(state);
  const lines: HTMLElement[] = [];
  const add = (image: IconName, tone: Tone, message: string) => lines.push(line(image, tone, message));
  for (const [good, faster] of [[supper, supper !== 'nothing' && balance.mealFaster[supper]], [drink, drink !== 'nothing' && balance.drinkFaster[drink]]] as const) {
    if (good !== 'nothing' && faster) add(good, 'good', text('MORNING_BONUS', text(goodText[good]), faster));
  }
  if (!report.ate) add('food', 'bad', text('MORNING_HUNGRY', balance.hungrySlower));
  if (!report.drank) add('water', 'bad', text('MORNING_THIRSTY', balance.thirstySlower));
  if (day === balance.marketDay) add('money', 'good', text('MORNING_MARKET'));
  if (day === balance.weekendFrom) add('beer', '', text('MORNING_SATURDAY'));
  if (day === balance.restDay) add('money', 'warn', text('MORNING_SUNDAY', taxSoFar(state)));
  for (const good of ['eggs', 'milk'] as const) if (report[good]) add(good, 'good', text(good === 'eggs' ? 'MORNING_EGGS' : 'MORNING_MILK', report[good]));
  if (report.vegetables) add('vegetables', 'good', text('MORNING_VEGETABLES'));
  if (report.dry) add('water', 'warn', text('MORNING_DRY', report.dry));
  if (report.withered) add('vegetables', 'bad', text('MORNING_WITHERED', report.withered));
  // Tri rovnaké sliepky stačí ohlásiť raz.
  const old = new Map(report.old.map((animal) => [`${animal.kind} ${animal.left}`, animal]));
  for (const { kind, left } of old.values()) add(kind, left < 0 ? 'bad' : 'warn', text(left > 0 ? 'MORNING_OLD' : left ? 'MORNING_DEAD' : 'MORNING_LAST', text(animalText[kind][1])));
  if (report.clientLost) add('reputation', 'bad', report.clientLost === 'left' ? text('MORNING_CLIENT_LEFT', balance.visitRefused) : text('MORNING_CLIENT_FAILED', balance.visitFailed));
  if (report.clientCame) add('client', 'warn', text('MORNING_CLIENT'));
  if (report.castle === 'came') add('castle', 'warn', text('MORNING_CASTLE'));
  if (report.castle === 'failed') add('reputation', 'bad', text('MORNING_CASTLE_FAILED', balance.castleFailed));
  if (examToday()) add('skill', 'warn', `*${text('HINT_GUILD')}*`);
  if (castleDue()) add('castle', 'warn', `*${text('HINT_CASTLE_LAST')}*`);
  if (report.newWeek) {
    add('money', '', text('MORNING_WEEK'));
    add('people', '', text('MORNING_PEOPLE'));
  }
  if (report.orderFailed) add('reputation', 'bad', text('MORNING_FAILED', report.nameLost));
  // Najprv straty, potom to, čo treba riešiť dnes, a až potom ostatné.
  const rank = (element: HTMLElement) => (element.classList.contains('bad') ? 0 : element.classList.contains('warn') ? 1 : 2);
  lines.sort((a, b) => rank(a) - rank(b));
  lines.unshift(line('time', report.overtime ? 'warn' : '', text(report.overtime ? 'MORNING_LATE' : 'MORNING_UP', clock(state.time))));
  const next = () => (report.collector ? showCollector(report, place) : state.tax ? showTaxDay(place) : showPlace(place));
  showSheet(longDay(state.day), [...lines, ...workLines(report)], [{ label: text('CONTINUE'), main: true, action: next }], next, '', ['food', 'water']);
}

// ---------- Týždeň a dane ----------

const weekLines = () => (['WEEK_MONDAY', 'WEEK_WEDNESDAY', 'WEEK_SUNDAY', 'HOURS_STALLS', 'HOURS_INN'] as const).map((key) => text(key));

/** Okno v pondelok ráno. */
function showTaxDay(place: PlaceName) {
  const { tax } = game.state;
  const later = () => showPlace(place);
  showSheet(text('TAX_DAY'), [
    el('p', 'detail', text('TAX_DAY_ABOUT')), amount('money', tax), el('p', 'detail', text('TAX_DAY_WARNING', balance.taxPenalty)),
  ], [{ label: text('TAX_GO'), main: true, action: () => showPlace('town') }, { label: text('LATER'), action: later }], later);
}

/** Okno v utorok ráno, keď sa v pondelok nezaplatilo. */
function showCollector({ collected }: DayReport, place: PlaceName) {
  const { debt } = game.state;
  const next = () => showPlace(place);
  showSheet(text('COLLECTOR'), [
    el('p', 'detail', text('COLLECTOR_ABOUT', balance.taxPenalty)), amount('money', `−${collected}`),
    ...(debt ? [el('p', 'detail', text('COLLECTOR_DEBT', debt))] : []),
  ], [{ label: text('CONTINUE'), main: true, action: next }], next);
}

function showOffice(message = '') {
  const { state } = game;
  const back = () => showPlace('town');
  const payment = (id: string, title: TextKey, about: string, sum: number, button: TextKey, pay: (state: GameState) => boolean, done: TextKey) => {
    const element = el('button', state.money >= sum ? 'main' : '', text(button));
    element.id = id;
    element.addEventListener('click', () => {
      const paid = pay(state);
      audio.play(paid ? 'finish' : 'hit_poor');
      if (paid) game.save();
      showOffice(text(paid ? done : 'NO_MONEY'));
    });
    return el('div', 'order', el('strong', '', text(title)), el('span', '', about), need('money', sum), element);
  };
  showSheet(text('PLACE_OFFICE'), [
    ...(state.tax ? [payment('pay-tax', 'TAX_TODAY', text('TAX_DAY_WARNING', balance.taxPenalty), state.tax, 'PAY_TAX', payTax, 'TAX_PAID')] : []),
    ...(state.debt ? [payment('pay-debt', 'DEBT', text('DEBT_ABOUT'), state.debt, 'PAY_DEBT', payDebt, 'DEBT_PAID')] : []),
    ...(state.tax || state.debt ? [] : [el('p', 'detail', text('OFFICE_NOTHING'))]),
    stat(text('TAX_SO_FAR'), taxSoFar(state), text('TAX_ABOUT', balance.taxBase, balance.taxShare, state.earned)),
  ], [backButton(back)], back, message);
}

// ---------- Prehľad dielne ----------

const goodUse: Record<Good, TextKey> = {
  milk: 'USE_MILK', goose: 'USE_GOOSE', beer: 'USE_BEER', wine: 'USE_WINE', eggs: 'USE_FOOD', iron: 'USE_IRON', steel: 'USE_STEEL', wood: 'USE_WOOD', food: 'USE_FOOD', water: 'USE_WATER', copper: 'USE_COPPER', meat: 'USE_MEAT',
  nails: 'USE_NAILS', seeds: 'USE_SEEDS', ironOre: 'USE_ORE', copperOre: 'USE_ORE',
};

function stat(name: string | Node, value: string | number, detail = '', image?: IconName) {
  return el('div', 'row stat', image ? icon(image) : null, el('span', 'info', name, detail !== '' && el('small', '', detail)), el('span', 'value', String(value)));
}

const practiceText: Record<Practice, TextKey> = { mine: 'AREA_MINE', forest: 'AREA_FOREST', furnace: 'PRACTICE_FURNACE', yard: 'AREA_YARD', trade: 'PRACTICE_TRADE' };
const practiceNext: Record<Practice, TextKey> = { mine: 'NEXT_TRIPS', forest: 'NEXT_TRIPS', furnace: 'NEXT_FIRINGS', yard: 'NEXT_WORKS', trade: 'NEXT_SALES' };

const overviewTabs = { day: 'TAB_DAY', goods: 'TAB_GOODS', pieces: 'TAB_PIECES', skills: 'TAB_SKILLS', workshop: 'TAB_WORKSHOP' } satisfies Record<string, TextKey>;
type OverviewTab = keyof typeof overviewTabs;
let overviewTab: OverviewTab = 'day';

const overviewRows: Record<OverviewTab, () => Node[]> = {
  day() {
    const { state } = game;
    return [
      stat(text('STATUS_DAY'), shortDay(state.day), text('OVERVIEW_WEEK', daysToNewWeek(state)), 'day'),
      stat(text('STATUS_TIME'), clock(state.time), text('USE_TIME', clock(balance.dayEnd), clock(balance.latest)), 'time'),
      stat(text('PACE'), state.pace === 100 ? text('PACE_NORMAL') : signed(state.pace - 100), text('PACE_ABOUT')),
      stat(text('STATUS_MONEY'), state.money, '', 'money'),
      stat(text('STATUS_NAME'), state.reputation, text('USE_NAME', rewardBonus(state)), 'reputation'),
      fameBar(),
      ...pathRows(),
      el('h3', '', text('TAX')),
      stat(text('TAX_SO_FAR'), taxSoFar(state), text('TAX_ABOUT', balance.taxBase, balance.taxShare, state.earned)),
      ...(state.tax ? [stat(text('TAX_TODAY'), state.tax, text('TAX_WHERE'))] : []),
      ...(state.debt ? [stat(text('DEBT'), state.debt, text('DEBT_ABOUT'))] : []),
      el('h3', '', text('WEEK')),
      ...weekLines().map((line) => el('p', 'detail', line)),
    ];
  },
  goods: () => (Object.keys(goods) as Good[]).map((good) => stat(text(goodText[good]), game.state.goods[good], text(goodUse[good]), good)),
  pieces() {
    const { state } = game;
    const pieces = products.flatMap((_, index) =>
      state.stock[index].flatMap((count, grade) => (count ? [stat(pieceTitle(index, grade), count, gradeName(grade))] : [])));
    return [
      el('h3', '', text('OVERVIEW_PIECES')),
      ...(pieces.length ? pieces : [el('p', 'detail', text('NOTHING_FORGED'))]),
      el('h3', '', text('MASTERY_TITLE')),
      el('p', 'detail', text('MASTERY_ABOUT')),
      ...bySkill.map((product) => {
        const row = stat(text(productText[product.id]), state.made[products.indexOf(product)]);
        row.dataset.key = `mastery-${product.id}`;
        row.querySelector('.info')!.append(el('small', '', ...withBadges(unlocked(state, product) ? masteryText(product) : text('NEEDS_SKILL', product.skillLevel))));
        return row;
      }),
    ];
  },
  skills() {
    const { state } = game;
    const level = skillLevel(state);
    const points = balance.skillLevelPoints;
    const next = points[level];
    const most = balance.maxWorkerLevel;
    return [
      el('p', 'detail', text('SKILLS_ABOUT')),
      el('div', 'row practice', skillRow(text('AREA_SMITHING'), level, state.skillPoints - points[level - 1], next - points[level - 1], next === undefined ? text('SKILL_MASTER') : text('SKILL_NEXT', next - state.skillPoints)),
        el('small', '', text('SMITHING_ABOUT'))),
      ...practices.map((name) => {
        const reached = practiceLevel(state, name);
        const steps = [0, ...balance.practiceFrom[name]];
        const from = steps[reached - 1];
        const row = skillRow(text(practiceText[name]), reached, state.practice[name] - from, steps[reached] - from, reached < most ? text(practiceNext[name], steps[reached] - state.practice[name]) : text('SKILL_MASTER'));
        const bonus = practiceBonus(state, name);
        const effect = bonus ? text(name === 'trade' ? 'BONUS_PRICE' : 'BONUS_TIME', bonus)
          : name === 'trade' ? text('BONUS_PRICE_FIRST', balance.practicePricePercent) : text('BONUS_TIME_FIRST', balance.practiceTimePercent);
        const card = el('div', 'row practice', row, el('small', '', effect));
        card.dataset.key = `practice-${name}`;
        return card;
      }),
    ];
  },
  workshop() {
    const { state } = game;
    const { totals } = state;
    const crew = state.workers.filter((worker) => worker !== null);
    return [
      el('h3', '', text('UPGRADES')),
      ...(Object.keys(upgrades) as Upgrade[]).map((upgrade) => {
        const value = state.upgrades[upgrade];
        return stat(text(upgradeText[upgrade]), text('LEVEL', value, upgrades[upgrade].length), value || upgrade === 'furnace' ? upgradeEffect(upgrade, value) : '');
      }),
      ...(crew.length ? [el('h3', '', text('PLACE_WORKERS'))] : []),
      ...crew.map((worker) => stat(workerName(worker), text(taskText[worker.task]), text(worker.task === 'rest' ? 'EFFECT_REST' : 'WORKER_WAGE', wageFor(worker, worker.task)))),
      el('h3', '', text('TOTALS', shortDay(totals.since))),
      stat(text('TOTAL_FORGED'), totals.forged), stat(text('TOTAL_ORDERS'), totals.orders), stat(text('TOTAL_CLIENTS'), totals.clients), stat(text('TOTAL_EARNED'), totals.earned),
    ];
  },
};

function showOverview(back: () => void, message = '') {
  const tabs = tabBar(overviewTabs, overviewTab, (name) => {
    overviewTab = name;
    showOverview(back);
  });
  tabs.classList.add('many');
  showSheet(text('OVERVIEW'), [tabs, ...overviewRows[overviewTab]()], [backButton(back)], back, message);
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
      ask(text('RESTORE_QUESTION'), text('RESTORE_DETAIL', longDay(result.state.day), longDay(game.state.day)), 'RESTORE_YES', () => restore(result.state), showBackup);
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
  showTitle(); // aj Novinky v novom jazyku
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
      document.fonts.load('16px "Signika Variable"', 'aľščťžýáíéúäôňŕĺď'),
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
