import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the list to pick an ingredient from. */
export default defineTranslations('IngredientPicker', {
    en: {
        title: 'Select Ingredient',
        empty: 'No ingredients available. Add ingredients first!',
        kcalPer100g: '{{kcal}} kcal/100g',
    },
    de: {
        title: 'Zutat auswählen',
        empty: 'Keine Zutaten verfügbar. Füge zuerst Zutaten hinzu!',
        kcalPer100g: '{{kcal}} kcal/100g',
    },
});
