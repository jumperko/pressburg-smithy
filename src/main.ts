import './style.css';
import { Game, keepStorage, random, testMode } from './game/game';
import type { GatheringKind } from './game/gathering';
import type { SmithingSession } from './game/session';
import { news } from './news';
import {
  animals, balance, buildings, forest, goods, meatOf, mine, nails, products, upgrades,
  type AnimalKind, type Building, type Good, type Product, type Upgrade,
} from './rules/balance';
import type { Quality } from './rules/smithing';
import {
  acceptOrder, addTestGoods, animalAge, build, buyAnimal, buyGood, buyUpgrade, canForge, canUpgrade, deliverOrder,
  drawWater, finishCutting, finishForging, finishMining, forgeEnergy, harvest, isAdult, matchingStock, newGame, plant,
  price, sellGood, sellPiece, skillLevel, slaughter, sleep, slotsOf, unlocked, vegetablesLeft,
  type Animal, type ForgeCheck, type GameState, type Supper, type UpgradeCheck,
} from './rules/state';
import { languages, setLanguage, text, type Language, type TextKey } from './texts';
import { Audio, canVibrate } from './ui/audio';
import { readBackup, saveBackup } from './ui/backup';
import { $, amount, el, icon, piece, setText, type IconName } from './ui/dom';
import { loadPictures, pictures, spriteInfo } from './ui/pictures';
import { PICTURE, places, plotLabel, type Decor, type PlaceName, type Spot } from './ui/places';
import { pause, setupPlay, startForging, startGathering } from './ui/play';
import { loadSettings, saveSettings } from './ui/settings';
import { setupTouch } from './ui/touch';
import { watchUpdates } from './ui/updates';

const settings = loadSettings();
const audio = new Audio(settings);
const game = new Game(() => notice('save-failed'));

const productText: Record<Product['id'], TextKey> = { horseshoe: 'PRODUCT_HORSESHOE', sword: 'PRODUCT_SWORD', nails: 'PRODUCT_NAILS' };
const goodText: Record<Good, TextKey> = {
  iron: 'GOOD_IRON', wood: 'GOOD_WOOD', food: 'GOOD_FOOD', water: 'GOOD_WATER', copper: 'GOOD_COPPER', meat: 'GOOD_MEAT',
  nails: 'GOOD_NAILS', seeds: 'GOOD_SEEDS',
};
const animalText: Record<AnimalKind, [young: TextKey, adult: TextKey]> = {
  chicken: ['CHICK', 'HEN'], pig: ['PIGLET', 'PIG'], cow: ['CALF', 'COW'],
};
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

/** Deň, energia a peniaze vždy, k nim to, čo treba na danej obrazovke. */
function showStatus(more: IconName[] = []) {
  const { state } = game;
  const values: Partial<Record<IconName, number>> = {
    ...state.goods, day: state.day, energy: state.energy, money: state.money, skill: skillLevel(state), reputation: state.reputation,
  };
  for (const bar of document.querySelectorAll('.status')) {
    bar.replaceChildren(...(['day', 'energy', 'money', ...more] as IconName[]).map((name) => amount(name, values[name] ?? 0)));
  }
}

// ---------- Hlavná ponuka ----------

