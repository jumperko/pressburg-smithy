// Prenesené zo src/tests.cpp: test_economy, test_orders, test_long_game test_food, test_gathering, test_upgrades, test_yard, test_workers.
import { describe, expect, it } from 'vitest';
import { balance, goods, meatOf, nails, products, smelting, type Good } from '../src/rules/balance';
import { Grinding, noControls, type RandomInt } from '../src/rules/smithing';
import {
  acceptOffer, orderPlacesLeft, canMakeSteel, makeSteel, finishJob, jobProduct, matchingStock, materials, emptyOrder, STEEL, DECORATED, GRADES, addTestGoods, build, buyAnimal, buyGood, buyUpgrade, canForge, canUpgrade, deliverOrder, drawWater,
  buyPrice, buyersLeft, customersLeft, daysToNewWeek, sellPrice, supplyLeft, finishCutting, finishForging, finishMining, forgeEnergy, harvest, newGame, plant, price, sellGood, sellPiece,
  type GameState, batchesLeft, canSmelt, finishSmelting, smeltEnergy, dailyWages, dismiss, glut, knows, payDebt, rentSoFar, workerScore, freeWorkerPlace, helperOf, hire, setTask, skillLevel, slaughter, sleep, unlocked,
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
    expect(state).toMatchObject({ day: 1, energy: 100, money: 0, goods: { iron: 5, wood: 5, food: 2, water: 2, copper: 0, meat: 0, nails: 0, seeds: 0 } });
    expect(unlocked(state, horseshoe)).toBe(true);
    expect(unlocked(state, sword)).toBe(false);
  });

  it('energia, železo a drevo obmedzujú kovanie', () => {
    const state = newGame(seeded());
    for (let i = 0; i < 5; ++i) finishForging(state, horseshoe, COMMON);
    expect(state).toMatchObject({ energy: 0, goods: { iron: 0, wood: 0 } });
    expect(canForge(state, horseshoe)).toBe('no_energy');
    sleep(state, seeded(), 'nothing');
    expect(state.energy).toBe(110);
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
    expect([0, 1, 2, 3].map((quality) => price(state, 0, quality))).toEqual([18, 24, 31, 40]);
    expect(price(state, 1, 3)).toBe(214);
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
    state.stock[1][(STEEL | DECORATED) * 4 + 1] = 1;
    state.stock[1][STEEL * 4 + 1] = 1;
    expect(deliverOrder(state, 0)).toBe(true);
    // Zdobený je drahší, zostane.
    expect([state.stock[1][(STEEL | DECORATED) * 4 + 1], state.stock[1][STEEL * 4 + 1]]).toEqual([1, 0]);
  });

  it.each([[false, 2], [true, 4]])('nesplnená zákazka (náročná: %s) zhorší meno o %d až po termíne', (hard, lost) => {
    const random = seeded();
    const state = newGame(random);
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

  it('drobná práca berie energiu a platí hneď podľa presnosti', () => {
    const state = newGame(seeded());
    state.board.job = { kind: 'sharpen', product: 1 };
    expect(jobProduct(state.board.job)).toMatchObject({ spots: [], quenchDips: 0, grindFrames: 240 });
    expect(finishJob(state, 100)).toBe(14);
    expect(state).toMatchObject({ energy: 95, money: 14, earned: 14, goods: { iron: 5, wood: 5 } });
    expect(finishJob(state, 100)).toBe(0);
    state.board.job = { kind: 'repair', product: 0 };
    expect(jobProduct(state.board.job)).toMatchObject({ quenchDips: 0, grindFrames: 0 });
    expect(jobProduct(state.board.job).spots.map((spot) => spot.hits)).toEqual([1, 1, 1, 1]);
    state.energy = 9;
    expect(finishJob(state, 0)).toBe(0);
    state.energy = 10;
    expect(finishJob(state, 0)).toBe(12);
    expect(state.energy).toBe(0);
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
    expect(state.stock[1][13]).toBe(1);
    expect([1, 5, 9, 13].map((grade) => price(state, 1, grade))).toEqual([90, 144, 112, 180]);
    expect(sellPiece(state, 1, 13)).toBe(true);
    expect(state.money).toBe(180);
  });

  it('dávka ocele zaberie miesto v peci a je hotová ráno', () => {
    const state = newGame(seeded());
    expect(canMakeSteel(state)).toBe('ok');
    expect(makeSteel(state)).toBe(2);
    expect(state).toMatchObject({ energy: 90, goods: { iron: 1, wood: 1, steel: 0 } });
    expect([canMakeSteel(state), canSmelt(state, 'iron')]).toEqual(['full', 'full']);
    expect(sleep(state, seeded()).smelted.steel).toBe(2);
    expect(state).toMatchObject({ goods: { steel: 2 }, furnace: { batches: 0, steel: 0 } });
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
    expect([forgeEnergy(state, horseshoe), forgeEnergy(state, sword)]).toEqual([18, 36]);
    Object.assign(state.goods, { food: 0, water: 0 });
    sleep(state, seeded());
    expect(state.energy).toBe(105);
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
    expect(state).toMatchObject({ energy: 90, goods: { nails: 8, iron: 4, wood: 4 }, stock: products.map(() => pieces()) });
    expect([0, 50, 75, 95].map((score) => finishForging(state, nails, score))).toEqual([1, 1, 2, 2]);
  });

  it('stavby, zvieratá, zelenina a mäso', () => {
    const random = seeded();
    const state = newGame(random);
    state.money = 1000;
    expect(buyAnimal(state, 'chicken')).toBe(false);
    expect(build(state, 'coop')).toBe(false);
    Object.assign(state.goods, { wood: 45, nails: 30 });
    expect([build(state, 'coop'), build(state, 'coop'), build(state, 'shed')]).toEqual([true, false, true]);
    expect(state.goods).toMatchObject({ wood: 0, nails: 0 });
    expect((['chicken', 'chicken', 'chicken', 'chicken', 'cow', 'pig', 'pig'] as const).map((kind) => buyAnimal(state, kind)))
      .toEqual([true, true, true, false, true, true, false]);
    expect(state.money).toBe(1000 - 45 - 120 - 60);

    expect(plant(state, 0)).toBe(false);
    expect(buyGood(state, 'seeds') && plant(state, 0)).toBe(true);
    expect([plant(state, 0), harvest(state, 0)]).toEqual([false, false]);
    state.goods.food = 0;
    const days = [1, 2, 3, 4, 5].map(() => sleep(state, random, 'nothing'));
    expect(days.map((report) => report.vegetables)).toEqual([false, false, true, false, false]);
    expect(days.map((report) => [report.eggs, report.milk])).toEqual([[0, 0], [0, 0], [0, 0], [0, 0], [3, 2]]);
    expect([harvest(state, 0), harvest(state, 0)]).toEqual([true, false]);
    expect(state.goods).toMatchObject({ food: 3, eggs: 3, milk: 2 });

    expect([slaughter(state, 4), slaughter(state, 4), slaughter(state, 0)]).toEqual([12, 0, 3]);
    expect(state.goods.meat).toBe(15);
    state.goods.water = 0;
    sleep(state, random, 'meat');
    expect(state).toMatchObject({ energy: 140, goods: { meat: 14, food: 3, eggs: 5, milk: 4 } });
    sleep(state, random, 'nothing');
    expect(state).toMatchObject({ energy: 100, goods: { meat: 14 } });
    for (let day = 0; day < 100; ++day) sleep(state, random);
    expect(state.animals.map((animal) => animal?.kind)).toEqual([undefined, 'chicken', 'chicken', 'cow', undefined]);
    expect([state.goods.food, state.goods.eggs, state.goods.milk]).toEqual([0, 99, 99]);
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
    for (const worker of state.workers) Object.assign(worker!, { level: 2, wage: 8, lessons: { horseshoe: taught, sword: taught, nails: taught } });
    state.money = 100;
    return { state, random, workers: state.workers };
  }

  it('traja rôzni uchádzači, miesta otvára prestíž', () => {
    for (let seed = 1; seed < 30; ++seed) {
      const state = newGame(seeded(seed));
      expect(new Set(state.candidates.map((person) => person!.name)).size).toBe(3);
      for (const person of state.candidates) {
        expect(person!.level >= 1 && person!.level <= 3 && person!.wage === 2 + person!.level * 3).toBe(true);
      }
      expect([hire(state, 0), hire(state, 0), hire(state, 1)]).toEqual([true, false, false]);
      state.upgrades.prestige = 2;
      expect([hire(state, 1), hire(state, 2), freeWorkerPlace(state)]).toEqual([true, true, -1]);
    }
  });

  it('kováč pracuje z prútov, baník nosí rudu', () => {
    const { state, random } = crew();
    state.goods.iron = 1;
    setTask(state, 0, 'horseshoes');
    setTask(state, 1, 'mine');
    expect(dailyWages(state)).toBe(16);
    const report = sleep(state, random);
    expect(report.work).toMatchObject([{ task: 'horseshoes', first: 1, second: 1 }, { task: 'mine', first: 8, second: 0 }]);
    expect(state).toMatchObject({ money: 84, goods: { iron: 0, ironOre: 8 } });
    expect(report.wages).toBe(16);
  });

  it('drevo a klince; bez materiálu sa mzda neplatí', () => {
    const { state, random } = crew();
    setTask(state, 0, 'nails');
    setTask(state, 1, 'forest');
    Object.assign(state.goods, { iron: 1, wood: 0 });
    const [smith, cutter] = sleep(state, random).work;
    expect(cutter.first).toBe(12);
    expect(smith.first).toBeGreaterThanOrEqual(6);
    expect(state.goods).toMatchObject({ nails: smith.first, iron: 0, wood: 11 });
    setTask(state, 1, 'rest');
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
    workers[0]!.level = 5;
    state.money = 8;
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

  it('pomocník šetrí energiu, dnes už úlohu nezmení a mzdu dostane', () => {
    const { state, random, workers } = crew();
    setTask(state, 0, 'help');
    setTask(state, 1, 'help');
    workers[0]!.level = 5;
    expect(helperOf(state)).toBe(workers[0]);
    expect(forgeEnergy(state, horseshoe)).toBe(16);
    state.upgrades.comfort = 3;
    expect(forgeEnergy(state, horseshoe)).toBe(10);
    finishForging(state, horseshoe, COMMON);
    expect(state.energy).toBe(90);
    expect([setTask(state, 0, 'mine'), setTask(state, 1, 'rest')]).toEqual([false, true]);
    expect(sleep(state, random)).toMatchObject({ wages: 8, work: [{ task: 'help', result: 'worked' }] });
    expect(setTask(state, 0, 'mine')).toBe(true);
  });

  it('nezaplatený nepracuje, po troch dňoch odíde a dlh nevznikne', () => {
    const { state, random } = crew();
    setTask(state, 0, 'help');
    state.money = 7;
    const results = [1, 2, 3].map(() => {
      const [work] = sleep(state, random).work;
      expect([helperOf(state), forgeEnergy(state, horseshoe)]).toEqual([null, 20]);
      return work.result;
    });
    expect(results).toEqual(['not_paid', 'not_paid', 'left']);
    expect(state.money).toBe(7);
    expect(state.workers.map(Boolean)).toEqual([false, true, true]);
  });

  it('prácou sa zlepší na 5, mzda zostane; každý týždeň prídu noví ľudia', () => {
    const { state, random, workers } = crew();
    Object.assign(workers[1]!, { level: 1, days: 0 });
    setTask(state, 1, 'forest');
    state.money = 1000;
    let levels = 0;
    for (let day = 0; day < 60; ++day) levels += Number(sleep(state, random).work[0].newLevel > 0);
    expect(levels).toBe(4);
    expect(state.workers[1]).toMatchObject({ level: 5, wage: 8 });
    dismiss(state, 1);
    expect(state.workers[1]).toBeNull();
    const names = [...state.workers, ...state.candidates].flatMap((person) => (person ? [person.name] : []));
    expect(names.length).toBe(5);
    expect(new Set(names).size).toBe(5);
  });

  it('baník sa oplatí na každej úrovni, aj keď sa všetko iba predá', () => {
    for (let level = 1; level <= balance.maxWorkerLevel; ++level) {
      const points = balance.workerPoints(level);
      const value = 2 * (balance.minedIronOre(points) * goods.ironOre.sell + balance.minedCopperOre(points) * goods.copperOre.sell);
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
    worker.level = 5;
    expect([setTask(state, 0, 'horseshoes'), setTask(state, 0, 'help')]).toEqual([false, true]);
    for (const score of [60, 90]) finishForging(state, horseshoe, score);
    expect(knows(worker, horseshoe.id)).toBe(false);
    finishForging(state, horseshoe, 40);
    expect(worker.lessons).toEqual({ horseshoe: { count: 3, best: 90 } });
    expect([knows(worker, horseshoe.id), knows(worker, sword.id)]).toEqual([true, false]);
    expect([1, 2, 3, 4, 5].map((level) => ((worker.level = level), workerScore(worker, horseshoe)))).toEqual([50, 55, 60, 65, 70]);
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
  it('zbiera, sadí, nosí vodu a prinesie jedlo navyše', () => {
    const state = newGame(seeded());
    hire(state, 0);
    state.workers[0]!.level = 2;
    setTask(state, 0, 'yard');
    Object.assign(state, { day: 5, money: 100, plots: [1, 0, 4], nextOfferDay: 999 });
    Object.assign(state.goods, { food: 0, water: 1, seeds: 1 });
    const report = sleep(state, seeded(), 'nothing');
    expect(report.work).toMatchObject([{ task: 'yard', first: 3 + 2, second: 4 }]);
    expect(state.plots).toEqual([5, 0, 4]);
    expect(state.goods).toMatchObject({ food: 5, water: 4, seeds: 0 });
  });

  it('na prázdnom dvore s plným vedrom nemá čo robiť', () => {
    const state = newGame(seeded());
    hire(state, 0);
    setTask(state, 0, 'yard');
    Object.assign(state, { money: 100 });
    state.goods.water = 5;
    expect(sleep(state, seeded()).work).toMatchObject([{ result: 'nothing_to_do' }]);
    expect(state.money).toBe(100);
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

  it('platí sa na začiatku týždňa: 50 a štvrtina tržieb', () => {
    const state = newGame(seeded());
    Object.assign(state, { money: 1000, earned: 801 });
    expect([daysToNewWeek(state), rentSoFar(state)]).toEqual([7, 250]);
    const reports = Array.from({ length: 7 }, () => sleep(state, seeded()));
    expect(reports.map((report) => report.rent)).toEqual([0, 0, 0, 0, 0, 0, 250]);
    expect(reports[6].rentPaid).toBe(true);
    expect(state).toMatchObject({ day: 8, money: 750, earned: 0, debt: 0 });
  });

  it('bez peňazí vznikne dlh, ktorý zakáže najímať a vylepšovať, kým sa nesplatí', () => {
    const state = newGame(seeded());
    state.money = 49;
    state.day = 7;
    expect(sleep(state, seeded())).toMatchObject({ rent: 50, rentPaid: false });
    expect(state).toMatchObject({ money: 49, debt: 50 });
    expect([payDebt(state), hire(state, 0), canUpgrade(state, 'comfort')]).toEqual([false, false, 'debt']);
    state.day = 14;
    expect(sleep(state, seeded())).toMatchObject({ rent: 100, rentPaid: false });
    state.money = 120;
    expect([payDebt(state), payDebt(state), hire(state, 0)]).toEqual([true, false, true]);
    expect(state).toMatchObject({ money: 20, debt: 0 });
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
    state.workers[0]!.level = 5;
    for (let i = 0; i < 4; ++i) sellPiece(state, 0, 1);
    expect(sleep(state, seeded()).work).toMatchObject([{ result: 'worked', first: 2 }]);
    while (sellPiece(state, 0, 1));
    expect(sleep(state, seeded()).work).toMatchObject([{ result: 'nothing_to_do' }]);
  });

  it('na večeru stačí aj vajce alebo mlieko', () => {
    const state = newGame(seeded());
    Object.assign(state.goods, { food: 1, eggs: 1, milk: 1, water: 0 });
    for (const left of [[0, 1, 1], [0, 0, 1], [0, 0, 0]]) {
      expect(sleep(state, seeded())).toMatchObject({ ate: true, mealEnergy: 20 });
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

  it('dávka dá podľa presnosti 2, 3 alebo 4 prúty a hotové sú až ráno', () => {
    for (const [score, bars] of [[0, 2], [49, 2], [50, 3], [79, 3], [80, 4], [100, 4]]) {
      const state = loaded();
      expect(finishSmelting(state, 'iron', 1, score)).toBe(bars);
      expect(state).toMatchObject({ energy: 90, goods: { ironOre: 14, wood: 8, iron: 0 } });
      expect(sleep(state, seeded()).smelted).toEqual({ iron: bars, copper: 0, steel: 0 });
      expect([state.goods.iron, batchesLeft(state)]).toEqual([bars, 1]);
    }
  });

  it('malá pec zvládne jednu dávku denne, väčšia dve a tri', () => {
    const state = loaded();
    expect(canSmelt(state, 'iron', 2)).toBe('full');
    finishSmelting(state, 'iron', 1, 100);
    expect(canSmelt(state, 'copper')).toBe('full');
    Object.assign(state, { money: 500 });
    Object.assign(state.goods, { iron: 12, copper: 6, wood: 60 });
    expect([buyUpgrade(state, 'furnace'), buyUpgrade(state, 'furnace'), buyUpgrade(state, 'furnace')]).toEqual([true, true, false]);
    expect(state).toMatchObject({ money: 0, goods: { iron: 0, copper: 0, wood: 20 } });
    expect(finishSmelting(state, 'copper', 2, 60)).toBe(6);
    expect(batchesLeft(state)).toBe(0);
    expect(sleep(state, seeded()).smelted).toEqual({ iron: 4, copper: 6, steel: 0 });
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
    worker.level = 1;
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
    // Tri dávky: dve z medi, ktorej je viac, a jedna zo železa.
    expect(sleep(state, random)).toMatchObject({ smelted: { iron: 0, copper: 0 }, work: [{ task: 'smelt', result: 'worked', first: 2, second: 4 }] });
    expect(state.goods).toMatchObject({ iron: 2, copper: 4, ironOre: 1, copperOre: 1, wood: 14 });
    const { money } = state;
    expect(sleep(state, random).work).toMatchObject([{ result: 'nothing_to_do' }]);
    expect(state.money).toBe(money);
    expect([1, 2, 3, 4, 5].map(balance.workerSmeltBars)).toEqual([2, 2, 3, 3, 4]);
  });

  it('pomocník dopĺňa iba dávky, ktoré hráč nechal voľné', () => {
    const state = loaded();
    state.money = 100;
    hire(state, 0);
    Object.assign(state.workers[0]!, { task: 'smelt', level: 1, lessons: { smelting: { count: 3, best: 90 } } });
    finishSmelting(state, 'iron', 1, 100);
    expect(sleep(state, seeded())).toMatchObject({ smelted: { iron: 4 }, work: [{ result: 'nothing_to_do' }] });
  });
});

describe('energia', () => {
  const ready = () => {
    const state = newGame(seeded());
    Object.assign(state, { day: 10, money: 999, plots: [1, 0, 0], buildings: { coop: true, shed: false }, animals: [{ kind: 'chicken', boughtDay: 1 }, null, null, null, null] });
    Object.assign(state.goods, { ironOre: 30, wood: 90, nails: 50, seeds: 5, water: 0, iron: 9 });
    return state;
  };
  const works: [string, number, (state: GameState) => unknown][] = [
    ['tavenie', 10, (state) => canSmelt(state, 'iron') === 'ok' && finishSmelting(state, 'iron', 1, 90)],
    ['sadenie', 4, (state) => plant(state, 1)],
    ['zber', 4, (state) => harvest(state, 0)],
    ['voda', 2, (state) => drawWater(state)],
    ['stavba', 20, (state) => build(state, 'shed')],
    ['vylepšenie', 20, (state) => buyUpgrade(state, 'comfort')],
    ['zabitie zvieraťa', 5, (state) => slaughter(state, 0)],
  ];

  it.each(works)('%s berie %d a unavený ju neurobí', (_, energy, work) => {
    const state = ready();
    state.energy = energy;
    expect(work(state)).toBeTruthy();
    expect(state.energy).toBe(0);
    const tired = ready();
    tired.energy = energy - 1;
    const before = structuredClone(tired);
    expect(work(tired)).toBeFalsy();
    expect(tired).toEqual(before);
  });

  it('pomocník pri peci šetrí energiu a pomocník na dvore ju kováčovi neberie', () => {
    const state = ready();
    hire(state, 0);
    Object.assign(state.workers[0]!, { task: 'help', level: 5 });
    expect([smeltEnergy(state, 1), smeltEnergy(state, 2)]).toEqual([8, 16]);
    setTask(state, 0, 'yard');
    state.energy = 0;
    sleep(state, seeded(), 'nothing');
    expect(state.plots.every((planted) => planted === 10)).toBe(true);
    expect(state.energy).toBe(110);
  });

  it('obchod a zákazky sú zadarmo', () => {
    const state = ready();
    state.energy = 0;
    expect([buyGood(state, 'iron'), sellGood(state, 'iron')]).toEqual([true, true]);
    expect(state.energy).toBe(0);
  });
});

describe('dlhá hra', () => {
  it.each([1, 2, 3, 4, 5])('najhorší kováč neuviazne ani za 300 dní (náhoda %d)', (seed) => {
    const random = seeded(seed);
    const state = newGame(random);
      let weeks = 0;
    for (let day = 0; day < 300; ++day) {
      // Bez materiálu a peňazí pomôže baňa a les, aj keď sa netrafí ani raz.
      while (state.goods.ironOre < 6 && state.energy >= 15) finishMining(state, 0);
      while (state.goods.wood < 4 && state.energy >= 10) finishCutting(state, 0);
      if (canSmelt(state, 'iron') === 'ok') finishSmelting(state, 'iron', 1, 0);
      while (canForge(state, horseshoe) === 'ok') finishForging(state, horseshoe, 0);
      while (sellPiece(state, 0, 0));
      buyGood(state, 'food');
      expect(state.money).toBeGreaterThanOrEqual(0);
      expect(state.energy).toBeGreaterThanOrEqual(0);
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
