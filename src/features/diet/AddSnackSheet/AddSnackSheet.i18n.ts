import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the sheet asking where a new snack goes. */
export default defineTranslations('AddSnackSheet', {
    en: {
        title: 'Add snack',
        after: 'After',
        breakfast: 'Breakfast',
        lunch: 'Lunch',
        dinner: 'Dinner',
        thisDay: 'Only this day',
        wholeWeek: 'The whole week',
    },
    de: {
        title: 'Snack hinzufügen',
        after: 'Nach dem',
        breakfast: 'Frühstück',
        lunch: 'Mittagessen',
        dinner: 'Abendessen',
        thisDay: 'Nur an diesem Tag',
        wholeWeek: 'Die ganze Woche',
    },
});
