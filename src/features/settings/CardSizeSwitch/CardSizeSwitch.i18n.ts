import { defineTranslations } from '@i18n/defineTranslations';

/** The sizes of a card on Start, read out by a screen reader and written under the card's name. */
export default defineTranslations('CardSizeSwitch', {
    en: {
        off: 'Off',
        compact: 'Compact',
        full: 'Large',
    },
    de: {
        off: 'Aus',
        compact: 'Kompakt',
        full: 'Groß',
    },
});
