import { defineTranslations } from '@i18n/defineTranslations';

/** The texts of the closed exercises in the workout under way. */
export default defineTranslations('WorkoutExerciseRow', {
    en: {
        drops_one: 'and a drop set', drops_other: 'and {{count}} drop sets', begunSets: '{{done}} of {{total}} sets', begunRounds: '{{done}} of {{total}} rounds', done: '{{name}}, done',
    },
    de: {
        drops_one: 'und ein Dropsatz', drops_other: 'und {{count}} Dropsätze', begunSets: '{{done}} von {{total}} Sätzen', begunRounds: '{{done}} von {{total}} Runden', done: '{{name}}, geschafft',
    },
});
