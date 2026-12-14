import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the question on the first sync of a device that has data of its own. */
export default defineTranslations('FirstSyncPrompt', {
    en: {
        title: 'Your account already has data',
        message: 'Signed in as {{user}}. The data on this device will be replaced by the data in your account. If you want to keep what is on this device, save a backup first.',
        backup: 'Save a backup first',
        backupSaved: 'Backup saved',
        backupFailed: 'The backup could not be saved',
        replace: 'Use the account\'s data',
        later: 'Later',
    },
    de: {
        title: 'Dein Konto hat schon Daten',
        message: 'Angemeldet als {{user}}. Die Daten auf diesem Gerät werden durch die Daten aus deinem Konto ersetzt. Wenn du behalten willst, was auf diesem Gerät ist, sichere es vorher.',
        backup: 'Erst sichern',
        backupSaved: 'Sicherung gespeichert',
        backupFailed: 'Die Sicherung konnte nicht gespeichert werden',
        replace: 'Daten aus dem Konto übernehmen',
        later: 'Später',
    },
});
