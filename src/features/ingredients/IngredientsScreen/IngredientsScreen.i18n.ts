import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the ingredient list. */
export default defineTranslations('IngredientsScreen', {
    en: {
        noMatches: 'Nothing matches “{{search}}”',
        title: 'Ingredients',
        empty: 'No ingredients yet. Tap + to add one!',
        stock: 'Stock: {{grams}}g',
        perPkg: '{{grams}}g/pkg',
        pricePerKg: '€{{price}}/kg',
        section: 'Section {{num}}',
        deleteIngredient: 'Delete Ingredient',
        deleteConfirm: 'Are you sure you want to delete "{{name}}"?',
        errorSave: 'Failed to save ingredient',
        errorUpdate: 'Failed to update ingredient',
        errorDelete: 'Failed to delete ingredient',
    },
    de: {
        noMatches: 'Nichts passt zu „{{search}}“',
        title: 'Zutaten',
        empty: 'Noch keine Zutaten. Tippe auf + um welche hinzuzufügen!',
        stock: 'Bestand: {{grams}}g',
        perPkg: '{{grams}}g/Pkg',
        pricePerKg: '€{{price}}/kg',
        section: 'Abteilung {{num}}',
        deleteIngredient: 'Zutat löschen',
        deleteConfirm: 'Bist du sicher, dass du "{{name}}" löschen möchtest?',
        errorSave: 'Zutat konnte nicht gespeichert werden',
        errorUpdate: 'Zutat konnte nicht aktualisiert werden',
        errorDelete: 'Zutat konnte nicht gelöscht werden',
    },
});
