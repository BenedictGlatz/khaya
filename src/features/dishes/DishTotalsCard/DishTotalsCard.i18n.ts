import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the nutrition summary of a dish being edited. */
export default defineTranslations('DishTotalsCard', {
    en: {
        title: 'Nutritional Summary',
        totalCost: 'Total Cost: €{{price}}',
    },
    de: {
        title: 'Nährwertübersicht',
        totalCost: 'Gesamtkosten: €{{price}}',
    },
});
