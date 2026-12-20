import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of Start's stress card. */
export default defineTranslations('StressCard', {
    en: {
        title: 'Stress',
        week: 'Week',
        question: 'How stressful was today?',
        none: 'Not rated yet',
        level: '{{level}} · {{name}}',
    },
    de: {
        title: 'Stress',
        week: 'Woche',
        question: 'Wie stressig war heute?',
        none: 'Noch nicht eingetragen',
        level: '{{level}} · {{name}}',
    },
});
