import { defineTranslations } from '@i18n/defineTranslations';

/** The texts of what is asked about a stretch. */
export default defineTranslations('StretchFields', {
    en: {
        area: 'Stretches', area_hips: 'Hips', area_legs: 'Legs', area_back: 'Back', area_chestShoulders: 'Chest & shoulders', area_arms: 'Arms', area_none: 'Other',
        measure: 'Measured in', holds: 'Time', sets: 'Reps', eachSide: 'Each side',
    },
    de: {
        area: 'Dehnt', area_hips: 'Hüfte', area_legs: 'Beine', area_back: 'Rücken', area_chestShoulders: 'Brust & Schultern', area_arms: 'Arme', area_none: 'Weitere',
        measure: 'Gemessen in', holds: 'Zeit', sets: 'Wiederholungen', eachSide: 'Je Seite',
    },
});
