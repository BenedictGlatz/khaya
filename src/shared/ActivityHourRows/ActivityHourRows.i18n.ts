import { defineTranslations } from '@i18n/defineTranslations';

/** The six activities a day is split into, and their buttons. */
export default defineTranslations('ActivityHourRows', {
    en: {
        sleep: 'Sleep',
        sitLie: 'Sit/Lie',
        sit: 'Sit',
        sitWalk: 'Sit/Walk',
        walkStand: 'Walk/Stand',
        stressful: 'Strenuous',
        less: 'Less {{activity}}',
        more: 'More {{activity}}',
    },
    de: {
        sleep: 'Schlafen',
        sitLie: 'Sitzen/Liegen',
        sit: 'Sitzen',
        sitWalk: 'Sitzen/Gehen',
        walkStand: 'Gehen/Stehen',
        stressful: 'Anstrengend',
        less: 'Weniger {{activity}}',
        more: 'Mehr {{activity}}',
    },
});
