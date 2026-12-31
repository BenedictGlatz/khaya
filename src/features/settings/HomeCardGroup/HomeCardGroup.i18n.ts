import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of a group of Start's cards in the settings. */
export default defineTranslations('HomeCardGroup', {
    en: {
        active: 'Active',
        activeHint: 'You enter what you did.',
        passive: 'Passive',
        passiveHint: 'Goes by itself. You only change it when it was not so.',
        alwaysActive: '{{size}}, always active',
        makeActive: 'Make active',
        makePassive: 'Make passive',
        moveUp: 'Move up',
        moveDown: 'Move down',
    },
    de: {
        active: 'Aktiv',
        activeHint: 'Du trägst ein, was du gemacht hast.',
        passive: 'Passiv',
        passiveHint: 'Läuft von selbst. Du änderst es nur, wenn es nicht stimmt.',
        alwaysActive: '{{size}}, immer aktiv',
        makeActive: 'Auf aktiv stellen',
        makePassive: 'Auf passiv stellen',
        moveUp: 'Nach oben',
        moveDown: 'Nach unten',
    },
});
