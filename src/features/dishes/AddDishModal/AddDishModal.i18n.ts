import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the form that creates or edits a dish. */
export default defineTranslations('AddDishModal', {
    en: {
        createDish: 'Create Dish',
        editDish: 'Edit Dish',
        dishName: 'Dish Name',
        dishNamePlaceholder: 'e.g. Grilled Chicken Salad',
        servings: 'Servings',
        ingredients: 'Ingredients',
        noIngredients: 'No ingredients added yet',
        addIngredient: '+ Ingredient',
        fewerServings: 'One serving fewer',
        moreServings: 'One serving more',
        pictureHint: 'Claude can draw a picture for this dish through the Fit Fuel connector.',
        alreadyAdded: 'Already Added',
        alreadyAddedMessage: 'This ingredient is already in the dish',
        errorName: 'Please enter a dish name',
        errorIngredients: 'Please add at least one ingredient',
    },
    de: {
        createDish: 'Gericht erstellen',
        editDish: 'Gericht bearbeiten',
        dishName: 'Gerichtname',
        dishNamePlaceholder: 'z.B. Gegrillter Hähnchensalat',
        servings: 'Portionen',
        ingredients: 'Zutaten',
        noIngredients: 'Noch keine Zutaten hinzugefügt',
        addIngredient: '+ Zutat',
        fewerServings: 'Eine Portion weniger',
        moreServings: 'Eine Portion mehr',
        pictureHint: 'Ein Bild zeichnet dir Claude über den Fit-Fuel-Connector.',
        alreadyAdded: 'Bereits hinzugefügt',
        alreadyAddedMessage: 'Diese Zutat ist bereits im Gericht',
        errorName: 'Bitte gib einen Gerichtnamen ein',
        errorIngredients: 'Bitte füge mindestens eine Zutat hinzu',
    },
});
