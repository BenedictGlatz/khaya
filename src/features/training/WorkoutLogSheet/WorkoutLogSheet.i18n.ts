import { defineTranslations } from '@i18n/defineTranslations';

/** The texts of the list of past workouts. */
export default defineTranslations('WorkoutLogSheet', {
    en: {
        title: 'Past workouts', empty: 'No workouts yet.',
        deleteTitle: 'Delete workout?', deleteMessage: '"{{name}}" of {{date}} is deleted with its sets, also from the progress of its exercises.',
    },
    de: {
        title: 'Vergangene Trainings', empty: 'Noch keine Trainings.',
        deleteTitle: 'Training löschen?', deleteMessage: '„{{name}}“ vom {{date}} wird mit seinen Sätzen gelöscht, auch aus dem Verlauf seiner Übungen.',
    },
});
