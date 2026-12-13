import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the Apple Health section in the settings. */
export default defineTranslations('HealthImportSection', {
    en: {
        title: 'APPLE HEALTH',
        description: 'Your scale app writes your weight to Apple Health. An iOS Shortcut can send it to Fit Fuel; it then appears in your weight history the next time you open the dashboard. The Shortcut needs this address and a key.',
        createKey: 'Create key for the Shortcut',
        replaceKey: 'Creating a new key turns off the previous one: update the Shortcut then.',
        address: 'Address',
        key: 'Key (shown only now)',
        copy: 'Copy',
        copied: 'Copied',
        notConfigured: 'The cloud database is not set up yet, so there is nowhere to send the weight.',
        failed: 'The key could not be created. Check the connection and try again.',
    },
    de: {
        title: 'APPLE HEALTH',
        description: 'Deine Waagen-App schreibt dein Gewicht in Apple Health. Ein iOS-Kurzbefehl kann es an Fit Fuel schicken; es erscheint dann beim nächsten Öffnen des Dashboards in deinem Gewichtsverlauf. Der Kurzbefehl braucht dafür diese Adresse und einen Schlüssel.',
        createKey: 'Schlüssel für den Kurzbefehl erstellen',
        replaceKey: 'Ein neuer Schlüssel schaltet den bisherigen ab: dann den Kurzbefehl anpassen.',
        address: 'Adresse',
        key: 'Schlüssel (wird nur jetzt angezeigt)',
        copy: 'Kopieren',
        copied: 'Kopiert',
        notConfigured: 'Die Cloud-Datenbank ist noch nicht eingerichtet, das Gewicht kann also noch nirgends hin.',
        failed: 'Der Schlüssel konnte nicht erstellt werden. Prüfe die Verbindung und versuche es erneut.',
    },
});
