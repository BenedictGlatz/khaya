import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the sheet with all of today's hours. */
export default defineTranslations('ActivitySheet', {
    en: {
        title: 'Activity today',
        balance: 'For today only. Sitting makes up for what you change, so it stays 24 hours.',
        usualDay: 'Change the usual day',
    },
    de: {
        title: 'Aktivität heute',
        balance: 'Gilt nur für heute. Was du änderst, gleicht das Sitzen aus, damit es 24 Stunden bleiben.',
        usualDay: 'Üblichen Tag ändern',
    },
});
