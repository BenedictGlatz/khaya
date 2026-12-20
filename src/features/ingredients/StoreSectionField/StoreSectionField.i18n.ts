import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the store-section field in the ingredient form, and of its sheet. */
export default defineTranslations('StoreSectionField', {
    en: {
        title: 'Store section',
        none: 'None',
        sectionPlaceholder: 'Section {{num}}',
        spoken: 'Store section: {{name}}',
    },
    de: {
        title: 'Abteilung im Laden',
        none: 'Keine',
        sectionPlaceholder: 'Abteilung {{num}}',
        spoken: 'Abteilung im Laden: {{name}}',
    },
});