function showTitle() {
  $('continue').hidden = !game.saved;
  $('new-game').classList.toggle('main', !game.saved);
  $('test-note').hidden = !testMode;
  const fresh = game.saved && settings.seenNews !== news[0].version;
  setText($('news'), text(fresh ? 'NEWS_NEW' : 'NEWS'));
  $('news').classList.toggle('main', fresh);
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
  else ask(text('ERASE_QUESTION'), text('ERASE_DETAIL', game.state.day), 'ERASE_YES', startNewGame, showTitle);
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

let currentPlace: PlaceName = 'map';

function showPlace(name: PlaceName, message = text('HINT_PLACE')) {
  currentPlace = name;
  const place = places[name];
  const back = () => (name === 'map' ? showTitle() : showPlace('map'));
  const view = $('view');
  view.style.backgroundImage = `url("${pictures[place.picture].src}")`;
  view.replaceChildren(
    ...(place.decor?.(game.state) ?? []).map(decorPicture),
    ...place.spots.map((spot) => spotButton(name, spot)),
  );
  setText($('place-name'), text(place.title));
  setText($('place-message'), message);
  setText($('place-back'), text(place.back));
  $('place-back').onclick = () => {
    audio.play('select');
    back();
  };
  $('test-tools').hidden = !testMode;
  showStatus(place.status);
  show('place', back);
  fitScene();
}

const percent = (value: number, whole: number) => `${(value / whole) * 100}%`;

function decorPicture({ sprite, frame, x, y }: Decor) {
  const { width, height, frames } = spriteInfo[sprite];
  const element = el('span', 'decor');
  Object.assign(element.style, {
    left: percent(x, PICTURE.width),
    top: percent(y, PICTURE.height),
    width: percent(width, PICTURE.width),
    height: percent(height, PICTURE.height),
    backgroundImage: `url("${pictures[sprite].src}")`,
    backgroundSize: `100% ${frames * 100}%`,
    backgroundPositionY: percent(frame, frames - 1),
  });
  return element;
}

function spotButton(place: PlaceName, spot: Spot) {
  const closed = spot.target === 'closed';
  const waiting = spot.target === 'orders' ? game.state.orders.filter((order) => order.status !== 'empty').length : 0;
  const plot = spot.target.startsWith('plot') ? Number(spot.target.slice(4)) : -1;
  const label = plot < 0 ? text(spot.label) : plotLabel(game.state, plot);
  const sign = el('span', 'sign', closed && icon('lock'), waiting ? `${label} (${waiting})` : label);
  const button = el('button', closed ? 'spot closed' : 'spot', sign);
  const [left, top, right, bottom] = spot.area;
  button.style.left = percent(left, PICTURE.width);
  button.style.top = percent(top, PICTURE.height);
  button.style.width = percent(right - left, PICTURE.width);
  button.style.height = percent(bottom - top, PICTURE.height);
  button.addEventListener('click', () => {
    if (plot >= 0) usePlot(plot);
    else if (spot.target === 'water') takeWater();
    else {
      audio.play(closed ? 'hit_poor' : 'select');
      openTarget(place, spot);
    }
  });
  return button;
}

function openTarget(place: PlaceName, { target, label }: Spot) {
  switch (target) {
    case 'closed': return setText($('place-message'), text('CLOSED_YET', text(label)));
    case 'forge': return showForge();
    case 'orders': return showOrders();
    case 'market': return showMarket();
    case 'sleep': return askSleep(place);
    case 'bench': return showBench();
    case 'mine':
    case 'forest': return showGathering(target);
    case 'coop':
    case 'shed': return game.state.buildings[target] ? showAnimals(target) : showBuild(target);
    case 'well': return showPlace('well', wellMessage());
    default: return showPlace(target as PlaceName);
  }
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
  showPlace(currentPlace);
});
$('test-day').addEventListener('click', () => goSleep(currentPlace));

// ---------- Zoznamy ----------

interface SheetButton {
  label: string;
  main?: boolean;
  action: () => void;
}

function showSheet(title: string, rows: Node[], buttons: SheetButton[], back: () => void, message = '', status: IconName[] = []) {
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
  showStatus(status);
  show('sheet', back);
  list.scrollTop = scroll;
  if (focused) list.querySelector<HTMLElement>(`[data-key="${focused}"]`)?.focus({ preventScroll: true });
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

function showForge(message = '') {
  const { state } = game;
  const rows = [...products, nails].map((product) => {
    const open = unlocked(state, product);
    const costs = open
      ? el('span', 'costs', amount('energy', forgeEnergy(state, product)), amount('iron', product.iron), amount('wood', product.wood))
      : el('span', 'costs', icon('lock'), text('NEEDS_SKILL', product.skillLevel));
    const button = el('button', open ? 'product' : 'product closed', piece(product.id), el('span', 'info', text(productText[product.id]), product === nails && el('small', '', text('NAILS_USE')), costs));
    button.id = `forge-${product.id}`;
    button.addEventListener('click', () => {
      const check = canForge(state, product);
      audio.play(check === 'ok' ? 'select' : 'hit_poor');
      if (check === 'ok') startForging(product, skillLevel(state), showResult);
      else showForge(check === 'locked' ? text('NEEDS_SKILL', product.skillLevel) : text(forgeProblem[check]));
    });
    return button;
  });
  showSheet(text('CHOOSE_PRODUCT'), rows, [backButton(toWorkshop)], toWorkshop, message, ['iron', 'wood', 'skill']);
}

function showResult(finished: SmithingSession) {
  const { state } = game;
  const { quality, total, forging, quenching, grinding, product } = finished;
  const oldLevel = skillLevel(state);
  const nailsBefore = state.goods.nails;
  const points = finishForging(state, product, qualities.indexOf(quality));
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
  for (const part of document.querySelectorAll<HTMLElement>('#result .finishing')) part.hidden = !product.quenchDips;
  const gained = [text('SKILL_GAINED', points)];
  if (product === nails) gained.unshift(text('FOUND', text('GOOD_NAILS'), state.goods.nails - nailsBefore));
  if (level !== oldLevel) {
    gained.push(text('NEW_SKILL', level));
    products.forEach((value, index) => value.skillLevel === level && gained.push(text('NEW_PRODUCT', productName(index))));
  }
  $('result-news').replaceChildren(...gained.map((line) => el('p', '', line)));
  show('result', () => showForge());
  holdBack($<HTMLButtonElement>('done'));
}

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
  showForge();
});

