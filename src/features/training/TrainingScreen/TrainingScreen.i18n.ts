import { defineTranslations } from '@i18n/defineTranslations';

/** The texts of the Training tab. */
export default defineTranslations('TrainingScreen', {
    en: {
        title: 'Training', exercises: 'Exercises', plan: 'Training plan {{name}}', days: 'Training days', newPlan: 'New plan', newPlanName: 'My plan', addDay: 'Add day', dayName: 'Day {{number}}',
        weeklySets: 'Sets per week', recent: 'Last workouts', allWorkouts: 'All',
        emptyTitle: 'No training plan yet', empty: 'Create a plan and put its days together.',
        deleteDayTitle: 'Delete day?', deleteDayMessage: '"{{name}}" is deleted with its exercises.',
        errorSave: 'The change could not be saved.',
    },
    de: {
        title: 'Training', exercises: 'Übungen', plan: 'Trainingsplan {{name}}', days: 'Trainingstage', newPlan: 'Neuer Plan', newPlanName: 'Mein Plan', addDay: 'Tag hinzufügen', dayName: 'Tag {{number}}',
        weeklySets: 'Sätze pro Woche', recent: 'Letzte Trainings', allWorkouts: 'Alle',
        emptyTitle: 'Noch kein Trainingsplan', empty: 'Leg einen Plan an und stell seine Tage zusammen.',
        deleteDayTitle: 'Tag löschen?', deleteDayMessage: '„{{name}}“ wird mit seinen Übungen gelöscht.',
        errorSave: 'Die Änderung konnte nicht gespeichert werden.',
    },
});
