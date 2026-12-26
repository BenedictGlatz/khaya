import { defineTranslations } from '@i18n/defineTranslations';

/** The texts of the page with all exercises. */
export default defineTranslations('ExercisesScreen', {
    en: {
        title: 'Exercises', add: 'New exercise', errorSave: 'The change could not be saved.',
        deleteTitle: 'Delete exercise?', deleteMessage: '"{{name}}" is also taken out of your training plans.',
    },
    de: {
        title: 'Übungen', add: 'Neue Übung', errorSave: 'Die Änderung konnte nicht gespeichert werden.',
        deleteTitle: 'Übung löschen?', deleteMessage: '„{{name}}“ wird auch aus deinen Trainingsplänen entfernt.',
    },
});