// ---------- Baňa a les ----------

const toMap = () => showPlace('map');

function showGathering(kind: GatheringKind, message = '', afterGame = false) {
  const mining = kind === 'mine';
  const { energy } = mining ? mine : forest;
  const banner = el('div', 'banner');
  banner.style.backgroundImage = `url("${pictures[mining ? 'bg_mine' : 'bg_forest'].src}")`;
  const begin = el('button', 'main begin', text(mining ? 'MINE_START' : 'FOREST_START'), amount('energy', energy));
  begin.addEventListener('click', () => {
    if (game.state.energy < energy) {
      audio.play('hit_poor');
      showGathering(kind, text('NO_ENERGY'));
      return;
    }
    audio.play('select');
    startGathering(kind, (points) => {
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
    [backButton(toMap)], toMap, message, mining ? ['iron', 'copper'] : ['wood'],
  );
}

// ---------- Studňa ----------

const wellMessage = () => text('WELL_WATER', game.state.goods.water, balance.maxWater);

function takeWater() {
  const drawn = drawWater(game.state);
  audio.play(drawn ? 'splash' : 'hit_poor');
  if (drawn) game.save();
  showPlace('well', drawn ? wellMessage() : text('WELL_FULL'));
}

// ---------- Pracovný stôl ----------

const upgradeText: Record<Upgrade, TextKey> = { prestige: 'PRESTIGE', comfort: 'COMFORT', design: 'DESIGN' };
const upgradeProblem: Record<Exclude<UpgradeCheck, 'ok'>, TextKey> = {
  finished: 'UPGRADE_FINISHED', no_reputation: 'NO_NAME', no_money: 'NO_MONEY', no_material: 'NO_MATERIAL',
};
const upgradeEffect = (upgrade: Upgrade, level: number) =>
  upgrade === 'prestige' ? text('PRESTIGE_EFFECT', level * balance.prestigeRewardPercent)
  : upgrade === 'comfort' ? text('COMFORT_EFFECT', level * balance.comfortEnergyPercent, level * balance.comfortSleepEnergy)
  : text('DESIGN_EFFECT', level * balance.designPricePercent);

function showBench(message = '') {
  const { state } = game;
  const cards = (Object.keys(upgrades) as Upgrade[]).map((upgrade) => {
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
        showBench(text(upgradeProblem[check]));
        return;
      }
      buyUpgrade(state, upgrade);
      audio.play('finish');
      game.save();
      showBench(text('UPGRADE_DONE'));
    });
    card.append(
      el('span', '', text('NEXT_LEVEL', upgradeEffect(upgrade, level + 1))),
      el('span', 'costs', amount('money', cost.money), amount('wood', cost.wood), amount('iron', cost.iron), cost.copper > 0 && amount('copper', cost.copper)),
      ...(cost.reputation ? [el('span', '', text('NAME_NEEDED', cost.reputation))] : []),
      button,
    );
    return card;
  });
  showSheet(text('UPGRADES'), cards, [backButton(toWorkshop)], toWorkshop, message, ['wood', 'iron', 'copper', 'reputation']);
}

// ---------- Dvor ----------

const toYard = () => showPlace('yard');
const animalName = (animal: Animal) => text(animalText[animal.kind][Number(isAdult(game.state, animal))]);

