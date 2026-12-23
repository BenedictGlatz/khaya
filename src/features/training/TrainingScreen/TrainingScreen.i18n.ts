import { defineTranslations } from '@i18n/defineTranslations';

/** The texts of the Training tab. */
export default defineTranslations('TrainingScreen', {
    en: {
        title: 'Training', exercises: 'Exercises', plans: 'Plans', newPlan: 'New plan', addDay: 'Add day', dayName: 'Day {{number}}',
        weeklySets: 'Sets per week',
        emptyTitle: 'No training plan yet', empty: 'Start from a template or put your own plan together.',
        deleteDayTitle: 'Delete day?', deleteDayMessage: '"{{name}}" is deleted with its exercises.',
        errorSave: 'The change could not be saved.',
    },
    de: {
        title: 'Training', exercises: 'Übungen', plans: 'Pläne', newPlan: 'Neuer Plan', addDay: 'Tag hinzufügen', dayName: 'Tag {{number}}',
        weeklySets: 'Sätze pro Woche',
        emptyTitle: 'Noch kein Trainingsplan', empty: 'Starte mit einer Vorlage oder stell dir deinen eigenen Plan zusammen.',
        deleteDayTitle: 'Tag löschen?', deleteDayMessage: '„{{name}}“ wird mit seinen Übungen gelöscht.',
        errorSave: 'Die Änderung konnte nicht gespeichert werden.',
    },
});
