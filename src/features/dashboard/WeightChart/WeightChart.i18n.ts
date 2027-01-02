import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the weight chart. */
export default defineTranslations('WeightChart', {
    en: {
        noData: '2 more entries until the chart appears.\nTap the weight above.',
        noPlan: 'Tap the weight above to log yours,\nthen your plan appears here.',
        oneMoreMonth: '1 more entry until the chart appears.',
        oneMoreYear: '1 more entry from another month until the chart appears.\nIt shows one point per month.',
        chart: 'Your weight so far',
        chartWithPlan: 'Your weight so far and as planned until {{date}}',
    },
    de: {
        noData: 'Noch 2 Einträge bis zum Diagramm.\nTippe oben auf das Gewicht.',
        noPlan: 'Trag oben dein Gewicht ein,\ndann erscheint hier dein Plan.',
        oneMoreMonth: 'Noch 1 Eintrag bis zum Diagramm.',
        oneMoreYear: 'Noch 1 Eintrag aus einem anderen Monat, dann erscheint hier das Diagramm.\nEs zeigt einen Punkt pro Monat.',
        chart: 'Dein Gewicht bisher',
        chartWithPlan: 'Dein Gewicht bisher und nach Plan bis {{date}}',
    },
});
