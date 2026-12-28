import { defineTranslations } from '@i18n/defineTranslations';

/** The texts of the open exercise in the workout under way. */
export default defineTranslations('WorkoutExerciseCard', {
    en: {
        kg: 'kg', reps: 'Reps', minutes: 'Minutes', seconds: 'Seconds', km: 'km', bpm: 'Pulse', less: 'Less: {{name}}', more: 'More: {{name}}',
        set: 'Set {{set}}', round: 'Round {{set}}', session: 'Done', left: '{{set}} left', right: '{{set}} right', drop: 'Drop', dropShort: 'D', leftShort: '{{set}} L', rightShort: '{{set}} R',
        sets: 'Sets', doneSet: '{{set}}, done', takeBack: 'Takes it back', confirm: 'Ticks it off', doneSets: '{{count}} sets done', takeLastBack: 'Takes the last one back', moreSets: '{{count}} more',
        last: 'Last time {{sets}}', options: 'More about {{name}}', addSet: 'Add a set', removeSet: 'Leave a set out', addRound: 'Add a round', removeRound: 'Leave a round out',
        allRounds: 'Tick all rounds off', showProgress: 'See the progress', timer: 'Start the timer for {{name}}', effort: 'How strenuous?',
    },
    de: {
        kg: 'kg', reps: 'Wdh.', minutes: 'Minuten', seconds: 'Sekunden', km: 'km', bpm: 'Puls', less: 'Weniger: {{name}}', more: 'Mehr: {{name}}',
        set: 'Satz {{set}}', round: 'Runde {{set}}', session: 'Geschafft', left: '{{set}} links', right: '{{set}} rechts', drop: 'Drop', dropShort: 'D', leftShort: '{{set}} L', rightShort: '{{set}} R',
        sets: 'Sätze', doneSet: '{{set}}, geschafft', takeBack: 'Nimmt ihn zurück', confirm: 'Hakt ihn ab', doneSets: '{{count}} Sätze geschafft', takeLastBack: 'Nimmt den letzten zurück', moreSets: 'noch {{count}}',
        last: 'Letztes Mal {{sets}}', options: 'Mehr zu {{name}}', addSet: 'Satz hinzufügen', removeSet: 'Satz weglassen', addRound: 'Runde hinzufügen', removeRound: 'Runde weglassen',
        allRounds: 'Alle Runden abhaken', showProgress: 'Verlauf ansehen', timer: 'Timer für {{name}} starten', effort: 'Wie anstrengend?',
    },
});
