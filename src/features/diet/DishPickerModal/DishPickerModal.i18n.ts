import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the planner's dish picker. */
export default defineTranslations('DishPickerModal', {
    en: {
        selectDishFor: 'Select Dish for {{slot}}',
        noDishesAvailable: 'No dishes available.\nGo to Dishes to create some!',
        macros: '{{calories}} kcal • {{protein}}g P • {{carbs}}g C • {{fat}}g F',
    },
    de: {
        selectDishFor: 'Gericht wählen für {{slot}}',
        noDishesAvailable: 'Keine Gerichte verfügbar.\nErstelle welche unter Gerichte!',
        macros: '{{calories}} kcal • {{protein}}g P • {{carbs}}g K • {{fat}}g F',
    },
});
