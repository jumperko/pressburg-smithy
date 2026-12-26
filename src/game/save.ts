// Ukladanie: číslo verzie, kontrolný súčet a dve striedané kópie. Úložisko sa odovzdáva zvonka.
import { ANIMAL_SLOTS, animals, areas, balance, buildings, castleWants, goods, nails, practices, products, tasks, upgrades as workshopUpgrades, visitGoods, type Good } from '../rules/balance';
import { GRADES, QUALITIES, candidateOf, skillsOf, emptyOrder, emptySurroundings, firstCandidates, newAccounts, newPath, newTrade, pathStages, noPractice, noWorkers, qualityIn, skillLevel, type Animal, type Candidate, type Order, type Visit, type Worker, type GameState } from '../rules/state';

/** Pri zmene tvaru GameState zvýš verziu a do `upgrades` pridaj prevod zo staršej. */
export const SAVE_VERSION = 17;
const FORMAT = 'pressburg-smithy';

type Json = Record<string, unknown>;
/** Doplní nulami na dĺžku. */
const padded = (values: unknown, length: number) => Array.from({ length }, (_, index) => (values as number[])[index] ?? 0);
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
    return {
      ...state,
      goods: { ironOre: 0, copperOre: 0, ...(state.goods as Json) },
      trends: { ...trends, ...(state.trends as Json) },
      today: { pieces: old.pieces, sold: { ...today.sold, ...old.sold }, bought: { ...today.bought, ...old.bought } },
      upgrades: { furnace: 0, ...(state.upgrades as Json) },
      furnace: { batches: 0, iron: 0, copper: 0 },
    };
  },
  // 0.8: lepšia nákova
  6: (state) => ({ ...state, upgrades: { anvil: 0, ...(state.upgrades as Json) } }),
  // 0.9: nové výrobky, oceľ a zdobenie, tabuľa v meste. Prijaté zákazky platia ďalej, prvá ponuka z dielne je na tabuli.
  7: ({ nextOfferDay: _, ...state }) => {
    const today = state.today as Record<'pieces' | 'sold' | 'bought', Json>;
    const orders = (state.orders as Order[]).map((order) => ({ ...emptyOrder(), ...order }));
    const accepted = orders.filter((order) => order.status === 'accepted');
    const offer = orders.find((order) => order.status === 'offered');
    return {
      ...state,
      goods: { steel: 0, ...(state.goods as Json) },
      trends: { steel: 0, ...(state.trends as Json) },
      today: { pieces: padded(today.pieces, products.length), sold: { steel: 0, ...today.sold }, bought: { steel: 0, ...today.bought } },
      furnace: { steel: 0, ...(state.furnace as Json) },
      stock: products.map((_product, index) => padded((state.stock as number[][])[index] ?? [], 16)),
      demand: padded(state.demand, products.length),
      sold: padded(state.sold, products.length),
      orders: Array.from({ length: balance.maxOrders }, (_order, index) => accepted[index] ?? emptyOrder()),
      board: { job: { kind: 'sharpen', product: 1 }, offers: [offer ?? emptyOrder(), emptyOrder()] },
    };
  },
  // 0.10: čas namiesto energie. Plná energia je celý deň.
  8: ({ energy, ...state }) => ({
    ...state, tax: 0, pace: 100,
    time: Math.max(Math.round((balance.dayEnd - ((energy as number) / 100) * (balance.dayEnd - balance.dayStart)) / balance.timeStep) * balance.timeStep, balance.dayStart),
  }),
  // 0.11: prúty sú hotové hneď po výpale. Čo bolo v peci, je hotové.
  9: ({ furnace, ...state }) => {
    const inside = furnace as Record<'iron' | 'copper' | 'steel', number>;
    const stored = state.goods as Record<Good, number>;
    const ready = (metal: keyof typeof inside) => Math.min(stored[metal] + inside[metal], balance.maxGoods);
    return {
      ...state,
      goods: { ...stored, iron: ready('iron'), copper: ready('copper'), steel: ready('steel') },
      upgrades: { pickaxe: 0, axe: 0, ...(state.upgrades as Json) },
    };
  },
  // 0.12: polievanie, vek zvierat a vedro. Čo rástlo, má doterajšie dni poliate. Staršie zvieratá sú čerstvo dospelé, nech hneď neuhynú.
  10: (state) => {
    const day = state.day as number;
    return {
      ...state,
      plots: (state.plots as (number | null)[]).map((planted) =>
        planted ? { grown: Math.min(day - planted, balance.vegetablesDays), dry: 0, watered: false } : null),
      animals: (state.animals as (Animal | null)[]).map((animal) =>
        animal && { ...animal, boughtDay: Math.max(animal.boughtDay, day - balance.adultDays) }),
      upgrades: { bucket: 0, ...(state.upgrades as Json) },
    };
  },
  // 0.13: skúsenosť zvlášť pre každú prácu. Kto už v dielni je, doterajšiu úroveň má vo všetkých.
  11: (state) => ({
    ...state,
    workers: (state.workers as (Json | null)[]).map((worker) => {
      if (!worker) return null;
      const { level, wage: _wage, days, ...rest } = worker as Json & { level: number; days: number };
      const skills = skillsOf(level);
      for (const area of areas) skills[area].days = level < balance.maxWorkerLevel ? days : 0;
      return { ...rest, skills, progress: 0 };
    }),
    candidates: (state.candidates as ({ name: number; level: number } | null)[]).map((person) => person && candidateOf(person.name, person.level)),
    animals: (state.animals as (Json | null)[]).map((animal) => animal && { ...animal, extra: 0 }),
  }),
  // 0.14: päť stupňov kvality a krčmár. Majstrovské diela sú odteraz A+.
  12: (state) => {
    const none = { goose: 0, beer: 0, wine: 0 };
    const today = state.today as Record<'pieces' | 'sold' | 'bought', Json>;
    return {
      ...state,
      goods: { ...none, ...(state.goods as Json) },
      trends: { ...none, ...(state.trends as Json) },
      today: { pieces: today.pieces, sold: { ...none, ...today.sold }, bought: { ...none, ...today.bought } },
      stock: (state.stock as number[][]).map((row) => [0, 4, 8, 12].flatMap((from) => [...row.slice(from, from + 4), 0])),
    };
  },
  // 0.15: klienti pri okienku, prvý príde hneď na druhý deň
  13: (state) => ({ ...state, visit: null, nextVisit: (state.day as number) + 1, totals: { ...(state.totals as Json), clients: 0 } }),
  // 0.16: väčší kurín a búda, vajcia a mlieko čakajú na zber. Búda mala miesta 3 a 4.
  14: (state) => {
    const { coop, shed } = state.buildings as Record<'coop' | 'shed', unknown>;
    const old = state.animals as (Animal | null)[];
    const places = Array<Animal | null>(ANIMAL_SLOTS).fill(null);
    old.slice(0, 5).forEach((animal, slot) => (places[slot < 3 ? slot : buildings.shed.firstSlot + slot - 3] = animal));
    return { ...state, buildings: { coop: Number(coop), shed: Number(shed) }, animals: places, uncollected: { eggs: 0, milk: 0 } };
  },
  // 0.17: majstrovstvo výrobkov a zručnosti. Odhadne sa z úrovne kováča, zo skladu a z prijatých úloh.
  15: (state) => {
    const old = state as unknown as GameState;
    const level = skillLevel(old);
    const promised = [...old.orders, ...(old.visit?.kind === 'make' ? [old.visit] : [])].filter(({ status }) => status === 'accepted');
    const made = products.map((product, index) => {
      const known = Math.max(Math.min(level - product.skillLevel, 3) + 1, 1);
      const stocked = old.stock[index].map((count, grade) => (count ? qualityIn(grade) : 0));
      const wanted = promised.filter((order) => order.product === index).map(({ minQuality }) => minQuality);
      return [0, 0, ...balance.masteryFrom][Math.max(known, ...stocked, ...wanted)];
    });
    return { ...state, made, practice: { ...noPractice(), trade: old.totals.earned } };
  },
  // 0.20: cesta k mestskému kováčovi. Kto má povesť, tomu príde posol hneď ráno.
  16: (state) => ({ ...state, path: newPath() }),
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
  const { firstSlot, levels } = buildings[animals[kind].building];
  return slot >= firstSlot && slot < firstSlot + levels[levels.length - 1].slots;
}

