import { defineTranslations } from '@i18n/defineTranslations';

/** The texts of the timer for sets that are held and for rounds. */
export default defineTranslations('HoldTimerSheet', {
    en: {
        end: 'End the timer', left: '{{time}} left', leftSide: 'Left', rightSide: 'Right', nextLeft: '{{name}}, left', nextRight: '{{name}}, right',
        set: 'Set {{set}} of {{total}}', round: 'Round {{set}} of {{total}}', nextSet: '{{name}}, set {{set}}', nextRound: '{{name}}, round {{set}}',
        partnerRound: 'Partner · round {{set}} of {{total}}', nextPartner: 'Your partner, round {{set}}',
        rest: 'Rest', next: 'Up next', back: 'Back', forward: 'Next', pause: 'Pause', goOn: 'Go on',
    },
    de: {
        end: 'Timer beenden', left: 'Noch {{time}}', leftSide: 'Links', rightSide: 'Rechts', nextLeft: '{{name}}, links', nextRight: '{{name}}, rechts',
        set: 'Satz {{set}} von {{total}}', round: 'Runde {{set}} von {{total}}', nextSet: '{{name}}, Satz {{set}}', nextRound: '{{name}}, Runde {{set}}',
        partnerRound: 'Partner · Runde {{set}} von {{total}}', nextPartner: 'Dein Partner, Runde {{set}}',
        rest: 'Pause', next: 'Danach', back: 'Zurück', forward: 'Weiter', pause: 'Anhalten', goOn: 'Fortsetzen',
    },
});
