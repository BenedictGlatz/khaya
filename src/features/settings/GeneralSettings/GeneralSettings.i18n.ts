import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the general settings page. */
export default defineTranslations('GeneralSettings', {
    en: {
        appearance: 'APPEARANCE',
        darkMode: 'Dark Mode',
        darkModeDescription: 'Use dark theme for better visibility at night',
        language: 'LANGUAGE',
        planner: 'PLANNER',
        startCountsPlanned: 'Count the plan as eaten',
        startCountsPlannedDescription: 'Start shows the day as planned, as if every meal were eaten, for ticking off only at the end of the week. The stock still changes only with ticks.',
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
        startCountsPlanned: 'Plan zählt als gegessen',
        startCountsPlannedDescription: 'Start zeigt den Tag nach Plan, als wären alle Mahlzeiten gegessen, wenn du erst am Wochenende abhakst. Den Vorrat ändern weiterhin nur Haken.',
        notifications: 'BENACHRICHTIGUNGEN',
        pushNotifications: 'Push-Benachrichtigungen',
        pushNotificationsDescription: 'Erinnerungen für Mahlzeiten und Wiegetermine erhalten',
    },
});
