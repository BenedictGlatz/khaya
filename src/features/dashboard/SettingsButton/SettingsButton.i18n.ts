import { defineTranslations } from '@i18n/defineTranslations';

/** What the gear on Start says to a screen reader. */
export default defineTranslations('SettingsButton', {
    en: {
        openSettings: 'Settings',
        syncWaiting: 'Settings, changes not saved to your account yet',
        syncAction: 'Settings, the cloud sync needs you',
    },
    de: {
        openSettings: 'Einstellungen',
        syncWaiting: 'Einstellungen, Änderungen noch nicht im Konto gespeichert',
        syncAction: 'Einstellungen, die Cloud-Synchronisierung braucht dich',
    },
});
