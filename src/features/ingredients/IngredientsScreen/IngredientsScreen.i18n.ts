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
        deleteTitle_one: 'Delete ingredient',
        deleteTitle_other: 'Delete ingredients',
        deleteSelectedConfirm_one: 'Do you really want to delete {{count}} ingredient?',
        deleteSelectedConfirm_other: 'Do you really want to delete {{count}} ingredients?',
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
        deleteTitle_one: 'Zutat löschen',
        deleteTitle_other: 'Zutaten löschen',
        deleteSelectedConfirm_one: 'Willst du wirklich {{count}} Zutat löschen?',
        deleteSelectedConfirm_other: 'Willst du wirklich {{count}} Zutaten löschen?',
        errorSave: 'Zutat konnte nicht gespeichert werden',
        errorUpdate: 'Zutat konnte nicht aktualisiert werden',
        errorDelete: 'Zutat konnte nicht gelöscht werden',
    },
});
