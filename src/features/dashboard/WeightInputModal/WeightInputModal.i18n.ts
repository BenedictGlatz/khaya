import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the weight entry dialog. */
export default defineTranslations('WeightInputModal', {
    en: {
        title: 'Log Weight',
        today: 'Today',
        otherDate: 'Other Date',
        dateFormat: 'Date (DD.MM.YYYY)',
        invalidWeight: 'Enter a weight in kg, for example 75.5.',
        invalidDate: 'Enter a past date as DD.MM.YYYY.',
        last: 'Last {{weight}} kg on {{date}}',
    },
    de: {
        title: 'Gewicht eintragen',
        today: 'Heute',
        otherDate: 'Anderes Datum',
        dateFormat: 'Datum (TT.MM.JJJJ)',
        invalidWeight: 'Gib ein Gewicht in kg ein, zum Beispiel 75,5.',
        invalidDate: 'Gib ein vergangenes Datum als TT.MM.JJJJ ein.',
        last: 'Zuletzt {{weight}} kg am {{date}}',
    },
});
