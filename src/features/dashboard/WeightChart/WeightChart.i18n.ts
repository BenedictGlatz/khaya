import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the weight chart. */
export default defineTranslations('WeightChart', {
    en: {
        noData: '2 more entries until the chart appears.\nTap "Current Weight" to log your weight.',
        oneMoreMonth: '1 more entry until the chart appears.',
        oneMoreYear: '1 more entry from another month until the chart appears.\nIt shows one point per month.',
        chartDay: 'Day',
        chartMonth: 'Month',
    },
    de: {
        noData: 'Noch 2 Einträge, dann erscheint hier das Diagramm.\nTippe auf "Aktuelles Gewicht", um dein Gewicht einzutragen.',
        oneMoreMonth: 'Noch 1 Eintrag, dann erscheint hier das Diagramm.',
        oneMoreYear: 'Noch 1 Eintrag aus einem anderen Monat, dann erscheint hier das Diagramm.\nEs zeigt einen Punkt pro Monat.',
        chartDay: 'Tag',
        chartMonth: 'Monat',
    },
});
