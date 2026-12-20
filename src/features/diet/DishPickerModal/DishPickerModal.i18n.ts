import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the planner's dish picker. */
export default defineTranslations('DishPickerModal', {
    en: {
        title: 'Choose a dish',
        forSlot: 'for {{slot}}',
        usual: 'For {{slot}}',
        others: 'Other dishes',
        noDishesAvailable: 'No dishes available.\nGo to Dishes to create some!',
        noMatches: 'Nothing matches “{{search}}”',
        kcal: '{{calories}} kcal',
        protein: '{{grams}}g P',
        carbs: '{{grams}}g C',
        fat: '{{grams}}g F',
        add: 'Plan {{name}}',
        oneOff: 'One-off meal, without a dish',
    },
    de: {
        title: 'Gericht wählen',
        forSlot: 'für {{slot}}',
        usual: 'Für {{slot}}',
        others: 'Weitere Gerichte',
        noDishesAvailable: 'Keine Gerichte verfügbar.\nErstelle welche unter Gerichte!',
        noMatches: 'Nichts passt zu „{{search}}“',
        kcal: '{{calories}} kcal',
        protein: '{{grams}}g P',
        carbs: '{{grams}}g K',
        fat: '{{grams}}g F',
        add: '{{name}} einplanen',
        oneOff: 'Einmalige Mahlzeit, ohne Gericht',
    },
});
