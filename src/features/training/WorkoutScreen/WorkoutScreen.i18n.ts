import { defineTranslations } from '@i18n/defineTranslations';

/** The texts of the workout under way. */
export default defineTranslations('WorkoutScreen', {
    en: {
        progress: '{{done}} of {{total}} sets', progressStretching: '{{done}} of {{total}} done', end: 'End workout', more: 'More about the workout',
        endTitle: 'End the workout?', endMessage_one: '{{count}} set is still open and is not saved.', endMessage_other: '{{count}} sets are still open and are not saved.',
        discard: 'Discard workout', discardTitle: 'Discard the workout?', discardMessage: 'Nothing of this workout is kept.',
        errorSave: 'The change could not be saved.',
        nextSet: 'Next: set {{set}}, {{amount}}', nextRound: 'Next: round {{set}}, {{amount}}', nextDrop: 'Next: the drop set, {{amount}}', nextExercise: 'Up next: {{amount}}', times: '{{sets}} × {{amount}}', timesWith: '{{sets}} × {{reps}} with {{kg}} kg',
    },
    de: {
        progress: '{{done}} von {{total}} Sätzen', progressStretching: '{{done}} von {{total}} geschafft', end: 'Training beenden', more: 'Mehr zum Training',
        endTitle: 'Training beenden?', endMessage_one: '{{count}} Satz ist noch offen und wird nicht gespeichert.', endMessage_other: '{{count}} Sätze sind noch offen und werden nicht gespeichert.',
        discard: 'Training verwerfen', discardTitle: 'Training verwerfen?', discardMessage: 'Von diesem Training bleibt nichts gespeichert.',
        errorSave: 'Die Änderung konnte nicht gespeichert werden.',
        nextSet: 'Gleich Satz {{set}} mit {{amount}}', nextRound: 'Gleich Runde {{set}}, {{amount}}', nextDrop: 'Gleich der Dropsatz mit {{amount}}', nextExercise: 'Als Nächstes {{amount}}', times: '{{sets}} × {{amount}}', timesWith: '{{sets}} × {{reps}} mit {{kg}} kg',
    },
});
