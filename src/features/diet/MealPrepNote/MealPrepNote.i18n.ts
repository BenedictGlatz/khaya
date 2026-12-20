import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the meal prep note under a planned meal. */
export default defineTranslations('MealPrepNote', {
    en: {
        cook: 'Meal prep for {{days}}',
        portions: '{{portions}} portions to prepare',
        prepped: 'Meal prep from {{day}}',
        fresh: 'Prepared fresh today',
        cookFresh: 'Prepare fresh',
        takeFromPrep: 'Take from {{day}}',
        showAmounts: 'Show the amounts to prepare',
        hideAmounts: 'Hide the amounts to prepare',
        grams: '{{grams}} g',
    },
    de: {
        cook: 'Meal Prep für {{days}}',
        portions: '{{portions}} Portionen zubereiten',
        prepped: 'Meal Prep vom {{day}}',
        fresh: 'Heute frisch zubereitet',
        cookFresh: 'Frisch zubereiten',
        takeFromPrep: 'Vom {{day}} nehmen',
        showAmounts: 'Mengen zeigen',
        hideAmounts: 'Mengen ausblenden',
        grams: '{{grams}} g',
    },
});
