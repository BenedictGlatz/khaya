import { defineTranslations } from '@i18n/defineTranslations';

/** The texts of an exercise's progress. */
export default defineTranslations('ExerciseProgress', {
    en: {
        weight: 'Weight', reps: 'Reps', captionKg: 'Heaviest weight per workout, in kg', captionReps: 'Most reps in a set per workout',
        best: 'Best set: {{set}} on {{date}}', empty: 'Not trained yet.', onlyOne: 'The graph starts with the second workout.',
    },
    de: {
        weight: 'Gewicht', reps: 'Wiederholungen', captionKg: 'Schwerstes Gewicht je Training, in kg', captionReps: 'Meiste Wiederholungen in einem Satz je Training',
        best: 'Bester Satz: {{set}} am {{date}}', empty: 'Noch nicht trainiert.', onlyOne: 'Der Graph beginnt mit dem zweiten Training.',
    },
});
