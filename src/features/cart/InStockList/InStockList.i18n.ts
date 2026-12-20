import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the folded list of what the stock already covers. */
export default defineTranslations('InStockList', {
    en: {
        title_one: 'Already here: {{count}} ingredient',
        title_other: 'Already here: {{count}} ingredients',
        stock: 'in stock {{stock}} g · need {{need}} g',
        show: 'Show what is already here',
        hide: 'Hide what is already here',
    },
    de: {
        title_one: 'Schon da: {{count}} Zutat',
        title_other: 'Schon da: {{count}} Zutaten',
        stock: 'vorrätig {{stock}} g · brauche {{need}} g',
        show: 'Zeigen, was schon da ist',
        hide: 'Verbergen, was schon da ist',
    },
});
