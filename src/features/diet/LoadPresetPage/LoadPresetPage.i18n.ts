import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the load-preset page. */
export default defineTranslations('LoadPresetPage', {
    en: {
        title: 'Load Preset',
        noPresetsSavedLong: 'No presets saved yet.\nSave a week or create one from scratch!',
        presetMeta: '{{days}} days • {{dishes}} dishes',
    },
    de: {
        title: 'Vorlage laden',
        noPresetsSavedLong: 'Noch keine Vorlagen gespeichert.\nSpeichere eine Woche oder erstelle eine neue!',
        presetMeta: '{{days}} Tage • {{dishes}} Gerichte',
    },
});
