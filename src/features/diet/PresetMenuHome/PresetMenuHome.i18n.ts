import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the week-preset menu. */
export default defineTranslations('PresetMenuHome', {
    en: {
        saveCurrentWeek: 'Save this week',
        saveCurrentWeekDescription: '{{range}} as a preset',
        loadPreset: 'Load a preset',
        loadPresetDescription: 'Replaces the meals of this week',
        createNewPreset: 'Create a preset',
        createNewPresetDescription: 'Plan a week from scratch',
    },
    de: {
        saveCurrentWeek: 'Aktuelle Woche speichern',
        saveCurrentWeekDescription: '{{range}} als Vorlage',
        loadPreset: 'Vorlage laden',
        loadPresetDescription: 'Ersetzt die Mahlzeiten dieser Woche',
        createNewPreset: 'Vorlage erstellen',
        createNewPresetDescription: 'Eine Woche von Grund auf planen',
    },
});
