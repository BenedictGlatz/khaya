import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the daily-activity hours in the profile form. */
export default defineTranslations('ActivityHoursFields', {
    en: {
        title: 'Daily activities',
        total: '{{hours}} / {{day}} h',
        perWeekday: 'Different by weekday',
        perWeekdayHint: 'Training and rest days get hours and calories of their own. Pick a kind of day and tap its weekdays.',
        normal: 'Normal',
        training: 'Training',
        rest: 'Rest day',
    },
    de: {
        title: 'Tägliche Aktivitäten',
        total: '{{hours}} / {{day}} h',
        perWeekday: 'Je Wochentag unterschiedlich',
        perWeekdayHint: 'Trainings- und Ruhetage bekommen eigene Stunden und Kalorien. Wähle eine Tagesart und tippe ihre Wochentage an.',
        normal: 'Normal',
        training: 'Training',
        rest: 'Ruhetag',
    },
});
