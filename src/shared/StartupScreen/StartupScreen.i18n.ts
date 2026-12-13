import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the screen shown while the app starts. */
export default defineTranslations('StartupScreen', {
    en: {
        initializing: 'Initializing...',
        databaseError: 'Database Error: {{error}}',
    },
    de: {
        initializing: 'Initialisierung...',
        databaseError: 'Datenbankfehler: {{error}}',
    },
});