const isPerson = (person: Candidate) =>
  whole(person.name, 0, balance.workerNames - 1) && Object.keys(person.skills).length === areas.length &&
  areas.every((area) => whole(person.skills[area].level, 1, balance.maxWorkerLevel) && whole(person.skills[area].days));

const crafts: string[] = ['smelting', ...[...products, nails].map((product) => product.id)];
const areLessons = (lessons: Worker['lessons']) =>
  Object.entries(lessons).every(([id, lesson]) => crafts.includes(id) && whole(lesson.count, 0, balance.teachPieces) && whole(lesson.best, 0, 100));

const isOrder = (order: Order) =>
  ['empty', 'offered', 'accepted'].includes(order.status) &&
  whole(order.product, 0, products.length - 1) &&
  whole(order.minQuality, 0, QUALITIES - 1) &&
  [order.count, order.days, order.lastDay, order.reward].every((number) => whole(number)) &&
  typeof order.steel === 'boolean' && typeof order.hard === 'boolean';

const isVisit = (visit: Visit) =>
  ['make', 'repair', 'material', 'food'].includes(visit.kind) &&
  ['waiting', 'accepted'].includes(visit.status) &&
  whole(visit.product, 0, products.length - 1) &&
  visitGoods.some(({ good }) => good === visit.good) &&
  whole(visit.minQuality, 0, QUALITIES - 1) &&
  whole(visit.count, 1) &&
  [visit.days, visit.lastDay, visit.reward].every((number) => whole(number));

