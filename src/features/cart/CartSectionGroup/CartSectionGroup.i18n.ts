import { defineTranslations } from '@i18n/defineTranslations';

/** Titles of store sections that have no name of their own. */
export default defineTranslations('CartSectionGroup', {
    en: {
        section: 'Section {{num}}',
        other: 'Other',
    },
    de: {
        section: 'Abteilung {{num}}',
        other: 'Sonstige',
    },
});
