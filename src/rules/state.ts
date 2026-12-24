// Pravidlá dielne: peniaze, energia, zručnosť, trh, zákazky, vylepšenia a dvor. Prenesené zo src/game_state.cpp.
import {
  ANIMAL_SLOTS, animals, balance, buildings, forest, goods, meatOf, mine, nails, products, upgrades,
  type AnimalKind, type Building, type Good, type Product, type Upgrade,
} from './balance';
import type { RandomInt } from './smithing';

export const QUALITIES = 4;
export type OrderStatus = 'empty' | 'offered' | 'accepted';

export interface Order {
  status: OrderStatus;
  product: number;
  count: number;
  minQuality: number;
  days: number; // čas na splnenie po prijatí
  lastDay: number; // posledný platný deň ponuky alebo prijatej zákazky
  reward: number;
}

export interface Animal {
  kind: AnimalKind;
  boughtDay: number;
}

/** Iba čísla a texty, ukladá sa ako JSON. Pri zmene tvaru zvýš SAVE_VERSION v save.ts. */
export interface GameState {
  day: number;
  energy: number;
  money: number;
  goods: Record<Good, number>;
  skillPoints: number;
  reputation: number;
  stock: number[][]; // [výrobok][kvalita]
  demand: number[]; // percentá k cene
  orders: Order[];
  nextOfferDay: number;
  upgrades: Record<Upgrade, number>; // úrovne
  buildings: Record<Building, boolean>;
  plots: number[]; // deň zasadenia, 0 je prázdny záhon
  animals: (Animal | null)[];
}

export type Supper = 'nothing' | 'food' | 'meat';

export interface DayReport {
  newWeek: boolean;
  newOffer: boolean;
  offerExpired: boolean;
  orderFailed: boolean;
  ate: boolean;
  drank: boolean;
  mealEnergy: number;
  yardFood: number; // vajcia a mlieko
  vegetables: boolean; // niektorá zelenina práve dorástla
}

const between = (random: RandomInt, min: number, max: number) => min + random(max - min + 1);

export const emptyOrder = (): Order => ({
  status: 'empty', product: 0, count: 0, minQuality: 0, days: 0, lastDay: 0, reward: 0,
});

const rollDemand = (random: RandomInt) =>
  products.map(() => {
    const steps = (balance.demandMax - balance.demandMin) / balance.demandStep + 1;
    return balance.demandMin + random(steps) * balance.demandStep;
  });

/** Dielňa bez vylepšení a prázdny dvor. */
export const emptySurroundings = () => ({
  upgrades: { prestige: 0, comfort: 0, design: 0 },
  buildings: { coop: false, shed: false },
  plots: Array<number>(balance.plots).fill(0),
  animals: Array<Animal | null>(ANIMAL_SLOTS).fill(null),
});

export function newGame(random: RandomInt): GameState {
  return {
    day: 1,
    energy: balance.energyMax,
    money: 0,
    goods: Object.fromEntries(Object.entries(goods).map(([good, { start }]) => [good, start])) as Record<Good, number>,
    skillPoints: 0,
    reputation: 0,
    stock: products.map(() => Array<number>(QUALITIES).fill(0)),
    demand: rollDemand(random),
    orders: Array.from({ length: balance.maxOrders }, emptyOrder),
    nextOfferDay: balance.firstOfferDay,
    ...emptySurroundings(),
  };
}

export const skillLevel = (state: GameState) =>
  balance.skillLevelPoints.filter((points) => state.skillPoints >= points).length;

export const unlocked = (state: GameState, product: Product) => skillLevel(state) >= product.skillLevel;

export const forgeEnergy = (state: GameState, product: Product) =>
  Math.trunc((product.energy * (100 - state.upgrades.comfort * balance.comfortEnergyPercent)) / 100);

export function addGood(state: GameState, good: Good, count: number) {
  state.goods[good] = Math.min(state.goods[good] + count, balance.maxGoods);
}

export type ForgeCheck = 'ok' | 'locked' | 'no_energy' | 'no_iron' | 'no_wood';

export function canForge(state: GameState, product: Product): ForgeCheck {
  if (!unlocked(state, product)) return 'locked';
  if (state.energy < forgeEnergy(state, product)) return 'no_energy';
  if (state.goods.iron < product.iron) return 'no_iron';
  return state.goods.wood < product.wood ? 'no_wood' : 'ok';
}

