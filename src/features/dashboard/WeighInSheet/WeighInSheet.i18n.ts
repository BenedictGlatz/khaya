import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the sheet to correct one weigh-in. */
export default defineTranslations('WeighInSheet', {
    en: {
        title: 'Edit weigh-in',
        date: 'Date',
        weight: 'Weight',
        invalidWeight: 'Enter a weight in kg, for example 75.5.',
    },
    de: {
        title: 'Wiegung bearbeiten',
        date: 'Datum',
        weight: 'Gewicht',
        invalidWeight: 'Gib ein Gewicht in kg ein, zum Beispiel 75,5.',
    },
});
