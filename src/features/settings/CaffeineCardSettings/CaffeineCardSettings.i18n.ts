import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the caffeine card's own settings, under its row in the cards on Start. */
export default defineTranslations('CaffeineCardSettings', {
    en: {
        halfLife: 'Half-life',
        halfLifeHint: 'How long your body takes to break down half; about 5 h on average, longer with the pill',
        shorter: 'Shorter half-life',
        longer: 'Longer half-life',
        threshold: 'Bedtime at',
        thresholdHint: 'So little caffeine may be left; less if you sleep badly after coffee',
        less: 'Less caffeine left',
        more: 'More caffeine left',
    },
    de: {
        halfLife: 'Halbwertszeit',
        halfLifeHint: 'So lange braucht dein Körper, um die Hälfte abzubauen; im Schnitt etwa 5 h, mit der Pille länger',
        shorter: 'Kürzere Halbwertszeit',
        longer: 'Längere Halbwertszeit',
        threshold: 'Ins Bett ab',
        thresholdHint: 'So wenig Koffein darf noch übrig sein; weniger, wenn du nach Kaffee schlecht schläfst',
        less: 'Weniger Koffein übrig',
        more: 'Mehr Koffein übrig',
    },
});