/** Minie energiu a materiál, uloží kus alebo klince a vráti získané body zručnosti. */
export function finishForging(state: GameState, product: Product, quality: number) {
  let points: number = balance.skillPoints[quality];
  state.energy -= forgeEnergy(state, product);
  state.goods.iron -= product.iron;
  state.goods.wood -= product.wood;
  if (product === nails) {
    // Polovičná energia oproti podkove, preto aj polovičná skúsenosť.
    points = Math.trunc((points + 1) / 2);
    addGood(state, 'nails', balance.nailsMade[quality]);
  } else {
    ++state.stock[products.indexOf(product)][quality];
  }
  state.skillPoints += points;
  return points;
}

export const price = (state: GameState, product: number, quality: number) =>
  Math.trunc(
    (products[product].basePrice *
      balance.qualityPercent[quality] *
      (100 + state.demand[product] + state.upgrades.design * balance.designPricePercent)) / 10000,
  );

export function buyGood(state: GameState, good: Good) {
  const cost = goods[good].buy;
  if (!cost || state.money < cost || state.goods[good] >= balance.maxGoods) return false;
  state.money -= cost;
  ++state.goods[good];
  return true;
}

export function sellGood(state: GameState, good: Good) {
  if (!goods[good].sell || !state.goods[good]) return false;
  --state.goods[good];
  state.money += goods[good].sell;
  return true;
}

export function sellPiece(state: GameState, product: number, quality: number) {
  if (!state.stock[product][quality]) return false;
  --state.stock[product][quality];
  state.money += price(state, product, quality);
  return true;
}

export const matchingStock = (state: GameState, order: Order) =>
  state.stock[order.product].slice(order.minQuality).reduce((sum, count) => sum + count, 0);

export function acceptOrder(state: GameState, index: number) {
  const order = state.orders[index];
  if (order.status !== 'offered') return false;
  order.status = 'accepted';
  order.lastDay = state.day + order.days;
  return true;
}

export function deliverOrder(state: GameState, index: number) {
  const order = state.orders[index];
  if (order.status !== 'accepted' || matchingStock(state, order) < order.count) return false;
  let left = order.count;
  // Najprv najhoršie vyhovujúce kusy, najlepšie zostanú.
  for (let quality = order.minQuality; left; ++quality) {
    const used = Math.min(state.stock[order.product][quality], left);
    state.stock[order.product][quality] -= used;
    left -= used;
  }
  state.money += order.reward;
  state.reputation += balance.reputationDone;
  state.orders[index] = emptyOrder();
  return true;
}

function addOffer(state: GameState, random: RandomInt) {
  const index = state.orders.findIndex((order) => order.status === 'empty');
  if (index < 0) return false;
  const known = products.map((_, product) => product).filter((product) => unlocked(state, products[product]));
  const product = known[random(known.length)];
  const data = products[product];
  const count = between(random, data.orderMin, data.orderMax);
  const minQuality = random(skillLevel(state) >= balance.masterworkOrdersLevel ? 4 : 3);
  state.orders[index] = {
    status: 'offered',
    product,
    count,
    minQuality,
    days: between(random, balance.orderDaysMin, balance.orderDaysMax),
    lastDay: state.day + balance.offerDays - 1,
    reward: Math.trunc(
      (count *
        data.basePrice *
        balance.qualityPercent[minQuality] *
        (balance.orderRewardPercent + state.upgrades.prestige * balance.prestigeRewardPercent)) / 10000,
    ),
  };
  return true;
}

// ---------- Baňa, les a studňa ----------

/** Minú energiu a uložia, čo sa našlo. */
export function finishMining(state: GameState, points: number) {
  const found = { iron: balance.minedIron(points), copper: balance.minedCopper(points) };
  state.energy -= mine.energy;
  addGood(state, 'iron', found.iron);
  addGood(state, 'copper', found.copper);
  return found;
}

export function finishCutting(state: GameState, points: number) {
  const found = { wood: balance.cutWood(points) };
  state.energy -= forest.energy;
  addGood(state, 'wood', found.wood);
  return found;
}

export function drawWater(state: GameState) {
  if (state.goods.water >= balance.maxWater) return false;
  ++state.goods.water;
  return true;
}

// ---------- Vylepšenia ----------

export type UpgradeCheck = 'ok' | 'finished' | 'no_reputation' | 'no_money' | 'no_material';

export function canUpgrade(state: GameState, upgrade: Upgrade): UpgradeCheck {
  const cost = upgrades[upgrade][state.upgrades[upgrade]];
  if (!cost) return 'finished';
  if (state.reputation < cost.reputation) return 'no_reputation';
  if (state.money < cost.money) return 'no_money';
  const { wood, iron, copper } = state.goods;
  return wood < cost.wood || iron < cost.iron || copper < cost.copper ? 'no_material' : 'ok';
}

