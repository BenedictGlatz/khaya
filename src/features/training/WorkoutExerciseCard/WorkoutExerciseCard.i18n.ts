import { defineTranslations } from '@i18n/defineTranslations';

/** The texts of an exercise in the workout under way. */
export default defineTranslations('WorkoutExerciseCard', {
    en: {
        kg: 'kg', reps: 'Reps', drop: 'Drop', done: 'Set {{set}} done', last: 'Last time: {{sets}}', rest: 'Rest {{time}}',
        addSet: '+ Set', removeSet: '− Set', showProgress: 'Shows the progress',
    },
    de: {
        kg: 'kg', reps: 'Wdh.', drop: 'Drop', done: 'Satz {{set}} geschafft', last: 'Letztes Mal: {{sets}}', rest: 'Pause {{time}}',
        addSet: '+ Satz', removeSet: '− Satz', showProgress: 'Zeigt den Verlauf',
    },
});
