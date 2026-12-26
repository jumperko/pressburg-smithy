// Prenesené zo src/tests.cpp: test_economy, test_orders, test_long_game test_food, test_gathering, test_upgrades, test_yard, test_workers.
import { describe, expect, it } from 'vitest';
import { areas, balance, castleWants, practices, goods, meatOf, nails, products, smelting, type Good } from '../src/rules/balance';
import { Grinding, noControls, type RandomInt } from '../src/rules/smithing';
import {
  acceptCastle, buyShop, canBuyShop, canTakeExam, castleProduct, deliverCastle, finishExam,
  acceptOffer, orderPlacesLeft, canMakeSteel, makeSteel, finishJob, jobProduct, matchingStock, materials, emptyOrder, STEEL, DECORATED, GRADES, QUALITIES, addTestGoods, build, buyAnimal, buyGood, buyUpgrade, canForge, canUpgrade, deliverOrder, drawWater,
  bestQuality, gatherMinutes, piecesToBetter, practiceLevel, qualityFor, buyPrice, buyersLeft, customersLeft, daysToNewWeek, sellPrice, supplyLeft, finishCutting, finishForging, finishMining, forgeMinutes, harvest, newGame, plant, price, sellGood, sellPiece,
  type GameState, cutInDay, minedInDay, acceptVisit, deliverVisit, fameLevel, finishVisitRepair, refuseVisit, rewardBonus, visitReady, type Visit, paceAfter, plainDrink, plainMeal, clearDead, isDead, waterPlot, daysToLive, skillsOf, soldInDay, wageFor, yardMinutes, canSmelt, finishSmelting, smeltMinutes, isOpen, openHours, payTax, taxSoFar, waitUntil, weekday, duration, customersToday, dailyWages, dismiss, glut, knows, payDebt, workerScore, freeWorkerPlace, helperOf, hire, setTask, skillLevel, slaughter, collect, collectMinutes, canBuild, slotsOf, sleep, unlocked,
} from '../src/rules/state';

export function seeded(seed = 1): RandomInt {
  let state = seed;
  return (limit) => {
    state = (Math.imul(state, 1103515245) + 12345) >>> 0;
    return (state >>> 8) % limit;
  };
}
const COMMON = 50; // body
const [horseshoe, sword] = products;
const none = () => products.map(() => 0);
/** Sklad jedného výrobku: kvality železných kusov, ostatné prevedenia 0. */
const pieces = (...counts: number[]) => Array.from({ length: GRADES }, (_, grade) => counts[grade] ?? 0);

