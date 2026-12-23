import { defineTranslations } from '@i18n/defineTranslations';

/** The texts of the exercise form. */
export default defineTranslations('ExerciseForm', {
    en: {
        progress: 'Progress',
        new: 'New exercise', edit: 'Exercise', name: 'Name', trains: 'Trains', reset: 'Reset',
        hint: 'Tap the muscles it trains. 100 % for the muscle you do it for, less for those that help.',
        less: 'Less: {{muscle}}', more: 'More: {{muscle}}', errorName: 'Please give the exercise a name.',
    },
    de: {
        progress: 'Verlauf',
        new: 'Neue Übung', edit: 'Übung', name: 'Name', trains: 'Trainiert', reset: 'Zurücksetzen',
        hint: 'Tippe an, was sie trainiert. 100 % für den Muskel, für den du sie machst, weniger für die, die mithelfen.',
        less: 'Weniger: {{muscle}}', more: 'Mehr: {{muscle}}', errorName: 'Bitte gib der Übung einen Namen.',
    },
});
