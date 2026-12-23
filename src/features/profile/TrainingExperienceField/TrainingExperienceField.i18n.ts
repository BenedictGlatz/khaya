import { defineTranslations } from '@i18n/defineTranslations';

/** The texts of the training experience in the profile. */
export default defineTranslations('TrainingExperienceField', {
    en: {
        title: 'Training experience', strengthTraining: 'Consistent strength training',
        years_one: 'year', years_other: 'years', less: 'Less experience', more: 'More experience',
        unknown: 'With it, Khaya suggests how many sets a week suit you.',
        beginner: 'Beginner. The level rises by itself over time.',
        intermediate: 'Intermediate. The level rises by itself over time.',
        advanced: 'Advanced',
    },
    de: {
        title: 'Trainingserfahrung', strengthTraining: 'Regelmäßiges Krafttraining',
        years_one: 'Jahr', years_other: 'Jahre', less: 'Weniger Erfahrung', more: 'Mehr Erfahrung',
        unknown: 'Damit schlägt Khaya dir vor, wie viele Sätze pro Woche zu dir passen.',
        beginner: 'Anfänger. Die Stufe steigt mit der Zeit von selbst.',
        intermediate: 'Fortgeschritten. Die Stufe steigt mit der Zeit von selbst.',
        advanced: 'Weit fortgeschritten',
    },
});
