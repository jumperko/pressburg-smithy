import { describe, expect, it } from 'vitest';
import { SaveSlots, decode, encode } from '../src/game/save';
import { newGame, newTrade, sleep, type GameState } from '../src/rules/state';

const random = (limit: number) => limit >> 1;

function setup() {
  const data = new Map<string, string>();
  const storage = { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => void data.set(key, value) };
  return { data, slots: new SaveSlots(storage, 'hra') };
}
const withMoney = (money: number): GameState => ({ ...newGame(random), money });

describe('ukladanie', () => {
  it('na začiatku nič nie je', () => expect(setup().slots.load()).toBeNull());

  it('načíta presne to, čo sa uložilo', () => {
    const { slots } = setup();
    const state = newGame(random);
    for (let i = 0; i < 9; ++i) sleep(state, random);
    slots.save(state);
    expect(slots.load()).toEqual(state);
  });

  it('strieda dve kópie a pri poškodení novšej vráti predošlú', () => {
    const { data, slots } = setup();
    for (const money of [111, 222, 333]) slots.save(withMoney(money));
    expect(data.size).toBe(2);
    expect(slots.load()!.money).toBe(333);
    data.set('hra.0', data.get('hra.0')!.replace('333', '999'));
    expect(slots.load()!.money).toBe(222);
    // Ďalšie uloženie prepíše poškodenú kópiu, nie poslednú dobrú.
    slots.save(withMoney(444));
    expect(slots.load()!.money).toBe(444);
    expect(decode(data.get('hra.1')!)).toMatchObject({ ok: true, state: { money: 222 } });
  });

  it('nedopísaná kópia nezničí hru', () => {
    const { data, slots } = setup();
    slots.save(withMoney(1));
    slots.save(withMoney(2));
    data.set('hra.1', data.get('hra.1')!.slice(0, 60));
    expect(slots.load()!.money).toBe(1);
  });

  it('ohlási plné úložisko', () => {
    const slots = new SaveSlots({ getItem: () => null, setItem: () => {} }, 'hra');
    expect(() => slots.save(withMoney(1))).toThrow();
  });
});

describe('hra z W2', () => {
  // Skutočný tvar uloženej hry verzie 1 aj s jej kontrolným súčtom.
  const body = '{"day":9,"energy":40,"money":321,"goods":{"iron":7,"wood":3},"skillPoints":25,"reputation":4,"stock":[[1,2,0,0],[0,1,0,0]],"demand":[10,-20],"orders":[{"status":"accepted","product":0,"count":2,"minQuality":1,"days":5,"lastDay":12,"reward":72},{"status":"empty","product":0,"count":0,"minQuality":0,"days":0,"lastDay":0,"reward":0},{"status":"empty","product":0,"count":0,"minQuality":0,"days":0,"lastDay":0,"reward":0}],"nextOfferDay":11}';
  const sum = (text: string) => {
    let hash = 0x811c9dc5;
    for (const char of text) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
    return (hash >>> 0).toString(16).padStart(8, '0');
  };
  const old = JSON.stringify({ format: 'pressburg-smithy', version: 1, serial: 6, checksum: sum(`1 6 ${body}`), state: body });

  it('pokračuje bez straty a dostane nové veci', () => {
    const { data, slots } = setup();
    data.set('hra.0', old);
    const state = slots.load()!;
    expect(state).toMatchObject({ ...JSON.parse(body), goods: { iron: 7, wood: 3, food: 2, water: 2, copper: 0, seeds: 0 } });
    expect(state).toMatchObject({ upgrades: { prestige: 0, comfort: 0, design: 0 }, plots: [0, 0, 0], animals: [null, null, null, null, null] });
    slots.save(state);
    expect(slots.load()).toEqual(state);
    expect(data.get('hra.0')).toBe(old);
  });
});

describe('hra z W3', () => {
  it('dostane voľné miesta a prvých uchádzačov, inak sa nezmení', () => {
    const state = newGame(random);
    for (let i = 0; i < 9; ++i) sleep(state, random);
    const { workers, candidates, sold: _s, earned: _e, debt: _d, totals: _t, trends: _r, today: _y, ...old } = state;
    const body = JSON.stringify({ ...old, upgrades: { prestige: 1, comfort: 0, design: 2 } });
    let hash = 0x811c9dc5;
    for (const char of `2 4 ${body}`) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
    const file = JSON.stringify({ format: 'pressburg-smithy', version: 2, serial: 4, checksum: (hash >>> 0).toString(16).padStart(8, '0'), state: body });
    expect(decode(file)).toEqual({
      ok: true, serial: 4,
      state: {
        ...JSON.parse(body), workers: [null, null, null],
        candidates: [{ name: 0, level: 1, wage: 5 }, { name: 1, level: 2, wage: 8 }, { name: 2, level: 1, wage: 5 }],
        sold: [0, 0], earned: 0, debt: 0, totals: { since: 10, forged: 0, orders: 0, earned: 0 },
        ...newTrade(), goods: { ...old.goods, milk: 0, eggs: 0 }, upgrades: { prestige: 1, comfort: 0, design: 2, furnace: 0, anvil: 0 },
      },
    });
    expect([workers.length, candidates.length]).toEqual([3, 3]);
  });
});

