import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the weight section and its view toggle. */
export default defineTranslations('WeightHistory', {
    en: {
        title: 'Weight',
        adjust: 'Adjust',
        currentWeight: 'Current Weight',
        noWeight: '--',
        month: 'Month',
        year: 'Year',
        forecast: 'At this pace about {{weight}} kg on {{date}}',
    },
    de: {
        title: 'Gewicht',
        adjust: 'Anpassen',
        currentWeight: 'Aktuelles Gewicht',
        noWeight: '--',
        month: 'Monat',
        year: 'Jahr',
        forecast: 'In diesem Tempo etwa {{weight}} kg am {{date}}',
    },
});
