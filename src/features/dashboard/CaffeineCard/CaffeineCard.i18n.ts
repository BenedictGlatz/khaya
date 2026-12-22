import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of Start's caffeine card. */
export default defineTranslations('CaffeineCard', {
    en: {
        title: 'Caffeine',
        adjust: 'Adjust',
        mg: '{{mg}} mg',
        inBody: 'still in your body',
        rising: 'in your body, still rising',
        bedFrom: 'Bed from {{time}}',
        bedAnyTime: 'Low enough to sleep',
        add: 'Add',
    },
    de: {
        title: 'Koffein',
        adjust: 'Anpassen',
        mg: '{{mg}} mg',
        inBody: 'noch im Körper',
        rising: 'im Körper, steigt noch',
        bedFrom: 'Ins Bett ab {{time}}',
        bedAnyTime: 'Niedrig genug zum Schlafen',
        add: 'Eintragen',
    },
});
