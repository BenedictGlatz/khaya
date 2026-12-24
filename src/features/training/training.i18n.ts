import { defineTranslations } from '@i18n/defineTranslations';

/** Words the training pages share: the muscles, their groups, and how sets are written. */
export default defineTranslations('training', {
    en: {
        group_chest: 'Chest', group_back: 'Back', group_shoulders: 'Shoulders', group_biceps: 'Biceps', group_triceps: 'Triceps',
        group_forearms: 'Forearms', group_abs: 'Abs', group_legs: 'Legs', group_other: 'Other',
        // The body parts the weekly sets are counted for.
        part_chest: 'Chest', part_back: 'Back', part_shoulders: 'Shoulders', part_biceps: 'Biceps', part_triceps: 'Triceps',
        part_forearms: 'Forearms', part_abs: 'Abs', part_quads: 'Quads', part_hamstrings: 'Hamstrings', part_glutes: 'Glutes', part_otherLegs: 'Other leg muscles',
        muscle_chest: 'Chest', muscle_abs: 'Abs', muscle_biceps: 'Biceps', muscle_brachialis: 'Brachialis', muscle_forearms: 'Forearms',
        muscle_frontDelts: 'Front delts', muscle_sideDelts: 'Side delts', muscle_rearDelts: 'Rear delts', muscle_triceps: 'Triceps',
        muscle_traps: 'Traps', muscle_lats: 'Lats', muscle_teres: 'Teres', muscle_lowerBack: 'Lower back', muscle_quads: 'Quads',
        muscle_glutes: 'Glutes', muscle_adductors: 'Adductors', muscle_hamstrings: 'Hamstrings', muscle_calves: 'Calves',
        sets_one: '{{count}} set',
        sets_other: '{{count}} sets',
        drops_one: '{{count}} drop set',
        drops_other: '{{count}} drop sets',
        weightSets: '{{kg}} kg × {{reps}}',
        repsOnly: '{{reps}} reps',
        restAfter_one: 'then {{count}} rest day', restAfter_other: 'then {{count}} rest days',
        days_one: '{{count}} day',
        days_other: '{{count}} days',
    },
    de: {
        group_chest: 'Brust', group_back: 'Rücken', group_shoulders: 'Schultern', group_biceps: 'Bizeps', group_triceps: 'Trizeps',
        group_forearms: 'Unterarme', group_abs: 'Bauch', group_legs: 'Beine', group_other: 'Sonstiges',
        part_chest: 'Brust', part_back: 'Rücken', part_shoulders: 'Schultern', part_biceps: 'Bizeps', part_triceps: 'Trizeps',
        part_forearms: 'Unterarme', part_abs: 'Bauch', part_quads: 'Quadrizeps', part_hamstrings: 'Beinbeuger', part_glutes: 'Gesäß', part_otherLegs: 'Sonstige Beinmuskeln',
        muscle_chest: 'Brust', muscle_abs: 'Bauch', muscle_biceps: 'Bizeps', muscle_brachialis: 'Brachialis', muscle_forearms: 'Unterarme',
        muscle_frontDelts: 'Vordere Schulter', muscle_sideDelts: 'Seitliche Schulter', muscle_rearDelts: 'Hintere Schulter', muscle_triceps: 'Trizeps',
        muscle_traps: 'Trapez', muscle_lats: 'Latissimus', muscle_teres: 'Teres', muscle_lowerBack: 'Unterer Rücken', muscle_quads: 'Quadrizeps',
        muscle_glutes: 'Gesäß', muscle_adductors: 'Adduktoren', muscle_hamstrings: 'Beinbeuger', muscle_calves: 'Waden',
        sets_one: '{{count}} Satz',
        sets_other: '{{count}} Sätze',
        drops_one: '{{count}} Dropsatz',
        drops_other: '{{count}} Dropsätze',
        weightSets: '{{kg}} kg × {{reps}}',
        repsOnly: '{{reps}} Wdh.',
        restAfter_one: 'danach {{count}} Tag Pause', restAfter_other: 'danach {{count}} Tage Pause',
        days_one: '{{count}} Tag',
        days_other: '{{count}} Tage',
    },
});
