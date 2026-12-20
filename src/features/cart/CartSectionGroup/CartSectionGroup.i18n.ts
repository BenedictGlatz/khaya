import { defineTranslations } from '@i18n/defineTranslations';

/** Titles of the store sections and of the group of what is in the cart. */
export default defineTranslations('CartSectionGroup', {
    en: {
        section: 'Section {{num}}',
        sectionShort: 'Sect. {{num}}',
        other: 'No section',
    },
    de: {
        section: 'Abteilung {{num}}',
        sectionShort: 'Abt. {{num}}',
        other: 'Ohne Abteilung',
    },
});
