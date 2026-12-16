import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the settings menu: each page's title and what it holds. */
export default defineTranslations('SettingsMenu', {
    en: {
        general: 'General',
        generalHint: 'Dark mode, language, week start, notifications',
        goals: 'Profile & goals',
        goalsHint: 'Your profile, bulk and cut adjustments',
        cloud: 'Cloud & Apple Health',
        cloudHint: 'Sync with your account, weight from Apple Health',
        claude: 'Claude',
        claudeHint: 'Notes Claude follows when it plans your meals',
        data: 'Data & backup',
        dataHint: 'Export, restore, sample data',
        reset: 'Reset data',
        resetHint: 'Empty the planner, reset dishes or ingredients & store sections, clear everything',
        syncWaiting: 'Changes are waiting to be saved',
        syncAction: 'The cloud sync needs you',
        version: 'Version',
    },
    de: {
        general: 'Allgemein',
        generalHint: 'Dunkelmodus, Sprache, Wochenbeginn, Benachrichtigungen',
        goals: 'Profil & Ziele',
        goalsHint: 'Dein Profil, Anpassungen für Aufbau und Diät',
        cloud: 'Cloud & Apple Health',
        cloudHint: 'Abgleich mit deinem Konto, Gewicht aus Apple Health',
        claude: 'Claude',
        claudeHint: 'Hinweise, die Claude beim Planen deiner Mahlzeiten beachtet',
        data: 'Daten & Backup',
        dataHint: 'Exportieren, wiederherstellen, Beispieldaten',
        reset: 'Daten zurücksetzen',
        resetHint: 'Planer leeren, Gerichte oder Zutaten & Abteilungen zurücksetzen, alles löschen',
        syncWaiting: 'Änderungen warten aufs Speichern',
        syncAction: 'Der Cloud-Abgleich braucht dich',
        version: 'Version',
    },
});