export function buyUpgrade(state: GameState, upgrade: Upgrade) {
  if (canUpgrade(state, upgrade) !== 'ok') return false;
  const cost = upgrades[upgrade][state.upgrades[upgrade]];
  state.money -= cost.money;
  state.goods.wood -= cost.wood;
  state.goods.iron -= cost.iron;
  state.goods.copper -= cost.copper;
  ++state.upgrades[upgrade];
  return true;
}

// ---------- Dvor ----------

/** Dni do zberu, 0 je zrelé. */
export const vegetablesLeft = (state: GameState, plot: number) =>
  Math.max(state.plots[plot] + balance.vegetablesDays - state.day, 0);

export function plant(state: GameState, plot: number) {
  if (state.plots[plot] || !state.goods.seeds) return false;
  --state.goods.seeds;
  state.plots[plot] = state.day;
  return true;
}

export function harvest(state: GameState, plot: number) {
  if (!state.plots[plot] || vegetablesLeft(state, plot)) return false;
  state.plots[plot] = 0;
  addGood(state, 'food', balance.vegetablesFood);
  return true;
}

export function build(state: GameState, building: Building) {
  const cost = buildings[building];
  if (state.buildings[building] || state.goods.wood < cost.wood || state.goods.nails < cost.nails) return false;
  state.goods.wood -= cost.wood;
  state.goods.nails -= cost.nails;
  state.buildings[building] = true;
  return true;
}

export const animalAge = (state: GameState, animal: Animal) => state.day - animal.boughtDay;
export const isAdult = (state: GameState, animal: Animal) => animalAge(state, animal) >= balance.adultDays;

/** Poradové čísla miest, ktoré patria stavbe. */
export const slotsOf = (building: Building) =>
  Array.from({ length: buildings[building].slots }, (_, index) => buildings[building].firstSlot + index);

export function buyAnimal(state: GameState, kind: AnimalKind) {
  const { building, price: cost } = animals[kind];
  const slot = slotsOf(building).find((index) => !state.animals[index]);
  if (!state.buildings[building] || state.money < cost || slot === undefined) return false;
  state.animals[slot] = { kind, boughtDay: state.day };
  state.money -= cost;
  return true;
}

/** Vráti množstvo mäsa. */
export function slaughter(state: GameState, slot: number) {
  const animal = state.animals[slot];
  if (!animal) return 0;
  const meat = meatOf(animal.kind, animalAge(state, animal));
  addGood(state, 'meat', meat);
  state.animals[slot] = null;
  return meat;
}

// ---------- Noc ----------

export function sleep(state: GameState, random: RandomInt, supper: Supper = 'food'): DayReport {
  const report: DayReport = {
    newWeek: false, newOffer: false, offerExpired: false, orderFailed: false,
    ate: false, drank: false, mealEnergy: 0, yardFood: 0, vegetables: false,
  };
  ++state.day;
  state.energy = balance.energyMax + state.upgrades.comfort * balance.comfortSleepEnergy;
  if (supper !== 'nothing' && state.goods[supper]) {
    --state.goods[supper];
    report.ate = true;
    report.mealEnergy = supper === 'meat' ? balance.meatEnergy : balance.foodEnergy;
    state.energy += report.mealEnergy;
  }
  if (state.goods.water) {
    --state.goods.water;
    report.drank = true;
    state.energy += balance.waterEnergy;
  }

  for (const animal of state.animals) if (animal && isAdult(state, animal)) report.yardFood += animals[animal.kind].dailyFood;
  addGood(state, 'food', report.yardFood);
  report.vegetables = state.plots.some((planted) => planted > 0 && planted + balance.vegetablesDays === state.day);

  if ((state.day - 1) % balance.daysPerWeek === 0) {
    state.demand = rollDemand(random);
    report.newWeek = true;
  }

  state.orders.forEach((order, index) => {
    if (order.status === 'empty' || state.day <= order.lastDay) return;
    if (order.status === 'accepted') {
      state.reputation -= balance.reputationFailed;
      report.orderFailed = true;
    } else {
      report.offerExpired = true;
    }
    state.orders[index] = emptyOrder();
  });

  if (state.day >= state.nextOfferDay) {
    const { prestige } = state.upgrades;
    report.newOffer = addOffer(state, random);
    state.nextOfferDay = state.day + between(random, balance.prestigeGapMin[prestige], balance.prestigeGapMax[prestige]);
  }
  return report;
}

/** Iba skúšobný režim. */
export function addTestGoods(state: GameState) {
  state.money += balance.testMoney;
  state.skillPoints += balance.testSkill;
  state.reputation += balance.testReputation;
  for (const good of Object.keys(goods) as Good[]) addGood(state, good, balance.testGoods);
  state.goods.water = balance.maxWater;
}
