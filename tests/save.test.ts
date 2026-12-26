import { describe, expect, it } from 'vitest';
import { SaveSlots, decode, encode } from '../src/game/save';
import { candidateOf, emptyOrder, newGame, skillsOf, newTrade, sleep, type GameState } from '../src/rules/state';

const random = (limit: number) => limit >> 1;

function setup() {
  const data = new Map<string, string>();
  const storage = { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => void data.set(key, value) };
  return { data, slots: new SaveSlots(storage, 'hra') };
}
const withMoney = (money: number): GameState => ({ ...newGame(random), money });

/** Ľudia v hostinci pred 0.13 mali jednu spoločnú úroveň. */
const oldPeople = (people: GameState['candidates']) =>
  people.map((person) => { const level = Math.max(...Object.values(person!.skills).map((skill) => skill.level)); return { name: person!.name, level, wage: 2 + level * 3 }; });
const newPeople = (people: ReturnType<typeof oldPeople>) => people.map(({ name, level }) => candidateOf(name, level));

/** Tvar hry pred 0.9: dva výrobky, štyri kvality, zákazky v dielni, bez ocele. */
function before9(state: GameState) {
  const { board: _b, time: _t, pace: _p, tax: _x, upgrades: { pickaxe: _i, axe: _q, bucket: _w, ...upgrades }, ...rest } = state;
  const noSteel = <T extends { steel: number }>({ steel: _s, ...others }: T) => others;
  const order = { status: 'empty', product: 0, count: 0, minQuality: 0, days: 0, lastDay: 0, reward: 0 };
  return {
    ...rest, candidates: oldPeople(state.candidates), upgrades, energy: 100, goods: noSteel(state.goods), trends: noSteel(state.trends), furnace: { batches: 1, iron: 2, copper: 0 },
    today: { pieces: state.today.pieces.slice(0, 2), sold: noSteel(state.today.sold), bought: noSteel(state.today.bought) },
    stock: state.stock.slice(0, 2).map((row) => row.slice(0, 4)), demand: state.demand.slice(0, 2), sold: state.sold.slice(0, 2),
    orders: [order, order, order], nextOfferDay: 12,
  };
}
/** Čo má z tých istých údajov spraviť 0.9. */
function after9(old: { candidates?: ReturnType<typeof oldPeople>; nextOfferDay: number; furnace?: object; upgrades: object; energy: number; goods: object; stock: number[][]; demand: number[]; sold: number[] }) {
  const { nextOfferDay: _n, furnace: _f, energy, ...rest } = old;
  const base = { ...newGame(random), nextVisit: 2 };
  return {
    ...rest, candidates: newPeople(old.candidates ?? []), upgrades: { ...old.upgrades, pickaxe: 0, axe: 0, bucket: 0 }, time: 20 * 60 - (energy / 100) * 14 * 60, pace: 100, tax: 0, goods: { ...old.goods, steel: 0 }, stock: base.stock.map((row, product) => row.map((_, grade) => old.stock[product]?.[grade] ?? 0)),
    demand: base.demand.map((_, index) => old.demand[index] ?? 0), sold: base.sold.map((_, index) => old.sold[index] ?? 0),
    orders: base.orders, board: { job: { kind: 'sharpen', product: 1 }, offers: [emptyOrder(), emptyOrder()] },
  };
}

describe('ukladanie', () => {
  it('na začiatku nič nie je', () => expect(setup().slots.load()).toBeNull());

  it('načíta presne to, čo sa uložilo', () => {
    const { slots } = setup();
    const state = newGame(random);
    for (let i = 0; i < 9; ++i) sleep(state, random);
    // Tieto hry klientov ešte nepoznali.
    Object.assign(state, { visit: null, nextVisit: state.day + 1 });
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
    const pad = (row: number[], length: number) => [...row, ...Array<number>(length - row.length).fill(0)];
    expect(state).toMatchObject({ day: 9, time: 865, pace: 100, tax: 0, money: 321, skillPoints: 25, reputation: 4, goods: { iron: 7, wood: 3, food: 2, water: 2, copper: 0, seeds: 0, steel: 0 } });
    expect(state.stock.slice(0, 2)).toEqual([pad([1, 2], 20), pad([0, 1], 20)]);
    expect(state.demand).toEqual(pad([10, -20], 7));
    expect(state.orders[0]).toEqual({ status: 'accepted', product: 0, count: 2, minQuality: 1, days: 5, lastDay: 12, reward: 72, steel: false, hard: false });
    expect(state).toMatchObject({ upgrades: { prestige: 0, comfort: 0, design: 0 }, plots: [null, null, null], animals: Array(13).fill(null), buildings: { coop: 0, shed: 0 }, uncollected: { eggs: 0, milk: 0 } });
    slots.save(state);
    expect(slots.load()).toEqual(state);
    expect(data.get('hra.0')).toBe(old);
  });
});