describe('hra z W4', () => {
  it('kto už koval, výrobok vie; ostatné zostane', () => {
    const { sold: _s, earned: _e, debt: _d, totals: _t, trends: _r, today: _y, ...old } = newGame(random);
    const worker = (name: number, task: string) => ({ name, level: 2, wage: 8, days: 1, task, unpaid: 0, busy: false });
    const body = JSON.stringify({ ...old, day: 30, workers: [worker(5, 'nails'), worker(6, 'mine'), null] });
    let hash = 0x811c9dc5;
    for (const char of `3 4 ${body}`) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
    const file = JSON.stringify({ format: 'pressburg-smithy', version: 3, serial: 4, checksum: (hash >>> 0).toString(16).padStart(8, '0'), state: body });
    expect(decode(file)).toMatchObject({
      ok: true,
      state: { day: 30, debt: 0, totals: { since: 30 }, workers: [{ task: 'nails', lessons: { nails: { count: 3, best: 90 } } }, { task: 'mine', lessons: {} }, null] },
    });
  });
});

describe('hra z 0.5', () => {
  it('dostane mlieko, vajcia a čerstvý trh, ostatné zostane', () => {
    const state = newGame(random);
    for (let i = 0; i < 9; ++i) sleep(state, random);
    const { trends: _r, today: _y, ...rest } = state;
    const { milk: _m, eggs: _g, ...oldGoods } = state.goods;
    const old = { ...rest, goods: oldGoods, debt: 70, earned: 5 };
    const body = JSON.stringify(old);
    let hash = 0x811c9dc5;
    for (const char of `4 4 ${body}`) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
    const file = JSON.stringify({ format: 'pressburg-smithy', version: 4, serial: 4, checksum: (hash >>> 0).toString(16).padStart(8, '0'), state: body });
    expect(decode(file)).toEqual({ ok: true, serial: 4, state: { ...old, goods: { ...oldGoods, milk: 0, eggs: 0 }, ...newTrade() } });
  });
});

describe('hra z 0.6', () => {
  it('dostane pec a rudu, železo a meď sú odteraz prúty', () => {
    const state = newGame(random);
    for (let i = 0; i < 9; ++i) sleep(state, random);
    Object.assign(state.goods, { iron: 31, copper: 7 });
    const strip = ({ ironOre: _i, copperOre: _c, ...rest }: GameState['goods']) => rest;
    const { furnace: _f, ...rest } = state;
    const { furnace: _u, anvil: _a, ...upgrades } = state.upgrades;
    const old = {
      ...rest, upgrades, goods: strip(state.goods), trends: strip(state.trends),
      today: { pieces: [2, 1], sold: { ...strip(state.today.sold), iron: 4 }, bought: strip(state.today.bought) },
    };
    const body = JSON.stringify(old);
    let hash = 0x811c9dc5;
    for (const char of `5 4 ${body}`) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
    const file = JSON.stringify({ format: 'pressburg-smithy', version: 5, serial: 4, checksum: (hash >>> 0).toString(16).padStart(8, '0'), state: body });
    const none = { ironOre: 0, copperOre: 0 };
    expect(decode(file)).toEqual({
      ok: true, serial: 4,
      state: {
        ...old, goods: { ...old.goods, ...none }, trends: { ...old.trends, ...none },
        today: { pieces: [2, 1], sold: { ...old.today.sold, ...none }, bought: { ...old.today.bought, ...none } },
        upgrades: { ...upgrades, furnace: 0, anvil: 0 }, furnace: { batches: 0, iron: 0, copper: 0 },
      },
    });
  });
});

describe('záloha', () => {
  it('cudzí, poškodený a novší súbor sa odmietne', () => {
    const good = encode(withMoney(5));
    expect(decode(good).ok).toBe(true);
    for (const foreign of ['', 'ahoj', '[]', 'null', '7', '{"a":1}']) expect(decode(foreign)).toEqual({ ok: false, reason: 'foreign' });
    expect(decode(good.replace('\\"money\\":5', '\\"money\\":6'))).toEqual({ ok: false, reason: 'damaged' });
    expect(decode(JSON.stringify({ ...JSON.parse(good), version: 99 }))).toEqual({ ok: false, reason: 'newer' });
  });

  it('odmietne nezmyselné hodnoty aj so správnym súčtom', () => {
    const base = newGame(random);
    const broken = [
      { ...base, money: -1 }, { ...base, day: 0 }, { ...base, energy: 1.5 }, { ...base, goods: { ...base.goods, iron: 100 } },
      { ...base, goods: { iron: 1 } }, { ...base, stock: [[0, 0, 0, 0]] }, { ...base, orders: [] }, { ...base, demand: [0, 90] },
      { ...base, goods: { ...base.goods, water: 6 } }, { ...base, upgrades: { ...base.upgrades, design: 4 } }, { ...base, plots: [9, 0, 0] },
      { ...base, animals: [{ kind: 'cow', boughtDay: 1 }, null, null, null, null] }, { ...base, buildings: {} },
      { ...base, workers: [] }, { ...base, debt: -1 }, { ...base, sold: [0] }, { ...base, today: {} }, { ...base, trends: { ...base.trends, iron: 90 } },
      { ...base, furnace: { batches: 2, iron: 0, copper: 0 } },
      { ...base, workers: [{ name: 1, level: 1, wage: 5, days: 0, task: 'rest', unpaid: 0, busy: false, lessons: { zvon: { count: 1, best: 5 } } }, null, null] }, { ...base, candidates: [{ name: 8, level: 1, wage: 5 }, null, null] },
      { ...base, workers: [{ name: 1, level: 1, wage: 5, days: 0, task: 'spi', unpaid: 0, busy: false, lessons: {} }, null, null] },
      { ...base, orders: base.orders.map((order) => ({ ...order, product: 7 })) },
    ];
    for (const state of broken) expect(decode(encode(state as GameState))).toEqual({ ok: false, reason: 'damaged' });
  });
});
