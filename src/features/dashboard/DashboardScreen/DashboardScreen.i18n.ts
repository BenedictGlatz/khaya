import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the dashboard screen. */
export default defineTranslations('DashboardScreen', {
    en: {
        goodMorning: 'Good Morning',
        goodAfternoon: 'Good Afternoon',
        goodEvening: 'Good Evening',
        openSettings: 'Settings',
        syncWaiting: 'Settings, changes not saved to your account yet',
        syncAction: 'Settings, the cloud sync needs you',
        fallbackName: 'User',
    },
    de: {
        goodMorning: 'Guten Morgen',
        goodAfternoon: 'Guten Nachmittag',
        goodEvening: 'Guten Abend',
        openSettings: 'Einstellungen',
        syncWaiting: 'Einstellungen, Änderungen noch nicht im Konto gespeichert',
        syncAction: 'Einstellungen, die Cloud-Synchronisierung braucht dich',
        fallbackName: 'Nutzer',
    },
});
