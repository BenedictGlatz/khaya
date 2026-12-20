import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the weight entry dialog. */
export default defineTranslations('WeightInputModal', {
    en: {
        title: 'Log Weight',
        today: 'Today',
        otherDate: 'Other Date',
        pickDate: 'Day of the weigh-in',
        invalidWeight: 'Enter a weight in kg, for example 75.5.',
        invalidDate: 'Pick a day that is not in the future.',
        last: 'Last {{weight}} kg on {{date}}',
    },
    de: {
        title: 'Gewicht eintragen',
        today: 'Heute',
        otherDate: 'Anderes Datum',
        pickDate: 'Tag der Wiegung',
        invalidWeight: 'Gib ein Gewicht in kg ein, zum Beispiel 75,5.',
        invalidDate: 'Wähle einen Tag, der nicht in der Zukunft liegt.',
        last: 'Zuletzt {{weight}} kg am {{date}}',
    },
});
