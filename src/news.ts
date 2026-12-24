// Novinky v hre. Každá zverejnená verzia dostane hore svoj zápis v oboch jazykoch.
import type { Language } from './texts';

export interface News {
  version: string;
  date: string;
  title: Record<Language, string>;
  changes: Record<Language, string[]>;
}

export const news: News[] = [
  {
    version: '0.3',
    date: '24. 12. 2026',
    title: { sk: 'Okolie a rast', en: 'Surroundings and growth' },
    changes: {
      sk: [
        'Baňa a les: železo, meď a drevo získaš presnými údermi.',
        'Studňa: naber si vodu zadarmo, najviac 5.',
        'Jedlo, mäso a voda pridajú ráno energiu navyše.',
        'Pracovný stôl: vylepši prestíž, komfort a dizajn dielne.',
        'Dvor: tri záhony, kurín, búda a zvieratá.',
        'Nový výrobok: klince na stavby.',
        'Rozohraná hra pokračuje, k nej máš 2 jedlá a 2 vody.',
      ],
      en: [
        'Mine and forest: precise strikes bring iron, copper and wood.',
        'Well: draw water for free, up to 5.',
        'Food, meat and water add extra energy in the morning.',
        'Workbench: improve the prestige, comfort and design of the workshop.',
        'Yard: three garden plots, a hen coop, a shed and animals.',
        'New product: nails for the buildings.',
        'Your saved game goes on, with 2 food and 2 water added.',
      ],
    },
  },
];
