import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the sync button on Start. */
export default defineTranslations('SyncButton', {
    en: {
        syncNow: 'Sync now',
        offlineTitle: 'No connection',
        offlineMessage: 'Your changes stay on this device and are sent once you are online again.',
        signedOutTitle: 'Signed out',
        signedOutMessage: 'Your login has run out. Reload the app to sign in again.',
        failedTitle: 'Sync failed',
        failedMessage: 'Nothing is lost; the app tries again on its own in a minute.',
    },
    de: {
        syncNow: 'Jetzt synchronisieren',
        offlineTitle: 'Keine Verbindung',
        offlineMessage: 'Deine Änderungen bleiben auf diesem Gerät und werden gesendet, sobald du wieder online bist.',
        signedOutTitle: 'Abgemeldet',
        signedOutMessage: 'Deine Anmeldung ist abgelaufen. Lade die App neu, um dich wieder anzumelden.',
        failedTitle: 'Synchronisieren fehlgeschlagen',
        failedMessage: 'Es geht nichts verloren; die App versucht es in einer Minute von selbst noch einmal.',
    },
});
