import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of Start's stress card. */
export default defineTranslations('StressCard', {
    en: {
        title: 'Stress',
        week: 'Week',
        question: 'How stressful was today?',
        level: '{{level}} · {{name}}',
    },
    de: {
        title: 'Stress',
        week: 'Woche',
        question: 'Wie stressig war heute?',
        level: '{{level}} · {{name}}',
    },
});
