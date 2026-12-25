import { defineTranslations } from '@i18n/defineTranslations';

/** The texts of the page that adds exercises to a training day. */
export default defineTranslations('ExercisePicker', {
    en: { title: 'Add exercises', done: 'Done', add: 'New exercise', remove: 'Remove {{name}} once' },
    de: { title: 'Übungen hinzufügen', done: 'Fertig', add: 'Neue Übung', remove: '{{name}} einmal entfernen' },
});
