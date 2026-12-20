import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the week-preset sheet: its titles and its messages. */
export default defineTranslations('PresetMenuModal', {
    en: {
        weekPresets: 'Week presets',
        saveTitle: 'Save this week',
        loadTitle: 'Load a preset',
        emptyWeekTitle: 'Empty week',
        emptyWeekMessage: 'No meals are planned for this week. Add some meals first.',
        savedTitle: 'Saved',
        savedMessage: 'The preset "{{name}}" is saved.',
        loadPresetTitle: 'Load "{{name}}"?',
        loadPresetMessage: 'This replaces the meals of the current week ({{range}}).',
        load: 'Load',
        deletePresetTitle: 'Delete "{{name}}"?',
        deletePresetMessage: 'The preset is gone for good. Weeks you planned with it stay as they are.',
        emptyPresetTitle: 'Empty preset',
        emptyPresetMessage: 'Add at least one dish to the preset.',
        createdMessage: 'The preset "{{name}}" is created.',
    },
    de: {
        weekPresets: 'Wochenvorlagen',
        saveTitle: 'Aktuelle Woche speichern',
        loadTitle: 'Vorlage laden',
        emptyWeekTitle: 'Leere Woche',
        emptyWeekMessage: 'Für diese Woche sind keine Mahlzeiten geplant. Füge zuerst Mahlzeiten hinzu.',
        savedTitle: 'Gespeichert',
        savedMessage: 'Die Vorlage „{{name}}“ ist gespeichert.',
        loadPresetTitle: '„{{name}}“ laden?',
        loadPresetMessage: 'Dies ersetzt die Mahlzeiten der aktuellen Woche ({{range}}).',
        load: 'Laden',
        deletePresetTitle: '„{{name}}“ löschen?',
        deletePresetMessage: 'Die Vorlage ist danach weg. Wochen, die du damit geplant hast, bleiben, wie sie sind.',
        emptyPresetTitle: 'Leere Vorlage',
        emptyPresetMessage: 'Füge mindestens ein Gericht zur Vorlage hinzu.',
        createdMessage: 'Die Vorlage „{{name}}“ ist erstellt.',
    },
});
