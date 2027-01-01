import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the sheet with a card's own settings. */
export default defineTranslations('HomeCardSheet', {
    en: {
        place: 'Place on Start',
        first: 'At the top',
        after: 'After {{card}}',
        heartNote: 'The card is no diagnosis. Some medicines, such as beta blockers, change the pulse; then it says little about your fitness.',
    },
    de: {
        place: 'Platz auf Start',
        first: 'Ganz oben',
        after: 'Nach {{card}}',
        heartNote: 'Die Karte stellt keine Diagnose. Manche Medikamente wie Betablocker verändern den Puls, dann sagt er wenig über deine Fitness.',
    },
});
