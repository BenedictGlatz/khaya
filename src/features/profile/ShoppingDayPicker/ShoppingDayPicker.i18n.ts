import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the shopping-day choice in the profile form. */
export default defineTranslations('ShoppingDayPicker', {
    en: {
        label: 'Shopping Day',
        hint: 'Your meal planner week starts on this day',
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
        hint: 'An diesem Tag beginnt deine Woche im Essensplaner',
        mon: 'Mo',
        tue: 'Di',
        wed: 'Mi',
        thu: 'Do',
        fri: 'Fr',
        sat: 'Sa',
        sun: 'So',
    },
});