describe('hra z W3', () => {
  it('dostane voľné miesta a prvých uchádzačov, inak sa nezmení', () => {
    const state = newGame(random);
    for (let i = 0; i < 9; ++i) sleep(state, random);
    // Tieto hry klientov ešte nepoznali.
    Object.assign(state, { visit: null, nextVisit: state.day + 1 });
    const { workers, candidates, sold: _s, earned: _e, debt: _d, totals: _t, trends: _r, today: _y, ...old } = before9(state);
    const body = JSON.stringify({ ...old, upgrades: { prestige: 1, comfort: 0, design: 2 } });
    let hash = 0x811c9dc5;
    for (const char of `2 4 ${body}`) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
    const file = JSON.stringify({ format: 'pressburg-smithy', version: 2, serial: 4, checksum: (hash >>> 0).toString(16).padStart(8, '0'), state: body });
    expect(decode(file)).toEqual({
      ok: true, serial: 4,
      state: {
        ...after9({ ...JSON.parse(body), sold: [] }), workers: [null, null, null],
        candidates: [candidateOf(0, 1), candidateOf(1, 2), candidateOf(2, 1)],
        earned: 0, debt: 0, totals: { since: 10, forged: 0, orders: 0, earned: 0, clients: 0 },
        ...newTrade(), goods: { ...old.goods, milk: 0, eggs: 0, steel: 0 }, upgrades: { prestige: 1, comfort: 0, design: 2, furnace: 0, anvil: 0, pickaxe: 0, axe: 0, bucket: 0 },
      },
    });
    expect([workers.length, candidates.length]).toEqual([3, 3]);
  });
});

describe('hra z W4', () => {
  it('kto už koval, výrobok vie; ostatné zostane', () => {
    const { sold: _s, earned: _e, debt: _d, totals: _t, trends: _r, today: _y, ...old } = before9(newGame(random));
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
    // Tieto hry klientov ešte nepoznali.
    Object.assign(state, { visit: null, nextVisit: state.day + 1 });
    const { trends: _r, today: _y, ...rest } = before9(state);
    const { milk: _m, eggs: _g, ...oldGoods } = rest.goods;
    const old = { ...rest, goods: oldGoods, debt: 70, earned: 5 };
    const body = JSON.stringify(old);
    let hash = 0x811c9dc5;
    for (const char of `4 4 ${body}`) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
    const file = JSON.stringify({ format: 'pressburg-smithy', version: 4, serial: 4, checksum: (hash >>> 0).toString(16).padStart(8, '0'), state: body });
    expect(decode(file)).toEqual({ ok: true, serial: 4, state: { ...after9(old), goods: { ...oldGoods, milk: 0, eggs: 0, steel: 0 }, ...newTrade() } });
  });
});

