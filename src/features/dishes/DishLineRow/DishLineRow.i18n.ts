import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of one ingredient line in the dish form. */
export default defineTranslations('DishLineRow', {
    en: {
        calories: '{{calories}} kcal',
        remove: 'Remove {{name}}',
        amount: 'Grams of {{name}}',
    },
    de: {
        calories: '{{calories}} kcal',
        remove: '{{name}} entfernen',
        amount: 'Gramm {{name}}',
    },
});
