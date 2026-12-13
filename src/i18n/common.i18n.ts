import { defineTranslations } from './defineTranslations';

/**
 * Words used all over the app: buttons, nutrients, units. A component reaches
 * them as `t('common:cancel')` through `useTranslations()`; anything only one
 * component says belongs in that component's own `<Name>.i18n.ts`.
 */
export default defineTranslations('common', {
    en: {
        cancel: 'Cancel',
        confirm: 'Confirm',
        save: 'Save',
        delete: 'Delete',
        ok: 'OK',
        error: 'Error',
        add: 'Add',
        update: 'Update',
        loading: 'Loading…',
        protein: 'Protein',
        carbs: 'Carbs',
        fat: 'Fat',
        calories: 'Calories',
        kcal: 'kcal',
        kg: 'kg',
        gram: 'gram',
        items: 'items',
    },
    de: {
        cancel: 'Abbrechen',
        confirm: 'Bestätigen',
        save: 'Speichern',
        delete: 'Löschen',
        ok: 'OK',
        error: 'Fehler',
        add: 'Hinzufügen',
        update: 'Aktualisieren',
        loading: 'Laden…',
        protein: 'Protein',
        carbs: 'Kohlenhydrate',
        fat: 'Fett',
        calories: 'Kalorien',
        kcal: 'kcal',
        kg: 'kg',
        gram: 'Gramm',
        items: 'Artikel',
    },
});
