import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the stock counts above the ingredient list. */
export default defineTranslations('StockFilterTiles', {
    en: {
        all_one: 'ingredient',
        all_other: 'ingredients',
        low: 'low',
        empty: 'empty',
    },
    de: {
        all_one: 'Zutat',
        all_other: 'Zutaten',
        low: 'knapp',
        empty: 'leer',
    },
});
