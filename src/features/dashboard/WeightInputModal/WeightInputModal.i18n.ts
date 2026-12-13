import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the weight entry dialog. */
export default defineTranslations('WeightInputModal', {
    en: {
        title: 'Log Weight',
        date: 'Date',
        today: 'Today ({{date}})',
        otherDate: 'Other Date',
        dateFormat: 'Date (DD.MM.YYYY)',
        weight: 'Weight (kg)',
        invalidWeight: 'Enter a weight in kg, for example 75.5.',
        invalidDate: 'Enter a past date as DD.MM.YYYY.',
    },
    de: {
        title: 'Gewicht eintragen',
        date: 'Datum',
        today: 'Heute ({{date}})',
        otherDate: 'Anderes Datum',
        dateFormat: 'Datum (TT.MM.JJJJ)',
        weight: 'Gewicht (kg)',
        invalidWeight: 'Gib ein Gewicht in kg ein, zum Beispiel 75,5.',
        invalidDate: 'Gib ein vergangenes Datum als TT.MM.JJJJ ein.',
    },
});
