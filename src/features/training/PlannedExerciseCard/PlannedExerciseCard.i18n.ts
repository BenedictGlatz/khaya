import { defineTranslations } from '@i18n/defineTranslations';

/** The texts of an exercise in a training. */
export default defineTranslations('PlannedExerciseCard', {
    en: {
        sets: 'Sets', reps: 'Reps', drops: 'Drop sets', rest: 'Rest', noSets: 'Without sets', time: 'Time',
        rounds: 'Rounds', roundLength: 'Length of a round', length: 'Minutes', holdLength: 'Seconds', eachSide: 'Each side', eachSideDetail: 'each side',
        withPartner: 'In a pair', withPartnerDetail: 'in a pair', partnerHint: 'After your round your partner does one as long. You change over in between for {{rest}}.',
        fewer: 'Fewer: {{what}}', more: 'More: {{what}}', move: 'Move {{name}}',
        moveUp: 'Move up', moveDown: 'Move down', remove: 'Take out',
    },
    de: {
        sets: 'Sätze', reps: 'Wiederholungen', drops: 'Dropsätze', rest: 'Pause', noSets: 'Ohne Sätze', time: 'Zeit',
        rounds: 'Runden', roundLength: 'Länge einer Runde', length: 'Minuten', holdLength: 'Sekunden', eachSide: 'Je Seite', eachSideDetail: 'je Seite',
        withPartner: 'Zu zweit', withPartnerDetail: 'zu zweit', partnerHint: 'Nach deiner Runde ist dein Partner gleich lange dran. Dazwischen wechselt ihr {{rest}} lang.',
        fewer: 'Weniger: {{what}}', more: 'Mehr: {{what}}', move: '{{name}} verschieben',
        moveUp: 'Nach oben', moveDown: 'Nach unten', remove: 'Herausnehmen',
    },
});
