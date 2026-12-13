import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the daily-activity hours in the profile form. */
export default defineTranslations('ActivityHoursFields', {
    en: {
        title: 'Daily Activities',
        subtitle: 'Hours per day',
        sleep: 'Sleep',
        sitLie: 'Sit/Lie',
        sit: 'Sit',
        sitWalk: 'Sit/Walk',
        walkStand: 'Walk/Stand',
        stressful: 'Stressful',
        totalHours: 'Total Hours:',
    },
    de: {
        title: 'Tägliche Aktivitäten',
        subtitle: 'Stunden pro Tag',
        sleep: 'Schlafen',
        sitLie: 'Sitzen/Liegen',
        sit: 'Sitzen',
        sitWalk: 'Sitzen/Gehen',
        walkStand: 'Gehen/Stehen',
        stressful: 'Anstrengend',
        totalHours: 'Gesamtstunden:',
    },
});
