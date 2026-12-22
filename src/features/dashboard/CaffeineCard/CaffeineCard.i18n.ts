import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of Start's caffeine card. */
export default defineTranslations('CaffeineCard', {
    en: {
        title: 'Caffeine',
        adjust: 'Adjust',
        mg: '{{mg}} mg',
        inBody: 'still in your body',
        bedFrom: 'Bed from {{time}}',
        bedAnyTime: 'Low enough to sleep',
        estimate: 'Estimate: at {{mg}} mg or less',
        add: 'Add',
    },
    de: {
        title: 'Koffein',
        adjust: 'Anpassen',
        mg: '{{mg}} mg',
        inBody: 'noch im Körper',
        bedFrom: 'Ins Bett ab {{time}}',
        bedAnyTime: 'Niedrig genug zum Schlafen',
        estimate: 'Schätzung: ab {{mg}} mg oder weniger',
        add: 'Eintragen',
    },
});
