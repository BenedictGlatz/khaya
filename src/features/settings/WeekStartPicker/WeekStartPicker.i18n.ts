import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the week-start picker in the settings. */
export default defineTranslations('WeekStartPicker', {
    en: {
        label: 'Week Starts On',
        description: 'Choose which day your meal planner week begins',
        mon: 'Mon',
        tue: 'Tue',
        wed: 'Wed',
        thu: 'Thu',
        fri: 'Fri',
        sat: 'Sat',
        sun: 'Sun',
    },
    de: {
        label: 'Woche beginnt am',
        description: 'Wähle den Starttag deiner Essensplaner-Woche',
        mon: 'Mo',
        tue: 'Di',
        wed: 'Mi',
        thu: 'Do',
        fri: 'Fr',
        sat: 'Sa',
        sun: 'So',
    },
});
