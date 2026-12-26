import { defineTranslations } from '@i18n/defineTranslations';

/** The texts of an exercise in the form of a training day. */
export default defineTranslations('PlannedExerciseRow', {
    en: {
        sets: 'Sets', reps: 'Reps', drops: 'Drop sets', rest: 'Rest', suggested: 'suggested', noSets: 'Without sets',
        rounds: 'Rounds', roundLength: 'Length of a round', length: 'Minutes', minutes: '{{minutes}} min', holdLength: 'Seconds', seconds: '{{seconds}} s',
        fewer: 'Fewer: {{what}}', more: 'More: {{what}}',
        moveUp: 'Move up', moveDown: 'Move down', remove: 'Take out',
    },
    de: {
        sets: 'Sätze', reps: 'Wiederholungen', drops: 'Dropsätze', rest: 'Pause', suggested: 'empfohlen', noSets: 'Ohne Sätze',
        rounds: 'Runden', roundLength: 'Länge einer Runde', length: 'Minuten', minutes: '{{minutes}} min', holdLength: 'Sekunden', seconds: '{{seconds}} s',
        fewer: 'Weniger: {{what}}', more: 'Mehr: {{what}}',
        moveUp: 'Nach oben', moveDown: 'Nach unten', remove: 'Herausnehmen',
    },
});
