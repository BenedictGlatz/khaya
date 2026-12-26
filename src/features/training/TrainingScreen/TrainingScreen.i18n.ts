import { defineTranslations } from '@i18n/defineTranslations';

/** The texts of the Training tab. */
export default defineTranslations('TrainingScreen', {
    en: {
        title: 'Training', exercises: 'Exercises', plan: 'Training plan {{name}}', days: 'Trainings', newPlan: 'New plan', newPlanName: 'My plan', addDay: 'Add training', dayName: 'Training {{number}}',
        weeklySets: 'Sets per week',
        emptyTitle: 'No training plan yet', empty: 'Create a plan and put its days together.',
        errorSave: 'The change could not be saved.',
    },
    de: {
        title: 'Training', exercises: 'Übungen', plan: 'Trainingsplan {{name}}', days: 'Trainings', newPlan: 'Neuer Plan', newPlanName: 'Mein Plan', addDay: 'Training hinzufügen', dayName: 'Training {{number}}',
        weeklySets: 'Sätze pro Woche',
        emptyTitle: 'Noch kein Trainingsplan', empty: 'Leg einen Plan an und stell seine Tage zusammen.',
        errorSave: 'Die Änderung konnte nicht gespeichert werden.',
    },
});