const forEveryGood = (values: Record<Good, number>, min = 0, max?: number) => (Object.keys(goods) as Good[]).every((good) => whole(values[good], min, max));

function isValid(value: Json) {
  const state = value as unknown as GameState;
  return (
    whole(state.day, 1) &&
    whole(state.time, 0, balance.latest) &&
    whole(state.pace, 50, 200) &&
    whole(state.money) &&
    whole(state.skillPoints) &&
    state.made.length === products.length &&
    state.made.every((count) => whole(count)) &&
    practices.every((name) => whole(state.practice[name])) &&
    whole(state.reputation, -1e9) &&
    (Object.keys(goods) as Good[]).every((good) => whole(state.goods[good], 0, good === 'water' ? balance.bucketWater[state.upgrades.bucket] : balance.maxGoods)) &&
    state.stock.length === products.length &&
    state.stock.every((row) => row.length === GRADES && row.every((count) => whole(count))) &&
    state.demand.length === products.length &&
    state.demand.every((demand) => whole(demand, balance.demandMin, balance.demandMax)) &&
    state.orders.length === balance.maxOrders &&
    state.orders.every((order) => order.status !== 'offered' && isOrder(order)) &&
    state.board.offers.length === 2 &&
    state.board.offers.every((order) => order.status !== 'accepted' && isOrder(order)) &&
    (state.board.job === null ||
      (['sharpen', 'repair'].includes(state.board.job.kind) && whole(state.board.job.product, 0, products.length - 1))) &&
    (state.visit === null || isVisit(state.visit)) &&
    whole(state.nextVisit) &&
    pathStages.includes(state.path.stage) &&
    state.path.delivered.length === castleWants.length &&
    state.path.delivered.every((count, index) => whole(count, 0, castleWants[index].count)) &&
    [state.path.lastDay, state.path.examDay, state.path.finished].every((day) => whole(day)) &&
    Object.entries(workshopUpgrades).every(([name, levels]) =>
      whole(state.upgrades[name as keyof typeof workshopUpgrades], 0, levels.length),
    ) &&
    Object.entries(buildings).every(([name, { levels }]) => whole(state.buildings[name as keyof typeof buildings], 0, levels.length)) &&
    whole(state.uncollected.eggs, 0, balance.maxGoods) && whole(state.uncollected.milk, 0, balance.maxGoods) &&
    state.plots.length === balance.plots &&
    state.plots.every((plot) => plot === null ||
      (whole(plot.grown, 0, balance.vegetablesDays) && whole(plot.dry, 0, balance.witherDays - 1) && typeof plot.watered === 'boolean')) &&
    state.animals.length === ANIMAL_SLOTS &&
    state.animals.every(
      (animal, slot) => animal === null || (Object.hasOwn(animals, animal.kind) && fits(animal.kind, slot) && whole(animal.boughtDay, 1, state.day) && whole(animal.extra, 0, balance.yardLifeDays(balance.maxWorkerLevel))),
    ) &&
    state.workers.length === balance.maxWorkers &&
    state.workers.every(
      (worker) =>
        worker === null ||
        (isPerson(worker) && whole(worker.progress, 0, 99) && tasks.includes(worker.task) && areLessons(worker.lessons) &&
          whole(worker.unpaid, 0, balance.unpaidDaysLimit - 1) && typeof worker.busy === 'boolean'),
    ) &&
    state.candidates.length === balance.candidates &&
    state.candidates.every((person) => person === null || isPerson(person)) &&
    state.sold.length === products.length &&
    [...state.sold, state.earned, state.tax, state.debt, state.totals.forged, state.totals.orders, state.totals.earned, state.totals.clients].every((number) => whole(number)) &&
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
