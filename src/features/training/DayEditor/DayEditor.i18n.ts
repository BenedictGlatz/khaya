import { defineTranslations } from '@i18n/defineTranslations';

/** The texts of the training day's form. */
export default defineTranslations('DayEditor', {
    en: {
        editDay: 'Training day', name: 'Name', exercises: 'Exercises', addExercises: 'Add exercises', done: 'Done', start: 'Start workout', continue: 'Continue workout',
        empty: 'No exercises yet.', unknown: 'Deleted exercise', errorName: 'Please give the day a name.',
    },
    de: {
        editDay: 'Trainingstag', name: 'Name', exercises: 'Übungen', addExercises: 'Übungen hinzufügen', done: 'Fertig', start: 'Training starten', continue: 'Training fortsetzen',
        empty: 'Noch keine Übungen.', unknown: 'Gelöschte Übung', errorName: 'Bitte gib dem Tag einen Namen.',
    },
});
