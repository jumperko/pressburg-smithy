// Pravidlá dielne: peniaze, energia, zručnosť, trh a zákazky. Prenesené zo src/game_state.cpp.
import { balance, goods, products, type Good } from './balance';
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
}

export interface DayReport {
  newWeek: boolean;
  newOffer: boolean;
  offerExpired: boolean;
  orderFailed: boolean;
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

export function newGame(random: RandomInt): GameState {
  return {
    day: 1,
    energy: balance.energyMax,
    money: 0,
    goods: { iron: goods.iron.start, wood: goods.wood.start },
    skillPoints: 0,
    reputation: 0,
    stock: products.map(() => Array<number>(QUALITIES).fill(0)),
    demand: rollDemand(random),
    orders: Array.from({ length: balance.maxOrders }, emptyOrder),
    nextOfferDay: balance.firstOfferDay,
  };
}

export const skillLevel = (state: GameState) =>
  balance.skillLevelPoints.filter((points) => state.skillPoints >= points).length;

export const unlocked = (state: GameState, product: number) => skillLevel(state) >= products[product].skillLevel;

export type ForgeCheck = 'ok' | 'locked' | 'no_energy' | 'no_iron' | 'no_wood';

export function canForge(state: GameState, product: number): ForgeCheck {
  const data = products[product];
  if (!unlocked(state, product)) return 'locked';
  if (state.energy < data.energy) return 'no_energy';
  if (state.goods.iron < data.iron) return 'no_iron';
  return state.goods.wood < data.wood ? 'no_wood' : 'ok';
}

/** Minie energiu a materiál, uloží kus a vráti získané body zručnosti. */
export function finishForging(state: GameState, product: number, quality: number) {
  const data = products[product];
  const points = balance.skillPoints[quality];
  state.energy -= data.energy;
  state.goods.iron -= data.iron;
  state.goods.wood -= data.wood;
  ++state.stock[product][quality];
  state.skillPoints += points;
  return points;
}

export const price = (state: GameState, product: number, quality: number) =>
  Math.trunc((products[product].basePrice * balance.qualityPercent[quality] * (100 + state.demand[product])) / 10000);

export function buyGood(state: GameState, good: Good) {
  const cost = goods[good].buy;
  if (state.money < cost || state.goods[good] >= balance.maxGoods) return false;
  state.money -= cost;
  ++state.goods[good];
  return true;
}

export function sellGood(state: GameState, good: Good) {
  if (!state.goods[good]) return false;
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
  const known = products.map((_, product) => product).filter((product) => unlocked(state, product));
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
      (count * data.basePrice * balance.qualityPercent[minQuality] * balance.orderRewardPercent) / 10000,
    ),
  };
  return true;
}

export function sleep(state: GameState, random: RandomInt): DayReport {
  const report: DayReport = { newWeek: false, newOffer: false, offerExpired: false, orderFailed: false };
  ++state.day;
  state.energy = balance.energyMax;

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
    report.newOffer = addOffer(state, random);
    state.nextOfferDay = state.day + between(random, balance.offerGapMin, balance.offerGapMax);
  }
  return report;
}

/** Iba skúšobný režim. */
export function addTestGoods(state: GameState) {
  state.money += balance.testMoney;
  state.skillPoints += balance.testSkill;
  state.reputation += balance.testReputation;
  for (const good of Object.keys(goods) as Good[]) {
    state.goods[good] = Math.min(state.goods[good] + balance.testGoods, balance.maxGoods);
  }
}
