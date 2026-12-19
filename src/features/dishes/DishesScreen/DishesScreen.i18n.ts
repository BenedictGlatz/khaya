import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the dish list. */
export default defineTranslations('DishesScreen', {
    en: {
        noMatches: 'Nothing matches “{{search}}”',
        title: 'Dishes',
        add: 'Add dish',
        empty: 'No dishes yet. Tap + to create one!',
        deleteTitle_one: 'Delete dish',
        deleteTitle_other: 'Delete dishes',
        deleteSelectedConfirm_one: 'Do you really want to delete {{count}} dish?',
        deleteSelectedConfirm_other: 'Do you really want to delete {{count}} dishes?',
        errorSave: 'Failed to save dish',
        errorUpdate: 'Failed to update dish',
        errorDelete: 'Failed to delete dish',
        macro: 'P: {{protein}}g • C: {{carbs}}g • F: {{fat}}g',
        serving_one: '{{count}} serving',
        serving_other: '{{count}} servings',
    },
    de: {
        noMatches: 'Nichts passt zu „{{search}}“',
        title: 'Gerichte',
        add: 'Gericht hinzufügen',
        empty: 'Noch keine Gerichte. Tippe auf + um eins zu erstellen!',
        deleteTitle_one: 'Gericht löschen',
        deleteTitle_other: 'Gerichte löschen',
        deleteSelectedConfirm_one: 'Willst du wirklich {{count}} Gericht löschen?',
        deleteSelectedConfirm_other: 'Willst du wirklich {{count}} Gerichte löschen?',
        errorSave: 'Gericht konnte nicht gespeichert werden',
        errorUpdate: 'Gericht konnte nicht aktualisiert werden',
        errorDelete: 'Gericht konnte nicht gelöscht werden',
        macro: 'P: {{protein}}g • K: {{carbs}}g • F: {{fat}}g',
        serving_one: '{{count}} Portion',
        serving_other: '{{count}} Portionen',
    },
});