describe('hra z 0.6', () => {
  it('dostane pec a rudu, železo a meď sú odteraz prúty', () => {
    const state = newGame(random);
    for (let i = 0; i < 9; ++i) sleep(state, random);
    // Tieto hry klientov ešte nepoznali.
    Object.assign(state, { visit: null, nextVisit: state.day + 1 });
    Object.assign(state.goods, { iron: 31, copper: 7 });
    const strip = <T extends { ironOre: number; copperOre: number }>({ ironOre: _i, copperOre: _c, ...rest }: T) => rest;
    const shape = before9(state);
    const { furnace: _f, ...rest } = shape;
    const { furnace: _u, anvil: _a, ...upgrades } = shape.upgrades;
    const old = {
      ...rest, upgrades, goods: strip(shape.goods), trends: strip(shape.trends),
      today: { pieces: [2, 1], sold: { ...strip(shape.today.sold), iron: 4 }, bought: strip(shape.today.bought) },
    };
    const body = JSON.stringify(old);
    let hash = 0x811c9dc5;
    for (const char of `5 4 ${body}`) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
    const file = JSON.stringify({ format: 'pressburg-smithy', version: 5, serial: 4, checksum: (hash >>> 0).toString(16).padStart(8, '0'), state: body });
    const none = { ironOre: 0, copperOre: 0, steel: 0 };
    expect(decode(file)).toEqual({
      ok: true, serial: 4,
      state: {
        ...after9(old), goods: { ...old.goods, ...none }, trends: { ...old.trends, ...none },
        today: { pieces: [2, 1, 0, 0, 0, 0, 0], sold: { ...old.today.sold, ...none }, bought: { ...old.today.bought, ...none } },
        upgrades: { ...upgrades, furnace: 0, anvil: 0, pickaxe: 0, axe: 0, bucket: 0 },
      },
    });
  });
});

describe('hra z 0.8', () => {
  it('prijaté zákazky platia ďalej a ponuka z dielne je na tabuli v meste', () => {
    const order = (status: string, reward: number) => ({ status, product: 1, count: 1, minQuality: 1, days: 5, lastDay: 6, reward });
    const old = { ...before9(newGame(random)), orders: [order('offered', 50), order('empty', 0), order('accepted', 90)], stock: [[1, 2, 3, 4], [5, 6, 7, 8]] };
    const body = JSON.stringify(old);
    let hash = 0x811c9dc5;
    for (const char of `7 4 ${body}`) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
    const result = decode(JSON.stringify({ format: 'pressburg-smithy', version: 7, serial: 4, checksum: (hash >>> 0).toString(16).padStart(8, '0'), state: body }));
    if (!result.ok) throw new Error(result.reason);
    const { state } = result;
    expect(state.orders.map(({ status, reward }) => [status, reward])).toEqual([['accepted', 90], ...Array(5).fill(['empty', 0])]);
    expect(state.board.offers[0]).toMatchObject({ status: 'offered', reward: 50 });
    expect(state.stock.map((row) => row.slice(0, 4)).slice(0, 3)).toEqual([[1, 2, 3, 4], [5, 6, 7, 8], [0, 0, 0, 0]]);
    sleep(state, random);
    expect(decode(encode(state))).toEqual({ ok: true, serial: 0, state });
  });
});

describe('hra z 0.11', () => {
  it('zelenina rastie ďalej a staré zvieratá hneď neuhynú', () => {
    const { upgrades: { bucket: _b, ...upgrades }, ...base } = { ...newGame(random), nextVisit: 61 };
    const old = {
      ...base, candidates: oldPeople(base.candidates), upgrades, day: 60, plots: [59, 0, 20], buildings: { coop: true, shed: true },
      animals: [{ kind: 'chicken', boughtDay: 3 }, { kind: 'chicken', boughtDay: 58 }, null, null, { kind: 'cow', boughtDay: 9 }],
    };
    const body = JSON.stringify(old);
    let hash = 0x811c9dc5;
    for (const char of `10 4 ${body}`) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
    const file = JSON.stringify({ format: 'pressburg-smithy', version: 10, serial: 4, checksum: (hash >>> 0).toString(16).padStart(8, '0'), state: body });
    expect(decode(file)).toEqual({
      ok: true, serial: 4,
      state: {
        ...old, candidates: base.candidates, upgrades: { ...upgrades, bucket: 0 },
        plots: [{ grown: 1, dry: 0, watered: false }, null, { grown: 3, dry: 0, watered: false }],
        animals: [{ kind: 'chicken', boughtDay: 55, extra: 0 }, { kind: 'chicken', boughtDay: 58, extra: 0 }, ...Array(7).fill(null), { kind: 'cow', boughtDay: 55, extra: 0 }, null, null, null],
        buildings: { coop: 1, shed: 1 },
      },
    });
  });
});

