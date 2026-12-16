import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the general settings page. */
export default defineTranslations('GeneralSettings', {
    en: {
        appearance: 'APPEARANCE',
        darkMode: 'Dark Mode',
        darkModeDescription: 'Use dark theme for better visibility at night',
        language: 'LANGUAGE',
        planner: 'PLANNER',
        notifications: 'NOTIFICATIONS',
        pushNotifications: 'Push Notifications',
        pushNotificationsDescription: 'Receive reminders for meals and weigh-ins',
    },
    de: {
        appearance: 'DARSTELLUNG',
        darkMode: 'Dunkelmodus',
        darkModeDescription: 'Dunkles Design für bessere Sichtbarkeit bei Nacht',
        language: 'SPRACHE',
        planner: 'PLANER',
        notifications: 'BENACHRICHTIGUNGEN',
        pushNotifications: 'Push-Benachrichtigungen',
        pushNotificationsDescription: 'Erinnerungen für Mahlzeiten und Wiegetermine erhalten',
    },
});