function usePlot(plot: number) {
  const { state } = game;
  let message: string;
  let done = true;
  if (harvest(state, plot)) message = text('HARVESTED', balance.vegetablesFood);
  else if (state.plots[plot]) {
    message = text('GROWING', vegetablesLeft(state, plot));
    done = false;
  } else if (plant(state, plot)) message = text('PLANTED', balance.vegetablesDays);
  else {
    message = text('NO_SEEDS');
    done = false;
  }
  audio.play(done ? 'chop' : 'hit_poor', 0.6);
  if (done) game.save();
  showPlace('yard', message);
}

const buildingText = { coop: ['PLACE_COOP', 'BUILD_COOP'], shed: ['PLACE_SHED', 'BUILD_SHED'] } satisfies Record<Building, TextKey[]>;

function showBuild(building: Building, message = '') {
  const { wood, nails: nailsCost } = buildings[building];
  const button = el('button', 'main begin', text('BUILD'), el('span', 'costs', amount('wood', wood), amount('nails', nailsCost)));
  button.addEventListener('click', () => {
    if (!build(game.state, building)) {
      audio.play('hit_poor');
      showBuild(building, text('NO_MATERIAL'));
      return;
    }
    audio.play('finish');
    game.save();
    showPlace('yard', text('BUILT'));
  });
  const [title, about] = buildingText[building];
  showSheet(text(title), [el('p', 'detail', text(about)), button], [backButton(toYard)], toYard, message, ['wood', 'nails']);
}

