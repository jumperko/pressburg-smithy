// Prenesené zo src/tests.cpp: test_economy, test_orders, test_long_game (časti etapy W2).
import { describe, expect, it } from 'vitest';
import { balance, goods, products } from '../src/rules/balance';
import type { RandomInt } from '../src/rules/smithing';
import {
  acceptOrder, addTestGoods, buyGood, canForge, deliverOrder, finishForging, newGame, price, sellGood, sellPiece,
  skillLevel, sleep, unlocked,
} from '../src/rules/state';

export function seeded(seed = 1): RandomInt {
  let state = seed;
  return (limit) => {
    state = (Math.imul(state, 1103515245) + 12345) >>> 0;
    return (state >>> 8) % limit;
  };
}
const COMMON = 1;

describe('hospodárenie', () => {
  it('nová hra', () => {
    const state = newGame(seeded());
    expect(state).toMatchObject({ day: 1, energy: 100, money: 0, goods: { iron: 5, wood: 5 } });
    expect(unlocked(state, 0)).toBe(true);
    expect(unlocked(state, 1)).toBe(false);
  });

  it('energia, železo a drevo obmedzujú kovanie', () => {
    const state = newGame(seeded());
    for (let i = 0; i < 5; ++i) finishForging(state, 0, COMMON);
    expect(state).toMatchObject({ energy: 0, goods: { iron: 0, wood: 0 } });
    expect(canForge(state, 0)).toBe('no_energy');
    sleep(state, seeded());
    expect(state.energy).toBe(100);
    expect(canForge(state, 0)).toBe('no_iron');
    state.goods.iron = 9;
    expect(canForge(state, 0)).toBe('no_wood');
    expect(canForge(state, 1)).toBe('locked');
  });

  it('meč sa odomkne po 10 bežných podkovách', () => {
    const state = newGame(seeded());
    state.skillPoints = 18;
    expect(finishForging(state, 0, COMMON)).toBe(2);
    expect(unlocked(state, 1)).toBe(true);
  });

  it('úrovne zručnosti od 0, 20, 50, 90 a 140 bodov', () => {
    const state = newGame(seeded());
    const at = (points: number) => ((state.skillPoints = points), skillLevel(state));
    expect([0, 19, 20, 49, 50, 89, 90, 139, 140, 999].map(at)).toEqual([1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
  });

  it('ceny podľa kvality a dopytu', () => {
    const state = newGame(seeded());
    state.demand = [0, 40];
    expect([0, 1, 2, 3].map((quality) => price(state, 0, quality))).toEqual([18, 24, 31, 40]);
    expect(price(state, 1, 3)).toBe(214);
  });

  it('nákup a predaj', () => {
    const state = newGame(seeded());
    expect(buyGood(state, 'iron')).toBe(false);
    expect(sellGood(state, 'iron')).toBe(true);
    expect(state.money).toBe(6);
    expect(buyGood(state, 'wood')).toBe(true);
    expect(state).toMatchObject({ money: 4, goods: { iron: 4, wood: 6 } });
    state.goods.wood = balance.maxGoods;
    expect(buyGood(state, 'wood')).toBe(false);
    expect(sellPiece(state, 0, 0)).toBe(false);
  });

  it('najhoršia podkova v najhoršom týždni zaplatí svoj materiál', () => {
    for (const product of products) {
      const worst = Math.trunc((product.basePrice * balance.qualityPercent[0] * (100 + balance.demandMin)) / 10000);
      expect(worst).toBeGreaterThanOrEqual(product.iron * goods.iron.buy + product.wood * goods.wood.buy);
    }
  });

  it('skúšobné suroviny', () => {
    const state = newGame(seeded());
    addTestGoods(state);
    expect(state).toMatchObject({ money: 500, goods: { iron: 35, wood: 35 } });
    expect(unlocked(state, 1)).toBe(true);
  });
});

describe('zákazky', () => {
  it('prvá ponuka na 2. deň, odovzdajú sa najhoršie vyhovujúce kusy', () => {
    const random = seeded();
    const state = newGame(random);
    expect(sleep(state, random).newOffer).toBe(true);
    const order = state.orders[0];
    expect(order).toMatchObject({ status: 'offered', product: 0, lastDay: 4 });
    Object.assign(order, { count: 2, minQuality: 1, reward: 77 });
    expect(deliverOrder(state, 0)).toBe(false);
    expect(acceptOrder(state, 0)).toBe(true);
    expect(acceptOrder(state, 0)).toBe(false);
    state.stock[0] = [5, 1, 0, 0];
    expect(deliverOrder(state, 0)).toBe(false);
    state.stock[0] = [5, 1, 0, 2];
    expect(deliverOrder(state, 0)).toBe(true);
    expect(state.stock[0]).toEqual([5, 0, 0, 1]);
    expect(state).toMatchObject({ money: 77, reputation: 2 });
    expect(state.orders[0].status).toBe('empty');
  });

  it('nesplnená zákazka zhorší meno až po termíne', () => {
    const random = seeded();
    const state = newGame(random);
    sleep(state, random);
    const { days } = state.orders[0];
    acceptOrder(state, 0);
    for (let i = 0; i < days; ++i) expect(sleep(state, random).orderFailed).toBe(false);
    expect(sleep(state, random).orderFailed).toBe(true);
    expect(state.reputation).toBe(-2);
  });

  it('neprijatá ponuka platí 3 dni a zmizne bez trestu', () => {
    const random = seeded();
    const state = newGame(random);
    sleep(state, random);
    state.nextOfferDay = 1000;
    expect([1, 2, 3].map(() => sleep(state, random).offerExpired)).toEqual([false, false, true]);
    expect(state.reputation).toBe(0);
  });

  it('ponuky sú v dovolených hraniciach', () => {
    for (const [skillPoints, best] of [[0, 2], [20, 2], [50, 3]]) {
      const random = seeded(skillPoints + 3);
      const state = newGame(random);
      const seenProducts = new Set<number>();
      let highest = 0;
      let last = 0;
      for (let i = 0; i < 1500; ++i) {
        state.skillPoints = skillPoints;
        if (sleep(state, random).newOffer) {
          const order = state.orders.find((value) => value.status === 'offered')!;
          if (last) expect(state.day - last).toBeLessThanOrEqual(4);
          if (last) expect(state.day - last).toBeGreaterThanOrEqual(2);
          last = state.day;
          const data = products[order.product];
          expect(order.count).toBeGreaterThanOrEqual(data.orderMin);
          expect(order.count).toBeLessThanOrEqual(data.orderMax);
          expect(order.days).toBeGreaterThanOrEqual(4);
          expect(order.days).toBeLessThanOrEqual(7);
          expect(order.reward).toBe(Math.trunc(order.count * data.basePrice * balance.qualityPercent[order.minQuality] * 0.015));
          seenProducts.add(order.product);
          highest = Math.max(highest, order.minQuality);
          state.orders = state.orders.map((value) => ({ ...value, status: 'empty' }));
        }
      }
      expect(highest).toBe(best);
      expect(seenProducts.size).toBe(skillPoints ? 2 : 1);
    }
  });
});

describe('dlhá hra', () => {
  it.each([1, 2, 3, 4, 5])('najhorší kováč neuviazne ani za 300 dní (náhoda %d)', (seed) => {
    const random = seeded(seed);
    const state = newGame(random);
    let offers = 0;
    let weeks = 0;
    for (let day = 0; day < 300; ++day) {
      while (canForge(state, 0) === 'ok') finishForging(state, 0, 0);
      while (sellPiece(state, 0, 0));
      while (state.goods.iron < 5 && state.money >= 12 && buyGood(state, 'iron') && buyGood(state, 'wood'));
      expect(state.goods.iron).toBeGreaterThanOrEqual(1);
      expect(state.goods.wood).toBeGreaterThanOrEqual(1);
      expect(state.money).toBeGreaterThanOrEqual(0);
      expect(state.energy).toBeGreaterThanOrEqual(0);
      const report = sleep(state, random);
      offers += Number(report.newOffer);
      weeks += Number(report.newWeek);
      for (const demand of state.demand) {
        expect(demand % 10 === 0 && demand >= -30 && demand <= 40).toBe(true);
      }
    }
    expect(offers).toBeGreaterThanOrEqual(60);
    expect(weeks).toBe(42);
  });
});
