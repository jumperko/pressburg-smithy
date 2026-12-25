// Prenesené zo src/tests.cpp (test_smithing) a doplnené o hranice zo zadania.
import { describe, expect, it } from 'vitest';
import { balance, forest, mine, nails, products, type GatheringPlace, type Product } from '../src/rules/balance';
import {
  Forging, Gathering, Grinding, Quenching, fx, noControls, pieceScore, qualityOf, totalScore,
  type Controls, type RandomInt,
} from '../src/rules/smithing';

const [horseshoe, sword] = products;
const input = (values: Partial<Controls> = {}): Controls => ({ ...noControls(), ...values });

function seeded(seed = 1): RandomInt {
  let state = seed;
  return (limit) => {
    state = (Math.imul(state, 1103515245) + 12345) >>> 0;
    return (state >>> 8) % limit;
  };
}

// Rovnaký automatický hráč ako v src/player_input.cpp.
function playForging(product: Product, sloppy: boolean, cooling = 100) {
  const part = new Forging(product, 1, cooling);
  let steps = 0;
  while (!part.done && ++steps < 60 * 600) {
    const c = input();
    if (part.inFire) c.bPressed = part.heat >= (sloppy ? 60 : 110);
    else if (part.heat < (sloppy ? 30 : 74)) c.bPressed = true;
    else c.aPressed = part.hitsLeft(part.spot) > 0 && !part.pause && part.ring === part.ringTarget + (sloppy ? product.goodWindow + 1 : 0);
    part.update(c);
  }
  expect(part.done).toBe(true);
  return part.score;
}

function playQuenching(product: Product, sloppy: boolean) {
  const part = new Quenching(product, seeded());
  while (!part.done) {
    if (!part.dipping) part.update(input({ aPressed: true }));
    else part.update(input({ aHeld: part.heat > (sloppy ? 0 : part.zoneFrom + product.quenchZone / 2) }));
  }
  return part.score;
}

function playGrinding(product: Product, sloppy: boolean) {
  const part = new Grinding(product);
  while (!part.done) {
    const centre = part.zoneFrom + product.grindZone / 2;
    part.update(input({ aHeld: !sloppy && part.pressure + part.speed * 12 < centre }));
  }
  return part.score;
}

/** Kov na nákove s teplotou aspoň `heat`. */
function onAnvil(product: Product, heat: number, level = 1) {
  const part = new Forging(product, level);
  while (part.heat < heat) part.update(input());
  part.update(input({ bPressed: true }));
  return part;
}

function strikeAt(part: Forging, ring: number, late = 0) {
  while (part.ring !== ring || part.pause) part.update(input());
  return part.update(input({ aPressed: true, late }));
}

describe('celé kovanie', () => {
  it.each(products)('$id: pozorný kováč majstrovské dielo, nedbalý zlý kus', (product) => {
    const score = (sloppy: boolean) =>
      totalScore(playForging(product, sloppy), playQuenching(product, sloppy), playGrinding(product, sloppy));
    expect(qualityOf(score(false))).toBe('masterwork');
    expect(qualityOf(score(true))).toBe('poor');
  });
});

describe('oceľ', () => {
  it.each(products.filter((product) => product.steel))('$id: chladne rýchlejšie, ale pozorný kováč ju vykuje majstrovsky', (product) => {
    expect(playForging(product, false, balance.steelCoolingPercent)).toBeGreaterThanOrEqual(balance.masterworkFrom);
  });
});