function showAnimals(building: Building, message = '') {
  const { state } = game;
  const again = () => showAnimals(building);
  const rows = slotsOf(building).map((slot) => {
    const animal = state.animals[slot];
    if (!animal) return el('div', 'row', el('span', 'info', text('EMPTY_PLACE'), el('small', '', text('EMPTY_ABOUT'))));
    const meat = meatOf(animal.kind, animalAge(state, animal));
    const { dailyFood } = animals[animal.kind];
    const button = el('button', 'narrow', text('SLAUGHTER'));
    button.addEventListener('click', () => {
      audio.play('select');
      ask(text('SLAUGHTER_QUESTION', animalName(animal)), text('SLAUGHTER_DETAIL', meat), 'SLAUGHTER', () => {
        slaughter(state, slot);
        audio.play('chop');
        game.save();
        showAnimals(building, text('FOUND', text('GOOD_MEAT'), meat));
      }, again);
    });
    return el('div', 'row', el('span', 'info', animalName(animal),
      el('small', '', text('ANIMAL_AGE', animalAge(state, animal))),
      el('small', '', text('ANIMAL_MEAT', meat)),
      isAdult(state, animal) && dailyFood > 0 && el('small', '', text('ANIMAL_FOOD', dailyFood))), button);
  });
  showSheet(text(buildingText[building][0]), rows, [backButton(toYard)], toYard, message, ['food', 'meat']);
}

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
  const buying = names.filter((good) => goods[good].buy).map((good) =>
    row(`buy-${good}`, text(goodText[good]), state.goods[good], 'MARKET_BUY', goods[good].buy, true, () => {
      const poor = state.money < goods[good].buy;
      const done = buyGood(state, good);
      trade(done, done ? text('BOUGHT', text(goodText[good])) : text(poor ? 'NO_MONEY' : 'STORE_FULL'), shown);
    }),
  );
  const owned = (key: string, count: number) => {
    if (count) shown.add(key);
    return shown.has(key);
  };
  const selling = names.filter((good) => goods[good].sell && owned(`sell-${good}`, state.goods[good])).map((good) =>
    row(`sell-${good}`, text(goodText[good]), state.goods[good], 'MARKET_SELL', goods[good].sell, state.goods[good] > 0, () =>
      trade(sellGood(state, good), text('SOLD', goods[good].sell), shown),
    ),
  );
  const pieces: Node[] = [];
  products.forEach((product, index) =>
    state.stock[index].forEach((count, quality) => {
      const key = `${product.id}-${quality}`;
      if (!owned(key, count)) return;
      const cost = price(state, index, quality);
      const name = el('span', '', `${productName(index)} · ${text(qualityText[quality])}`);
      pieces.push(
        row(key, name, count, 'MARKET_SELL', cost, count > 0, () => trade(sellPiece(state, index, quality), text('SOLD', cost), shown)),
      );
    }),
  );
  const young = (Object.keys(animals) as AnimalKind[]).filter((kind) => state.buildings[animals[kind].building]).map((kind) => {
    const { price: cost, building } = animals[kind];
    const slots = slotsOf(building);
    const used = slots.filter((slot) => state.animals[slot]).length;
    const name = text(animalText[kind][0]);
    const button = el('button', '', text('MARKET_BUY'), amount('money', cost));
    button.dataset.key = `buy-${kind}`;
    button.addEventListener('click', () => {
      const poor = state.money < cost;
      const done = buyAnimal(state, kind);
      trade(done, done ? text('BOUGHT', name) : text(poor ? 'NO_MONEY' : 'NO_PLACE'), shown);
    });
    return el('div', 'row', el('span', 'info', name, el('small', '', text('MARKET_PLACES', used, slots.length))), button);
  });
  const back = () => showPlace('town');
  showSheet(text('PLACE_MARKET'), [
    el('h3', '', text('MARKET_DEMAND')), el('div', 'demands', ...demand),
    el('h3', '', text('MARKET_SELL')),
    ...(pieces.length ? pieces : [el('p', 'detail', text('NOTHING_FORGED'))]),
    ...selling,
    el('h3', '', text('MARKET_BUY')), ...buying,
    ...(young.length ? [el('h3', '', text('MARKET_ANIMALS')), ...young] : []),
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
  showSheet(text('PLACE_BOARD'), cards.length ? cards : [el('p', 'detail', text('NO_ORDERS'))], [backButton(toWorkshop)], toWorkshop, message, ['skill', 'reputation']);
}

// ---------- Spánok ----------

function askSleep(place: PlaceName) {
  if (game.state.goods.meat) showSupper(place);
  else if (!game.state.energy) goSleep(place);
  else ask(text('SLEEP_QUESTION'), text('SLEEP_DETAIL', game.state.energy), 'SLEEP_YES', () => goSleep(place), () => showPlace(place));
}

/** Pýta sa, iba keď je mäso. Bežné jedlo sa zje samo. */
function showSupper(place: PlaceName) {
  const { state } = game;
  const back = () => showPlace(place);
  const meal = (supper: Supper, label: string, energy = 0) => {
    const button = el('button', 'begin', label, ...(energy ? [amount('energy', `+${energy}`)] : []));
    button.addEventListener('click', () => goSleep(place, supper));
    return button;
  };
  showSheet(text('SUPPER'), [
    ...(state.energy ? [el('p', 'detail', text('SLEEP_DETAIL', state.energy))] : []),
    meal('meat', text('GOOD_MEAT'), balance.meatEnergy),
    ...(state.goods.food ? [meal('food', text('GOOD_FOOD'), balance.foodEnergy)] : []),
    meal('nothing', text('SUPPER_NOTHING')),
  ], [backButton(back)], back, '', ['meat', 'food', 'water']);
}

function goSleep(place: PlaceName, supper: Supper = 'food') {
  const report = sleep(game.state, random, supper);
  audio.play('select');
  game.save();
  const { comfort } = game.state.upgrades;
  const lines: string[] = [];
  if (!report.ate && !report.drank && !comfort) lines.push(text('MORNING_RESTED'));
  if (report.ate) lines.push(text('MORNING_ATE', report.mealEnergy));
  if (report.drank) lines.push(text('MORNING_DRANK', balance.waterEnergy));
  if (comfort) lines.push(text('MORNING_BED', comfort * balance.comfortSleepEnergy));
  if (report.yardFood) lines.push(text('MORNING_YARD', report.yardFood));
  if (report.vegetables) lines.push(text('MORNING_VEGETABLES'));
  if (report.newWeek) lines.push(text('MORNING_WEEK'));
  if (report.newOffer) lines.push(text('MORNING_OFFER'));
  if (report.offerExpired) lines.push(text('MORNING_EXPIRED'));
  if (report.orderFailed) lines.push(text('MORNING_FAILED', balance.reputationFailed));
  const next = () => showPlace(place);
  showSheet(text('DAY', game.state.day), lines.map((line) => el('p', 'detail', line)), [{ label: text('CONTINUE'), main: true, action: next }], next, '', ['food', 'water']);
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
      ask(text('RESTORE_QUESTION'), text('RESTORE_DETAIL', result.state.day, game.state.day), 'RESTORE_YES', () => restore(result.state), showBackup);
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
