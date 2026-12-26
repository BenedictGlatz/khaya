import { defineTranslations } from '@i18n/defineTranslations';

/** The texts of the workout under way. */
export default defineTranslations('WorkoutScreen', {
    en: {
        progress: '{{done}} of {{total}} sets', progressStretching: '{{done}} of {{total}} done', end: 'End workout', bodyweight: 'Without a weight, a set counts as bodyweight.',
        endTitle: 'End the workout?', endMessage_one: '{{count}} set is still open and is not saved.', endMessage_other: '{{count}} sets are still open and are not saved.',
        discard: 'Discard workout', discardTitle: 'Discard the workout?', discardMessage: 'Nothing of this workout is kept.',
        errorSave: 'The change could not be saved.',
    },
    de: {
        progress: '{{done}} von {{total}} Sätzen', progressStretching: '{{done}} von {{total}} geschafft', end: 'Training beenden', bodyweight: 'Ohne Gewicht zählt ein Satz als Körpergewicht.',
        endTitle: 'Training beenden?', endMessage_one: '{{count}} Satz ist noch offen und wird nicht gespeichert.', endMessage_other: '{{count}} Sätze sind noch offen und werden nicht gespeichert.',
        discard: 'Training verwerfen', discardTitle: 'Training verwerfen?', discardMessage: 'Von diesem Training bleibt nichts gespeichert.',
        errorSave: 'Die Änderung konnte nicht gespeichert werden.',
    },
});