describe('úder', () => {
  it('zručnosť uľahčuje načasovanie', () => {
    const ring = 40 + horseshoe.goodWindow + 1;
    expect(strikeAt(onAnvil(horseshoe, 100, 1), ring)).toBe('poor');
    expect(strikeAt(onAnvil(horseshoe, 100, 2), ring)).toBe('good');
    expect(strikeAt(onAnvil(horseshoe, 100, 1), 43)).toBe('good');
    expect(strikeAt(onAnvil(horseshoe, 100, 3), 43)).toBe('perfect');
  });

  it.each(products)('$id: presné hranice Perfect a Good na oboch stranách', (product) => {
    const target = Math.trunc((product.ringPeriod * 2) / 3);
    for (const side of [-1, 1]) {
      const at = (distance: number) => strikeAt(onAnvil(product, 100), target + side * distance);
      expect(at(product.perfectWindow)).toBe('perfect');
      expect(at(product.perfectWindow + 1)).toBe('good');
      expect(at(product.goodWindow)).toBe('good');
      expect(at(product.goodWindow + 1)).toBe('poor');
    }
  });

  it('teplota znižuje body', () => {
    const score = (heat: number) => {
      const part = onAnvil(horseshoe, heat);
      expect(strikeAt(part, 40)).toBe('perfect');
      return part.score;
    };
    expect(score(100)).toBe(100);
    expect(score(60)).toBe(70);
    expect(score(125)).toBe(60);
  });

  it('studený kov dá 0 bodov a miesto sa nezmení', () => {
    const part = onAnvil(horseshoe, 30);
    expect(strikeAt(part, 40)).toBe('cold');
    expect(part.hitsLeft(0)).toBe(1);
    expect(part.score).toBe(0);
  });

  it('hotové miesto dá 0 bodov', () => {
    const part = onAnvil(horseshoe, 110);
    strikeAt(part, 40);
    while (part.spot !== 0 || part.pause) part.update(input());
    expect(part.isSpoiled(0)).toBe(false);
    expect(strikeAt(part, 40)).toBe('overworked');
    expect(part.isSpoiled(0)).toBe(true);
    expect(part.hitsLeft(0)).toBe(0);
    expect(part.score).toBe(50);
  });

  it('po údere je pauza 18 krokov a kov ďalej chladne', () => {
    const part = onAnvil(horseshoe, 110);
    strikeAt(part, 40);
    const heat = part.heat;
    for (let i = 0; i < 18; ++i) {
      expect(part.pause).toBe(18 - i);
      part.update(input({ aPressed: true }));
    }
    expect(part.pause).toBe(0);
    expect(part.ring).toBe(0);
    expect(part.heat).toBeLessThan(heat - 1.7);
  });

  it('oneskorene doručený dotyk sa hodnotí podľa času dotyku', () => {
    expect(strikeAt(onAnvil(horseshoe, 100), 44, 3)).toBe('perfect');
    expect(strikeAt(onAnvil(horseshoe, 100), 44, 0)).toBe('good');
  });
});

describe('kladivo chodí samo', () => {
  it.each([...products, nails])('$id: bez úderu obíde všetky miesta dookola, vždy po jednom kruhu', (product) => {
    const part = onAnvil(product, 100);
    for (let visit = 0; visit < product.spots.length * 2; ++visit) {
      expect(part.spot).toBe(visit % product.spots.length);
      for (let i = 0; i < product.ringPeriod; ++i) part.update(input());
    }
  });

  it('po údere ide ďalej, aj keď miesto ešte nie je hotové', () => {
    const part = onAnvil(sword, 110);
    strikeAt(part, 34);
    expect([part.spot, part.hitsLeft(0)]).toEqual([0, 1]);
    for (let i = 0; i < 18; ++i) part.update(input());
    expect([part.spot, part.ring]).toEqual([1, 0]);
  });

  it('cesta k vyhni počas pauzy úder nezopakuje na tom istom mieste', () => {
    const part = onAnvil(horseshoe, 100);
    strikeAt(part, 40);
    part.update(input({ bPressed: true }));
    part.update(input({ bPressed: true }));
    expect(part.spot).toBe(1);
  });

  it('od vyhne sa pokračuje na najbližšom nehotovom mieste', () => {
    const part = onAnvil(nails, 100);
    strikeAt(part, 40);
    strikeAt(part, 40);
    while (part.spot !== 0) part.update(input());
    part.update(input({ bPressed: true }));
    part.update(input({ bPressed: true }));
    expect(part.spot).toBe(2);
  });

  it('oneskorený dotyk z predošlého miesta nové nepokazí', () => {
    const part = onAnvil(horseshoe, 100);
    for (let i = 0; i < 61; ++i) part.update(input());
    expect([part.spot, part.ring]).toEqual([1, 1]);
    expect(part.update(input({ aPressed: true, late: 3 }))).toBe('none');
  });

  it('lepšia nákova uberie údery, najmenej jeden však zostane', () => {
    const total = (product: Product, level: number) => {
      const part = new Forging(product, 1, 100, level);
      return product.spots.reduce((sum, _, spot) => sum + part.hitsLeft(spot), 0);
    };
    expect([0, 1, 2].map((level) => total(horseshoe, level))).toEqual([8, 6, 6]);
    expect([0, 1, 2].map((level) => total(sword, level))).toEqual([12, 7, 5]);
  });
});

describe('kalenie', () => {
  const release = (product: Product, distance: number) => {
    const part = new Quenching(product, seeded(5));
    const centre = part.zoneFrom + product.quenchZone / 2;
    part.update(input({ aPressed: true, aHeld: true }));
    while (part.heat - centre > distance) part.update(input({ aHeld: true }));
    part.update(input());
    return part.lastScore;
  };

  it('stred 100, zóna 75, mimo 25', () => {
    expect(release(horseshoe, 0)).toBe(100);
    expect(release(horseshoe, 12)).toBe(75);
    expect(release(horseshoe, 30)).toBe(25);
    expect(release(horseshoe, -30)).toBe(25);
  });

  it('držanie z predošlej časti neplatí', () => {
    const part = new Quenching(horseshoe, seeded());
    part.update(input({ aHeld: true }));
    expect(part.dipping).toBe(false);
    expect(part.heat).toBe(128);
  });

  it('zóna je vždy medzi 16 a 80', () => {
    for (const product of products) {
      const range = 80 - 16 - product.quenchZone + 1;
      for (const pick of [0, range - 1]) {
        const part = new Quenching(product, (limit) => {
          expect(limit).toBe(range);
          return pick;
        });
        expect(part.zoneFrom).toBeGreaterThanOrEqual(16);
        expect(part.zoneFrom + product.quenchZone).toBeLessThanOrEqual(80);
      }
    }
  });
});

