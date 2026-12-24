import { languages, type Language } from '../texts';

export interface Settings {
  language: Language;
  sound: boolean;
  vibration: boolean;
  /** Posledná verzia, ktorej novinky hráč videl. */
  seenNews: string;
}

const KEY = 'pressburg-smithy.settings';

export function loadSettings(): Settings {
  const settings: Settings = {
    language: /^(sk|cs)/i.test(navigator.language) ? 'sk' : 'en',
    sound: true,
    vibration: true,
    seenNews: '',
  };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    if (Object.hasOwn(languages, saved.language)) settings.language = saved.language;
    if (typeof saved.sound === 'boolean') settings.sound = saved.sound;
    if (typeof saved.seenNews === 'string') settings.seenNews = saved.seenNews;
    if (typeof saved.vibration === 'boolean') settings.vibration = saved.vibration;
  } catch {
    // Nedostupné alebo poškodené nastavenia: platia predvolené.
  }
  return settings;
}

export function saveSettings(settings: Settings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // Napríklad súkromné okno, hra ide ďalej.
  }
}
