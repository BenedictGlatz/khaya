import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the screen shown while the app starts. */
export default defineTranslations('StartupScreen', {
    en: {
        initializing: 'Loading',
        databaseError: 'Database Error: {{error}}',
    },
    de: {
        initializing: 'Wird geladen',
        databaseError: 'Datenbankfehler: {{error}}',
    },
});