describe('hospodárenie', () => {
  it('nová hra', () => {
    const state = newGame(seeded());
    expect(state).toMatchObject({ day: 1, time: 360, pace: 100, tax: 0, money: 0, goods: { iron: 5, wood: 5, food: 2, water: 2, copper: 0, meat: 0, nails: 0, seeds: 0 } });
    expect(unlocked(state, horseshoe)).toBe(true);
    expect(unlocked(state, sword)).toBe(false);
  });

  it('čas, železo a drevo obmedzujú kovanie', () => {
    const state = newGame(seeded());
    for (let i = 0; i < 5; ++i) finishForging(state, horseshoe, COMMON);
    expect(state).toMatchObject({ time: 16 * 60, goods: { iron: 0, wood: 0 } });
    state.time = 20 * 60 + 5;
    expect(canForge(state, horseshoe)).toBe('no_time');
    sleep(state, seeded(), 'nothing');
    expect(state).toMatchObject({ time: 6 * 60 + 5, pace: 115 });
    expect(canForge(state, horseshoe)).toBe('no_iron');
    state.goods.iron = 9;
    expect(canForge(state, horseshoe)).toBe('no_wood');
    expect(canForge(state, sword)).toBe('locked');
  });

  it('meč sa odomkne po 10 bežných podkovách', () => {
    const state = newGame(seeded());
    state.skillPoints = 18;
    expect(finishForging(state, horseshoe, COMMON)).toBe(2);
    expect(unlocked(state, sword)).toBe(true);
  });

  it('úrovne zručnosti od 0, 20, 50, 90 a 140 bodov', () => {
    const state = newGame(seeded());
    const at = (points: number) => ((state.skillPoints = points), skillLevel(state));
    expect([0, 19, 20, 49, 50, 89, 90, 139, 140, 999].map(at)).toEqual([1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
  });

  it('ceny podľa kvality a dopytu', () => {
    const state = newGame(seeded());
    state.demand = [0, 40];
    expect([0, 1, 2, 3, 4].map((quality) => price(state, 0, quality))).toEqual([18, 24, 31, 38, 50]);
    expect(price(state, 1, 3)).toBe(201);
  });

  it('nákup a predaj', () => {
    const state = newGame(seeded());
    expect(buyGood(state, 'iron')).toBe(false);
    expect(sellGood(state, 'iron')).toBe(true);
    expect(state.money).toBe(8);
    expect(buyGood(state, 'wood')).toBe(true);
    expect(state).toMatchObject({ money: 6, goods: { iron: 4, wood: 6 } });
    state.goods.wood = balance.maxGoods;
    expect(buyGood(state, 'wood')).toBe(false);
    expect(sellPiece(state, 0, 0)).toBe(false);
  });

  it('kúpené železo sa oplatí hlavne v zákazke', () => {
    const material = horseshoe.iron * goods.iron.buy + horseshoe.wood * goods.wood.buy;
    expect(horseshoe.basePrice - material).toBe(2);
    expect((horseshoe.basePrice * balance.orderRewardPercent) / 100 - material).toBe(14);
  });

  it('skúšobné suroviny', () => {
    const state = newGame(seeded());
    addTestGoods(state);
    expect(state).toMatchObject({ money: 500, goods: { iron: 35, wood: 35, nails: 30, water: 5 } });
    expect(unlocked(state, sword)).toBe(true);
  });
});

describe('zákazky', () => {
  const take = (state: GameState, change: object) => {
    Object.assign(state.board.offers[0], { product: 0, count: 2, minQuality: 1, reward: 77, days: 4, steel: false, hard: false }, change);
    expect(acceptOffer(state, 0)).toBe(true);
    return state.orders[0];
  };

  it('na tabuli je od prvého dňa každé ráno drobná, bežná a náročná práca', () => {
    const random = seeded();
    const state = newGame(random);
    for (let day = 0; day < 50; ++day) {
      expect(state.board.job).not.toBeNull();
      expect(state.board.offers.map(({ status, hard }) => [status, hard])).toEqual([['offered', false], ['offered', true]]);
      acceptOffer(state, day % 2);
      state.board.job = null;
      sleep(state, random);
    }
  });

  it('odovzdajú sa najlacnejšie vyhovujúce kusy', () => {
    const state = newGame(seeded());
    expect(take(state, {})).toMatchObject({ status: 'accepted', lastDay: 5 });
    expect(acceptOffer(state, 0)).toBe(false);
    state.stock[0] = pieces(5, 1);
    expect(deliverOrder(state, 0)).toBe(false);
    state.stock[0] = pieces(5, 1, 0, 2);
    expect(deliverOrder(state, 0)).toBe(true);
    expect(state.stock[0]).toEqual(pieces(5, 0, 0, 1));
    expect(state).toMatchObject({ money: 77, reputation: 2 });
    expect(state.orders[0].status).toBe('empty');
  });

  it('na oceľovú zákazku neplatí železo, zdobený kus áno', () => {
    const state = newGame(seeded());
    const order = take(state, { product: 1, count: 1, steel: true });
    state.stock[1][3] = 5;
    expect([matchingStock(state, order), deliverOrder(state, 0)]).toEqual([0, false]);
    state.stock[1][(STEEL | DECORATED) * QUALITIES + 1] = 1;
    state.stock[1][STEEL * QUALITIES + 1] = 1;
    expect(deliverOrder(state, 0)).toBe(true);
    // Zdobený je drahší, zostane.
    expect([state.stock[1][(STEEL | DECORATED) * QUALITIES + 1], state.stock[1][STEEL * QUALITIES + 1]]).toEqual([1, 0]);
  });

  it.each([[false, 2], [true, 4]])('nesplnená zákazka (náročná: %s) zhorší meno o %d až po termíne', (hard, lost) => {
    const random = seeded();
    const state = newGame(random);
    state.nextVisit = 1000; // klient bez odpovede by povesť zmenil tiež
    take(state, { hard });
    for (let i = 0; i < 4; ++i) expect(sleep(state, random).orderFailed).toBe(false);
    expect(sleep(state, random)).toMatchObject({ orderFailed: true, nameLost: lost });
    expect(state.reputation).toBe(-lost);
  });

  it('naraz sa dajú prijať 3 zákazky, prestíž pridá miesta', () => {
    const state = newGame(seeded());
    const fill = () => {
      while (orderPlacesLeft(state)) {
        state.board.offers[0] = { ...emptyOrder(), status: 'offered', count: 1, days: 9 };
        if (!acceptOffer(state, 0)) break;
      }
      return state.orders.filter((order) => order.status === 'accepted').length;
    };
    expect(fill()).toBe(3);
    state.board.offers[0] = { ...emptyOrder(), status: 'offered' };
    expect(acceptOffer(state, 0)).toBe(false);
    state.upgrades.prestige = 3;
    expect(fill()).toBe(6);
  });

  it('ponuky sú v dovolených hraniciach a splniteľné', () => {
    for (const skillPoints of [0, 20, 50, 90, 140]) {
      const random = seeded(skillPoints + 3);
      const state = newGame(random);
      const seen = [new Set<number>(), new Set<number>()];
      state.made.fill(20);
      for (let i = 0; i < 800; ++i) {
        state.skillPoints = skillPoints;
        sleep(state, random);
        state.board.offers.forEach((order, kind) => {
          const data = products[order.product];
          expect(unlocked(state, data)).toBe(true);
          expect(order.count).toBeGreaterThanOrEqual(data.orderMin);
          expect(order.count).toBeLessThanOrEqual(data.orderMax);
          expect(kind ? [2, 3] : [4, 5, 6, 7]).toContain(order.days);
          if (order.steel) expect(kind && data.steel).toBeTruthy();
          if (kind && !order.steel) expect(order.minQuality).toBeGreaterThanOrEqual(2);
          if (skillPoints < 50) expect(order.minQuality).toBeLessThanOrEqual(2);
          expect(order.reward).toBe(Math.trunc((order.count * data.basePrice * balance.qualityPercent[order.minQuality] * (order.steel ? 1.6 : 1) * (kind ? 200 : 150)) / 10000));
          seen[kind].add(order.product);
        });
      }
      const known = products.filter((product) => product.skillLevel <= skillLevel(state)).length;
      expect(seen.map((set) => set.size)).toEqual([known, Math.min(known, 3)]);
    }
  });

  it('drobná práca zaberie čas a platí hneď podľa presnosti', () => {
    const state = newGame(seeded());
    state.board.job = { kind: 'sharpen', product: 1 };
    expect(jobProduct(state.board.job)).toMatchObject({ spots: [], quenchDips: 0, grindFrames: 240 });
    expect(finishJob(state, 100)).toBe(14);
    expect(state).toMatchObject({ time: 390, money: 14, earned: 14, goods: { iron: 5, wood: 5 } });
    expect(finishJob(state, 100)).toBe(0);
    state.board.job = { kind: 'repair', product: 0 };
    expect(jobProduct(state.board.job)).toMatchObject({ quenchDips: 0, grindFrames: 0 });
    expect(jobProduct(state.board.job).spots.map((spot) => spot.hits)).toEqual([1, 1, 1, 1]);
    state.time = 22 * 60 - 59;
    expect(finishJob(state, 0)).toBe(0);
    state.time = 21 * 60;
    expect(finishJob(state, 0)).toBe(12);
    expect(state.time).toBe(22 * 60);
  });
});

describe('výrobky a materiál', () => {
  it('na každej úrovni pribudne nový výrobok', () => {
    expect([1, 2, 3, 4, 5].map((level) => products.filter((product) => product.skillLevel === level).map(({ id }) => id))).toEqual(
      [['horseshoe', 'knife'], ['sword', 'axe'], ['falchion'], ['longsword'], ['halberd']]);
  });

  it('oceľ nahradí časť železa, zdobenie pridá meď a oboje zvýši cenu', () => {
    const state = newGame(seeded());
    state.demand = none();
    state.skillPoints = 140;
    expect(materials(sword, STEEL | DECORATED)).toEqual({ iron: 2, steel: 1, copper: 1, wood: 2 });
    expect(materials(horseshoe, STEEL)).toMatchObject({ iron: 1, steel: 0 });
    expect([canForge(state, sword), canForge(state, sword, STEEL), canForge(state, sword, DECORATED)]).toEqual(['ok', 'no_steel', 'no_copper']);
    Object.assign(state.goods, { steel: 1, copper: 1 });
    finishForging(state, sword, COMMON, STEEL | DECORATED);
    expect(state.goods).toMatchObject({ iron: 3, steel: 0, copper: 0, wood: 3 });
    expect(state.stock[1][16]).toBe(1);
    expect([1, 6, 11, 16].map((grade) => price(state, 1, grade))).toEqual([90, 144, 112, 180]);
    expect(sellPiece(state, 1, 16)).toBe(true);
    expect(state.money).toBe(180);
  });

  it('dávka ocele je hotová hneď po výpale', () => {
    const state = newGame(seeded());
    expect(canMakeSteel(state)).toBe('ok');
    expect(makeSteel(state)).toBe(2);
    expect(state).toMatchObject({ time: 480, goods: { iron: 1, wood: 1, steel: 2 } });
    expect(canMakeSteel(state, 2)).toBe('full');
    expect(canMakeSteel(state)).toBe('no_iron');
  });
});

describe('vylepšenia', () => {
  it('stoja meno, peniaze a materiál', () => {
    const state = newGame(seeded());
    state.demand = none();
    expect(canUpgrade(state, 'prestige')).toBe('no_reputation');
    expect(canUpgrade(state, 'comfort')).toBe('no_money');
    Object.assign(state, { money: 60, reputation: 2 });
    expect(canUpgrade(state, 'comfort')).toBe('no_material');
    state.goods.wood = 15;
    expect(buyUpgrade(state, 'comfort')).toBe(true);
    expect(state).toMatchObject({ money: 0, reputation: 2, goods: { wood: 0, iron: 3 }, upgrades: { comfort: 1 } });
    expect([forgeMinutes(state, horseshoe), forgeMinutes(state, sword)]).toEqual([110, 215]);
    Object.assign(state.goods, { food: 0, water: 0 });
    sleep(state, seeded());
    expect(state).toMatchObject({ time: 330, pace: 125 });
    expect(price(state, 0, 1)).toBe(24);
    state.upgrades.design = 3;
    expect(price(state, 0, 1)).toBe(27);
    state.upgrades.comfort = 3;
    expect(canUpgrade(state, 'comfort')).toBe('finished');
    expect(buyUpgrade(state, 'comfort')).toBe(false);
  });

  it('prestíž zvýši odmenu', () => {
    const random = seeded();
    const state = newGame(random);
    state.upgrades.prestige = 3;
    sleep(state, random);
    for (const order of state.board.offers) {
      expect(order.reward).toBe(Math.trunc((order.count * products[order.product].basePrice * balance.qualityPercent[order.minQuality] * (order.steel ? 1.6 : 1) * (order.hard ? 230 : 180)) / 10000));
    }
  });
});

describe('dvor', () => {
  it('klince: viac kusov z jedného železa, polovica bodov', () => {
    const state = newGame(seeded());
    expect(finishForging(state, nails, COMMON)).toBe(1);
    expect(state).toMatchObject({ time: 420, goods: { nails: 8, iron: 4, wood: 4 }, stock: products.map(() => pieces()) });
    expect([0, 50, 75, 95].map((score) => finishForging(state, nails, score))).toEqual([1, 1, 2, 2]);
  });

  it('stavby, zvieratá, zelenina a mäso', () => {
    const random = seeded();
    const state = newGame(random);
    state.money = 1000;
    expect(buyAnimal(state, 'chicken')).toBe(false);
    expect(build(state, 'coop')).toBe(false);
    Object.assign(state.goods, { wood: 45, nails: 30 });
    expect([build(state, 'coop'), build(state, 'coop'), build(state, 'shed')]).toEqual([true, true, false]);
    expect(state.goods).toMatchObject({ wood: 10, nails: 5 });
    Object.assign(state, { money: 1000, buildings: { coop: 1, shed: 1 } });
    expect((['chicken', 'chicken', 'chicken', 'chicken', 'cow', 'pig', 'pig'] as const).map((kind) => buyAnimal(state, kind)))
      .toEqual([true, true, true, false, true, true, false]);
    expect(state.money).toBe(1000 - 45 - 120 - 60);

    expect(plant(state, 0)).toBe(false);
    expect(buyGood(state, 'seeds') && plant(state, 0)).toBe(true);
    expect([plant(state, 0), harvest(state, 0)]).toEqual([false, false]);
    state.goods.food = 0;
    const days = [1, 2, 3, 4, 5].map(() => {
      state.goods.water = 2;
      waterPlot(state, 0);
      return sleep(state, random, 'nothing');
    });
    expect(days.map((report) => report.vegetables)).toEqual([false, false, true, false, false]);
    expect(days.map((report) => [report.eggs, report.milk])).toEqual([[0, 0], [0, 0], [0, 0], [0, 0], [3, 2]]);
    expect([harvest(state, 0), harvest(state, 0)]).toEqual([true, false]);
    expect(state.goods).toMatchObject({ food: 6, eggs: 0, milk: 0 });
    expect([collect(state, 'eggs'), collect(state, 'milk'), collect(state, 'eggs')]).toEqual([3, 2, 0]);
    expect(state.goods).toMatchObject({ food: 6, eggs: 3, milk: 2 });

    expect([slaughter(state, 9), slaughter(state, 9), slaughter(state, 0)]).toEqual([12, 0, 3]);
    expect(state.goods.meat).toBe(15);
    state.goods.water = 0;
    sleep(state, random, 'meat', 'nothing');
    expect(state).toMatchObject({ pace: 100, goods: { meat: 14, food: 6, eggs: 3, milk: 2 }, uncollected: { eggs: 2, milk: 2 } });
    sleep(state, random, 'nothing', 'nothing');
    expect(state).toMatchObject({ pace: 125, goods: { meat: 14 } });
    for (let day = 0; day < 100; ++day) sleep(state, random);
    expect(state.animals.map((animal) => animal?.kind)).toEqual([undefined, 'chicken', 'chicken', ...Array(5).fill(undefined), 'cow', ...Array(4).fill(undefined)]);
    expect(state.goods.food).toBe(0);
    expect([1, 2, 8].map((slot) => isDead(state, state.animals[slot]!))).toEqual([true, true, true]);
  });

  it('staršie zviera má viac mäsa', () => {
    expect([0, 1, 5, 50].map((age) => meatOf('pig', age))).toEqual([1, 3, 12, 12]);
  });
});

describe('zamestnanci', () => {
  /** Traja najatí so zručnosťou 2, mzda 8, bez zákaziek. */
  function crew(random = seeded()) {
    const state = newGame(random);
    state.upgrades.prestige = 2;
    for (const index of [0, 1, 2]) hire(state, index);
    const taught = { count: 3, best: 90 };
    for (const worker of state.workers) Object.assign(worker!, { skills: skillsOf(2), lessons: { horseshoe: taught, sword: taught, nails: taught } });
    state.money = 100;
    return { state, random, workers: state.workers };
  }

  it('traja rôzni uchádzači, miesta otvára prestíž', () => {
    for (let seed = 1; seed < 30; ++seed) {
      const state = newGame(seeded(seed));
      expect(new Set(state.candidates.map((person) => person!.name)).size).toBe(3);
      for (const person of state.candidates) {
        const best = areas[person!.name % areas.length];
        for (const area of areas) expect(person!.skills[area].level).toBeLessThanOrEqual(area === best ? 3 : 1);
      }
      expect([hire(state, 0), hire(state, 0), hire(state, 1)]).toEqual([true, false, false]);
      state.upgrades.prestige = 2;
      expect([hire(state, 1), hire(state, 2), freeWorkerPlace(state)]).toEqual([true, true, -1]);
    }
  });

  it('kováč pracuje z prútov, baník nosí rudu', () => {
    const { state, random, workers } = crew();
    state.goods.iron = 1;
    setTask(state, 0, 'horseshoes');
    setTask(state, 1, 'mine');
    workers[0]!.progress = 40;
    expect(dailyWages(state)).toBe(16);
    const report = sleep(state, random);
    expect(report.work).toMatchObject([{ task: 'horseshoes', first: 1, second: 1 }, { task: 'mine', first: 5, second: 0 }]);
    expect(state).toMatchObject({ money: 84, goods: { iron: 0, ironOre: 5 } });
    expect(workers[0]!.progress).toBe(3);
    expect(report.wages).toBe(16);
  });

  it('drevo a klince; bez materiálu sa mzda neplatí', () => {
    const { state, random } = crew();
    setTask(state, 0, 'nails');
    setTask(state, 1, 'forest');
    state.workers[0]!.progress = 50;
    Object.assign(state.goods, { iron: 1, wood: 0 });
    const [smith, cutter] = sleep(state, random).work;
    expect(cutter.first).toBe(8);
    expect(smith.first).toBeGreaterThanOrEqual(6);
    expect(state.goods).toMatchObject({ nails: smith.first, iron: 0, wood: 7 });
    setTask(state, 1, 'rest');
    state.workers[0]!.progress = 50;
    const { money } = state;
    expect(sleep(state, random).work).toMatchObject([{ result: 'nothing_to_do' }]);
    expect(state.money).toBe(money);
  });

  it('predavač nechá kusy na prijatú zákazku', () => {
    const { state, random, workers } = crew();
    state.stock[0] = pieces(2, 2, 2, 2);
    state.orders[0] = { ...emptyOrder(), status: 'accepted', product: 0, count: 3, minQuality: 1, days: 5, lastDay: state.day + 5, reward: 100 };
    state.demand[0] = 0;
    setTask(state, 0, 'sell');
    workers[0]!.skills.trade.level = 5;
    state.money = 17;
    const expected = [0, 0, 2, 3, 3].reduce((sum, quality, sold) => {
      state.sold[0] = sold;
      return sum + Math.trunc((price(state, 0, quality) * 125) / 100);
    }, 0);
    state.sold[0] = 0;
    expect(sleep(state, random).work).toMatchObject([{ first: 5, second: expected }]);
    expect(state.money).toBe(expected);
    expect(state.stock[0]).toEqual(pieces(0, 2, 1, 0));
    expect(state).toMatchObject({ sold: [5, 0, 0, 0, 0, 0, 0], earned: expected });
    expect(deliverOrder(state, 0)).toBe(true);
  });

  it('pomocník šetrí čas, dnes už úlohu nezmení a mzdu dostane', () => {
    const { state, random, workers } = crew();
    setTask(state, 0, 'help');
    setTask(state, 1, 'help');
    workers[0]!.skills.smithing.level = 5;
    expect(helperOf(state)).toBe(workers[0]);
    expect(forgeMinutes(state, horseshoe)).toBe(95);
    state.upgrades.comfort = 3;
    expect(forgeMinutes(state, horseshoe)).toBe(60);
    finishForging(state, horseshoe, COMMON);
    expect(state.time).toBe(420);
    expect([setTask(state, 0, 'mine'), setTask(state, 1, 'rest')]).toEqual([false, true]);
    expect(sleep(state, random)).toMatchObject({ wages: 17, work: [{ task: 'help', result: 'worked' }] });
    expect(setTask(state, 0, 'mine')).toBe(true);
  });

  it('nezaplatený nepracuje, po troch dňoch odíde a dlh nevznikne', () => {
    const { state, random } = crew();
    setTask(state, 0, 'help');
    state.money = 7;
    const results = [1, 2, 3].map(() => {
      const [work] = sleep(state, random).work;
      expect([helperOf(state), forgeMinutes(state, horseshoe)]).toEqual([null, duration(state, 120)]);
      return work.result;
    });
    expect(results).toEqual(['not_paid', 'not_paid', 'left']);
    expect(state.money).toBe(7);
    expect(state.workers.map(Boolean)).toEqual([false, true, true]);
  });

  it('zlepší sa iba v tom, čo robí, a podľa toho má mzdu; každý týždeň prídu noví ľudia', () => {
    const { state, random, workers } = crew();
    Object.assign(workers[1]!, { skills: skillsOf(1) });
    setTask(state, 1, 'forest');
    state.money = 2000;
    let levels = 0;
    for (let day = 0; day < 60; ++day) levels += Number(sleep(state, random).work[0].newLevel > 0);
    expect(levels).toBe(4);
    expect(state.workers[1]!.skills).toEqual(skillsOf(1, 'forest', 5));
    expect((['forest', 'mine', 'rest'] as const).map((task) => wageFor(state.workers[1]!, task))).toEqual([17, 5, 0]);
    dismiss(state, 1);
    expect(state.workers[1]).toBeNull();
    const names = [...state.workers, ...state.candidates].flatMap((person) => (person ? [person.name] : []));
    expect(names.length).toBe(5);
    expect(new Set(names).size).toBe(5);
  });

  it('prúty z baníkovej rudy stoja v meste viac než jeho mzda na každej úrovni', () => {
    for (let level = 1; level <= balance.maxWorkerLevel; ++level) {
      const bars = (minedInDay(newGame(seeded()), level).ironOre / balance.smeltOre) * 3;
      const value = bars * goods.iron.buy;
      expect(value).toBeGreaterThan(balance.workerWage(level));
    }
  });

  it('peniaze ani sklad neklesnú pod nulu ani po 300 dňoch s celou partiou', () => {
    const { state, random } = crew(seeded(7));
    const all = ['mine', 'forest', 'yard', 'smelt', 'horseshoes', 'swords', 'nails', 'help', 'sell'] as const;
    for (let day = 0; day < 300; ++day) {
      for (const index of [0, 1, 2]) {
        if (!state.workers[index]) hire(state, random(3));
        setTask(state, index, all[random(all.length)]);
      }
      if (random(2)) acceptOffer(state, random(2));
      if (random(2)) finishJob(state, random(101));
      if (random(2)) makeSteel(state);
      sleep(state, random);
      expect(state.money).toBeGreaterThanOrEqual(0);
      for (const count of [...state.stock.flat(), ...Object.values(state.goods)]) expect(count).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('učenie pomocníka', () => {
  it('po troch asistenciách vie výrobok, strop je najlepší kus mínus 20 a podľa úrovne', () => {
    const state = newGame(seeded());
    hire(state, 0);
    const worker = state.workers[0]!;
    worker.skills = skillsOf(5);
    expect([setTask(state, 0, 'horseshoes'), setTask(state, 0, 'help')]).toEqual([false, true]);
    for (const score of [60, 90]) finishForging(state, horseshoe, score);
    expect(knows(worker, horseshoe.id)).toBe(false);
    finishForging(state, horseshoe, 40);
    // Prvé kusy boli najviac B, viac sa z nich pomocník nenaučí.
    expect(worker.lessons).toEqual({ horseshoe: { count: 3, best: 69 } });
    finishForging(state, horseshoe, 90);
    expect(worker.lessons.horseshoe!.best).toBe(84);
    state.made[0] = 20;
    finishForging(state, horseshoe, 90);
    expect(worker.lessons.horseshoe!.best).toBe(90);
    expect([knows(worker, horseshoe.id), knows(worker, sword.id)]).toEqual([true, false]);
    expect([1, 2, 3, 4, 5].map((level) => ((worker.skills.smithing.level = level), workerScore(worker, horseshoe)))).toEqual([50, 55, 60, 65, 70]);
    worker.busy = false;
    expect([setTask(state, 0, 'swords'), setTask(state, 0, 'horseshoes')]).toEqual([false, true]);
    state.money = 100;
    state.goods.iron = state.goods.wood = 9;
    const before = [...state.stock[0]];
    expect(sleep(state, seeded()).work).toMatchObject([{ first: 1, second: 2 }]); // 70 bodov je dobrá práca
    expect(state.stock[0][2]).toBe(before[2] + 1);
  });

  it('bez pomocníka sa nikto neučí a slabý učiteľ naučí slabo', () => {
    const state = newGame(seeded());
    hire(state, 0);
    finishForging(state, horseshoe, 90);
    expect(state.workers[0]!.lessons).toEqual({});
    state.workers[0]!.lessons = { horseshoe: { count: 3, best: 10 } };
    expect(workerScore(state.workers[0]!, horseshoe)).toBe(0);
  });
});

describe('pomoc na dvore', () => {
  function helped(level: number) {
    const state = newGame(seeded());
    hire(state, 0);
    state.workers[0]!.skills = skillsOf(1, 'yard', level);
    setTask(state, 0, 'yard');
    Object.assign(state, { money: 5000, buildings: { coop: 1, shed: 1 } });
    return state;
  }

  it('sám nič neurobí, iba skráti kováčovu prácu o 20 až 40 %', () => {
    expect([1, 2, 3, 4, 5].map((level) => yardMinutes(helped(level), 100))).toEqual([80, 75, 70, 65, 60]);
    const state = helped(5);
    Object.assign(state, { plots: [{ grown: 3, dry: 0, watered: false }, { grown: 1, dry: 0, watered: false }, null] });
    Object.assign(state.goods, { food: 0, water: 1, seeds: 1 });
    const alone = structuredClone(state);
    expect(sleep(alone, seeded(), 'nothing').work).toMatchObject([{ task: 'yard', result: 'worked', first: 0, second: 0 }]);
    expect(alone.plots).toEqual([{ grown: 3, dry: 0, watered: false }, { grown: 1, dry: 1, watered: false }, null]);
    expect(alone.goods).toMatchObject({ food: 0, seeds: 1, water: 0 });
    expect([harvest(state, 0), state.time]).toEqual([true, 375]);
    expect([waterPlot(state, 1), state.time]).toEqual([true, 380]);
    expect([setTask(state, 0, 'mine'), state.workers[0]!.busy]).toEqual([false, true]);
    expect(build(Object.assign(state, { buildings: { coop: 0, shed: 1 }, goods: { ...state.goods, wood: 50, nails: 50 } }), 'coop')).toBe(true);
    expect(state.time).toBe(500);
  });

  it.each([[1, 1], [3, 1], [4, 2], [5, 2]])('na %d. úrovni žije sliepka dlhšie o %d', (level, more) => {
    const state = helped(level);
    buyAnimal(state, 'chicken');
    const reports = Array.from({ length: 7 + more }, () => sleep(state, seeded(), 'food'));
    expect(reports.map(({ old }) => old.map(({ left }) => left)).flat()).toEqual([1, 0]);
    expect(slaughter(structuredClone(state), 0)).toBe(3);
    expect(sleep(state, seeded()).old).toMatchObject([{ left: -1 }]);
  });

  it('keď odíde, zviera v dni navyše ešte dožije deň a uhynuté nikto neoživí', () => {
    const state = helped(5);
    buyAnimal(state, 'chicken');
    for (let i = 0; i < 8; ++i) sleep(state, seeded());
    expect(state.animals[0]!.extra).toBe(1);
    expect(daysToLive(state, state.animals[0]!)).toBe(1);
    setTask(state, 0, 'rest');
    expect(daysToLive(state, state.animals[0]!)).toBe(0);
    sleep(state, seeded());
    expect(isDead(state, state.animals[0]!)).toBe(true);
    setTask(state, 0, 'yard');
    expect(isDead(state, state.animals[0]!)).toBe(true);
    sleep(state, seeded());
    expect(isDead(state, state.animals[0]!)).toBe(true);
  });

  it('na prázdnom dvore nemá čo robiť', () => {
    const state = helped(1);
    expect(sleep(state, seeded()).work).toMatchObject([{ result: 'nothing_to_do' }]);
    expect(state.money).toBe(5000);
  });
});

describe('skúsenosti pomocníka', () => {
  it('začiatočník zvládne polovicu toho, čo by mohol, majster všetko', () => {
    const state = newGame(seeded());
    expect([1, 2, 3, 4, 5].map(balance.workerOutput)).toEqual([50, 63, 75, 88, 100]);
    expect([1, 5].map((level) => [minedInDay(state, level).ironOre, cutInDay(state, level), soldInDay(level)])).toEqual([[2, 5, 2], [12, 24, 12]]);
  });

  it('začiatočník kuje kus dva dni, materiál minie až pri dokončení a zmena úlohy rozrobené zahodí', () => {
    const state = newGame(seeded());
    hire(state, 0);
    Object.assign(state.workers[0]!, { skills: skillsOf(1), task: 'horseshoes', lessons: { horseshoe: { count: 3, best: 90 } } });
    Object.assign(state, { money: 100 });
    Object.assign(state.goods, { iron: 0, wood: 0 });
    expect(sleep(state, seeded()).work).toMatchObject([{ result: 'worked', first: 0, second: 50 }]);
    expect(sleep(state, seeded()).work).toMatchObject([{ result: 'nothing_to_do' }]);
    Object.assign(state.goods, { iron: 1, wood: 1 });
    expect(sleep(state, seeded()).work).toMatchObject([{ result: 'worked', first: 1 }]);
    expect(state.workers[0]!.progress).toBe(0);
    sleep(state, seeded());
    setTask(state, 0, 'rest');
    expect(state.workers[0]!.progress).toBe(0);
  });
});

describe('trh a činža', () => {
  it('každý predaný kus zlacní výrobok o 3 %, najviac o 45 %, do nového týždňa', () => {
    const state = newGame(seeded());
    state.demand = none();
    state.stock[1][1] = 30;
    const prices = Array.from({ length: 30 }, () => {
      const before = state.money;
      state.today.pieces[1] = 0; // akoby každý na iný deň
      state.practice.trade = 0;
      sellPiece(state, 1, 1);
      return state.money - before;
    });
    expect(prices.slice(0, 3)).toEqual([90, 87, 84]);
    expect(prices[29]).toBe(49);
    expect([glut(state, 0), glut(state, 1)]).toEqual([0, 45]);
    state.day = 7;
    sleep(state, seeded());
    expect(glut(state, 1)).toBe(0);
  });

  it('v pondelok treba zaplatiť na úrade 50 a štvrtinu tržieb', () => {
    const state = newGame(seeded());
    Object.assign(state, { money: 1000, earned: 801 });
    expect([daysToNewWeek(state), taxSoFar(state), payTax(state)]).toEqual([7, 250, false]);
    for (let day = 0; day < 7; ++day) sleep(state, seeded());
    expect(state).toMatchObject({ day: 8, money: 1000, earned: 0, tax: 250, debt: 0 });
    expect([payTax(state), payTax(state)]).toEqual([true, false]);
    expect(sleep(state, seeded())).toMatchObject({ collector: false, collected: 0 });
    expect(state).toMatchObject({ money: 750, tax: 0, debt: 0 });
  });

  it('kto nezaplatí, tomu vyberač v utorok vezme o 10 % viac', () => {
    const state = newGame(seeded());
    Object.assign(state, { day: 7, money: 1000, earned: 801 });
    sleep(state, seeded());
    expect(sleep(state, seeded())).toMatchObject({ collector: true, collected: 275 });
    expect(state).toMatchObject({ day: 9, money: 725, tax: 0, debt: 0 });
  });

  it('čo vyberač nenájde, je dlh a zakáže najímať a vylepšovať, kým sa nesplatí', () => {
    const state = newGame(seeded());
    Object.assign(state, { day: 7, money: 20 });
    sleep(state, seeded());
    expect([payTax(state), hire(state, 0)]).toEqual([false, true]);
    expect(sleep(state, seeded())).toMatchObject({ collected: 20 });
    expect(state).toMatchObject({ money: 0, debt: 35 });
    expect([payDebt(state), hire(state, 1), canUpgrade(state, 'comfort')]).toEqual([false, false, 'debt']);
    // Ďalší nezaplatený týždeň: 35 + 55.
    state.day = 14;
    sleep(state, seeded());
    sleep(state, seeded());
    expect(state.debt).toBe(90);
    state.money = 120;
    expect([payDebt(state), payDebt(state)]).toEqual([true, false]);
    expect(state).toMatchObject({ money: 30, debt: 0 });
  });

  it('tržby sú predaj aj zákazky, nie skúšobné peniaze', () => {
    const state = newGame(seeded());
    addTestGoods(state);
    expect(state.earned).toBe(0);
    sellGood(state, 'iron');
    expect(state).toMatchObject({ earned: 8, totals: { since: 1, earned: 8 } });
  });
});

describe('denný dopyt a ponuka', () => {
  it('1000 podkov sa za deň nepredá, dopyt mení počet kupcov', () => {
    const state = newGame(seeded());
    const sellAll = (demand: number) => {
      Object.assign(state, { demand: none().map(() => demand), sold: none() });
      state.today.pieces = none();
      state.stock = products.map(() => pieces(0, 1000));
      return [0, 1].map((product) => {
        let count = 0;
        while (sellPiece(state, product, 1)) ++count;
        return count;
      });
    };
    expect([-30, 0, 40].map(sellAll)).toEqual([[4, 1], [6, 2], [8, 3]]);
    expect([customersLeft(state, 0), state.stock[0][1]]).toEqual([0, 992]);
    sleep(state, seeded());
    expect(customersLeft(state, 0)).toBe(8);
    expect(state.sold[0]).toBe(8); // cena zostáva do nového týždňa nižšia
  });

  it('kvality majú spoločných kupcov', () => {
    const state = newGame(seeded());
    state.demand = none();
    state.stock[0] = pieces(4, 4);
    for (let i = 0; i < 4; ++i) sellPiece(state, 0, 0);
    expect([1, 2, 3].map(() => sellPiece(state, 0, 1))).toEqual([true, true, false]);
  });

  it('stánok má dennú zásobu a denný počet kupcov surovín', () => {
    const state = newGame(seeded());
    Object.assign(state, { money: 1000 });
    const buyAll = () => { let count = 0; while (buyGood(state, 'iron')) ++count; return count; };
    expect([buyAll(), supplyLeft(state, 'iron'), state.goods.iron, state.money]).toEqual([8, 0, 13, 840]);
    expect([1, 2, 3, 4].map(() => buyGood(state, 'copper'))).toEqual([true, true, true, false]);
    let sold = 0;
    while (sellGood(state, 'iron')) ++sold;
    expect([sold, buyersLeft(state, 'iron')]).toEqual([10, 0]);
    sleep(state, seeded());
    expect([buyAll(), buyersLeft(state, 'iron')]).toEqual([8, 10]);
    expect([buyGood(state, 'water'), buyGood(state, 'nails'), buyGood(state, 'meat')]).toEqual([false, false, false]);
  });

  it('ceny sa hýbu o -30 až +40 %, predaj je v jednom týždni vždy najviac za nákupnú cenu', () => {
    const state = newGame(seeded());
    expect([buyPrice(state, 'iron'), sellPrice(state, 'iron'), buyPrice(state, 'milk')]).toEqual([20, 8, 6]);
    for (const good of Object.keys(goods) as Good[]) {
      for (let trend = -30; trend <= 40; trend += 10) {
        state.trends[good] = trend;
        if (goods[good].buy) expect(sellPrice(state, good)).toBeLessThanOrEqual(buyPrice(state, good));
      }
    }
    expect([buyPrice(state, 'iron'), sellPrice(state, 'iron'), sellPrice(state, 'water')]).toEqual([28, 11, 0]);
    state.day = 7;
    sleep(state, seeded(4));
    expect(new Set(Object.values(state.trends)).size).toBeGreaterThan(1);
  });

  it('predavač má tých istých kupcov ako hráč', () => {
    const state = newGame(seeded());
    hire(state, 0);
    setTask(state, 0, 'sell');
    Object.assign(state, { money: 100, demand: none(), stock: products.map((_, index) => pieces(0, index ? 0 : 20)) });
    state.workers[0]!.skills = skillsOf(5);
    for (let i = 0; i < 4; ++i) sellPiece(state, 0, 1);
    expect(sleep(state, seeded()).work).toMatchObject([{ result: 'worked', first: 2 }]);
    while (sellPiece(state, 0, 1));
    expect(sleep(state, seeded()).work).toMatchObject([{ result: 'nothing_to_do' }]);
  });

  it('na večeru stačí aj vajce, mlieko je na pitie', () => {
    const state = newGame(seeded());
    Object.assign(state.goods, { food: 1, eggs: 1, milk: 1, water: 0 });
    for (const [drank, left] of [[true, [0, 1, 0]], [false, [0, 0, 0]]] as const) {
      expect(sleep(state, seeded())).toMatchObject({ ate: true, drank });
      expect([state.goods.food, state.goods.eggs, state.goods.milk]).toEqual(left);
    }
    expect(sleep(state, seeded()).ate).toBe(false);
  });
});

describe('pec', () => {
  const loaded = () => {
    const state = newGame(seeded());
    Object.assign(state.goods, { ironOre: 20, copperOre: 13, wood: 10, iron: 0 });
    return state;
  };

  it('dávka dá podľa presnosti 2, 3 alebo 4 prúty hneď po dvojhodinovom výpale', () => {
    for (const [score, bars] of [[0, 2], [49, 2], [50, 3], [79, 3], [80, 4], [100, 4]]) {
      const state = loaded();
      expect(finishSmelting(state, 'iron', 1, score)).toBe(bars);
      expect(state).toMatchObject({ time: 480, goods: { ironOre: 14, wood: 8, iron: bars } });
      expect(canSmelt(state, 'iron')).toBe('ok');
    }
  });

  it('väčšia pec zmestí na jeden výpal viac dávok za rovnaký čas', () => {
    const state = loaded();
    expect(canSmelt(state, 'iron', 2)).toBe('full');
    Object.assign(state, { money: 500 });
    Object.assign(state.goods, { iron: 12, copper: 6, wood: 60 });
    expect([buyUpgrade(state, 'furnace'), buyUpgrade(state, 'furnace'), buyUpgrade(state, 'furnace')]).toEqual([true, true, false]);
    expect(state).toMatchObject({ money: 0, goods: { iron: 0, copper: 0, wood: 20 } });
    const { time } = state;
    expect(finishSmelting(state, 'iron', 3, 60)).toBe(9);
    expect(state).toMatchObject({ time: time + 120, goods: { iron: 9, ironOre: 2, wood: 14 } });
  });

  it('mechmi sa dá zóna udržať na 4 prúty, bez nich sú 2', () => {
    const play = (hold: (part: Grinding) => boolean) => {
      const part = new Grinding(smelting);
      while (!part.done) part.update({ ...noControls(), aHeld: hold(part) });
      return balance.smeltBars(part.score);
    };
    expect(play(() => false)).toBe(2);
    expect(play(() => true)).toBe(2);
    expect(play((part) => part.pressure + part.speed * 12 < part.zoneFrom + smelting.grindZone / 2)).toBe(4);
  });

  it('bez rudy alebo dreva sa netaví', () => {
    const state = loaded();
    state.goods.ironOre = 5;
    expect(canSmelt(state, 'iron')).toBe('no_ore');
    state.goods.wood = 1;
    expect(canSmelt(state, 'copper')).toBe('no_wood');
  });

  it('pomocník sa tavenie naučí pri troch taveniach a potom taví sám', () => {
    const state = loaded();
    const random = seeded();
    state.money = 500;
    hire(state, 0);
    const worker = state.workers[0]!;
    worker.skills = skillsOf(3);
    expect(setTask(state, 0, 'smelt')).toBe(false);
    setTask(state, 0, 'help');
    for (let day = 0; day < 3; ++day) {
      expect(knows(worker, 'smelting')).toBe(false);
      state.goods.ironOre = 6;
      finishSmelting(state, 'iron', 1, 90);
      expect(setTask(state, 0, 'rest')).toBe(false); // dnes už pomohol
      sleep(state, random);
    }
    expect(knows(worker, 'smelting')).toBe(true);
    expect(setTask(state, 0, 'smelt')).toBe(true);
    state.upgrades.furnace = 2;
    Object.assign(state.goods, { ironOre: 7, copperOre: 13, wood: 20, iron: 0, copper: 0 });
    // Dva výpaly: najprv meď, ktorej je viac, potom železo.
    expect(sleep(state, random)).toMatchObject({ work: [{ task: 'smelt', result: 'worked', first: 3, second: 6 }] });
    expect(state.goods).toMatchObject({ iron: 3, copper: 6, ironOre: 1, copperOre: 1, wood: 14 });
    const { money } = state;
    expect(sleep(state, random).work).toMatchObject([{ result: 'nothing_to_do' }]);
    expect(state.money).toBe(money);
    expect([1, 2, 3, 4, 5].map(balance.workerSmeltBars)).toEqual([2, 2, 3, 3, 4]);
  });

  it('pomocník spraví za deň jeden výpal, od 3. úrovne dva', () => {
    const state = loaded();
    state.money = 100;
    hire(state, 0);
    Object.assign(state.workers[0]!, { task: 'smelt', skills: skillsOf(3), lessons: { smelting: { count: 3, best: 90 } } });
    Object.assign(state.goods, { ironOre: 40, copperOre: 0, wood: 40 });
    expect(sleep(state, seeded()).work).toMatchObject([{ first: 6, second: 0 }]);
    state.workers[0]!.skills = skillsOf(1);
    state.upgrades.furnace = 2;
    expect(sleep(state, seeded()).work).toMatchObject([{ first: 6, second: 0 }]);
    expect(state.goods.ironOre).toBe(10);
  });
});

describe('krompáč a sekera', () => {
  it('každá úroveň prinesie o polovicu viac, aj pomocníkovi', () => {
    const state = newGame(seeded());
    const trip = () => [finishMining(state, 10), finishCutting(state, 10), minedInDay(state, 5), cutInDay(state, 5)];
    expect(trip()).toEqual([{ ironOre: 6, copperOre: 4 }, { wood: 8 }, { ironOre: 12, copperOre: 8 }, 24]);
    Object.assign(state.upgrades, { pickaxe: 1, axe: 1 });
    expect(trip()).toEqual([{ ironOre: 9, copperOre: 6 }, { wood: 12 }, { ironOre: 18, copperOre: 12 }, 36]);
    Object.assign(state.upgrades, { pickaxe: 2, axe: 2 });
    expect(trip()).toEqual([{ ironOre: 12, copperOre: 8 }, { wood: 16 }, { ironOre: 24, copperOre: 16 }, 48]);
  });

  it('prvá úroveň stojí železo, druhá oceľ', () => {
    const state = newGame(seeded());
    Object.assign(state, { money: 700 });
    Object.assign(state.goods, { iron: 6, steel: 5 });
    expect([buyUpgrade(state, 'pickaxe'), canUpgrade(state, 'pickaxe')]).toEqual([true, 'no_material']);
    state.goods.steel = 6;
    expect([buyUpgrade(state, 'pickaxe'), canUpgrade(state, 'pickaxe'), canUpgrade(state, 'axe')]).toEqual([true, 'finished', 'no_money']);
    expect(state).toMatchObject({ money: 0, time: 600, goods: { iron: 0, steel: 0 } });
  });
});

describe('polievanie', () => {
  const sown = () => {
    const state = newGame(seeded());
    state.goods.seeds = 1;
    plant(state, 0);
    return state;
  };

  it('jeden vynechaný deň zeleninu zdrží, dva za sebou ju vysušia', () => {
    const state = sown();
    expect(waterPlot(state, 0)).toBe(true);
    expect([waterPlot(state, 0), state.goods.water]).toEqual([false, 1]);
    sleep(state, seeded());
    expect(sleep(state, seeded())).toMatchObject({ dry: 1, withered: 0 });
    expect(state.plots[0]).toEqual({ grown: 1, dry: 1, watered: false });
    state.goods.water = 1;
    waterPlot(state, 0);
    expect(sleep(state, seeded())).toMatchObject({ dry: 0, withered: 0 });
    expect(state.plots[0]).toEqual({ grown: 2, dry: 0, watered: false });
    sleep(state, seeded());
    expect(sleep(state, seeded())).toMatchObject({ dry: 0, withered: 1 });
    expect([state.plots[0], state.goods.seeds]).toEqual([null, 0]);
  });

  it('bez vody sa polievať nedá a zrelú zeleninu netreba', () => {
    const state = sown();
    state.goods.water = 0;
    expect(waterPlot(state, 0)).toBe(false);
    state.plots[0]!.grown = 3;
    state.goods.water = 5;
    expect(waterPlot(state, 0)).toBe(false);
    for (let i = 0; i < 9; ++i) sleep(state, seeded());
    expect(harvest(state, 0)).toBe(true);
  });

  it('väčšie vedro stojí 60 a 150 denárov a zmestí 8 a 12 vody', () => {
    const state = newGame(seeded());
    state.money = 210;
    const full = () => { while (drawWater(state)); return state.goods.water; };
    expect(full()).toBe(5);
    expect([buyUpgrade(state, 'bucket'), full()]).toEqual([true, 8]);
    state.time = 360;
    expect([buyUpgrade(state, 'bucket'), full(), state.money]).toEqual([true, 12, 0]);
    state.time = 360;
    expect(buyUpgrade(state, 'bucket')).toBe(false);
  });
});

describe('vek zvierat', () => {
  it.each([['chicken', 7, 3, 0], ['pig', 14, 0, 0], ['cow', 28, 0, 48]] as const)('%s žije %d dní', (kind, life, eggs, milk) => {
    const state = newGame(seeded());
    Object.assign(state, { money: 200, buildings: { coop: 1, shed: 1 } });
    buyAnimal(state, kind);
    const slot = state.animals.findIndex(Boolean);
    const reports = Array.from({ length: life }, () => {
      const report = sleep(state, seeded(), 'nothing');
      collect(state, 'eggs');
      collect(state, 'milk');
      return report;
    });
    expect(reports.flatMap(({ old }) => old)).toEqual([{ kind, left: 1 }, { kind, left: 0 }]);
    expect([isDead(state, state.animals[slot]!), clearDead(state, slot)]).toEqual([false, false]);
    expect(slaughter(structuredClone(state), slot)).toBeGreaterThan(0);
    const last = sleep(state, seeded(), 'nothing');
    expect(last).toMatchObject({ eggs: 0, milk: 0, old: [{ kind, left: -1 }] });
    expect([reports, last].flat().reduce((sum, report) => [sum[0] + report.eggs, sum[1] + report.milk], [0, 0])).toEqual([eggs, milk]);
    expect([slaughter(state, slot), state.goods.meat]).toEqual([0, 0]);
    expect(sleep(state, seeded()).old).toEqual([]);
    expect([clearDead(state, slot), state.animals[slot]]).toEqual([true, null]);
  });
});

describe('čas', () => {
  const ready = () => {
    const state = newGame(seeded());
    Object.assign(state, { day: 10, money: 999, plots: [{ grown: 3, dry: 0, watered: false }, null, { grown: 1, dry: 0, watered: false }], buildings: { coop: 1, shed: 0 }, animals: [{ kind: 'chicken', boughtDay: 5, extra: 0 }, { kind: 'chicken', boughtDay: 1, extra: 0 }, ...Array(11).fill(null)], uncollected: { eggs: 2, milk: 2 } });
    Object.assign(state.goods, { ironOre: 30, wood: 90, nails: 50, seeds: 5, water: 1, iron: 9 });
    return state;
  };
  const works: [string, number, (state: GameState) => unknown][] = [
    ['tavenie', 120, (state) => canSmelt(state, 'iron') === 'ok' && finishSmelting(state, 'iron', 1, 90)],
    ['sadenie', 25, (state) => plant(state, 1)],
    ['zber', 25, (state) => harvest(state, 0)],
    ['voda', 10, (state) => drawWater(state)],
    ['stavba', 120, (state) => build(state, 'shed')],
    ['vylepšenie', 120, (state) => buyUpgrade(state, 'comfort')],
    ['spracovanie mäsa', 30, (state) => slaughter(state, 0)],
    ['polievanie', 10, (state) => waterPlot(state, 2)],
    ['zber vajec', 10, (state) => collect(state, 'eggs')],
    ['dojenie', 15, (state) => collect(state, 'milk')],
    ['väčší kurín', 120, (state) => build(state, 'coop')],
    ['upratanie', 30, (state) => clearDead(state, 1)],
  ];

  it.each(works)('%s trvá %d minút a po 22:00 sa už neskončí', (_, minutes, work) => {
    const state = ready();
    state.time = 22 * 60 - minutes;
    expect(work(state)).toBeTruthy();
    expect(state.time).toBe(22 * 60);
    const late = ready();
    late.time = 22 * 60 - minutes + 5;
    const before = structuredClone(late);
    expect(work(late)).toBeFalsy();
    expect(late).toEqual(before);
  });

  it('pomocník pri peci šetrí čas', () => {
    const state = ready();
    hire(state, 0);
    Object.assign(state.workers[0]!, { task: 'help', skills: skillsOf(5) });
    expect(smeltMinutes(state)).toBe(95);
  });

  it('o nadčas sa ráno vstáva neskôr, posteľ pridá pol hodiny za úroveň', () => {
    const state = newGame(seeded());
    state.time = 21 * 60 + 30;
    expect(sleep(state, seeded()).overtime).toBe(90);
    expect(state.time).toBe(7 * 60 + 30);
    state.upgrades.comfort = 3;
    sleep(state, seeded());
    expect(state.time).toBe(4 * 60 + 30);
  });

  it('hlad +15 %, smäd +10 %, mäso −10 %', () => {
    const paces = ([['food', 1], ['nothing', 1], ['food', 0], ['nothing', 0], ['meat', 1]] as const).map(([supper, water]) => {
      const state = newGame(seeded());
      Object.assign(state.goods, { water, meat: 1 });
      sleep(state, seeded(), supper);
      return [state.pace, duration(state, 120)];
    });
    expect(paces).toEqual([[100, 120], [115, 140], [110, 130], [125, 150], [90, 110]]);
  });

  it('obchod a zákazky čas neberú', () => {
    const state = ready();
    expect([buyGood(state, 'iron'), sellGood(state, 'iron')]).toEqual([true, true]);
    expect(state.time).toBe(360);
  });
});

describe('týždeň', () => {
  it('stánky 8 až 18 okrem nedele, hostinec večer a cez víkend celý deň', () => {
    const state = newGame(seeded());
    const open = (place: 'stalls' | 'inn') => [1, 2, 3, 4, 5, 6, 7].map((day) => {
      state.day = day;
      return [7 * 60 + 55, 8 * 60, 16 * 60 + 55, 17 * 60, 17 * 60 + 55, 18 * 60, 22 * 60].map((time) => ((state.time = time), Number(isOpen(state, place)))).join('');
    });
    expect(open('stalls')).toEqual([...Array(6).fill('0111100'), '0000000']);
    expect(open('inn')).toEqual([...Array(5).fill('0001111'), '1111111', '1111111']);
    expect([weekday(state), openHours(state, 'stalls')]).toEqual([6, null]);
  });

  it('v stredu príde o polovicu viac kupcov', () => {
    const state = newGame(seeded());
    state.demand = none();
    const customers = [2, 3, 4].map((day) => ((state.day = day), [customersToday(state, 0), customersToday(state, 1), buyersLeft(state, 'iron')]));
    expect(customers[1]).toEqual([9, 3, Math.round(goods.iron.customers * 1.5)]);
    expect(customers[0]).toEqual(customers[2]);
  });

  it('počkať sa dá iba dopredu a najviac do 22:00', () => {
    const state = newGame(seeded());
    expect([waitUntil(state, 480), waitUntil(state, 480), waitUntil(state, 22 * 60 + 5)]).toEqual([true, false, false]);
    expect(state.time).toBe(480);
  });

  it('v nedeľu nepredáva ani pomocník a mzdu nedostane', () => {
    const state = newGame(seeded());
    Object.assign(state, { day: 7, money: 100 });
    hire(state, 0);
    setTask(state, 0, 'sell');
    state.stock[0] = pieces(0, 5);
    expect(sleep(state, seeded())).toMatchObject({ wages: 0, work: [{ result: 'nothing_to_do' }] });
    expect(state.stock[0][1]).toBe(5);
  });
});

describe('večera a krčmár', () => {
  it('jedlo a pitie sa vyberajú zvlášť a účinky sa sčítajú', () => {
    expect((['nothing', 'food', 'eggs', 'meat', 'goose'] as const).map((meal) => paceAfter(meal, 'water'))).toEqual([115, 100, 100, 90, 85]);
    expect((['nothing', 'water', 'milk', 'beer', 'wine'] as const).map((drink) => paceAfter('food', drink))).toEqual([110, 100, 97, 94, 90]);
    const state = newGame(seeded());
    Object.assign(state.goods, { goose: 1, wine: 1, food: 1, water: 1 });
    expect([plainMeal(state), plainDrink(state)]).toEqual(['food', 'water']);
    sleep(state, seeded(), 'goose', 'wine');
    expect(state).toMatchObject({ pace: 75, goods: { goose: 0, wine: 0, food: 1, water: 1 } });
    expect(forgeMinutes(state, horseshoe)).toBe(90);
    sleep(state, seeded(), 'goose', 'wine'); // už nie je
    expect(state).toMatchObject({ pace: 125, goods: { food: 1, water: 1 } });
  });

  it('krčmár má denne 2 husi, 4 pivá a 2 vína za stále ceny a nič nevykupuje', () => {
    const state = newGame(seeded());
    for (let day = 0; day < 20; ++day) sleep(state, seeded(day + 1));
    state.money = 1000;
    for (const [good, supply, cost] of [['goose', 2, 30], ['beer', 4, 10], ['wine', 2, 20]] as const) {
      const before = state.money;
      for (let i = 0; i < supply; ++i) expect(buyGood(state, good)).toBe(true);
      expect([buyGood(state, good), state.goods[good], before - state.money]).toEqual([false, supply, supply * cost]);
      expect(sellGood(state, good)).toBe(false);
    }
  });
});

describe('klient pri okienku a povesť', () => {
  const withVisit = (values: Partial<Visit>) => {
    const state = newGame(seeded());
    state.nextVisit = 1000;
    state.visit = { kind: 'make', status: 'waiting', product: 0, good: 'iron', count: 2, minQuality: 1, days: 1, lastDay: 1, reward: 70, ...values };
    return state;
  };

  it('v každom týždni príde dva až štyri razy', () => {
    for (let seed = 1; seed <= 20; ++seed) {
      const random = seeded(seed);
      const state = newGame(random);
      const weeks = Array<number>(10).fill(0);
      while (state.day < 70) if (sleep(state, random).clientCame) ++weeks[Math.trunc((state.day - 1) / 7)];
      expect(weeks.every((count) => count >= 2 && count <= 4)).toBe(true);
    }
  });

  it('chce iba to, čo hráč vie a má, najviac do dvoch dní', () => {
    const kinds = new Set<string>();
    for (let seed = 1; seed <= 200; ++seed) {
      const state = newGame(seeded(seed));
      state.nextVisit = 2;
      const rich = seed % 2 === 0;
      if (rich) {
        state.skillPoints = 1000;
        state.plots[0] = { grown: 0, dry: 0, watered: true };
      }
      sleep(state, seeded(seed));
      const visit = state.visit!;
      kinds.add(`${visit.kind} ${rich}`);
      expect(unlocked(state, products[visit.product])).toBe(true);
      expect(visit.reward).toBeGreaterThan(0);
      expect([1, 2]).toContain(visit.days);
      if (visit.kind === 'make') expect(visit.count * products[visit.product].minutes).toBeLessThanOrEqual(balance.visitMinutes);
    }
    expect([...kinds].sort()).toEqual(['food true', 'make false', 'make true', 'material false', 'material true', 'repair false', 'repair true']);
  });

  it('odovzdaná úloha dá peniaze a povesť +5', () => {
    const state = withVisit({});
    expect([deliverVisit(state), acceptVisit(state), refuseVisit(state), deliverVisit(state)]).toEqual([false, true, false, false]);
    state.stock[0] = pieces(3, 1, 1);
    expect(visitReady(state, state.visit!)).toBe(2);
    expect(deliverVisit(state)).toBe(true);
    expect(state).toMatchObject({ money: 70, earned: 70, reputation: 5, visit: null, totals: { clients: 1, orders: 0 } });
    expect(state.stock[0]).toEqual(pieces(3));
    const goods = withVisit({ kind: 'material', good: 'wood', count: 5 });
    acceptVisit(goods);
    expect([deliverVisit(goods), goods.goods.wood]).toEqual([true, 0]);
  });

  it('nestihnutá úloha vezme 8, odmietnutá aj nezodpovedaná 5', () => {
    const late = withVisit({});
    acceptVisit(late);
    expect([sleep(late, seeded()).clientLost, late.reputation]).toEqual([null, 0]);
    expect([sleep(late, seeded()).clientLost, late.reputation, late.visit]).toEqual(['failed', -8, null]);
    const silent = withVisit({});
    expect([sleep(silent, seeded()).clientLost, silent.reputation, silent.visit]).toEqual(['left', -5, null]);
    const refused = withVisit({});
    expect([refuseVisit(refused), refused.visit, sleep(refused, seeded()).clientLost, refused.reputation]).toEqual([true, null, null, -5]);
  });

  it('ráno ohlási nesplnenú úlohu aj nového klienta', () => {
    const state = withVisit({});
    acceptVisit(state);
    state.nextVisit = 3;
    sleep(state, seeded());
    expect(sleep(state, seeded())).toMatchObject({ clientLost: 'failed', clientCame: true });
    expect(state).toMatchObject({ reputation: -8, visit: { status: 'waiting' } });
  });

  it('slabú opravu neprevezme, dá sa zopakovať', () => {
    const state = withVisit({ kind: 'repair', count: 1, reward: 30 });
    expect(finishVisitRepair(state, 90)).toBe(false);
    acceptVisit(state);
    expect([finishVisitRepair(state, 44), state.time, state.money]).toEqual([false, 420, 0]);
    expect([finishVisitRepair(state, 45), state.time]).toEqual([true, 480]);
    expect(state).toMatchObject({ money: 30, reputation: 5, visit: null });
  });

  it('stupne povesti pridávajú po 5 % k odmene', () => {
    const state = newGame(seeded());
    const levels = [-9, 0, 14, 15, 39, 40, 79, 80, 149, 150, 999].map((reputation) => {
      state.reputation = reputation;
      return [fameLevel(state), rewardBonus(state)];
    });
    expect(levels).toEqual([[0, 0], [0, 0], [0, 0], [1, 5], [1, 5], [2, 10], [2, 10], [3, 15], [3, 15], [4, 20], [4, 20]]);
    state.upgrades.prestige = 2;
    expect(rewardBonus(state)).toBe(40);
  });
});

describe('dlhá hra', () => {
  it.each([1, 2, 3, 4, 5])('najhorší kováč neuviazne ani za 300 dní (náhoda %d)', (seed) => {
    const random = seeded(seed);
    const state = newGame(random);
      let weeks = 0;
    for (let day = 0; day < 300; ++day) {
      // Bez materiálu a peňazí pomôže baňa a les, aj keď sa netrafí ani raz.
      while (state.goods.ironOre < 6 && state.time < 19 * 60) finishMining(state, 0);
      while (state.goods.wood < 4 && state.time < 19 * 60) finishCutting(state, 0);
      if (canSmelt(state, 'iron') === 'ok') finishSmelting(state, 'iron', 1, 0);
      while (canForge(state, horseshoe) === 'ok') finishForging(state, horseshoe, 0);
      if (openHours(state, 'stalls')) {
        while (sellPiece(state, 0, 0));
        buyGood(state, 'food');
      }
      payTax(state);
      payDebt(state);
      expect(state.money).toBeGreaterThanOrEqual(0);
      expect(state.time).toBeLessThanOrEqual(22 * 60);
      const report = sleep(state, random);
      weeks += Number(report.newWeek);
      for (const demand of state.demand) {
        expect(demand % 10 === 0 && demand >= -30 && demand <= 40).toBe(true);
      }
    }
    expect(weeks).toBe(42);
    expect(state.totals.forged).toBeGreaterThanOrEqual(300);
  });
});

describe('zber a väčšie stavby', () => {
  const farm = () => {
    const state = newGame(seeded());
    Object.assign(state, { day: 10, money: 2000, buildings: { coop: 1, shed: 1 } });
    Object.assign(state.goods, { wood: 99, nails: 99 });
    for (const kind of ['chicken', 'chicken', 'cow', 'cow'] as const) buyAnimal(state, kind);
    for (const animal of state.animals) if (animal) animal.boughtDay = 5;
    return state;
  };

  it('nepozbierané počká najviac dva dni znášky', () => {
    const state = farm();
    expect([1, 2].map(() => { const { eggs, milk } = sleep(state, seeded(), 'food'); return [eggs, milk]; })).toEqual([[2, 4], [4, 8]]);
    // Sliepky na tretí deň uhynuli, vajcia po nich zostali.
    expect([sleep(state, seeded(), 'food').eggs, state.uncollected]).toEqual([4, { eggs: 4, milk: 8 }]);
    state.goods.eggs = 97;
    expect([collect(state, 'eggs'), state.uncollected.eggs, collect(state, 'eggs')]).toEqual([2, 2, 0]);
    // Dve kravy po 15 minút v bežnom tempe
    state.pace = 100;
    const { time } = state;
    expect([collect(state, 'milk'), state.time - time]).toEqual([8, 30]);
  });

  it('pomocník na dvore zber skráti', () => {
    const state = farm();
    state.uncollected.milk = 4;
    hire(state, 0);
    state.workers[0]!.skills = skillsOf(1, 'yard', 5);
    setTask(state, 0, 'yard');
    expect(collectMinutes(state, 'milk')).toBe(20);
    expect([collect(state, 'milk'), state.workers[0]!.busy]).toEqual([4, true]);
  });

  it('kurín má 3, 5 a 8 miest, búda 2, 3 a 5', () => {
    const state = farm();
    const places = () => [slotsOf(state, 'coop').length, slotsOf(state, 'shed').length];
    const seen = [places()];
    for (let i = 0; i < 2; ++i) {
      Object.assign(state, { time: 360 });
      Object.assign(state.goods, { wood: 99, nails: 99 });
      expect([build(state, 'coop'), build(state, 'shed')]).toEqual([true, true]);
      seen.push(places());
    }
    expect(seen).toEqual([[3, 2], [5, 3], [8, 5]]);
    expect(state.money).toBe(2000 - 270 - 60 - 120 - 150 - 300);
    expect([canBuild(state, 'coop'), build(state, 'shed')]).toEqual(['finished', false]);
    expect(Array.from({ length: 7 }, () => buyAnimal(state, 'chicken')).filter(Boolean)).toHaveLength(6);
    expect(Array.from({ length: 4 }, () => buyAnimal(state, 'pig')).filter(Boolean)).toHaveLength(3);
  });

  it('na zväčšenie treba peniaze, materiál a nesmie byť dlh', () => {
    const state = farm();
    expect([{ debt: 5 }, { debt: 0, money: 59 }].map((change) => canBuild(Object.assign(state, change), 'coop'))).toEqual(['debt', 'no_money']);
    Object.assign(state, { money: 60 });
    state.goods.nails = 14;
    expect([canBuild(state, 'coop'), build(state, 'coop')]).toEqual(['no_material', false]);
  });
});

describe('majstrovstvo a zručnosti', () => {
  it('výrobok sa učí zvlášť: najviac B, po 3 kusoch A, po 10 A+ a po 20 S', () => {
    const state = newGame(seeded());
    const seen: number[] = [];
    for (let i = 0; i < 21; ++i) {
      seen.push(piecesToBetter(state, horseshoe));
      finishForging(state, horseshoe, 100);
    }
    expect(state.stock[0].slice(0, 5)).toEqual([0, 3, 7, 10, 1]);
    expect([seen[0], seen[2], seen[3], seen[10], seen[20]]).toEqual([3, 1, 7, 10, 0]);
    expect([bestQuality(state, horseshoe), bestQuality(state, sword), bestQuality(state, nails)]).toEqual([4, 1, 4]);
    expect([qualityFor(state, sword, 100), qualityFor(state, sword, 10)]).toEqual([1, 0]);
  });

  it('presné údery dávajú body zručnosti aj pri strope', () => {
    const state = newGame(seeded());
    expect([finishForging(state, horseshoe, 100), state.stock[0][1]]).toEqual([4, 1]);
  });

  it('tabuľa ani klient nechcú viac, než kováč pri výrobku dokáže', () => {
    const random = seeded(5);
    const state = newGame(random);
    state.skillPoints = 140;
    state.made = products.map((_, index) => [0, 3, 10, 20][index % 4]);
    for (let i = 0; i < 400; ++i) {
      sleep(state, random);
      for (const order of state.board.offers) expect(order.minQuality).toBeLessThanOrEqual(bestQuality(state, products[order.product]));
      if (state.visit?.kind === 'make') expect(state.visit.minQuality).toBeLessThanOrEqual(bestQuality(state, products[state.visit.product]));
    }
  });

  it('úrovne rastú prácou a skracujú ju, obchod zvyšuje ceny', () => {
    const state = newGame(seeded());
    state.demand = none();
    expect(practices.map((name) => practiceLevel(state, name))).toEqual([1, 1, 1, 1, 1]);
    for (let i = 0; i < 6; ++i) {
      state.time = 360;
      finishMining(state, 0);
      state.time = 360;
      finishCutting(state, 0);
    }
    expect([practiceLevel(state, 'mine'), practiceLevel(state, 'forest')]).toEqual([2, 2]);
    const before = [gatherMinutes(state, 'mine'), yardMinutes(state, 100), smeltMinutes(state), price(state, 1, 1)];
    for (const name of practices) state.practice[name] = 1e6;
    expect([before, [gatherMinutes(state, 'mine'), yardMinutes(state, 100), smeltMinutes(state), price(state, 1, 1)]]).toEqual([[85, 100, 120, 90], [70, 80, 95, 97]]);
  });

  it('dvor, pec a obchod sa rátajú iba za vlastnú prácu', () => {
    const state = newGame(seeded());
    Object.assign(state.goods, { ironOre: 12, wood: 9, water: 0, iron: 9 });
    drawWater(state);
    finishSmelting(state, 'iron', 1, 100);
    makeSteel(state);
    state.time = 600;
    sellGood(state, 'iron');
    expect(state.practice).toEqual({ mine: 0, forest: 0, furnace: 2, yard: 1, trade: state.money });
  });
});

describe('cesta k mestskému kováčovi', () => {
  const at = (stage: GameState['path']['stage']) => {
    const state = newGame(seeded());
    state.nextVisit = 1000;
    state.path.stage = stage;
    return state;
  };

  it('posol z hradu príde ráno od 100 povesti, iba raz', () => {
    const state = at('closed');
    state.reputation = 99;
    expect([sleep(state, seeded()).castle, state.path.stage]).toEqual([null, 'closed']);
    state.reputation = 100;
    expect([sleep(state, seeded()).castle, state.path.stage]).toEqual(['came', 'offered']);
    expect(sleep(state, seeded()).castle).toBe(null);
    expect([acceptCastle(state), acceptCastle(state), state.path.lastDay]).toEqual([true, false, state.day + 28]);
  });

  it('hrad berie po kusoch, iba dosť dobré, a platí bežnú cenu', () => {
    const state = at('castle');
    state.path.lastDay = 28;
    state.stock[0] = pieces(0, 0, 0, 9, 2);
    expect([deliverCastle(state, 0), deliverCastle(state, 0), state.path.delivered[0], state.money]).toEqual([2, 0, 2, 100]);
    state.stock[0] = pieces(0, 0, 0, 0, 7);
    expect([deliverCastle(state, 0), state.stock[0][4], state.path.stage]).toEqual([3, 4, 'castle']);
    castleWants.forEach(({ count, minQuality }, index) => { state.stock[castleProduct(index)][minQuality] += count; });
    castleWants.forEach((_, index) => deliverCastle(state, index));
    expect(state.path.stage).toBe('guild');
  });

  it('nestihnutý termín vezme 15 povesti, odovzdané kusy zostanú', () => {
    const state = at('castle');
    Object.assign(state, { reputation: 120 });
    state.path.lastDay = 2;
    state.path.delivered[0] = 3;
    expect(sleep(state, seeded()).castle).toBe(null);
    expect(sleep(state, seeded()).castle).toBe('failed');
    expect(state).toMatchObject({ reputation: 105, path: { stage: 'offered' } });
    acceptCastle(state);
    expect([state.path.delivered[0], state.path.lastDay]).toEqual([3, 31]);
  });

  it('cech skúša v nedeľu, raz za deň, od 90 bodov', () => {
    const state = at('guild');
    state.money = 250;
    expect(canTakeExam(state)).toBe('not_sunday');
    state.day = 7;
    expect([finishExam(state, 89), state.money, state.path.stage, canTakeExam(state)]).toEqual([false, 150, 'guild', 'tomorrow']);
    Object.assign(state, { day: 14, time: 360 });
    expect([finishExam(state, 90), state.money, state.path.stage]).toEqual([true, 50, 'shop']);
  });

  it('vlastná dielňa predáva o 15 % drahšie a aj v nedeľu', () => {
    const state = at('shop');
    Object.assign(state, { money: 3000, debt: 1, day: 7 });
    Object.assign(state.goods, { wood: 60, nails: 29 });
    const before = price(state, 1, 4);
    expect(canBuyShop(state)).toBe('debt');
    state.debt = 0;
    expect(canBuyShop(state)).toBe('no_material');
    state.goods.nails = 30;
    expect([buyShop(state), state.money, state.goods.wood, state.goods.nails]).toEqual([true, 0, 0, 0]);
    expect(state.path).toMatchObject({ stage: 'done', finished: 7 });
    expect(Math.abs(price(state, 1, 4) - before * 1.15)).toBeLessThan(2);
    expect([openHours(state, 'stalls'), openHours(state, 'shop')]).toEqual([null, [480, 1080]]);
  });
});
