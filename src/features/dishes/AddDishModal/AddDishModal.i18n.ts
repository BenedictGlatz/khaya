import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the form that creates or edits a dish. */
export default defineTranslations('AddDishModal', {
    en: {
        createDish: 'Create Dish',
        editDish: 'Edit Dish',
        updateDish: 'Update Dish',
        dishName: 'Dish Name',
        dishNamePlaceholder: 'e.g. Grilled Chicken Salad',
        servings: 'Servings',
        ingredients: 'Ingredients',
        noIngredients: 'No ingredients added yet',
        ingredientMacro: '{{calories}} kcal • P: {{protein}}g • C: {{carbs}}g • F: {{fat}}g',
        gram: 'gram',
        alreadyAdded: 'Already Added',
        alreadyAddedMessage: 'This ingredient is already in the dish',
        errorName: 'Please enter a dish name',
        errorIngredients: 'Please add at least one ingredient',
    },
    de: {
        createDish: 'Gericht erstellen',
        editDish: 'Gericht bearbeiten',
        updateDish: 'Gericht aktualisieren',
        dishName: 'Gerichtname',
        dishNamePlaceholder: 'z.B. Gegrillter Hähnchensalat',
        servings: 'Portionen',
        ingredients: 'Zutaten',
        noIngredients: 'Noch keine Zutaten hinzugefügt',
        ingredientMacro: '{{calories}} kcal • E: {{protein}}g • K: {{carbs}}g • F: {{fat}}g',
        gram: 'Gramm',
        alreadyAdded: 'Bereits hinzugefügt',
        alreadyAddedMessage: 'Diese Zutat ist bereits im Gericht',
        errorName: 'Bitte gib einen Gerichtnamen ein',
        errorIngredients: 'Bitte füge mindestens eine Zutat hinzu',
    },
});
