// Ukladanie: číslo verzie, kontrolný súčet a dve striedané kópie. Úložisko sa odovzdáva zvonka.
import { balance, goods, products, type Good } from '../rules/balance';
import { QUALITIES, type GameState } from '../rules/state';

/** Pri zmene tvaru GameState zvýš verziu a do `upgrades` pridaj prevod zo staršej. */
export const SAVE_VERSION = 1;
const FORMAT = 'pressburg-smithy';

type Json = Record<string, unknown>;
/** upgrades[n] prevedie stav z verzie n na n + 1. */
const upgrades: Record<number, (state: Json) => Json> = {};

export interface SaveStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function checksum(text: string) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; ++i) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function encode(state: GameState, serial = 0) {
  const body = JSON.stringify(state);
  return JSON.stringify({
    format: FORMAT, version: SAVE_VERSION, serial, checksum: checksum(`${SAVE_VERSION} ${serial} ${body}`), state: body,
  });
}

export type DecodeResult =
  | { ok: true; state: GameState; serial: number }
  | { ok: false; reason: 'foreign' | 'damaged' | 'newer' };

export function decode(text: string): DecodeResult {
  let file: Json;
  try {
    file = JSON.parse(text) as Json;
  } catch {
    return { ok: false, reason: 'foreign' };
  }
  if (!file || typeof file !== 'object' || file.format !== FORMAT) return { ok: false, reason: 'foreign' };
  const { version, serial, state: body } = file;
  if (typeof version !== 'number' || typeof serial !== 'number' || typeof body !== 'string') return { ok: false, reason: 'damaged' };
  if (version > SAVE_VERSION) return { ok: false, reason: 'newer' };
  if (file.checksum !== checksum(`${version} ${serial} ${body}`)) return { ok: false, reason: 'damaged' };
  try {
    let state = JSON.parse(body) as Json;
    for (let from = version; from < SAVE_VERSION; ++from) state = upgrades[from](state);
    return isValid(state) ? { ok: true, state: state as unknown as GameState, serial } : { ok: false, reason: 'damaged' };
  } catch {
    return { ok: false, reason: 'damaged' };
  }
}

const whole = (value: unknown, min = 0, max = 1e9): value is number =>
  Number.isInteger(value) && (value as number) >= min && (value as number) <= max;

function isValid(value: Json) {
  const state = value as unknown as GameState;
  return (
    whole(state.day, 1) &&
    whole(state.energy) &&
    whole(state.money) &&
    whole(state.skillPoints) &&
    whole(state.reputation, -1e9) &&
    whole(state.nextOfferDay) &&
    (Object.keys(goods) as Good[]).every((good) => whole(state.goods[good], 0, balance.maxGoods)) &&
    state.stock.length === products.length &&
    state.stock.every((row) => row.length === QUALITIES && row.every((count) => whole(count))) &&
    state.demand.length === products.length &&
    state.demand.every((demand) => whole(demand, balance.demandMin, balance.demandMax)) &&
    state.orders.length === balance.maxOrders &&
    state.orders.every(
      (order) =>
        ['empty', 'offered', 'accepted'].includes(order.status) &&
        whole(order.product, 0, products.length - 1) &&
        whole(order.minQuality, 0, QUALITIES - 1) &&
        [order.count, order.days, order.lastDay, order.reward].every((number) => whole(number)),
    )
  );
}

export class SaveSlots {
  constructor(
    private readonly storage: SaveStorage,
    private readonly prefix: string,
  ) {}

  private read(slot: number) {
    const text = this.storage.getItem(`${this.prefix}.${slot}`);
    const result = text === null ? null : decode(text);
    return result?.ok ? result : null;
  }

  /** Novšia neporušená kópia, alebo null. */
  private newest() {
    const slots = [0, 1].map((slot) => ({ slot, save: this.read(slot) }));
    return slots
      .filter((entry) => entry.save !== null)
      .sort((a, b) => b.save!.serial - a.save!.serial)[0];
  }

  load(): GameState | null {
    return this.newest()?.save!.state ?? null;
  }

  /** Prepíše staršiu alebo poškodenú kópiu. Ak úložisko odmietne, vyhodí chybu. */
  save(state: GameState) {
    const last = this.newest();
    const slot = last ? 1 - last.slot : 0;
    const text = encode(state, (last?.save!.serial ?? 0) + 1);
    this.storage.setItem(`${this.prefix}.${slot}`, text);
    if (this.storage.getItem(`${this.prefix}.${slot}`) !== text) throw new Error('Uloženie sa nepodarilo');
  }
}
