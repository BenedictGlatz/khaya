import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the week-preset dialog's messages. */
export default defineTranslations('PresetMenuModal', {
    en: {
        emptyWeekTitle: 'Empty Week',
        emptyWeekMessage: 'No meals planned for this week. Add some meals first.',
        savedTitle: 'Saved!',
        savedMessage: 'Preset "{{name}}" saved successfully.',
        loadPresetTitle: 'Load Preset',
        loadPresetMessage: 'Load "{{name}}"?\n\nThis will replace the meals for the current week.',
        deletePresetTitle: 'Delete Preset',
        deletePresetMessage: 'Delete "{{name}}"?',
        emptyPresetTitle: 'Empty Preset',
        emptyPresetMessage: 'Add at least one dish to the preset.',
        createdMessage: 'Preset "{{name}}" created successfully.',
    },
    de: {
        emptyWeekTitle: 'Leere Woche',
        emptyWeekMessage: 'Keine Mahlzeiten für diese Woche geplant. Füge zuerst Mahlzeiten hinzu.',
        savedTitle: 'Gespeichert!',
        savedMessage: 'Vorlage "{{name}}" erfolgreich gespeichert.',
        loadPresetTitle: 'Vorlage laden',
        loadPresetMessage: '"{{name}}" laden?\n\nDies ersetzt die Mahlzeiten der aktuellen Woche.',
        deletePresetTitle: 'Vorlage löschen',
        deletePresetMessage: '"{{name}}" löschen?',
        emptyPresetTitle: 'Leere Vorlage',
        emptyPresetMessage: 'Füge mindestens ein Gericht zur Vorlage hinzu.',
        createdMessage: 'Vorlage "{{name}}" erfolgreich erstellt.',
    },
});
