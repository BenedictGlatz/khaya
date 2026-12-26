import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the sheet to rate the stress of a week. */
export default defineTranslations('StressWeekSheet', {
    en: {
        title: 'Stress of the week',
        hint: 'Rate each day, or the whole week at once. A day without an entry counts as 3.',
        previous: 'Last week',
        current: 'This week',
        allDays: 'Whole week',
        today: 'Today',
        day: '{{weekday}}, {{date}}',
    },
    de: {
        title: 'Stress der Woche',
        hint: 'Trag jeden Tag ein, oder die ganze Woche auf einmal. Ein Tag ohne Eintrag zählt als 3.',
        previous: 'Letzte Woche',
        current: 'Diese Woche',
        allDays: 'Ganze Woche',
        today: 'Heute',
        day: '{{weekday}}, {{date}}',
    },
});
