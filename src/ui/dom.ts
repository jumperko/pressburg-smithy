import { text, type TextKey } from '../texts';
import { setFrame } from './sheets';

export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

export function setText(element: HTMLElement, value: string) {
  if (element.textContent !== value) element.textContent = value;
}

type Child = Node | string | null | false;

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', ...children: Child[]) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.append(...children.filter((child) => child !== null && child !== false));
  return element;
}

const icons = {
  day: 'STATUS_DAY', time: 'STATUS_TIME', money: 'STATUS_MONEY', iron: 'GOOD_IRON', wood: 'GOOD_WOOD',
  skill: 'STATUS_SKILL', reputation: 'STATUS_NAME', lock: 'CLOSED',
  food: 'GOOD_FOOD', water: 'GOOD_WATER', copper: 'GOOD_COPPER', meat: 'GOOD_MEAT', nails: 'GOOD_NAILS', seeds: 'GOOD_SEEDS',
  milk: 'GOOD_MILK', eggs: 'GOOD_EGGS', ironOre: 'GOOD_IRON_ORE', copperOre: 'GOOD_COPPER_ORE', settings: 'SETTINGS', steel: 'GOOD_STEEL',
  goose: 'GOOD_GOOSE', beer: 'GOOD_BEER', wine: 'GOOD_WINE',
  order: 'PLACE_BOARD', castle: 'PLACE_CASTLE', client: 'PLACE_WINDOW', people: 'PLACE_INN', vegetables: 'PLACE_YARD', chicken: 'HEN', pig: 'PIG', cow: 'COW',
} satisfies Record<string, TextKey>;
export type IconName = keyof typeof icons;

/** Kresby v jednej farbe, preberú farbu textu okolo. */
const glyphs: IconName[] = ['time', 'lock', 'settings'];

export function icon(name: IconName) {
  const element = el('span', glyphs.includes(name) ? 'icon glyph' : 'icon');
  setFrame(element, 'icons', Object.keys(icons).indexOf(name));
  element.setAttribute('role', 'img');
  element.setAttribute('aria-label', text(icons[name]));
  return element;
}

/** Ikona s hodnotou, napríklad drevo 80. */
export const amount = (name: IconName, value: string | number) => el('span', 'amount', icon(name), String(value));

/** Výrobky v poradí snímok vo workpieces.svg. */
const pieces = ['horseshoe', 'sword', 'nails', 'knife', 'axe', 'falchion', 'longsword', 'halberd'];
export function piece(product: string, element: HTMLElement = el('span', 'piece')) {
  setFrame(element, 'workpieces', pieces.indexOf(product));
  return element;
}
