import { defineTranslations } from '@i18n/defineTranslations';

/** The texts of an exercise in the workout under way. */
export default defineTranslations('WorkoutExerciseCard', {
    en: {
        kg: 'kg', reps: 'Reps', minutes: 'min', seconds: 's', left: 'L', right: 'R', km: 'km', bpm: 'Pulse', drop: 'Drop', done: 'Set {{set}} done', last: 'Last time: {{sets}}', rest: 'Rest {{time}}',
        addSet: '+ Set', removeSet: '− Set', addRound: '+ Round', removeRound: '− Round', allRounds: 'All rounds done', showProgress: 'Shows the progress', timer: 'Start the timer for {{name}}',
    },
    de: {
        kg: 'kg', reps: 'Wdh.', minutes: 'min', seconds: 's', left: 'L', right: 'R', km: 'km', bpm: 'Puls', drop: 'Drop', done: 'Satz {{set}} geschafft', last: 'Letztes Mal: {{sets}}', rest: 'Pause {{time}}',
        addSet: '+ Satz', removeSet: '− Satz', addRound: '+ Runde', removeRound: '− Runde', allRounds: 'Alle Runden geschafft', showProgress: 'Zeigt den Verlauf', timer: 'Timer für {{name}} starten',
    },
});
