import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the daily-activity hours in the profile form. */
export default defineTranslations('ActivityHoursFields', {
    en: {
        title: 'Daily activities',
        total: '{{hours}} / {{day}} h',
        perWeekday: 'Different by weekday',
        perWeekdayHint: 'Training and rest days get hours and calories of their own. Pick a kind of day and tap its weekdays.',
        perRhythm: 'Training and rest days differ',
        perRhythmHint: 'Training and rest days get hours and calories of their own.',
        followsRhythm: 'The rhythm of your training plan decides which days are training days. Normal only counts on days you change on Start.',
        normal: 'Normal',
        training: 'Training',
        rest: 'Rest day',
    },
    de: {
        title: 'Tägliche Aktivitäten',
        total: '{{hours}} / {{day}} h',
        perWeekday: 'Je Wochentag unterschiedlich',
        perWeekdayHint: 'Trainings- und Ruhetage bekommen eigene Stunden und Kalorien. Wähle eine Tagesart und tippe ihre Wochentage an.',
        perRhythm: 'Trainings- und Ruhetage unterscheiden',
        perRhythmHint: 'Trainings- und Ruhetage bekommen eigene Stunden und Kalorien.',
        followsRhythm: 'Welche Tage Trainingstage sind, bestimmt der Rhythmus deines Trainingsplans. Normal gilt nur für Tage, die du auf Start änderst.',
        normal: 'Normal',
        training: 'Training',
        rest: 'Ruhetag',
    },
});
