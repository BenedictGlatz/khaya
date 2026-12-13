import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the weight chart. */
export default defineTranslations('WeightChart', {
    en: {
        noData: 'No weight data yet.\nTap "Current Weight" to log your weight.',
        singleEntry: 'First entry on {{date}}',
        weightKg: '{{weight}} kg',
        chartDay: 'Day',
        chartMonth: 'Month',
    },
    de: {
        noData: 'Noch keine Gewichtsdaten.\nTippe auf "Aktuelles Gewicht" um dein Gewicht einzutragen.',
        singleEntry: 'Erster Eintrag am {{date}}',
        weightKg: '{{weight}} kg',
        chartDay: 'Tag',
        chartMonth: 'Monat',
    },
});
