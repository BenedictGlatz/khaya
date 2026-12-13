import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the week-start picker in the settings. */
export default defineTranslations('WeekStartPicker', {
    en: {
        label: 'Shopping Day',
        description: 'Your meal planner week starts on this day',
        mon: 'Mon',
        tue: 'Tue',
        wed: 'Wed',
        thu: 'Thu',
        fri: 'Fri',
        sat: 'Sat',
        sun: 'Sun',
    },
    de: {
        label: 'Einkaufstag',
        description: 'An diesem Tag beginnt deine Woche im Essensplaner',
        mon: 'Mo',
        tue: 'Di',
        wed: 'Mi',
        thu: 'Do',
        fri: 'Fr',
        sat: 'Sa',
        sun: 'So',
    },
});
