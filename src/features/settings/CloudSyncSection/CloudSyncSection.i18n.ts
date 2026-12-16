import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of Settings → Cloud & Apple Health → Cloud sync. */
export default defineTranslations('CloudSyncSection', {
    en: {
        title: 'CLOUD SYNC',
        description: 'Your data is kept in your account and on every device you sign in on. It also works offline and is sent once you are online again.',
        account: 'Account: {{user}}',
        syncing: 'Syncing…',
        synced: 'Everything saved in your account. Last synced: {{time}}',
        syncedNever: 'Not synced yet',
        pending_one: '{{count}} change not saved in your account yet',
        pending_other: '{{count}} changes not saved in your account yet',
        offline: 'Offline. Changes are saved in your account once you are online again.',
        signedOut: 'Your sign-in has run out. Close the app completely and open it again to sign in.',
        notConfigured: 'The cloud is not set up yet.',
        failed: 'Syncing did not work. It is tried again shortly.',
        needsDecision: 'Your account already has data. Decide whether it replaces the data on this device.',
        decide: 'Use the account\'s data',
        syncNow: 'Sync now',
    },
    de: {
        title: 'CLOUD-SYNC',
        description: 'Deine Daten liegen in deinem Konto und auf jedem Gerät, auf dem du dich anmeldest. Offline geht alles weiter; Änderungen werden gespeichert, sobald du wieder online bist.',
        account: 'Konto: {{user}}',
        syncing: 'Wird synchronisiert…',
        synced: 'Alles in deinem Konto gespeichert. Zuletzt synchronisiert: {{time}}',
        syncedNever: 'Noch nicht synchronisiert',
        pending_one: '{{count}} Änderung noch nicht in deinem Konto gespeichert',
        pending_other: '{{count}} Änderungen noch nicht in deinem Konto gespeichert',
        offline: 'Offline. Änderungen werden in deinem Konto gespeichert, sobald du wieder online bist.',
        signedOut: 'Deine Anmeldung ist abgelaufen. Schließe die App ganz und öffne sie neu, um dich anzumelden.',
        notConfigured: 'Die Cloud ist noch nicht eingerichtet.',
        failed: 'Das Synchronisieren hat nicht geklappt. Es wird gleich noch einmal versucht.',
        needsDecision: 'Dein Konto hat schon Daten. Entscheide, ob sie die Daten auf diesem Gerät ersetzen.',
        decide: 'Daten aus dem Konto übernehmen',
        syncNow: 'Jetzt synchronisieren',
    },
});
