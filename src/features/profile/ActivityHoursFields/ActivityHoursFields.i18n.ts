import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the daily-activity hours in the profile form. */
export default defineTranslations('ActivityHoursFields', {
    en: {
        title: 'Daily activities',
        sleep: 'Sleep',
        sitLie: 'Sit/Lie',
        sit: 'Sit',
        sitWalk: 'Sit/Walk',
        walkStand: 'Walk/Stand',
        stressful: 'Strenuous',
        total: '{{hours}} / {{day}} h',
        less: 'An hour less {{activity}}',
        more: 'An hour more {{activity}}',
    },
    de: {
        title: 'Tägliche Aktivitäten',
        sleep: 'Schlafen',
        sitLie: 'Sitzen/Liegen',
        sit: 'Sitzen',
        sitWalk: 'Sitzen/Gehen',
        walkStand: 'Gehen/Stehen',
        stressful: 'Anstrengend',
        total: '{{hours}} / {{day}} h',
        less: 'Eine Stunde weniger {{activity}}',
        more: 'Eine Stunde mehr {{activity}}',
    },
});
