import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the nutrition summary of a dish being edited. */
export default defineTranslations('DishTotalsCard', {
    en: {
        title: 'Nutritional Summary',
        totalCost: 'Total cost: €{{price}}',
        perServing: 'kcal per serving · {{total}} total',
    },
    de: {
        title: 'Nährwertübersicht',
        totalCost: 'Gesamtkosten: €{{price}}',
        perServing: 'kcal pro Portion · {{total}} gesamt',
    },
});
