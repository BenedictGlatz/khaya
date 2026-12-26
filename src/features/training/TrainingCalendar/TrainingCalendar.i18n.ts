import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the training calendar: the week on the Training tab, and its own page. */
export default defineTranslations('TrainingCalendar', {
    en: {
        title: 'Calendar',
        previousMonth: 'Previous month', nextMonth: 'Next month', month: '{{month}} {{year}}',
        units: '{{done}} of {{planned}} trainings',
        full: 'All done', part: 'Partly done', rest: 'Rest day', missed: 'Missed',
        dayLabel: '{{weekday}}, {{day}} {{month}}', dayStatus: '{{day}}: {{status}}',
        notYet: 'Not done yet', logLater: 'Log it now', logLaterLabel: 'Log {{name}} for this day',
        nothing: 'Nothing planned and nothing done.',
    },
    de: {
        title: 'Kalender',
        previousMonth: 'Vorheriger Monat', nextMonth: 'Nächster Monat', month: '{{month}} {{year}}',
        units: '{{done}} von {{planned}} Einheiten',
        full: 'Alles geschafft', part: 'Teilweise', rest: 'Ruhetag', missed: 'Ausgefallen',
        dayLabel: '{{weekday}}, {{day}}. {{month}}', dayStatus: '{{day}}: {{status}}',
        notYet: 'Noch offen', logLater: 'Nachtragen', logLaterLabel: '{{name}} für diesen Tag nachtragen',
        nothing: 'Nichts geplant und nichts gemacht.',
    },
});
