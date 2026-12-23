import { defineTranslations } from '@i18n/defineTranslations';

/** The texts of the exercise library. */
export default defineTranslations('ExerciseLibrarySheet', {
    en: {
        title: 'Exercises', add: 'New exercise',
        deleteTitle: 'Delete exercise?', deleteMessage: '"{{name}}" is also taken out of your training plans.',
    },
    de: {
        title: 'Übungen', add: 'Neue Übung',
        deleteTitle: 'Übung löschen?', deleteMessage: '„{{name}}“ wird auch aus deinen Trainingsplänen entfernt.',
    },
});
