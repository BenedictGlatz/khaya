import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the screen shown while the app starts. */
export default defineTranslations('StartupScreen', {
    en: {
        appName: 'Fit Fuel',
        initializing: 'Loading...',
        databaseError: 'Database Error: {{error}}',
    },
    de: {
        appName: 'Fit Fuel',
        initializing: 'Laden...',
        databaseError: 'Datenbankfehler: {{error}}',
    },
});
