import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the Apple Health section in the settings. */
export default defineTranslations('HealthImportSection', {
    en: {
        title: 'Apple Health',
        description: 'An iOS Shortcut sends your weight, and the body fat if your scale measures it, from Apple Health to Fit Fuel. It appears the next time you open Home. The Shortcut needs this address and a key.',
        createKey: 'Create key for the Shortcut',
        newKey: 'Create a new key',
        replaceKey: 'A new key turns off the previous one: update the Shortcut then.',
        address: 'Address',
        key: 'Key (shown only now)',
        copy: 'Copy',
        copyKey: 'Copy key',
        copied: 'Copied',
        notConfigured: 'The cloud database is not set up yet, so there is nowhere to send the weight.',
        failed: 'The key could not be created. Check the connection and try again.',
    },
    de: {
        title: 'Apple Health',
        description: 'Ein iOS-Kurzbefehl schickt dein Gewicht, und den Körperfettanteil, wenn deine Waage ihn misst, aus Apple Health an Fit Fuel. Es erscheint beim nächsten Öffnen von Start. Der Kurzbefehl braucht dafür diese Adresse und einen Schlüssel.',
        createKey: 'Schlüssel für den Kurzbefehl erstellen',
        newKey: 'Neuen Schlüssel erstellen',
        replaceKey: 'Ein neuer Schlüssel schaltet den bisherigen ab: dann den Kurzbefehl anpassen.',
        address: 'Adresse',
        key: 'Schlüssel (wird nur jetzt angezeigt)',
        copy: 'Kopieren',
        copyKey: 'Schlüssel kopieren',
        copied: 'Kopiert',
        notConfigured: 'Die Cloud-Datenbank ist noch nicht eingerichtet, das Gewicht kann also noch nirgends hin.',
        failed: 'Der Schlüssel konnte nicht erstellt werden. Prüfe die Verbindung und versuche es erneut.',
    },
});
