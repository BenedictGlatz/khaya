import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of Start's training card and tile. */
export default defineTranslations('TrainingCard', {
    en: {
        title: 'Training',
        toPlan: 'To the plan',
        nothing: '--',
        noPlan: 'Create a plan',
        noWeekdays: 'Choose weekdays',
        restDay: 'Rest day',
        next: '{{weekday}}: {{name}}',
        sets_one: '{{count}} set',
        sets_other: '{{count}} sets',
        underWay: 'Under way',
        done: 'Done!',
        open: 'Open training',
        continue: 'Continue workout',
        setUp: 'Set up',
    },
    de: {
        title: 'Training',
        toPlan: 'Zum Plan',
        nothing: '--',
        noPlan: 'Plan anlegen',
        noWeekdays: 'Wochentage wählen',
        restDay: 'Ruhetag',
        next: '{{weekday}}: {{name}}',
        sets_one: '{{count}} Satz',
        sets_other: '{{count}} Sätze',
        underWay: 'Läuft gerade',
        done: 'Erledigt!',
        open: 'Training öffnen',
        continue: 'Training fortsetzen',
        setUp: 'Einrichten',
    },
});
