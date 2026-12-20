import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the five stress levels. */
export default defineTranslations('StressScale', {
    en: {
        level_1: 'Relaxed',
        level_2: 'Calm',
        level_3: 'Normal',
        level_4: 'Stressful',
        level_5: 'Very stressful',
        choose: 'Stress {{level}}: {{name}}',
    },
    de: {
        level_1: 'Entspannt',
        level_2: 'Ruhig',
        level_3: 'Normal',
        level_4: 'Stressig',
        level_5: 'Sehr stressig',
        choose: 'Stress {{level}}: {{name}}',
    },
});
