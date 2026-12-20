import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the sheet to rate the stress of the last week. */
export default defineTranslations('StressWeekSheet', {
    en: {
        title: 'Stress of the week',
        hint: 'Rate each day, or the whole week at once. A tap on the chosen level clears it.',
        allDays: 'All 7 days',
        today: 'Today',
        day: '{{weekday}}, {{date}}',
    },
    de: {
        title: 'Stress der Woche',
        hint: 'Trag jeden Tag ein, oder die ganze Woche auf einmal. Ein Tipp auf die gewählte Stufe löscht sie.',
        allDays: 'Alle 7 Tage',
        today: 'Heute',
        day: '{{weekday}}, {{date}}',
    },
});
