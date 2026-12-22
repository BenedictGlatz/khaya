import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the phases planned after the current one. */
export default defineTranslations('PlannedPhasesSection', {
    en: {
        title: 'Plan the next phases',
        description: 'What comes after the current phase. The weight chart on Start shows where it leads.',
        bulk: 'Bulk',
        maintenance: 'Maintenance',
        cut: 'Cut',
        dates: '{{start}} – {{end}}',
        weeks: 'wk',
        less: '{{phase}}: a week less',
        more: '{{phase}}: a week more',
        remove: 'Remove {{phase}} from the plan',
        add: 'Add {{phase}}',
    },
    de: {
        title: 'Nächste Phasen planen',
        description: 'Was nach der aktuellen Phase kommt. Die Gewichtskurve auf Start zeigt, wohin das führt.',
        bulk: 'Bulk',
        maintenance: 'Maintenance',
        cut: 'Cut',
        dates: '{{start}} – {{end}}',
        weeks: 'Wo.',
        less: '{{phase}}: eine Woche weniger',
        more: '{{phase}}: eine Woche mehr',
        remove: '{{phase}} aus dem Plan entfernen',
        add: '{{phase}} hinzufügen',
    },
});
