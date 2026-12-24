import { describe, expect, it } from 'vitest';
import { SaveSlots, decode, encode } from '../src/game/save';
import { newGame, sleep, type GameState } from '../src/rules/state';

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
      { ...base, money: -1 }, { ...base, day: 0 }, { ...base, energy: 1.5 }, { ...base, goods: { iron: 100, wood: 0 } },
      { ...base, goods: { iron: 1 } }, { ...base, stock: [[0, 0, 0, 0]] }, { ...base, orders: [] }, { ...base, demand: [0, 90] },
      { ...base, orders: base.orders.map((order) => ({ ...order, product: 7 })) },
    ];
    for (const state of broken) expect(decode(encode(state as GameState))).toEqual({ ok: false, reason: 'damaged' });
  });
});
