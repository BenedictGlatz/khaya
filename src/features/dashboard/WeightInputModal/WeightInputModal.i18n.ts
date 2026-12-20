import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the weight entry dialog. */
export default defineTranslations('WeightInputModal', {
    en: {
        title: 'Log Weight',
        today: 'Today',
        otherDate: 'Other Date',
        dateFormat: 'Date (DD.MM.YYYY)',
        weight: 'Weight (kg)',
        invalidWeight: 'Enter a weight in kg, for example 75.5.',
        invalidDate: 'Enter a past date as DD.MM.YYYY.',
        less: '0.1 kg less',
        more: '0.1 kg more',
        last: 'Last {{weight}} kg on {{date}}',
    },
    de: {
        title: 'Gewicht eintragen',
        today: 'Heute',
        otherDate: 'Anderes Datum',
        dateFormat: 'Datum (TT.MM.JJJJ)',
        weight: 'Gewicht (kg)',
        invalidWeight: 'Gib ein Gewicht in kg ein, zum Beispiel 75,5.',
        invalidDate: 'Gib ein vergangenes Datum als TT.MM.JJJJ ein.',
        less: '0,1 kg weniger',
        more: '0,1 kg mehr',
        last: 'Zuletzt {{weight}} kg am {{date}}',
    },
});
