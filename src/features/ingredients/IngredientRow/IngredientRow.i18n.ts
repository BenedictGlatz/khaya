import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of one row of the ingredient list. */
export default defineTranslations('IngredientRow', {
    en: {
        details: '{{kcal}} kcal/100 g · Pkg {{grams}} g',
        stock: '{{grams}} g',
        low: '{{grams}} g · low',
        empty: 'empty',
    },
    de: {
        details: '{{kcal}} kcal/100 g · Pkg {{grams}} g',
        stock: '{{grams}} g',
        low: '{{grams}} g · knapp',
        empty: 'leer',
    },
});