describe('hra z 0.12', () => {
  it('pomocník si úroveň nechá vo všetkých prácach, hostia ju majú v jednej', () => {
    const base = { ...newGame(random), nextVisit: 2 };
    const taught = { horseshoe: { count: 3, best: 90 } };
    const worker = { name: 4, task: 'horseshoes', unpaid: 0, busy: false, lessons: taught };
    const old = {
      ...base, workers: [{ ...worker, level: 3, wage: 11, days: 7 }, null, null], candidates: [{ name: 1, level: 2, wage: 8 }, null, { name: 7, level: 3, wage: 11 }],
      animals: [{ kind: 'chicken', boughtDay: 1 }, null, null, null, null],
    };
    const body = JSON.stringify(old);
    let hash = 0x811c9dc5;
    for (const char of `11 4 ${body}`) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
    const file = JSON.stringify({ format: 'pressburg-smithy', version: 11, serial: 4, checksum: (hash >>> 0).toString(16).padStart(8, '0'), state: body });
    const skills = skillsOf(3);
    for (const skill of Object.values(skills)) skill.days = 7;
    expect(decode(file)).toEqual({
      ok: true, serial: 4,
      state: {
        ...base, workers: [{ ...worker, skills, progress: 0 }, null, null], candidates: [candidateOf(1, 2), null, candidateOf(7, 3)],
        animals: [{ kind: 'chicken', boughtDay: 1, extra: 0 }, ...Array(12).fill(null)],
      },
    });
  });
});

describe('hra z 0.13', () => {
  it('majstrovské diela sú A+, ostatné kusy a zákazky zostanú a krčmár má plnú zásobu', () => {
    const base = { ...newGame(random), nextVisit: 2 };
    const without = <T extends { goose: number }>({ goose: _g, beer: _b, wine: _w, ...rest }: T & { beer: number; wine: number }) => rest;
    const row = [1, 2, 3, 4, 0, 0, 0, 5, 6, 0, 0, 0, 0, 0, 7, 8];
    const old = {
      ...base, goods: without(base.goods), trends: without(base.trends), stock: base.stock.map(() => row),
      today: { ...base.today, sold: without(base.today.sold), bought: without(base.today.bought) },
    };
    const body = JSON.stringify(old);
    let hash = 0x811c9dc5;
    for (const char of `12 4 ${body}`) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
    const file = JSON.stringify({ format: 'pressburg-smithy', version: 12, serial: 4, checksum: (hash >>> 0).toString(16).padStart(8, '0'), state: body });
    const converted = [1, 2, 3, 4, 0, 0, 0, 0, 5, 0, 6, 0, 0, 0, 0, 0, 0, 7, 8, 0];
    expect(decode(file)).toEqual({ ok: true, serial: 4, state: { ...base, stock: base.stock.map(() => converted), made: base.made.map(() => 10) } });
  });
});

describe('hra z 0.14', () => {
  it('pokračuje bez zmeny a klient príde nasledujúci deň', () => {
    const base = { ...newGame(random), nextVisit: 2 };
    const { visit: _v, nextVisit: _n, totals: { clients: _c, ...totals }, ...rest } = base;
    const body = JSON.stringify({ ...rest, totals });
    let hash = 0x811c9dc5;
    for (const char of `13 4 ${body}`) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
    const file = JSON.stringify({ format: 'pressburg-smithy', version: 13, serial: 4, checksum: (hash >>> 0).toString(16).padStart(8, '0'), state: body });
    expect(decode(file)).toEqual({ ok: true, serial: 4, state: { ...base, visit: null, nextVisit: 2 } });
  });
});

describe('hra z 0.15', () => {
  it('stavby majú prvú úroveň a zvieratá zostanú na svojich miestach', () => {
    const base = newGame(random);
    const { uncollected: _u, ...rest } = base;
    const chicken = { kind: 'chicken', boughtDay: 1, extra: 0 };
    const cow = { ...chicken, kind: 'cow' };
    const pig = { ...chicken, kind: 'pig' };
    const body = JSON.stringify({ ...rest, buildings: { coop: true, shed: true }, animals: [null, null, chicken, cow, pig] });
    let hash = 0x811c9dc5;
    for (const char of `14 4 ${body}`) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
    const file = JSON.stringify({ format: 'pressburg-smithy', version: 14, serial: 4, checksum: (hash >>> 0).toString(16).padStart(8, '0'), state: body });
    expect(decode(file)).toEqual({
      ok: true, serial: 4,
      state: { ...base, buildings: { coop: 1, shed: 1 }, animals: [null, null, chicken, null, null, null, null, null, cow, pig, null, null, null] },
    });
  });
});

