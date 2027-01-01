import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the page that asks which cards to show. */
export default defineTranslations('CardSetupScreen', {
    en: {
        title: 'Your cards',
        subtitle: 'What do you want to keep an eye on? You can change all of it later in the settings.',
        sleep: 'Sleep',
        cards: 'Cards on Start',
        activeTitle: 'Active',
        activeHint: 'You enter it yourself.',
        passiveTitle: 'Passive',
        passiveHint: 'Ticked off by itself. You only change it when it was not so.',
        off: 'Off',
        on: 'On',
        passive: 'Passive',
        active: 'Active',
        done: 'Done',
    },
    de: {
        title: 'Deine Kacheln',
        subtitle: 'Was möchtest du im Blick haben? Du kannst alles später in den Einstellungen ändern.',
        sleep: 'Schlaf',
        cards: 'Kacheln auf Start',
        activeTitle: 'Aktiv',
        activeHint: 'Du trägst es selbst ein.',
        passiveTitle: 'Passiv',
        passiveHint: 'Von selbst abgehakt. Du änderst es nur, wenn es nicht stimmt.',
        off: 'Aus',
        on: 'An',
        passive: 'Passiv',
        active: 'Aktiv',
        done: 'Fertig',
    },
});
