import { defineTranslations } from '@i18n/defineTranslations';

/** The goal phases' names on Start's card, in its chart and in the sheet that plans them. */
export default defineTranslations('phaseNames', {
    en: {
        bulk: 'Bulk',
        cut: 'Cut',
        maintenance: 'Maintenance',
        // For a narrow part of the chart.
        bulkShort: 'Bulk',
        cutShort: 'Cut',
        maintenanceShort: 'Hold',
    },
    de: {
        bulk: 'Bulk',
        cut: 'Cut',
        maintenance: 'Erhaltung',
        bulkShort: 'Bulk',
        cutShort: 'Cut',
        maintenanceShort: 'Halten',
    },
});
