// Všetky texty hry. Nový jazyk: pridať tabuľku, chýbajúci kľúč ohlási kontrola typov.
const en = {
  LANGUAGE_NAME: 'English',
  GAME_TITLE: 'Pressburg Smithy',
  LOADING: 'Lighting the hearth…',
  LOAD_FAILED: 'The game could not be loaded. Check the connection and try again.',
  TRY_AGAIN: 'Try again',
  CHOOSE_PRODUCT: 'What will you forge?',
  PRODUCT_HORSESHOE: 'Horseshoe',
  PRODUCT_SWORD: 'Sword',
  PHASE_FIRE: 'Hearth',
  PHASE_ANVIL: 'Anvil',
  PHASE_QUENCH: 'Quenching',
  PHASE_GRIND: 'Grinding',
  HINT_FIRE: 'Heat the metal into the green zone.',
  HINT_ANVIL: 'Tap a spot. Strike when the white ring meets the yellow one.',
  HINT_QUENCH: 'Hold to cool, release in the green zone.',
  HINT_GRIND: 'Tap or hold to stay in the green zone.',
  BUTTON_TO_ANVIL: 'To the anvil',
  BUTTON_TO_FIRE: 'Reheat',
  BUTTON_STRIKE: 'Strike',
  BUTTON_QUENCH: 'Hold to cool',
  BUTTON_GRIND: 'Press to the wheel',
  HIT_PERFECT: 'Perfect!',
  HIT_GOOD: 'Good',
  HIT_POOR: 'Poor',
  HIT_COLD: 'Too cold!',
  HIT_OVERWORKED: 'Already shaped!',
  RESULT_FORGING: 'Forging',
  RESULT_QUENCHING: 'Quenching',
  RESULT_GRINDING: 'Grinding',
  RESULT_TOTAL: '{0} of 100',
  QUALITY_POOR: 'Poor',
  QUALITY_COMMON: 'Common',
  QUALITY_FINE: 'Fine',
  QUALITY_MASTERWORK: 'Masterwork',
  CONTINUE: 'Continue',
  PAUSED: 'Paused',
  PAUSED_HOLD: 'Hold the button again to go on.',
  SOUND: 'Sound',
  VIBRATION: 'Vibration',
  ON: 'on',
  OFF: 'off',
  UPDATE_READY: 'A new version is ready.',
  UPDATE_NOW: 'Update',
  OFFLINE_READY: 'The game now works without internet.',
  PICTURE_LABEL: 'Picture of the work. Aim with the arrow keys.',
};

export type TextKey = keyof typeof en;

const sk: Record<TextKey, string> = {
  LANGUAGE_NAME: 'Slovenčina',
  GAME_TITLE: 'Pressburg Smithy',
  LOADING: 'Rozdúchavam vyhňu…',
  LOAD_FAILED: 'Hru sa nepodarilo načítať. Skontroluj pripojenie a skús to znova.',
  TRY_AGAIN: 'Skúsiť znova',
  CHOOSE_PRODUCT: 'Čo vykuješ?',
  PRODUCT_HORSESHOE: 'Podkova',
  PRODUCT_SWORD: 'Meč',
  PHASE_FIRE: 'Vyhňa',
  PHASE_ANVIL: 'Nákova',
  PHASE_QUENCH: 'Kalenie',
  PHASE_GRIND: 'Brúsenie',
  HINT_FIRE: 'Rozohrej kov do zelenej zóny.',
  HINT_ANVIL: 'Ťukni na miesto. Udri, keď biely kruh splynie so žltým.',
  HINT_QUENCH: 'Drž a ochladzuj, pusti v zelenej zóne.',
  HINT_GRIND: 'Ťukaj alebo drž, aby si zostal v zelenej zóne.',
  BUTTON_TO_ANVIL: 'Na nákovu',
  BUTTON_TO_FIRE: 'Do ohňa',
  BUTTON_STRIKE: 'Udrieť',
  BUTTON_QUENCH: 'Drž a ochladzuj',
  BUTTON_GRIND: 'Pritlač na brúsku',
  HIT_PERFECT: 'Výborne!',
  HIT_GOOD: 'Dobre',
  HIT_POOR: 'Slabo',
  HIT_COLD: 'Kov je studený!',
  HIT_OVERWORKED: 'Tu je už hotovo!',
  RESULT_FORGING: 'Kovanie',
  RESULT_QUENCHING: 'Kalenie',
  RESULT_GRINDING: 'Brúsenie',
  RESULT_TOTAL: '{0} zo 100',
  QUALITY_POOR: 'Slabá práca',
  QUALITY_COMMON: 'Bežná práca',
  QUALITY_FINE: 'Dobrá práca',
  QUALITY_MASTERWORK: 'Majstrovské dielo',
  CONTINUE: 'Pokračovať',
  PAUSED: 'Pozastavené',
  PAUSED_HOLD: 'Znova podrž tlačidlo a pokračuj.',
  SOUND: 'Zvuk',
  VIBRATION: 'Vibrácie',
  ON: 'zap.',
  OFF: 'vyp.',
  UPDATE_READY: 'Nová verzia je pripravená.',
  UPDATE_NOW: 'Obnoviť',
  OFFLINE_READY: 'Hra už funguje aj bez internetu.',
  PICTURE_LABEL: 'Obrázok práce. Miesto úderu sa vyberá aj šípkami.',
};

export const languages = { sk, en };
export type Language = keyof typeof languages;

let current: Language = 'sk';
export const getLanguage = () => current;
export function setLanguage(language: Language) {
  current = language;
  document.documentElement.lang = language;
}

export function text(key: TextKey, ...values: (string | number)[]) {
  return languages[current][key].replace(/\{(\d)\}/g, (_, index) => String(values[Number(index)]));
}
