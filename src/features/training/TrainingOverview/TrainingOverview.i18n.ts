import { defineTranslations } from '@i18n/defineTranslations';

/** Texts around the cards of the Training tab. */
export default defineTranslations('TrainingOverview', {
    en: {
        continue: 'Continue: {{name}}', trainAnyway: 'Which training?',
        undoTitle: 'Delete workout?', undoMessage: '"{{name}}" is deleted with its sets.',
    },
    de: {
        continue: 'Weiter: {{name}}', trainAnyway: 'Welches Training?',
        undoTitle: 'Training löschen?', undoMessage: '„{{name}}“ wird mit seinen Sätzen gelöscht.',
    },
});
