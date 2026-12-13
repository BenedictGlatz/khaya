import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the week-preset menu. */
export default defineTranslations('PresetMenuHome', {
    en: {
        weekPresets: 'Week Presets',
        saveCurrentWeek: 'Save Current Week',
        saveCurrentWeekDescription: 'Save this week\'s meals as a reusable preset',
        loadPreset: 'Load Preset',
        presetsSaved_one: '{{count}} preset saved',
        presetsSaved_other: '{{count}} presets saved',
        noPresetsSavedYet: 'No presets saved yet',
        createNewPreset: 'Create New Preset',
        createNewPresetDescription: 'Build a week template from scratch',
    },
    de: {
        weekPresets: 'Wochenvorlagen',
        saveCurrentWeek: 'Aktuelle Woche speichern',
        saveCurrentWeekDescription: 'Speichere die Mahlzeiten dieser Woche als wiederverwendbare Vorlage',
        loadPreset: 'Vorlage laden',
        presetsSaved_one: '{{count}} Vorlage gespeichert',
        presetsSaved_other: '{{count}} Vorlagen gespeichert',
        noPresetsSavedYet: 'Noch keine Vorlagen gespeichert',
        createNewPreset: 'Neue Vorlage erstellen',
        createNewPresetDescription: 'Erstelle eine Wochenvorlage von Grund auf',
    },
});