describe('hra z 0.16', () => {
  it('majstrovstvo sa odhadne z úrovne, skladu a sľúbených kusov, obchod z tržieb', () => {
    const base = { ...newGame(random), skillPoints: 50, nextVisit: 2 };
    base.totals.earned = 900;
    base.stock[4][4] = 1; // S v sklade
    base.orders[0] = { ...emptyOrder(), status: 'accepted', product: 5, count: 1, minQuality: 3 };
    const { made: _m, practice: _p, ...old } = base;
    const body = JSON.stringify(old);
    let hash = 0x811c9dc5;
    for (const char of `15 4 ${body}`) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
    const file = JSON.stringify({ format: 'pressburg-smithy', version: 15, serial: 4, checksum: (hash >>> 0).toString(16).padStart(8, '0'), state: body });
    const result = decode(file);
    expect(result).toEqual({ ok: true, serial: 4, state: { ...base, made: [10, 3, 10, 3, 20, 10, 0], practice: { mine: 0, forest: 0, furnace: 0, yard: 0, trade: 900 } } });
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
    const base = { ...newGame(random), nextVisit: 2 };
    const broken = [
      { ...base, money: -1 }, { ...base, day: 0 }, { ...base, time: 1.5 }, { ...base, time: 1325 }, { ...base, pace: 0 }, { ...base, goods: { ...base.goods, iron: 100 } },
      { ...base, goods: { iron: 1 } }, { ...base, stock: [[0, 0, 0, 0]] }, { ...base, orders: [] }, { ...base, demand: base.demand.map(() => 90) },
      { ...base, goods: { ...base.goods, water: 6 } }, { ...base, upgrades: { ...base.upgrades, design: 4 } }, { ...base, plots: [{ grown: 4, dry: 0, watered: false }, null, null] }, { ...base, plots: [{ grown: 1, dry: 2, watered: false }, null, null] },
      { ...base, animals: [{ kind: 'cow', boughtDay: 1, extra: 0 }, ...Array(12).fill(null)] }, { ...base, buildings: {} },
      { ...base, made: [0] }, { ...base, path: { ...base.path, stage: 'king' } }, { ...base, path: { ...base.path, delivered: [6, 0, 0, 0, 0, 0] } }, { ...base, practice: { mine: 1 } }, { ...base, workers: [] }, { ...base, debt: -1 }, { ...base, sold: [0] }, { ...base, today: {} }, { ...base, trends: { ...base.trends, iron: 90 } },
      { ...base, upgrades: { ...base.upgrades, pickaxe: 3 } },
      { ...base, workers: [{ name: 1, level: 1, wage: 5, days: 0, task: 'rest', unpaid: 0, busy: false, lessons: { zvon: { count: 1, best: 5 } } }, null, null] }, { ...base, candidates: [candidateOf(8, 1), null, null] }, { ...base, candidates: [candidateOf(1, 6), null, null] },
      { ...base, workers: [{ name: 1, level: 1, wage: 5, days: 0, task: 'spi', unpaid: 0, busy: false, lessons: {} }, null, null] },
      { ...base, orders: base.orders.map((order) => ({ ...order, product: 7 })) },
      { ...base, board: { ...base.board, offers: [] } }, { ...base, board: { ...base.board, job: { kind: 'spi', product: 0 } } },
    ];
    for (const state of broken) expect(decode(encode(state as GameState))).toEqual({ ok: false, reason: 'damaged' });
  });
});

describe('hra z 0.19', () => {
  it('pokračuje na začiatku cesty k mestskému kováčovi', () => {
    const base = { ...newGame(random), reputation: 120 };
    const { path: _p, ...rest } = base;
    const body = JSON.stringify(rest);
    let hash = 0x811c9dc5;
    for (const char of `16 4 ${body}`) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
    const file = JSON.stringify({ format: 'pressburg-smithy', version: 16, serial: 4, checksum: (hash >>> 0).toString(16).padStart(8, '0'), state: body });
    expect(decode(file)).toEqual({ ok: true, serial: 4, state: base });
  });
});
