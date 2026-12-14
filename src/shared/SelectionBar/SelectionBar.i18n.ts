import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the bar shown while several list items are chosen. */
export default defineTranslations('SelectionBar', {
    en: {
        selected_one: '{{count}} selected',
        selected_other: '{{count}} selected',
        selectAll: 'All',
        endSelection: 'End selection',
    },
    de: {
        selected_one: '{{count}} ausgewählt',
        selected_other: '{{count}} ausgewählt',
        selectAll: 'Alle',
        endSelection: 'Auswahl beenden',
    },
});
