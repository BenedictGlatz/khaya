import { defineTranslations } from '@i18n/defineTranslations';

/** The choice between weekdays and a rhythm. */
export default defineTranslations('ScheduleSection', {
    en: {
        weekdays: 'Weekdays', rhythm: 'Rhythm', rest: 'Rest', today: 'Today: {{name}}.', every: 'Starts over every {{count}} days.',
        weekdaysHint: 'Each training has its weekdays. Choose them in the training day.',
        rhythmHint: 'The rhythm goes on day by day, even when you log nothing. If you put a training off, tap what today is. Calories and water follow when training and rest days differ in your profile.',
    },
    de: {
        weekdays: 'Wochentage', rhythm: 'Rhythmus', rest: 'Pause', today: 'Heute: {{name}}.', every: 'Beginnt alle {{count}} Tage von vorn.',
        weekdaysHint: 'Jedes Training hat seine Wochentage. Du wählst sie im Trainingstag.',
        rhythmHint: 'Der Rhythmus läuft Tag für Tag weiter, auch wenn du nichts einträgst. Hast du ein Training verschoben, tippe an, was heute dran ist. Kalorien und Wasser richten sich danach, wenn dein Profil Trainings- und Ruhetage unterscheidet.',
    },
});
