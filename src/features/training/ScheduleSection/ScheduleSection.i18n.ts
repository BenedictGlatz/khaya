import { defineTranslations } from '@i18n/defineTranslations';

/** The choice between weekdays and a rhythm. */
export default defineTranslations('ScheduleSection', {
    en: {
        weekdays: 'Weekdays', rhythm: 'Rhythm', rest: 'Rest', restDays: '{{count}} × rest', every: 'Starts over every {{count}} days.',
        weekdaysHint: 'Each training has its weekdays. Choose them in the training day.',
        rhythmHint: 'The next training follows the last one you did, so putting one off moves the rest along. Calories and water follow when training and rest days differ in your profile.',
    },
    de: {
        weekdays: 'Wochentage', rhythm: 'Rhythmus', rest: 'Pause', restDays: '{{count}} × Pause', every: 'Beginnt alle {{count}} Tage von vorn.',
        weekdaysHint: 'Jedes Training hat seine Wochentage. Du wählst sie im Trainingstag.',
        rhythmHint: 'Das nächste Training folgt auf dein letztes: Verschiebst du eins, rücken die anderen mit. Kalorien und Wasser richten sich danach, wenn dein Profil Trainings- und Ruhetage unterscheidet.',
    },
});
