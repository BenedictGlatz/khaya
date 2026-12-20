import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the load-preset page. */
export default defineTranslations('LoadPresetPage', {
    en: {
        noPresetsTitle: 'No presets yet',
        noPresetsMessage: 'Save a week or create a new one.',
        days_one: '{{count}} day',
        days_other: '{{count}} days',
        dishes_one: '{{count}} dish',
        dishes_other: '{{count}} dishes',
        deletePreset: 'Delete {{name}}',
    },
    de: {
        noPresetsTitle: 'Noch keine Vorlagen',
        noPresetsMessage: 'Speichere eine Woche oder erstelle eine neue.',
        days_one: '{{count}} Tag',
        days_other: '{{count}} Tage',
        dishes_one: '{{count}} Gericht',
        dishes_other: '{{count}} Gerichte',
        deletePreset: '{{name}} löschen',
    },
});
