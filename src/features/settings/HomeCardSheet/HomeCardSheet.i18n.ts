import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the sheet with a card's own settings. */
export default defineTranslations('HomeCardSheet', {
    en: {
        place: 'Place on Start',
        first: 'At the top',
        after: 'After {{card}}',
    },
    de: {
        place: 'Platz auf Start',
        first: 'Ganz oben',
        after: 'Nach {{card}}',
    },
});
