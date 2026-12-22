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
        perWeekday: 'Different by weekday',
        perWeekdayHint: 'Training and rest days get hours and calories of their own. Pick a kind of day and tap its weekdays.',
        normal: 'Normal',
        training: 'Training',
        rest: 'Rest day',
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
        perWeekday: 'Je Wochentag unterschiedlich',
        perWeekdayHint: 'Trainings- und Ruhetage bekommen eigene Stunden und Kalorien. Wähle eine Tagesart und tippe ihre Wochentage an.',
        normal: 'Normal',
        training: 'Training',
        rest: 'Ruhetag',
    },
});
