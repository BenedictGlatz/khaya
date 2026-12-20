import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the sheet to correct one weigh-in. */
export default defineTranslations('WeighInSheet', {
    en: {
        title: 'Edit weigh-in',
        date: 'Date',
        weight: 'Weight',
        invalidWeight: 'Enter a weight in kg, for example 75.5.',
        bodyFat: 'Body fat',
        optional: 'Optional',
        calculate: 'Calculate',
        invalidBodyFat: 'Enter a body fat in %, for example 18.5, or leave it empty.',
    },
    de: {
        title: 'Wiegung bearbeiten',
        date: 'Datum',
        weight: 'Gewicht',
        invalidWeight: 'Gib ein Gewicht in kg ein, zum Beispiel 75,5.',
        bodyFat: 'Körperfett',
        optional: 'Optional',
        calculate: 'Berechnen',
        invalidBodyFat: 'Gib den Körperfettanteil in % ein, zum Beispiel 18,5, oder lass das Feld leer.',
    },
});
