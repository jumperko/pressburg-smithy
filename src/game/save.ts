// Ukladanie: číslo verzie, kontrolný súčet a dve striedané kópie. Úložisko sa odovzdáva zvonka.
import { ANIMAL_SLOTS, animals, balance, buildings, goods, metals, nails, products, tasks, upgrades as workshopUpgrades, type Good } from '../rules/balance';
import { QUALITIES, emptySurroundings, firstCandidates, newAccounts, newTrade, noWorkers, type Candidate, type Worker, type GameState } from '../rules/state';

/** Pri zmene tvaru GameState zvýš verziu a do `upgrades` pridaj prevod zo staršej. */
export const SAVE_VERSION = 7;
const FORMAT = 'pressburg-smithy';

type Json = Record<string, unknown>;
/** upgrades[n] prevedie stav z verzie n na n + 1. */
const upgrades: Record<number, (state: Json) => Json> = {
  // W3: jedlo, voda a ďalšie suroviny, vylepšenia, dvor
  1: (state) => ({
    ...state,
    goods: { food: 2, water: 2, copper: 0, meat: 0, nails: 0, seeds: 0, ...(state.goods as Json) },
    ...emptySurroundings(),
  }),
  // W4: zamestnanci
  2: (state) => ({ ...state, workers: noWorkers(), candidates: firstCandidates() }),
  // 0.5: učenie pomocníkov, nasýtený trh, činža a štatistiky. Kto už podkovy alebo klince koval, ten ich vie.
  3: (state) => ({
    ...state,
    workers: (state.workers as (Json | null)[]).map((worker) => {
      if (!worker) return null;
      const known = worker.task === 'horseshoes' ? 'horseshoe' : worker.task === 'nails' ? 'nails' : null;
      return { ...worker, lessons: known ? { [known]: { count: balance.teachPieces, best: 90 } } : {} };
    }),
    ...newAccounts(state.day as number),
  }),
  // 0.6: dva stánky s denným dopytom a zásobou, mlieko a vajcia
  4: (state) => ({ ...state, goods: { ...(state.goods as Json), milk: 0, eggs: 0 }, ...newTrade() }),
  // 0.7: pec a ruda. Doterajšie železo a meď sú odteraz prúty.
  5: (state) => {
    const { trends, today } = newTrade();
    const old = state.today as Record<'pieces' | 'sold' | 'bought', Json>;
    const { furnace } = emptySurroundings();
    return {
      ...state,
      goods: { ironOre: 0, copperOre: 0, ...(state.goods as Json) },
      trends: { ...trends, ...(state.trends as Json) },
      today: { pieces: old.pieces, sold: { ...today.sold, ...old.sold }, bought: { ...today.bought, ...old.bought } },
      upgrades: { furnace: 0, ...(state.upgrades as Json) },
      furnace,
    };
  },
  // 0.8: lepšia nákova
  6: (state) => ({ ...state, upgrades: { anvil: 0, ...(state.upgrades as Json) } }),
};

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

function fits(kind: keyof typeof animals, slot: number) {
  const { firstSlot, slots } = buildings[animals[kind].building];
  return slot >= firstSlot && slot < firstSlot + slots;
}

const isPerson = (person: Candidate) =>
  whole(person.name, 0, balance.workerNames - 1) && whole(person.level, 1, balance.maxWorkerLevel) && whole(person.wage);

const crafts: string[] = ['smelting', ...[...products, nails].map((product) => product.id)];
const areLessons = (lessons: Worker['lessons']) =>
  Object.entries(lessons).every(([id, lesson]) => crafts.includes(id) && whole(lesson.count, 0, balance.teachPieces) && whole(lesson.best, 0, 100));

const forEveryGood = (values: Record<Good, number>, min = 0, max?: number) => (Object.keys(goods) as Good[]).every((good) => whole(values[good], min, max));

function isValid(value: Json) {
  const state = value as unknown as GameState;
  return (
    whole(state.day, 1) &&
    whole(state.energy) &&
    whole(state.money) &&
    whole(state.skillPoints) &&
    whole(state.reputation, -1e9) &&
    whole(state.nextOfferDay) &&
    (Object.keys(goods) as Good[]).every((good) => whole(state.goods[good], 0, good === 'water' ? balance.maxWater : balance.maxGoods)) &&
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
    ) &&
    Object.entries(workshopUpgrades).every(([name, levels]) =>
      whole(state.upgrades[name as keyof typeof workshopUpgrades], 0, levels.length),
    ) &&
    Object.keys(buildings).every((name) => typeof state.buildings[name as keyof typeof buildings] === 'boolean') &&
    whole(state.furnace.batches, 0, balance.furnaceBatches(state.upgrades.furnace)) &&
    metals.every((metal) => whole(state.furnace[metal], 0, balance.maxGoods)) &&
    state.plots.length === balance.plots &&
    state.plots.every((planted) => whole(planted, 0, state.day)) &&
    state.animals.length === ANIMAL_SLOTS &&
    state.animals.every(
      (animal, slot) => animal === null || (Object.hasOwn(animals, animal.kind) && fits(animal.kind, slot) && whole(animal.boughtDay, 1, state.day)),
    ) &&
    state.workers.length === balance.maxWorkers &&
    state.workers.every(
      (worker) =>
        worker === null ||
        (isPerson(worker) && whole(worker.days) && tasks.includes(worker.task) && areLessons(worker.lessons) &&
          whole(worker.unpaid, 0, balance.unpaidDaysLimit - 1) && typeof worker.busy === 'boolean'),
    ) &&
    state.candidates.length === balance.candidates &&
    state.candidates.every((person) => person === null || isPerson(person)) &&
    state.sold.length === products.length &&
    [...state.sold, state.earned, state.debt, state.totals.forged, state.totals.orders, state.totals.earned].every((number) => whole(number)) &&
    whole(state.totals.since, 1, state.day) &&
    forEveryGood(state.trends, balance.demandMin, balance.demandMax) &&
    state.today.pieces.length === products.length &&
    state.today.pieces.every((count) => whole(count)) &&
    forEveryGood(state.today.sold) &&
    forEveryGood(state.today.bought)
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
