import { defineTranslations } from '@i18n/defineTranslations';

/** The texts of a workout looked back at. */
export default defineTranslations('WorkoutLogSheet', {
    en: {
        delete: 'Delete workout',
        deleteTitle: 'Delete workout?', deleteMessage: '"{{name}}" of {{date}} is deleted with its sets, also from the progress of its exercises.',
    },
    de: {
        delete: 'Training löschen',
        deleteTitle: 'Training löschen?', deleteMessage: '„{{name}}“ vom {{date}} wird mit seinen Sätzen gelöscht, auch aus dem Verlauf seiner Übungen.',
    },
});
