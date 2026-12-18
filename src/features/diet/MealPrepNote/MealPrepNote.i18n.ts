import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the meal prep note under a planned meal. */
export default defineTranslations('MealPrepNote', {
    en: {
        cook: 'Meal prep: cook {{portions}} portions for {{days}}',
        prepped: 'Meal prep from {{day}}',
        fresh: 'Cooked fresh today',
        cookFresh: 'Cook fresh',
        takeFromPrep: 'Take from {{day}}',
        showAmounts: 'Show the amounts to cook',
        hideAmounts: 'Hide the amounts to cook',
        grams: '{{grams}} g',
    },
    de: {
        cook: 'Meal Prep: {{portions}} Portionen kochen für {{days}}',
        prepped: 'Meal Prep vom {{day}}',
        fresh: 'Heute frisch gekocht',
        cookFresh: 'Frisch kochen',
        takeFromPrep: 'Vom {{day}} nehmen',
        showAmounts: 'Kochmengen zeigen',
        hideAmounts: 'Kochmengen ausblenden',
        grams: '{{grams}} g',
    },
});
