import { defineTranslations } from '@i18n/defineTranslations';

/** The texts of the training day's form. */
export default defineTranslations('DayEditor', {
    en: {
        newDay: 'New day', editDay: 'Training day', name: 'Name', exercises: 'Exercises', addExercises: 'Add exercises', done: 'Done',
        empty: 'No exercises yet.', unknown: 'Deleted exercise', errorName: 'Please give the day a name.',
    },
    de: {
        newDay: 'Neuer Tag', editDay: 'Trainingstag', name: 'Name', exercises: 'Übungen', addExercises: 'Übungen hinzufügen', done: 'Fertig',
        empty: 'Noch keine Übungen.', unknown: 'Gelöschte Übung', errorName: 'Bitte gib dem Tag einen Namen.',
    },
});
