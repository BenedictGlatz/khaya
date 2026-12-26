import { defineTranslations } from '@i18n/defineTranslations';

/** The texts of an exercise's progress. */
export default defineTranslations('ExerciseProgress', {
    en: {
        kg: 'Weight', reps: 'Reps', minutes: 'Minutes', seconds: 'Seconds', km: 'Distance', caption_kg: 'Heaviest weight per workout, in kg', caption_reps: 'Most reps in a set per workout',
        caption_minutes: 'Minutes per workout', caption_seconds: 'Longest hold per workout, in seconds', caption_km: 'Distance per workout, in km', longest: 'Longest: {{set}} on {{date}}',
        best: 'Best set: {{set}} on {{date}}', empty: 'Not trained yet.', onlyOne: 'The graph starts with the second workout.',
    },
    de: {
        kg: 'Gewicht', reps: 'Wiederholungen', minutes: 'Minuten', seconds: 'Sekunden', km: 'Distanz', caption_kg: 'Schwerstes Gewicht je Training, in kg', caption_reps: 'Meiste Wiederholungen in einem Satz je Training',
        caption_minutes: 'Minuten je Training', caption_seconds: 'Längster Satz je Training, in Sekunden', caption_km: 'Distanz je Training, in km', longest: 'Am längsten: {{set}} am {{date}}',
        best: 'Bester Satz: {{set}} am {{date}}', empty: 'Noch nicht trainiert.', onlyOne: 'Der Graph beginnt mit dem zweiten Training.',
    },
});
