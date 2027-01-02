import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of a group of Start's cards in the settings. */
export default defineTranslations('HomeCardGroup', {
    en: {
        main: 'Main cards',
        mainHint: 'At the top of Start. Their data stays, also without the card.',
        active: 'Active',
        activeHint: 'You enter what you did.',
        passive: 'Passive',
        passiveHint: 'Goes by itself. You only change it when it was not so.',
        inPassive: 'In the card “Goes by itself”',
        makeActive: 'Make active',
        makePassive: 'Make passive',
        moveUp: 'Move up',
        moveDown: 'Move down',
    },
    de: {
        main: 'Hauptkacheln',
        mainHint: 'Stehen auf Start ganz oben. Ohne Kachel bleiben die Daten erhalten.',
        active: 'Aktiv',
        activeHint: 'Du trägst ein, was du gemacht hast.',
        passive: 'Passiv',
        passiveHint: 'Läuft von selbst. Du änderst es nur, wenn es nicht stimmt.',
        inPassive: 'In der Kachel „Läuft von selbst“',
        makeActive: 'Auf aktiv stellen',
        makePassive: 'Auf passiv stellen',
        moveUp: 'Nach oben',
        moveDown: 'Nach unten',
    },
});
