import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the goal-phase indicator. */
export default defineTranslations('PhaseIndicator', {
    en: {
        bulk: 'Bulk',
        cut: 'Cut',
        maintenance: 'Maintenance',
        selectPhase: 'Select Phase',
        startDate: 'Start Date',
        endDate: 'End Date',
        selectStartDate: 'Select Start Date',
        selectEndDate: 'Select End Date',
        switchTitle: 'Switch phase early?',
        switchMessage: '“{{current}}” runs until {{end}}. If you switch to “{{next}}” now, your daily target changes from {{from}} to {{to}} kcal, in the planner too. The start and end date stay; nothing is deleted.',
        switchConfirm: 'Switch',
    },
    de: {
        bulk: 'Aufbau',
        cut: 'Diät',
        maintenance: 'Erhaltung',
        selectPhase: 'Phase wählen',
        startDate: 'Startdatum',
        endDate: 'Enddatum',
        selectStartDate: 'Startdatum wählen',
        selectEndDate: 'Enddatum wählen',
        switchTitle: 'Phase vorzeitig wechseln?',
        switchMessage: '„{{current}}“ läuft noch bis {{end}}. Wechselst du jetzt zu „{{next}}“, ändert sich dein Tagesziel von {{from}} auf {{to}} kcal, auch im Planer. Start- und Enddatum bleiben, nichts wird gelöscht.',
        switchConfirm: 'Wechseln',
    },
});