describe('brúsenie', () => {
  it('prvých 90 krokov sa nehodnotí a trvá podľa výrobku', () => {
    for (const product of products) {
      const part = new Grinding(product);
      let steps = 0;
      while (!part.done) {
        expect(part.warmingUp).toBe(steps < 90);
        part.update(input());
        ++steps;
      }
      expect(steps).toBe(90 + product.grindFrames);
      expect(part.score).toBe(0);
    }
  });

  it('rýchlosť má strop a na okraji sa zastaví', () => {
    const part = new Grinding(horseshoe);
    let fastest = 0;
    for (let i = 0; i < 85; ++i) {
      part.update(input({ aHeld: true }));
      fastest = Math.max(fastest, part.speed);
    }
    expect(fastest).toBeCloseTo(1.6, 3);
    while (part.pressure < 128) part.update(input({ aHeld: true }));
    expect(part.speed).toBe(0);
  });

  it('zóna meča sa hýbe a neutečie z ukazovateľa', () => {
    const part = new Grinding(sword);
    const seen: number[] = [];
    while (!part.done) {
      part.update(input());
      seen.push(part.zoneFrom);
    }
    expect(Math.max(...seen)).toBeGreaterThan(90);
    expect(Math.max(...seen)).toBeLessThan(96.5);
    expect(Math.min(...seen)).toBeGreaterThan(-0.5);
  });
});

describe('kvalita a čísla', () => {
  it('váhy 60 / 20 / 20 a hranice kvality', () => {
    expect(totalScore(100, 50, 25)).toBe(75);
    expect([0, 44, 45, 69, 70, 89, 90, 100].map(qualityOf)).toEqual([
      'poor', 'poor', 'common', 'common', 'fine', 'fine', 'masterwork', 'masterwork',
    ]);
  });

  it('desatinné čísla sa orežú rovnako ako na GBA', () => {
    expect([balance.anvilCooling, balance.quenchSpeed, balance.grindAcceleration, balance.grindMaxSpeed].map(fx)).toEqual([
      409, 4505, 286, 6553,
    ]);
  });
});

describe('baňa a les', () => {
  function play(place: GatheringPlace, sloppy: boolean) {
    const part = new Gathering(place, seeded());
    for (let step = 0; step < 6000 && !part.done; ++step) {
      const distance = Math.abs(part.pointer - part.zoneFrom - place.zone / 2);
      part.update(input({ aPressed: !part.pause && (sloppy ? distance > place.zone / 2 + 2 : distance <= 1) }));
    }
    expect(part.done).toBe(true);
    return part.points;
  }
  it('presný hráč získa 10 bodov, nepresný 0', () => {
    for (const place of [mine, forest]) expect([play(place, false), play(place, true)]).toEqual([10, 0]);
  });
  it('zóna je vždy celá na stupnici a nie na začiatku', () => {
    for (const place of [mine, forest]) {
      const zones = Array.from({ length: 500 }, (_, seed) => new Gathering(place, seeded(seed)).zoneFrom);
      expect(Math.min(...zones)).toBe(24);
      expect(Math.max(...zones)).toBe(128 - place.zone);
    }
  });
  it('oneskorený dotyk sa hodnotí podľa času dotyku', () => {
    const strike = (steps: number, late: number) => {
      const part = new Gathering(mine, () => 0);
      for (let i = 0; i < steps; ++i) part.update(input());
      return part.update(input({ aPressed: true, late }));
    };
    expect([strike(19, 0), strike(25, 0), strike(25, 6)]).toEqual(['perfect', 'good', 'perfect']);
  });
});

it('klince majú iba časť na nákove', () => {
  expect(playForging(nails, false)).toBe(100);
  expect(pieceScore(nails, 80, 0, 0)).toBe(80);
  expect(pieceScore(horseshoe, 80, 0, 0)).toBe(48);
});

describe('pomocník pri mechoch', () => {
  it('železo chladne o 10 % pomalšie za každú úroveň', () => {
    const cooled = (percent?: number) => {
      const forging = new Forging(products[0], 1, percent);
      while (forging.heat < 90) forging.update(noControls());
      forging.update({ ...noControls(), bPressed: true });
      const start = forging.heat;
      for (let i = 0; i < 100; ++i) forging.update(noControls());
      return start - forging.heat;
    };
    expect(cooled(100)).toBe(cooled());
    expect(cooled(50) / cooled()).toBeCloseTo(0.5, 1);
  });
});
