import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the list to pick an ingredient from. */
export default defineTranslations('IngredientPicker', {
    en: {
        title: 'Select Ingredient',
        empty: 'No ingredients available. Add ingredients first!',
        noMatch: 'No ingredient matches the search.',
        kcalPer100g: '{{kcal}} kcal/100g',
        added: 'Already added',
    },
    de: {
        title: 'Zutat auswählen',
        empty: 'Keine Zutaten verfügbar. Füge zuerst Zutaten hinzu!',
        noMatch: 'Keine Zutat passt zur Suche.',
        kcalPer100g: '{{kcal}} kcal/100g',
        added: 'Bereits hinzugefügt',
    },
});
